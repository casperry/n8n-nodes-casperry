import type {
  IDataObject,
  IExecuteFunctions,
  ILoadOptionsFunctions,
  INodeExecutionData,
  INodePropertyOptions,
  INodeType,
  INodeTypeDescription,
} from "n8n-workflow";
import {
  NodeApiError,
  NodeConnectionTypes,
  NodeOperationError,
} from "n8n-workflow";

import { casperryApiRequest } from "./GenericFunctions";

const TASK_STATUS_OPTIONS = [
  { name: "Backlog", value: "backlog" },
  { name: "To Do", value: "todo" },
  { name: "In Progress", value: "in_progress" },
  { name: "In Review", value: "in_review" },
  { name: "Done", value: "done" },
];

const PRIORITY_OPTIONS = [
  { name: "Low", value: "low" },
  { name: "Medium", value: "medium" },
  { name: "High", value: "high" },
  { name: "Critical", value: "critical" },
];

export class Casperry implements INodeType {
  description: INodeTypeDescription = {
    displayName: "Casperry",
    name: "casperry",
    icon: "file:casperry.svg",
    group: ["output"],
    version: 1,
    subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
    description: "Create and update work items in Casperry",
    defaults: { name: "Casperry" },
    usableAsTool: true,
    inputs: [NodeConnectionTypes.Main],
    outputs: [NodeConnectionTypes.Main],
    credentials: [{ name: "casperryApi", required: true }],
    properties: [
      {
        displayName: "Resource",
        name: "resource",
        type: "options",
        noDataExpression: true,
        options: [
          { name: "Event (Incident)", value: "event" },
          { name: "Project", value: "project" },
          { name: "Request", value: "request" },
          { name: "Task", value: "task" },
          { name: "Workspace", value: "workspace" },
        ],
        default: "task",
      },

      // ---- operations ----
      {
        displayName: "Operation",
        name: "operation",
        type: "options",
        noDataExpression: true,
        displayOptions: { show: { resource: ["task"] } },
        options: [
          {
            name: "Create",
            value: "create",
            description: "Create a task in a project",
            action: "Create a task",
          },
          {
            name: "Update",
            value: "update",
            description: "Update a task's status, assignee or due date",
            action: "Update a task",
          },
          {
            name: "Get Many",
            value: "getMany",
            description: "List tasks visible to the token owner",
            action: "Get many tasks",
          },
        ],
        default: "create",
      },
      {
        displayName: "Operation",
        name: "operation",
        type: "options",
        noDataExpression: true,
        displayOptions: { show: { resource: ["request"] } },
        options: [
          {
            name: "Create",
            value: "create",
            description: "Submit a request into a workspace",
            action: "Create a request",
          },
          {
            name: "Get Many",
            value: "getMany",
            description: "List requests visible to the token owner",
            action: "Get many requests",
          },
        ],
        default: "create",
      },
      {
        displayName: "Operation",
        name: "operation",
        type: "options",
        noDataExpression: true,
        displayOptions: { show: { resource: ["event"] } },
        options: [
          {
            name: "Create",
            value: "create",
            description: "Report an incident into a workspace",
            action: "Report an event",
          },
          {
            name: "Get Many",
            value: "getMany",
            description: "List events visible to the token owner",
            action: "Get many events",
          },
        ],
        default: "create",
      },
      {
        displayName: "Operation",
        name: "operation",
        type: "options",
        noDataExpression: true,
        displayOptions: { show: { resource: ["project", "workspace"] } },
        options: [
          {
            name: "Get Many",
            value: "getMany",
            description: "List entries visible to the token owner",
            action: "Get many",
          },
        ],
        default: "getMany",
      },

      // ---- task: create ----
      {
        displayName: "Project Name or ID",
        name: "projectId",
        type: "options",
        typeOptions: { loadOptionsMethod: "getProjects" },
        displayOptions: { show: { resource: ["task"], operation: ["create"] } },
        default: "",
        required: true,
        description:
          'The project to create the task in. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
      },
      {
        displayName: "Title",
        name: "title",
        type: "string",
        displayOptions: { show: { resource: ["task"], operation: ["create"] } },
        default: "",
        required: true,
      },
      {
        displayName: "Additional Fields",
        name: "additionalFields",
        type: "collection",
        placeholder: "Add Field",
        displayOptions: { show: { resource: ["task"], operation: ["create"] } },
        default: {},
        options: [
          {
            displayName: "Assignee ID",
            name: "assigneeId",
            type: "string",
            default: "",
            description:
              "User UUID to assign the task to. Defaults to the token owner when omitted.",
          },
          {
            displayName: "Description",
            name: "description",
            type: "string",
            typeOptions: { rows: 4 },
            default: "",
          },
          {
            displayName: "Due Date",
            name: "dueDate",
            type: "string",
            default: "",
            placeholder: "2026-12-31",
            description: "YYYY-MM-DD",
          },
          {
            displayName: "Priority",
            name: "priority",
            type: "options",
            options: PRIORITY_OPTIONS,
            default: "medium",
          },
          {
            displayName: "Status",
            name: "status",
            type: "options",
            options: TASK_STATUS_OPTIONS,
            default: "todo",
          },
          {
            displayName: "Type",
            name: "type",
            type: "options",
            options: [
              { name: "Task", value: "task" },
              { name: "Story", value: "story" },
              { name: "Epic", value: "epic" },
              { name: "Bug", value: "bug" },
            ],
            default: "task",
          },
        ],
      },

      // ---- task: update ----
      {
        displayName: "Task ID",
        name: "taskId",
        type: "string",
        displayOptions: { show: { resource: ["task"], operation: ["update"] } },
        default: "",
        required: true,
        description: 'UUID of the task (the ID field, not the WEB-12 key)',
      },
      {
        displayName: "Update Fields",
        name: "updateFields",
        type: "collection",
        placeholder: "Add Field",
        displayOptions: { show: { resource: ["task"], operation: ["update"] } },
        default: {},
        options: [
          {
            displayName: "Assignee ID",
            name: "assigneeId",
            type: "string",
            default: "",
            description: "User UUID. Send the word null to unassign.",
          },
          {
            displayName: "Description",
            name: "description",
            type: "string",
            typeOptions: { rows: 4 },
            default: "",
            description:
              "Plain-text description (max 4000 characters). Send the word null to clear.",
          },
          {
            displayName: "Due Date",
            name: "dueDate",
            type: "string",
            default: "",
            placeholder: "2026-12-31",
            description: "YYYY-MM-DD. Send the word null to clear.",
          },
          {
            displayName: "Status",
            name: "status",
            type: "options",
            options: TASK_STATUS_OPTIONS,
            default: "todo",
          },
        ],
      },

      // ---- request/event: create ----
      {
        displayName: "Workspace Name or ID",
        name: "workspaceId",
        type: "options",
        typeOptions: { loadOptionsMethod: "getWorkspaces" },
        displayOptions: {
          show: { resource: ["request", "event"], operation: ["create"] },
        },
        default: "",
        required: true,
        description:
          'The workspace to file into. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
      },
      {
        displayName: "Title",
        name: "title",
        type: "string",
        displayOptions: {
          show: { resource: ["request", "event"], operation: ["create"] },
        },
        default: "",
        required: true,
      },
      {
        displayName: "Additional Fields",
        name: "additionalFields",
        type: "collection",
        placeholder: "Add Field",
        displayOptions: {
          show: { resource: ["request"], operation: ["create"] },
        },
        default: {},
        options: [
          {
            displayName: "Business Value",
            name: "businessValue",
            type: "string",
            typeOptions: { rows: 2 },
            default: "",
          },
          {
            displayName: "Description",
            name: "description",
            type: "string",
            typeOptions: { rows: 4 },
            default: "",
          },
          {
            displayName: "Due Date",
            name: "dueDate",
            type: "string",
            default: "",
            placeholder: "2026-12-31",
            description: "YYYY-MM-DD",
          },
          {
            displayName: "Priority",
            name: "priority",
            type: "options",
            options: PRIORITY_OPTIONS,
            default: "medium",
          },
        ],
      },
      {
        displayName: "Additional Fields",
        name: "additionalFields",
        type: "collection",
        placeholder: "Add Field",
        displayOptions: { show: { resource: ["event"], operation: ["create"] } },
        default: {},
        options: [
          {
            displayName: "Description",
            name: "description",
            type: "string",
            typeOptions: { rows: 4 },
            default: "",
          },
          {
            displayName: "Priority",
            name: "priority",
            type: "options",
            options: PRIORITY_OPTIONS,
            default: "medium",
          },
          {
            displayName: "Severity",
            name: "severity",
            type: "options",
            options: PRIORITY_OPTIONS,
            default: "medium",
          },
          {
            displayName: "Type",
            name: "type",
            type: "options",
            options: [
              { name: "Incident", value: "incident" },
              { name: "Problem", value: "problem" },
              { name: "Change", value: "change" },
            ],
            default: "incident",
          },
        ],
      },

      // ---- getMany filters ----
      {
        displayName: "Filters",
        name: "filters",
        type: "collection",
        placeholder: "Add Filter",
        displayOptions: {
          show: { resource: ["task"], operation: ["getMany"] },
        },
        default: {},
        options: [
          {
            displayName: "Project Name or ID",
            name: "project",
            type: "options",
            typeOptions: { loadOptionsMethod: "getProjects" },
            default: "",
            description: 'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
          },
          {
            displayName: "Search",
            name: "search",
            type: "string",
            default: "",
          },
          {
            displayName: "Status",
            name: "status",
            type: "options",
            options: TASK_STATUS_OPTIONS,
            default: "todo",
          },
        ],
      },
      {
        displayName: "Filters",
        name: "filters",
        type: "collection",
        placeholder: "Add Filter",
        displayOptions: {
          show: { resource: ["request", "event"], operation: ["getMany"] },
        },
        default: {},
        options: [
          {
            displayName: "Search",
            name: "search",
            type: "string",
            default: "",
          },
          {
            displayName: "Status",
            name: "status",
            type: "string",
            default: "",
            description: "A status value of the resource, e.g. new",
          },
        ],
      },
      {
        displayName: "Page",
        name: "page",
        type: "number",
        typeOptions: { minValue: 1 },
        displayOptions: {
          show: { resource: ["task", "request", "event"], operation: ["getMany"] },
        },
        default: 1,
      },
    ],
  };

  methods = {
    loadOptions: {
      async getProjects(
        this: ILoadOptionsFunctions,
      ): Promise<INodePropertyOptions[]> {
        const res = await casperryApiRequest.call(this, "GET", "/projects");
        const rows = (res.data as IDataObject[] | undefined) ?? [];
        return rows
          .filter((p) => !p.archived)
          .map((p) => ({
            name: `${String(p.name)} (${String(p.key)})`,
            value: String(p.id),
          }));
      },
      async getWorkspaces(
        this: ILoadOptionsFunctions,
      ): Promise<INodePropertyOptions[]> {
        const res = await casperryApiRequest.call(this, "GET", "/workspaces");
        const rows = (res.data as IDataObject[] | undefined) ?? [];
        return rows.map((w) => ({
          name: String(w.name),
          value: String(w.id),
        }));
      },
    },
  };

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const items = this.getInputData();
    const returnData: INodeExecutionData[] = [];
    const resource = this.getNodeParameter("resource", 0) as string;
    const operation = this.getNodeParameter("operation", 0) as string;

    for (let i = 0; i < items.length; i++) {
      try {
        let responseData: IDataObject | IDataObject[];

        if (resource === "task" && operation === "create") {
          const body: IDataObject = {
            projectId: this.getNodeParameter("projectId", i),
            title: this.getNodeParameter("title", i),
          };
          Object.assign(
            body,
            cleanCollection(
              this.getNodeParameter("additionalFields", i) as IDataObject,
            ),
          );
          const res = await casperryApiRequest.call(this, "POST", "/tasks", body);
          responseData = res.data as IDataObject;
        } else if (resource === "task" && operation === "update") {
          const taskId = this.getNodeParameter("taskId", i) as string;
          const fields = this.getNodeParameter("updateFields", i) as IDataObject;
          const body: IDataObject = {};
          if (fields.status) body.status = fields.status;
          if (typeof fields.assigneeId === "string" && fields.assigneeId !== "") {
            body.assigneeId =
              fields.assigneeId === "null" ? null : fields.assigneeId;
          }
          if (typeof fields.dueDate === "string" && fields.dueDate !== "") {
            body.dueDate = fields.dueDate === "null" ? null : fields.dueDate;
          }
          if (typeof fields.description === "string" && fields.description !== "") {
            body.description =
              fields.description === "null" ? null : fields.description;
          }
          if (Object.keys(body).length === 0) {
            throw new NodeOperationError(
              this.getNode(),
              "Add at least one update field (status, assignee ID, due date or description).",
              { itemIndex: i },
            );
          }
          const res = await casperryApiRequest.call(
            this,
            "PATCH",
            `/tasks/${taskId}`,
            body,
          );
          responseData = res.data as IDataObject;
        } else if (resource === "request" && operation === "create") {
          const body: IDataObject = {
            workspaceId: this.getNodeParameter("workspaceId", i),
            title: this.getNodeParameter("title", i),
          };
          Object.assign(
            body,
            cleanCollection(
              this.getNodeParameter("additionalFields", i) as IDataObject,
            ),
          );
          const res = await casperryApiRequest.call(
            this,
            "POST",
            "/requests",
            body,
          );
          responseData = res.data as IDataObject;
        } else if (resource === "event" && operation === "create") {
          const body: IDataObject = {
            workspaceId: this.getNodeParameter("workspaceId", i),
            title: this.getNodeParameter("title", i),
          };
          Object.assign(
            body,
            cleanCollection(
              this.getNodeParameter("additionalFields", i) as IDataObject,
            ),
          );
          const res = await casperryApiRequest.call(this, "POST", "/events", body);
          responseData = res.data as IDataObject;
        } else if (operation === "getMany") {
          const endpoint =
            resource === "task"
              ? "/tasks"
              : resource === "request"
                ? "/requests"
                : resource === "event"
                  ? "/events"
                  : resource === "project"
                    ? "/projects"
                    : "/workspaces";
          const qs: IDataObject = {};
          if (["task", "request", "event"].includes(resource)) {
            qs.page = this.getNodeParameter("page", i, 1);
            Object.assign(
              qs,
              cleanCollection(
                this.getNodeParameter("filters", i, {}) as IDataObject,
              ),
            );
          }
          const res = await casperryApiRequest.call(
            this,
            "GET",
            endpoint,
            undefined,
            qs,
          );
          responseData = (res.data as IDataObject[] | undefined) ?? [];
        } else {
          throw new NodeOperationError(
            this.getNode(),
            `Unsupported operation: ${resource}.${operation}`,
            { itemIndex: i },
          );
        }

        const executionData = this.helpers.constructExecutionMetaData(
          this.helpers.returnJsonArray(responseData),
          { itemData: { item: i } },
        );
        returnData.push(...executionData);
      } catch (error) {
        if (this.continueOnFail()) {
          returnData.push({
            json: { error: error instanceof Error ? error.message : String(error) },
            pairedItem: { item: i },
          });
          continue;
        }
        // NodeApiError from the HTTP helper passes through untouched;
        // anything else gets wrapped so n8n can render it properly.
        throw error instanceof NodeApiError
          ? error
          : new NodeOperationError(this.getNode(), error as Error, {
              itemIndex: i,
            });
      }
    }

    return [returnData];
  }
}

/** Drops empty-string values a collection UI leaves behind. */
function cleanCollection(fields: IDataObject): IDataObject {
  const out: IDataObject = {};
  for (const [key, value] of Object.entries(fields)) {
    if (value === "" || value === undefined || value === null) continue;
    out[key] = value;
  }
  return out;
}
