import { browser } from '$app/environment';
import { fetchApp } from '$lib/services/fly-api';

export type AppStatus = 'running' | 'stopped' | 'pending';

export interface FlyApp {
	id: string;
	name: string;
	status: AppStatus;
	healthyCount?: number;
	position: { x: number; y: number };
}

export interface Workspace {
	id: string;
	name: string;
	apiToken?: string;
	apps: FlyApp[];
	createdAt: number;
}

const STORAGE_KEY = 'fly-dash-workspaces';

function loadWorkspacesFromStorage(): Workspace[] {
	if (!browser) return [];
	try {
		const stored = localStorage.getItem(STORAGE_KEY);
		return stored ? JSON.parse(stored) : [];
	} catch (e) {
		console.error('Failed to load workspaces:', e);
		return [];
	}
}

function saveWorkspacesToStorage(workspaces: Workspace[]) {
	if (!browser) return;
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(workspaces));
	} catch (e) {
		console.error('Failed to save workspaces:', e);
	}
}

class WorkspaceStore {
	workspaces = $state<Workspace[]>(loadWorkspacesFromStorage());
	activeWorkspaceId = $state<string | null>(
		loadWorkspacesFromStorage()[0]?.id || null
	);

	get activeWorkspace(): Workspace | null {
		return this.workspaces.find((w) => w.id === this.activeWorkspaceId) || null;
	}

	addWorkspace(workspace: Omit<Workspace, 'id' | 'createdAt'>) {
		const newWorkspace: Workspace = {
			...workspace,
			id: crypto.randomUUID(),
			createdAt: Date.now()
		};
		this.workspaces.push(newWorkspace);
		this.activeWorkspaceId = newWorkspace.id;
		saveWorkspacesToStorage(this.workspaces);
		return newWorkspace;
	}

	updateWorkspace(id: string, updates: Partial<Workspace>) {
		const index = this.workspaces.findIndex((w) => w.id === id);
		if (index !== -1) {
			this.workspaces[index] = { ...this.workspaces[index], ...updates };
			saveWorkspacesToStorage(this.workspaces);
		}
	}

	deleteWorkspace(id: string) {
		this.workspaces = this.workspaces.filter((w) => w.id !== id);
		if (this.activeWorkspaceId === id) {
			this.activeWorkspaceId = this.workspaces[0]?.id || null;
		}
		saveWorkspacesToStorage(this.workspaces);
	}

	setActiveWorkspace(id: string) {
		this.activeWorkspaceId = id;
	}

	refreshingAppIds = $state<Record<string, string[]>>({});

	updateAppPositions(workspaceId: string, apps: FlyApp[]) {
		const index = this.workspaces.findIndex((w) => w.id === workspaceId);
		if (index !== -1) {
			this.workspaces = this.workspaces.map((w, i) =>
				i === index ? { ...w, apps } : w
			);
			saveWorkspacesToStorage(this.workspaces);
		}
	}

	setAppState(workspaceId: string, appId: string, updates: Partial<Pick<FlyApp, 'status' | 'healthyCount'>>) {
		const index = this.workspaces.findIndex((w) => w.id === workspaceId);
		if (index === -1) return;
		const workspace = this.workspaces[index];
		const apps = workspace.apps.map((app) =>
			app.id === appId ? { ...app, ...updates } : app
		);
		this.workspaces = this.workspaces.map((w, i) =>
			i === index ? { ...w, apps } : w
		);
		saveWorkspacesToStorage(this.workspaces);
	}

	removeApp(workspaceId: string, appId: string) {
		const index = this.workspaces.findIndex((w) => w.id === workspaceId);
		if (index === -1) return;
		const workspace = this.workspaces[index];
		const apps = workspace.apps.filter((app) => app.id !== appId);
		this.workspaces = this.workspaces.map((w, i) =>
			i === index ? { ...w, apps } : w
		);
		saveWorkspacesToStorage(this.workspaces);
	}

	async refreshSingleAppState(workspaceId: string, appId: string): Promise<void> {
		const workspace = this.workspaces.find((w) => w.id === workspaceId);
		if (!workspace) return;
		const app = workspace.apps.find((a) => a.id === appId);
		if (!app) return;
		const apiToken = workspace.apiToken?.trim();
		if (!apiToken) {
			throw new Error('Workspace has no API token. Configure the workspace first.');
		}
		const current = this.refreshingAppIds[workspaceId] ?? [];
		this.refreshingAppIds = {
			...this.refreshingAppIds,
			[workspaceId]: [...current, appId]
		};
		try {
			const state = await fetchApp(apiToken, app.name);
			this.setAppState(workspaceId, app.id, {
				status: state?.status ?? app.status,
				healthyCount: state?.healthyCount ?? app.healthyCount
			});
		} finally {
			const after = this.refreshingAppIds[workspaceId] ?? [];
			this.refreshingAppIds = {
				...this.refreshingAppIds,
				[workspaceId]: after.filter((id) => id !== appId)
			};
		}
	}

	async refreshAppStates(workspaceId: string): Promise<void> {
		const workspace = this.workspaces.find((w) => w.id === workspaceId);
		if (!workspace) return;
		const apiToken = workspace.apiToken?.trim();
		if (!apiToken) {
			throw new Error('Workspace has no API token. Configure the workspace first.');
		}
		const appIds = workspace.apps.map((a) => a.id);
		this.refreshingAppIds = { ...this.refreshingAppIds, [workspaceId]: appIds };

		const removeRefreshing = (appId: string) => {
			const current = this.refreshingAppIds[workspaceId] ?? [];
			this.refreshingAppIds = {
				...this.refreshingAppIds,
				[workspaceId]: current.filter((id) => id !== appId)
			};
		};

		await Promise.all(
			workspace.apps.map(async (app) => {
				try {
					const state = await fetchApp(apiToken, app.name);
					this.setAppState(workspaceId, app.id, {
						status: state?.status ?? app.status,
						healthyCount: state?.healthyCount ?? app.healthyCount
					});
				} finally {
					removeRefreshing(app.id);
				}
			})
		);
	}
}

export const workspaceStore = new WorkspaceStore();
