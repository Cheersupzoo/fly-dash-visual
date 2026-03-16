import type { FlyMachine, StartMachineResponse } from '$lib/services/fly-machines.server';

interface MachinesListResponse {
	machines?: FlyMachine[];
	error?: string;
}

interface MachinesStartResponse {
	result?: StartMachineResponse;
	error?: string;
}

export async function fetchMachines(apiToken: string, appId: string): Promise<FlyMachine[]> {
	if (!apiToken?.trim()) {
		throw new Error('Invalid API token');
	}

	const res = await fetch('/api/fly-machines', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({
			apiToken: apiToken.trim(),
			appId,
			action: 'list'
		})
	});

	const body = (await res.json()) as MachinesListResponse;

	if (!res.ok) {
		throw new Error(body?.error ?? `Request failed: ${res.status}`);
	}

	if (!Array.isArray(body.machines)) {
		throw new Error('Invalid response from Fly Machines API');
	}

	return body.machines;
}

export async function startMachineViaProxy(
	apiToken: string,
	appId: string,
	machineId: string
): Promise<StartMachineResponse> {
	if (!apiToken?.trim()) {
		throw new Error('Invalid API token');
	}

	const res = await fetch('/api/fly-machines', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({
			apiToken: apiToken.trim(),
			appId,
			machineId,
			action: 'start'
		})
	});

	const body = (await res.json()) as MachinesStartResponse;

	if (!res.ok) {
		throw new Error(body?.error ?? `Request failed: ${res.status}`);
	}

	if (!body.result) {
		throw new Error('Invalid response from Fly Machines API');
	}

	return body.result;
}

