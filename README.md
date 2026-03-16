# Fly.io Dashboard

A clean, visual dashboard for managing and monitoring your Fly.io applications using xyflow infinite canvas.

## Features

- **Multiple Workspaces**: Create and manage multiple workspaces for different environments (production, staging, etc.)
- **Visual Canvas**: Display your Fly.io apps on an interactive, infinite canvas powered by xyflow
- **App Status Monitoring**: See real-time status of your apps (running, stopped, pending) with health and machine counts
- **Machine Management**: List machines per app and start stopped machines (warm up) directly from the canvas
- **Persistent Storage**: All workspace configurations are saved in localStorage
- **Easy Configuration**: Simple modal-based workflow for setting up workspaces and selecting apps
- **Connections Between Apps**: Draw connections between apps with configurable colors and edge types for visualizing relationships
- **Context Menus**: Right-click on nodes and edges for quick actions like refresh, add connection, warm up, remove, and style changes
- **Workspace Export/Import**: Export and import workspace JSON via clipboard for sharing or backup
- **URL Sync**: Deep link to a workspace via `?workspace=<name>` query parameter

## Tech Stack

- **SvelteKit** with Svelte 5
- **@xyflow/svelte** for the interactive canvas
- **TailwindCSS** for styling
- **TypeScript** for type safety
- **@lucide/svelte** for icons
- **@sveltejs/adapter-cloudflare** for Cloudflare deployment

## Getting Started

### Install Dependencies

```bash
pnpm install
```

### Development

```bash
pnpm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Build for Production

```bash
pnpm run build
```

## Usage

### First Time Setup

1. When you first open the app, you'll see a blank state
2. Click "Create Workspace" to get started
3. Enter a workspace name (e.g., "Production")
4. Enter your Fly.io API token
5. Select which apps you want to display on the canvas
6. Click "Save" to create your workspace

### Managing Workspaces

- **Switch Workspaces**: Click on workspace tabs in the left sidebar
- **Add Workspace**: Click the `+` button at the bottom of the sidebar
- **Configure Workspace**: Hover over a workspace tab and click the gear icon
- **Canvas Interaction**: Drag nodes around the canvas to organize your apps

### App Nodes

Each app node displays:
- App name
- Current status with color-coded indicator
  - 🟢 Green = Running
  - 🔴 Red = Stopped
  - 🟡 Yellow = Pending
- Number of healthy instances
- Total machine count and active machine count

### Connections & Canvas

- **Create Connections**: Use the node context menu to add connections between apps
- **Customize Connections**: Choose from multiple colors (grey, blue, green, red, purple) and edge types (bezier, straight, step, smoothstep)
- **Edit via Context Menus**:
  - **Node context menu**: Refresh app, add connection, warm up machines, remove node
  - **Edge context menu**: Change color, change edge type, remove connection
- **Canvas Interaction**: Pan, zoom, and drag nodes to arrange your architecture visually

### Warm Up Machines

- From a node’s context menu, trigger a warm up to start stopped machines for that app
- Bulk warm up options are available from the canvas controls for an entire workspace

### Workspace Export/Import

- **Export**: Copy the current workspace configuration as JSON to your clipboard
- **Import**: Paste a previously exported JSON to recreate a workspace (apps, positions, connections)

### URL Sync

- The active workspace is reflected in the URL as `?workspace=<name>`
- Share a direct link to open the dashboard with a specific workspace selected

## Fly.io API

The dashboard uses the real Fly.io APIs via SvelteKit server proxies to avoid CORS. Configure your Fly.io API token in the workspace settings; it is used only in your browser and stored in localStorage as part of the workspace.

- **GraphQL Apps API**: `/api/fly-graphql`
  - Proxies requests to `https://api.fly.io/graphql`
  - Used for listing apps and fetching app status/health
- **Machines API**: `/api/fly-machines`
  - Proxies requests to `https://api.machines.dev`
  - Supports actions for listing machines and starting machines (used by warm up workflows)

## Project Structure

```
src/
├── lib/
│   ├── components/
│   │   ├── AppNode.svelte       # Custom node component for apps
│   │   ├── BlankState.svelte    # Initial empty state
│   │   ├── Canvas.svelte        # xyflow canvas wrapper
│   │   ├── ConfigModal.svelte   # Workspace configuration modal
│   │   ├── Sidebar.svelte       # Workspace tabs sidebar
│   │   ├── NodeContextMenu.svelte  # Context menu for nodes (apps)
│   │   ├── EdgeContextMenu.svelte  # Context menu for connections
│   │   └── ConnectionOverlay.svelte # Custom overlay for connection rendering
│   ├── services/
│   │   ├── fly-api.ts              # Fly.io apps client (calls /api/fly-graphql)
│   │   └── fly-graphql.server.ts   # Server-only GraphQL client for Fly API
│   ├── stores/
│   │   └── workspace.svelte.ts     # Workspace state management (workspaces, apps, connections, machines)
│   └── utils/
│       ├── clipboard.ts            # Clipboard utilities for export/import
│       └── workspace-export.ts     # Workspace export helpers
└── routes/
    ├── api/
    │   ├── fly-graphql/
    │   │   └── +server.ts          # Proxy for Fly.io GraphQL (avoids CORS)
    │   └── fly-machines/
    │       └── +server.ts          # Proxy for Fly Machines API (list/start)
    ├── +layout.svelte
    └── +page.svelte                # Main dashboard page (canvas + sidebar)
```

## License

MIT