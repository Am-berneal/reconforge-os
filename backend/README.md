# ReconForge OS — Safe Mode backend

The scope-locked gate prototype (`internal/scope`, `internal/gate`,
`internal/audit`) plus two ways to run it:

- `cmd/demo` — the original CLI demo: proves allow/deny/fail-closed/resolved-IP
  behavior in one `go run`, no network needed.
- `cmd/server` — an HTTP API over the same code, for the React UI
  (`../src`) to call instead of rendering static mock data.

## Run the API

```bash
cd backend
go run ./cmd/server
```

Listens on `:8787` by default (set `PORT` to change it). The React dev
server (`npm run dev`, port 5173) talks to it automatically — the Scope
Lock and Audit Log pages detect whether it's running and show a small
"LIVE" / "offline" badge either way. If it's not running, those pages
fall back to local-only behavior (the original mock data and in-memory
edits), so the frontend never breaks because the backend isn't up.

## Endpoints

| Method | Path                | Body                              | What it does |
|--------|---------------------|------------------------------------|--------------|
| GET    | `/api/health`        | —                                   | `{"ok": true}` |
| GET    | `/api/scope`         | —                                   | current `scope.yaml`, parsed |
| POST   | `/api/scope/rules`   | `{"list":"in"\|"out","value":"..."}` | add a rule, persists to `scope.yaml` |
| DELETE | `/api/scope/rules`   | `{"list":"in"\|"out","value":"..."}` | remove a rule, persists to `scope.yaml` |
| POST   | `/api/scope/check`   | `{"target":"..."}`                  | runs the real gate evaluation, writes an audit entry |
| GET    | `/api/audit?limit=50`| —                                   | most recent audit entries, newest first |

Every write to `scope.yaml` rewrites the whole file through the same
minimal hand-rolled format `internal/scope.Load` parses (no external
YAML dependency — see that package's doc comment for why). Every
`/api/scope/check` call and every dial the `Gate` type makes gets one
line in `audit.jsonl` — the Audit Log page in the UI is reading that
same file over HTTP, not a copy of it.

## Run the CLI demo

```bash
cd backend
go run ./cmd/demo
```

## Tests

```bash
cd backend
go test ./...
```
