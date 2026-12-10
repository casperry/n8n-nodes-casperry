import { createHmac, timingSafeEqual } from "node:crypto";

import type {
  IDataObject,
  IHookFunctions,
  INodeType,
  INodeTypeDescription,
  IWebhookFunctions,
  IWebhookResponseData,
} from "n8n-workflow";
import { NodeConnectionTypes } from "n8n-workflow";

import {
  CASPERRY_WEBHOOK_EVENTS,
  casperryApiRequest,
} from "../Casperry/GenericFunctions";

type WebhookRow = {
  id: string;
  url: string;
  events: string[];
  secret: string | null;
};

export class CasperryTrigger implements INodeType {
  description: INodeTypeDescription = {
    displayName: "Casperry Trigger",
    name: "casperryTrigger",
    icon: "file:casperry.svg",
    group: ["trigger"],
    version: 1,
    subtitle: '={{$parameter["events"].join(", ")}}',
    description:
      "Starts a workflow when something happens in Casperry (HMAC-verified webhook)",
    defaults: { name: "Casperry Trigger" },
    inputs: [],
    outputs: [NodeConnectionTypes.Main],
    credentials: [{ name: "casperryApi", required: true }],
    webhooks: [
      {
        name: "default",
        httpMethod: "POST",
        responseMode: "onReceived",
        path: "webhook",
      },
    ],
    properties: [
      {
        displayName: "Events",
        name: "events",
        type: "multiOptions",
        options: CASPERRY_WEBHOOK_EVENTS,
        default: ["task_status_changed"],
        required: true,
        description:
          "The Casperry events that should start this workflow. Registering needs an owner/admin API token; the webhook is created in your company automatically.",
      },
    ],
  };

  webhookMethods = {
    default: {
      /**
       * True only when the registration this node made is still alive
       * on the Casperry side AND still points at this n8n webhook URL.
       * A leftover registration for the same URL whose secret we no
       * longer hold (lost static data) is deleted so create() can mint
       * a fresh one — deliveries we cannot verify are worthless.
       */
      async checkExists(this: IHookFunctions): Promise<boolean> {
        const staticData = this.getWorkflowStaticData("node");
        const webhookUrl = this.getNodeWebhookUrl("default");
        const res = await casperryApiRequest.call(this, "GET", "/webhooks");
        const rows = (res.data as WebhookRow[] | undefined) ?? [];

        if (staticData.webhookId) {
          const match = rows.find((r) => r.id === staticData.webhookId);
          if (match && match.url === webhookUrl) {
            // Secret lives server-side too; refresh in case static
            // data was restored from an export without it.
            if (match.secret) staticData.webhookSecret = match.secret;
            return true;
          }
          delete staticData.webhookId;
          delete staticData.webhookSecret;
        }

        const stale = rows.find((r) => r.url === webhookUrl);
        if (stale) {
          await casperryApiRequest.call(
            this,
            "DELETE",
            `/webhooks/${stale.id}`,
          );
        }
        return false;
      },

      async create(this: IHookFunctions): Promise<boolean> {
        const staticData = this.getWorkflowStaticData("node");
        const webhookUrl = this.getNodeWebhookUrl("default");
        const events = this.getNodeParameter("events") as string[];
        const workflowId = this.getWorkflow().id ?? "unsaved";

        const res = await casperryApiRequest.call(this, "POST", "/webhooks", {
          name: `n8n workflow ${workflowId}`.slice(0, 80),
          url: webhookUrl,
          events,
        });
        const created = res.data as WebhookRow;
        staticData.webhookId = created.id;
        staticData.webhookSecret = created.secret;
        return true;
      },

      async delete(this: IHookFunctions): Promise<boolean> {
        const staticData = this.getWorkflowStaticData("node");
        if (staticData.webhookId) {
          try {
            await casperryApiRequest.call(
              this,
              "DELETE",
              `/webhooks/${String(staticData.webhookId)}`,
            );
          } catch (error) {
            // Usually already gone on the Casperry side — nothing to
            // roll back, but surface it instead of hiding it.
            this.logger.warn(
              `Casperry Trigger: webhook deregistration failed: ${
                error instanceof Error ? error.message : String(error)
              }`,
            );
          }
          delete staticData.webhookId;
          delete staticData.webhookSecret;
        }
        return true;
      },
    },
  };

  async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
    const staticData = this.getWorkflowStaticData("node");
    const secret = staticData.webhookSecret as string | undefined;
    const body = this.getBodyData();

    if (secret) {
      const headers = this.getHeaderData() as IDataObject;
      const signature = String(headers["x-casperry-signature"] ?? "");
      // n8n keeps the raw bytes on the request; fall back to
      // re-serializing (our payloads are plain JSON.stringify output,
      // which round-trips byte-identically through parse/stringify).
      const req = this.getRequestObject() as unknown as {
        rawBody?: Buffer | string;
      };
      const raw =
        req.rawBody !== undefined
          ? Buffer.isBuffer(req.rawBody)
            ? req.rawBody.toString("utf8")
            : String(req.rawBody)
          : JSON.stringify(body);
      const expected =
        "sha256=" + createHmac("sha256", secret).update(raw).digest("hex");
      const valid =
        signature.length === expected.length &&
        timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
      if (!valid) {
        const res = this.getResponseObject();
        res.status(401).json({ error: "Invalid signature" });
        return { noWebhookResponse: true };
      }
    }

    return {
      workflowData: [this.helpers.returnJsonArray(body as IDataObject)],
    };
  }
}
