import type { Connection, Workspace } from '$lib/stores/workspace.svelte';

export interface ExportedWorkspacePayload {
	version: number;
	workspace: Workspace;
}

const CURRENT_VERSION = 1;

export function exportWorkspaceToJson(workspace: Workspace): string {
	const payload: ExportedWorkspacePayload = {
		version: CURRENT_VERSION,
		workspace
	};

	return JSON.stringify(payload, null, 2);
}

export function importWorkspaceFromJson(json: string): Workspace {
	let parsed: unknown;

	try {
		parsed = JSON.parse(json);
	} catch {
		throw new Error('Invalid JSON. Please check the pasted value.');
	}

	if (
		!parsed ||
		typeof parsed !== 'object' ||
		!('version' in parsed) ||
		!('workspace' in parsed)
	) {
		throw new Error('Invalid workspace export format. Expected { version, workspace }.');
	}

	const { version, workspace } = parsed as ExportedWorkspacePayload;

	if (typeof version !== 'number') {
		throw new Error('Invalid workspace export version.');
	}

	if (version !== CURRENT_VERSION) {
		throw new Error('Unsupported workspace export version.');
	}

	if (!workspace || typeof workspace !== 'object') {
		throw new Error('Invalid workspace object in export.');
	}

	const normalizedConnections: Connection[] = (workspace.connections ?? []).map((c) => ({
		...c,
		edgeType: c.edgeType ?? 'bezier'
	}));

	const createdAt =
		typeof workspace.createdAt === 'number' && Number.isFinite(workspace.createdAt)
			? workspace.createdAt
			: Date.now();

	return {
		...workspace,
		connections: normalizedConnections,
		createdAt
	};
}

