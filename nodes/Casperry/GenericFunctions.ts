import type {
  IDataObject,
  IExecuteFunctions,
  IHookFunctions,
  IHttpRequestMethods,
  IHttpRequestOptions,
  ILoadOptionsFunctions,
  IWebhookFunctions,
} from "n8n-workflow";

type CasperryContext =
  | IExecuteFunctions
  | ILoadOptionsFunctions
  | IHookFunctions
  | IWebhookFunctions;

/**
 * One authenticated request against the Casperry REST API
 * (`/api/v1/...`). The Bearer header comes from the credential's
 * `authenticate` block; this helper only resolves the instance base
 * URL and shapes the request.
 */
export async function casperryApiRequest(
  this: CasperryContext,
  method: IHttpRequestMethods,
  endpoint: string,
  body?: IDataObject,
  qs?: IDataObject,
): Promise<IDataObject> {
  const credentials = await this.getCredentials("casperryApi");
  const baseUrl = String(credentials.baseUrl ?? "").replace(/\/+$/, "");

  const options: IHttpRequestOptions = {
    method,
    url: `${baseUrl}/api/v1${endpoint}`,
    json: true,
  };
  if (body && Object.keys(body).length > 0) options.body = body;
  if (qs && Object.keys(qs).length > 0) options.qs = qs;

  return (await this.helpers.httpRequestWithAuthentication.call(
    this,
    "casperryApi",
    options,
  )) as IDataObject;
}

/** The event kinds a Casperry webhook can subscribe to (mirror of WEBHOOK_EVENTS). */
export const CASPERRY_WEBHOOK_EVENTS: Array<{
  name: string;
  value: string;
  description: string;
}> = [
  {
    name: "Task Created",
    value: "task_created",
    description: "A task was created (fires per task)",
  },
  {
    name: "Task Status Changed",
    value: "task_status_changed",
    description: "A task moved to a different status (fires per task)",
  },
  {
    name: "Task Assigned",
    value: "task_assigned",
    description: "A task was assigned to someone (fires per task)",
  },
  {
    name: "Request Created",
    value: "request_created",
    description: "A request was submitted",
  },
  {
    name: "Request Status Changed",
    value: "request_status_changed",
    description: "A request moved through the demand funnel",
  },
  {
    name: "Request Assigned",
    value: "request_assigned",
    description: "A request was assigned to someone",
  },
  {
    name: "Event Reported",
    value: "event_reported",
    description: "An incident/event was reported",
  },
  {
    name: "Event Status Changed",
    value: "event_status_changed",
    description: "An incident changed status",
  },
  {
    name: "Event Assigned",
    value: "event_assigned",
    description: "An incident was assigned to someone",
  },
  {
    name: "Project Created",
    value: "project_created",
    description: "A project was created",
  },
  {
    name: "Project Status Update",
    value: "project_status",
    description: "A health update was posted on a project",
  },
];
