# n8n-nodes-casperry

n8n community nodes for [Casperry](https://casperry.com) — project
management for small B2B teams. Two nodes:

- **Casperry** (action): create tasks, requests and incidents; update
  task status/assignee/due date; list projects, workspaces, tasks,
  requests and events.
- **Casperry Trigger**: starts a workflow when something happens in
  Casperry (task created / status changed / assigned, request and
  event lifecycle, project updates). The node registers a company
  webhook automatically and verifies every delivery's
  `X-Casperry-Signature` HMAC before your workflow runs.

## Installation

In n8n: **Settings → Community nodes → Install** and enter
`n8n-nodes-casperry`. (Self-hosted: `npm install n8n-nodes-casperry`
in your custom nodes directory also works.)

## Credentials

1. In Casperry, go to **Settings → Integrations** and create a
   personal API token (`cspr_…`).
2. In n8n, create **Casperry API** credentials: your instance base URL
   (e.g. `https://casperry.com`) and the token.

The token acts with your own permissions. The **trigger node needs an
owner or admin token** — registering webhooks is an admin action in
Casperry. Action-node operations work for any non-guest member.

## Trigger payloads

Deliveries carry a JSON body:

```json
{
  "event": "task_status_changed",
  "title": "Alice moved WEB-5 to Done",
  "body": "Ship the thing",
  "url": "https://casperry.com/tasks?selected=…",
  "timestamp": "2026-12-09T20:00:00.000Z",
  "data": {
    "taskId": "…",
    "key": "WEB-5",
    "projectKey": "WEB",
    "from": "in_progress",
    "to": "done",
    "assigneeId": "…",
    "actorName": "Alice Rivera"
  }
}
```

`data` fields vary per event kind; `event` is always one of the kinds
shown in the trigger's Events dropdown. Deliveries whose HMAC
signature does not verify are rejected with 401 and never reach your
workflow.

## Example workflows

Ready-to-import JSON lives in [`examples/`](./examples):

- [`weekly-digest.json`](./examples/weekly-digest.json) — every Friday
  at 16:00, fetch done + in-progress tasks, group them by project into
  an HTML digest, and email it to the team. Import it via
  **Workflows → Import from file**, then pick your Casperry API
  credential on the two Casperry nodes and set real addresses on the
  Send Email node.

## Limits

API reads are limited to 120/min and writes to 30/min per token.
A company can hold at most 10 webhooks (each active trigger node
uses one).

## Development

```bash
npm install        # .npmrc disables install scripts (types-only deps)
npm run build      # tsc + icon copy into dist/
```

The package is maintained in the Casperry monorepo under
`integrations/n8n-nodes-casperry`.

## License

MIT
