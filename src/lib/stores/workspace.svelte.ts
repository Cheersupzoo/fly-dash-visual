import { browser } from '$app/environment';
import { fetchApp } from '$lib/services/fly-api';
import { fetchMachines, startMachineViaProxy } from '$lib/services/fly-machines';
import type { FlyMachine } from '$lib/services/fly-machines.server';

export type AppStatus = 'running' | 'stopped' | 'pending';

export interface FlyApp {
	id: string;
	name: string;
	status: AppStatus;
	healthyCount?: number;
	machineTotalCount?: number;
	machineActiveCount?: number;
	position: { x: number; y: number };
}

export type ConnectionColor = 'grey' | 'blue' | 'green' | 'red' | 'purple';

export const CONNECTION_COLORS: ConnectionColor[] = ['grey', 'blue', 'green', 'red', 'purple'];

export const CONNECTION_COLOR_HEX: Record<ConnectionColor, string> = {
	grey: '#6b7280',
	blue: '#3b82f6',
	green: '#22c55e',
	red: '#ef4444',
	purple: '#a855f7'
};

export interface Connection {
	id: string;
	sourceId: string;
	targetId: string;
	color: ConnectionColor;
	edgeType?: ConnectionEdgeType;
}

export type ConnectionEdgeType = 'bezier' | 'straight' | 'step' | 'smoothstep';

export const CONNECTION_EDGE_TYPES: ConnectionEdgeType[] = ['bezier', 'straight', 'step', 'smoothstep'];

export interface Workspace {
	id: string;
	name: string;
	apiToken?: string;
	apps: FlyApp[];
	connections: Connection[];
	createdAt: number;
}

const STORAGE_KEY = 'fly-dash-workspaces';

function loadWorkspacesFromStorage(): Workspace[] {
	if (!browser) return [];
	try {
		const stored = localStorage.getItem(STORAGE_KEY);
		const parsed: Workspace[] = stored ? JSON.parse(stored) : [];
		return parsed.map((w) => ({
			...w,
			connections: (w.connections ?? []).map((c) => ({
				...c,
				edgeType: c.edgeType ?? 'bezier'
			}))
		}));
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

	machinesByWorkspaceId = $state<Record<string, Record<string, FlyMachine[]>>>({});

	get activeWorkspace(): Workspace | null {
		return this.workspaces.find((w) => w.id === this.activeWorkspaceId) || null;
	}

	getWorkspaceById(id: string): Workspace | undefined {
		return this.workspaces.find((w) => w.id === id);
	}

	addWorkspace(workspace: Omit<Workspace, 'id' | 'createdAt'>) {
		const newWorkspace: Workspace = {
			...workspace,
			connections: workspace.connections ?? [],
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

	importWorkspace(workspace: Workspace): Workspace {
		const newWorkspace: Workspace = {
			...workspace,
			id: crypto.randomUUID(),
			connections: (workspace.connections ?? []).map((c) => ({
				...c,
				edgeType: c.edgeType ?? 'bezier'
			})),
			createdAt: Date.now()
		};

		this.workspaces.push(newWorkspace);
		this.activeWorkspaceId = newWorkspace.id;
		saveWorkspacesToStorage(this.workspaces);

		return newWorkspace;
	}

	setActiveWorkspace(id: string) {
		this.activeWorkspaceId = id;
	}

	refreshingAppIds = $state<Record<string, string[]>>({});
	refreshingMachinesByWorkspaceId = $state<Record<string, boolean>>({});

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

	private setAppMachines(
		workspaceId: string,
		appId: string,
		machines: FlyMachine[]
	) {
		const workspaceIndex = this.workspaces.findIndex((w) => w.id === workspaceId);
		if (workspaceIndex === -1) return;

		const workspace = this.workspaces[workspaceIndex];
		const apps = workspace.apps.map((app) => {
			if (app.id !== appId) return app;
			const total = machines.length;
			const active = machines.filter((m) => m.state === 'started').length;
			return {
				...app,
				machineTotalCount: total,
				machineActiveCount: active
			};
		});

		this.workspaces = this.workspaces.map((w, i) =>
			i === workspaceIndex ? { ...w, apps } : w
		);
		saveWorkspacesToStorage(this.workspaces);

		const workspaceMachines = this.machinesByWorkspaceId[workspaceId] ?? {};
		this.machinesByWorkspaceId = {
			...this.machinesByWorkspaceId,
			[workspaceId]: {
				...workspaceMachines,
				[appId]: machines
			}
		};
	}

	removeApp(workspaceId: string, appId: string) {
		const index = this.workspaces.findIndex((w) => w.id === workspaceId);
		if (index === -1) return;
		const workspace = this.workspaces[index];
		const apps = workspace.apps.filter((app) => app.id !== appId);
		const connections = workspace.connections.filter(
			(c) => c.sourceId !== appId && c.targetId !== appId
		);
		this.workspaces = this.workspaces.map((w, i) =>
			i === index ? { ...w, apps, connections } : w
		);
		saveWorkspacesToStorage(this.workspaces);
	}

	async refreshMachinesForWorkspace(workspaceId: string): Promise<void> {
		const workspace = this.workspaces.find((w) => w.id === workspaceId);
		if (!workspace) return;
		const apiToken = workspace.apiToken?.trim();
		if (!apiToken) {
			throw new Error('Workspace has no API token. Configure the workspace first.');
		}

		if (!workspace.apps.length) return;

		this.refreshingMachinesByWorkspaceId = {
			...this.refreshingMachinesByWorkspaceId,
			[workspaceId]: true
		};

		try {
			await Promise.all(
				workspace.apps.map(async (app) => {
					const machines = await fetchMachines(apiToken, app.id);
					this.setAppMachines(workspaceId, app.id, machines);
				})
			);
		} finally {
			this.refreshingMachinesByWorkspaceId = {
				...this.refreshingMachinesByWorkspaceId,
				[workspaceId]: false
			};
		}
	}

	async warmUpApps(
		workspaceId: string,
		appIdsToWarm?: string[]
	): Promise<
		{ appId: string; machineId: string; previousState: string; migrated: boolean; newHost: string }[]
	> {
		const workspace = this.workspaces.find((w) => w.id === workspaceId);
		if (!workspace) return [];
		const apiToken = workspace.apiToken?.trim();
		if (!apiToken) {
			throw new Error('Workspace has no API token. Configure the workspace first.');
		}

		// Ensure we have fresh machine data
		await this.refreshMachinesForWorkspace(workspaceId);

		const workspaceMachines = this.machinesByWorkspaceId[workspaceId] ?? {};
		const targets: { appId: string; machineId: string }[] = [];

		for (const app of workspace.apps) {
			if (appIdsToWarm && !appIdsToWarm.includes(app.id)) continue;
			const machines = workspaceMachines[app.id] ?? [];
			if (!machines.length) continue;

			const hasStarted = machines.some((m) => m.state === 'started');
			if (hasStarted) continue;

			const candidate = machines.find((m) => m.state !== 'started');
			if (!candidate) continue;

			targets.push({ appId: app.id, machineId: candidate.id });
		}

		if (!targets.length) {
			return [];
		}

		const results: {
			appId: string;
			machineId: string;
			previousState: string;
			migrated: boolean;
			newHost: string;
		}[] = [];

		for (const target of targets) {
			const res = await startMachineViaProxy(apiToken, target.appId, target.machineId);
			results.push({
				appId: target.appId,
				machineId: target.machineId,
				previousState: res.previous_state,
				migrated: res.migrated,
				newHost: res.new_host
			});
		}

		// Refresh app states and machines for affected apps
		await this.refreshAppStates(workspaceId);
		await this.refreshMachinesForWorkspace(workspaceId);

		return results;
	}

	async warmUpSingleAppForce(
		workspaceId: string,
		appId: string
	): Promise<{ appId: string; machineId: string; previousState: string; migrated: boolean; newHost: string } | null> {
		const workspace = this.workspaces.find((w) => w.id === workspaceId);
		if (!workspace) return null;
		const apiToken = workspace.apiToken?.trim();
		if (!apiToken) {
			throw new Error('Workspace has no API token. Configure the workspace first.');
		}

		const workspaceMachines = this.machinesByWorkspaceId[workspaceId] ?? {};
		const machines = workspaceMachines[appId] ?? [];
		if (!machines.length) {
			return null;
		}

		const candidate = machines[0];
		const res = await startMachineViaProxy(apiToken, appId, candidate.id);

		await this.refreshAppStates(workspaceId);
		await this.refreshMachinesForWorkspace(workspaceId);

		return {
			appId,
			machineId: candidate.id,
			previousState: res.previous_state,
			migrated: res.migrated,
			newHost: res.new_host
		};
	}

	addConnection(
		workspaceId: string,
		sourceId: string,
		targetId: string,
		color: ConnectionColor = 'grey',
		edgeType: ConnectionEdgeType = 'bezier'
	) {
		const index = this.workspaces.findIndex((w) => w.id === workspaceId);
		if (index === -1) return;
		const workspace = this.workspaces[index];
		if (sourceId === targetId) return;
		const exists = workspace.connections.some(
			(c) =>
				(c.sourceId === sourceId && c.targetId === targetId) ||
				(c.sourceId === targetId && c.targetId === sourceId)
		);
		if (exists) return;
		const connection: Connection = {
			id: crypto.randomUUID(),
			sourceId,
			targetId,
			color,
			edgeType
		};
		const connections = [...workspace.connections, connection];
		this.workspaces = this.workspaces.map((w, i) =>
			i === index ? { ...w, connections } : w
		);
		saveWorkspacesToStorage(this.workspaces);
	}

	removeConnection(workspaceId: string, connectionId: string) {
		const index = this.workspaces.findIndex((w) => w.id === workspaceId);
		if (index === -1) return;
		const workspace = this.workspaces[index];
		const connections = workspace.connections.filter((c) => c.id !== connectionId);
		this.workspaces = this.workspaces.map((w, i) =>
			i === index ? { ...w, connections } : w
		);
		saveWorkspacesToStorage(this.workspaces);
	}

	updateConnectionColor(
		workspaceId: string,
		connectionId: string,
		color: ConnectionColor
	) {
		const index = this.workspaces.findIndex((w) => w.id === workspaceId);
		if (index === -1) return;
		const workspace = this.workspaces[index];
		const connections = workspace.connections.map((c) =>
			c.id === connectionId ? { ...c, color } : c
		);
		this.workspaces = this.workspaces.map((w, i) =>
			i === index ? { ...w, connections } : w
		);
		saveWorkspacesToStorage(this.workspaces);
	}

	updateConnectionEdgeType(
		workspaceId: string,
		connectionId: string,
		edgeType: ConnectionEdgeType
	) {
		const index = this.workspaces.findIndex((w) => w.id === workspaceId);
		if (index === -1) return;
		const workspace = this.workspaces[index];
		const connections = workspace.connections.map((c) =>
			c.id === connectionId ? { ...c, edgeType } : c
		);
		this.workspaces = this.workspaces.map((w, i) =>
			i === index ? { ...w, connections } : w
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
