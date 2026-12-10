import type {
  IAuthenticateGeneric,
  ICredentialTestRequest,
  ICredentialType,
  Icon,
  INodeProperties,
} from "n8n-workflow";

export class CasperryApi implements ICredentialType {
  name = "casperryApi";

  displayName = "Casperry API";

  icon: Icon = "file:casperry.svg";

  documentationUrl = "https://github.com/casperry/n8n-nodes-casperry#readme";

  properties: INodeProperties[] = [
    {
      displayName: "Base URL",
      name: "baseUrl",
      type: "string",
      default: "https://casperry.com",
      placeholder: "https://casperry.example.com",
      description:
        "Your Casperry instance, without a trailing slash or /api path",
      required: true,
    },
    {
      displayName: "API Token",
      name: "apiToken",
      type: "string",
      typeOptions: { password: true },
      default: "",
      description:
        "Personal API token from Settings → Integrations (starts with cspr_). The token acts with your own permissions.",
      required: true,
    },
  ];

  authenticate: IAuthenticateGeneric = {
    type: "generic",
    properties: {
      headers: {
        Authorization: "=Bearer {{$credentials.apiToken}}",
      },
    },
  };

  test: ICredentialTestRequest = {
    request: {
      baseURL: "={{$credentials.baseUrl}}",
      url: "/api/v1/projects",
    },
  };
}
