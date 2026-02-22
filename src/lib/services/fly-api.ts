import type { AppStatus } from '$lib/stores/workspace.svelte';

export interface FlyAppListItem {
	id: string;
	name: string;
	status: AppStatus;
	appUrl: string;
	healthyCount: number;
	totalCount: number;
}

const APPS_QUERY = `
query ListApps($first: Int) {
  apps(first: $first) {
    pageInfo { hasNextPage endCursor }
    nodes {
      id
      name
      status
      appUrl
      deploymentStatus(id: null) {
        healthyCount
        desiredCount
        unhealthyCount
      }
    }
  }
}
`;

interface DeploymentStatus {
	healthyCount: number;
	desiredCount: number;
	unhealthyCount: number;
}

interface FlyAppNode {
	id: string;
	name: string;
	status: string;
	appUrl: string | null;
	deploymentStatus: DeploymentStatus | null;
}

interface FlyAppsResponse {
	apps: {
		pageInfo: { hasNextPage: boolean; endCursor: string | null };
		nodes: FlyAppNode[];
	};
}

function normalizeStatus(status: string): AppStatus {
	const s = status?.toLowerCase() ?? '';
	if (s === 'running' || s === 'deployed') return 'running';
	if (s === 'stopped' || s === 'suspended') return 'stopped';
	return 'pending';
}

function mapNodeToApp(node: FlyAppNode): FlyAppListItem {
	const ds = node.deploymentStatus;
	const healthyCount = ds?.healthyCount ?? 0;
	const totalCount =
		ds != null ? (ds.desiredCount ?? healthyCount + (ds.unhealthyCount ?? 0)) : 0;
	return {
		id: node.id,
		name: node.name,
		status: normalizeStatus(node.status),
		appUrl: node.appUrl ?? `https://${node.name}.fly.dev`,
		healthyCount,
		totalCount
	};
}

export async function fetchFlyApps(apiToken: string): Promise<FlyAppListItem[]> {
	if (!apiToken?.trim()) {
		throw new Error('Invalid API token');
	}

	const res = await fetch('/api/fly-graphql', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({
			apiToken: apiToken.trim(),
			query: APPS_QUERY,
			variables: { first: 100 }
		})
	});

	const body = await res.json();

	if (!res.ok) {
		throw new Error(body?.error ?? `Request failed: ${res.status}`);
	}

	if (body?.errors?.length) {
		throw new Error(body.errors[0].message ?? 'Fly API error');
	}

	const data = body.data as FlyAppsResponse | undefined;
	if (!data?.apps?.nodes) {
		throw new Error('Invalid response from Fly API');
	}

	return data.apps.nodes.map(mapNodeToApp);
}

const APP_QUERY = `
query App($name: String!) {
  app(name: $name) {
    id
    name
    status
    deploymentStatus(id: null) {
      healthyCount
      desiredCount
      unhealthyCount
    }
  }
}
`;

interface AppDeploymentStatus {
	healthyCount: number;
	desiredCount: number;
	unhealthyCount: number;
}

interface FlyAppResponse {
	app: {
		id: string;
		name: string;
		status: string;
		deploymentStatus: AppDeploymentStatus | null;
	} | null;
}

export interface FlyAppState {
	status: AppStatus;
	healthyCount: number;
}

export async function fetchApp(apiToken: string, appName: string): Promise<FlyAppState | null> {
	if (!apiToken?.trim()) {
		throw new Error('Invalid API token');
	}

	const res = await fetch('/api/fly-graphql', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({
			apiToken: apiToken.trim(),
			query: APP_QUERY,
			variables: { name: appName }
		})
	});

	const body = await res.json();

	if (!res.ok) {
		throw new Error(body?.error ?? `Request failed: ${res.status}`);
	}

	if (body?.errors?.length) {
		throw new Error(body.errors[0].message ?? 'Fly API error');
	}

	const data = body.data as FlyAppResponse | undefined;
	const app = data?.app;
	if (!app) {
		return null;
	}

	const ds = app.deploymentStatus;
	const healthyCount = ds?.healthyCount ?? 0;
	return {
		status: normalizeStatus(app.status),
		healthyCount
	};
}
