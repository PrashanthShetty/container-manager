# Dock — Container Dashboard for macOS

A web dashboard for Apple's native [`container`](https://github.com/apple/container) CLI
(macOS 15+, Apple Silicon). Start/stop containers, install images, browse what's
installed, and search or discover popular images on Docker Hub — all from a
Material Design UI, backed by a Go API that shells out to the `container` CLI.

```
container-dashboard/
├── backend/     Go API — wraps every `container` CLI command
└── frontend/    React + TypeScript + MUI dashboard
```

## Prerequisites

1. **macOS 15+ on Apple Silicon** (M1/M2/M3/M4). The `container` CLI does not run on Intel Macs.
2. **Apple's `container` CLI installed and on your PATH.**
   ```bash
   brew install --cask container
   # or download the signed .pkg from https://github.com/apple/container/releases
   container system start   # starts the background runtime (container-apiserver)
   ```
   Verify it works: `container list --all`
3. **Go 1.22+** — https://go.dev/dl/
4. **Node.js 18+** and npm — https://nodejs.org

## Running it

### 1. Start the backend

```bash
cd backend
go run .
# → container-dashboard backend listening on http://localhost:8080
```

Set `PORT` to change the port (`PORT=9090 go run .`).

The backend calls the `container` binary directly via `os/exec`, so no Docker
Desktop, no daemon of its own, and no external Go dependencies are required —
it's pure standard library.

### 2. Start the frontend

```bash
cd frontend
npm install
npm run dev
# → http://localhost:5173
```

By default the frontend talks to `http://localhost:8080`. To point it at a
different backend URL, create `frontend/.env.local`:

```
VITE_API_URL=http://localhost:9090
```

### 3. Open the dashboard

Visit `http://localhost:5173`. The top bar shows whether the `container`
runtime is reachable, with a **Start service** / **Stop service** button
right next to the status chip — no need to switch to a terminal. The same
control appears as a banner at the top of the Overview page. Runtime status
is polled every 15 seconds.

## Features

| Page | What it does |
|---|---|
| **Overview** | Live counts of total/running/stopped containers and installed images, plus a recent-containers list. Shows a banner with a **Start service** button whenever the `container` runtime is offline, and a **Stop service** button whenever it's running. |
| **Containers** | Lists every container (`container list --all`). Start, stop, view logs, or remove any of them, and run a brand-new container from an image with custom name/ports/CPU/memory. |
| **Images** | Lists every locally installed image (`container image list`). Install (pull) new images by reference, or remove ones you no longer need. |
| **Discover** | "Top containers" shows popular official images (nginx, redis, postgres, etc.) ranked by live Docker Hub pull counts. "Search repo" queries Docker Hub directly. Either tab lets you install an image in one click. |

## Backend API reference

All responses are JSON. Errors come back as `{"error": "..."}` with a
non-2xx status.

| Method & path | Description |
|---|---|
| `GET /api/health` | Backend liveness check. |
| `GET /api/system/status` | Runs `container system status`. |
| `POST /api/system/start` | Runs `container system start`. |
| `POST /api/system/stop` | Runs `container system stop`. Stops the whole runtime, so every running container stops with it. |
| `GET /api/containers?all=true` | Runs `container list [--all]`. |
| `POST /api/containers/run` | Runs `container run` — body: `{image, name?, ports?, env?, volumes?, cpus?, memory?, command?}`. |
| `POST /api/containers/{id}/start` | `container start {id}` |
| `POST /api/containers/{id}/stop` | `container stop {id}` |
| `POST /api/containers/{id}/kill` | `container kill {id}` |
| `DELETE /api/containers/{id}?force=true` | `container delete {id}` |
| `GET /api/containers/{id}/logs?tail=200` | `container logs {id}` |
| `GET /api/containers/{id}/inspect` | `container inspect {id}` (raw JSON passthrough) |
| `GET /api/images` | `container image list` |
| `POST /api/images/pull` | `container image pull {reference}` — body: `{reference}`. This is the "install a package/image" action. |
| `DELETE /api/images/{reference}` | `container image delete {reference}` |
| `GET /api/search?q=nginx&limit=25` | Searches Docker Hub's public repository search API. |
| `GET /api/top?limit=10` | Live pull/star counts for a curated set of popular images, sorted by popularity. |

## Notes & next steps

- The backend is stateless and has no auth — it's meant to run locally next
  to the `container` runtime it controls. Add an auth middleware in
  `backend/internal/api/router.go` before exposing it beyond localhost.
- Long-running actions (image pulls, `container run`) are synchronous HTTP
  calls today; for very large images you may want to switch these to
  Server-Sent Events or WebSockets so the UI can stream progress instead of
  waiting on one request.
- `ListContainers`/`ListImages` in `backend/internal/cli/container.go` try
  `--format json` first and fall back to parsing the table output, so the
  dashboard should keep working across `container` CLI versions that don't
  yet support JSON output for every subcommand.
