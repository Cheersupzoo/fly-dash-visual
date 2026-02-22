# Fly.io Dashboard

A clean, visual dashboard for managing and monitoring your Fly.io applications using xyflow infinite canvas.

## Features

- **Multiple Workspaces**: Create and manage multiple workspaces for different environments (production, staging, etc.)
- **Visual Canvas**: Display your Fly.io apps on an interactive, infinite canvas powered by xyflow
- **App Status Monitoring**: See real-time status of your apps (running, stopped, pending) with health counts
- **Persistent Storage**: All workspace configurations are saved in localStorage
- **Easy Configuration**: Simple modal-based workflow for setting up workspaces and selecting apps

## Tech Stack

- **SvelteKit** with Svelte 5
- **@xyflow/svelte** for the interactive canvas
- **TailwindCSS** for styling
- **TypeScript** for type safety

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

## Fly.io API

The dashboard uses the real Fly.io GraphQL API. Apps are fetched via a SvelteKit server proxy (`/api/fly-graphql`) to avoid CORS. Configure your Fly.io API token in the workspace settings to list and add apps.

## Project Structure

```
src/
├── lib/
│   ├── components/
│   │   ├── AppNode.svelte       # Custom node component for apps
│   │   ├── BlankState.svelte    # Initial empty state
│   │   ├── Canvas.svelte        # xyflow canvas wrapper
│   │   ├── ConfigModal.svelte   # Workspace configuration modal
│   │   └── Sidebar.svelte       # Workspace tabs sidebar
│   ├── services/
│   │   ├── fly-api.ts          # Fly.io apps client (calls /api/fly-graphql)
│   │   └── fly-graphql.server.ts # Server-only GraphQL client for Fly API
│   └── stores/
│       └── workspace.svelte.ts  # Workspace state management
└── routes/
    ├── api/
    │   └── fly-graphql/
    │       └── +server.ts      # Proxy for Fly.io GraphQL (avoids CORS)
    ├── +layout.svelte
    └── +page.svelte            # Main dashboard page
```

## License

MIT