const FLY_MACHINES_ENDPOINT = 'https://api.machines.dev';

export interface FlyMachineImageRef {
	registry: string;
	repository: string;
	tag?: string;
	digest?: string;
}

export interface FlyMachineEvent {
	type: string;
	status: string;
	source: string;
	timestamp: number;
}

export interface FlyMachineConfig {
	// Intentionally left as unknown structure; callers can narrow as needed.
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	[key: string]: any;
}

export interface FlyMachine {
	id: string;
	name: string;
	state: string;
	region: string;
	image_ref?: FlyMachineImageRef;
	instance_id?: string;
	private_ip?: string;
	created_at: string;
	updated_at: string;
	config?: FlyMachineConfig;
	events?: FlyMachineEvent[];
}

export interface StartMachineResponse {
	previous_state: string;
	migrated: boolean;
	new_host: string;
}

async function machinesRequest(
	apiToken: string,
	path: string,
	init: RequestInit = {}
): Promise<Response> {
	const url = `${FLY_MACHINES_ENDPOINT}${path}`;
	const res = await fetch(url, {
		...init,
		headers: {
			'Content-Type': 'application/json',
			Accept: 'application/json',
			Authorization: `Bearer ${apiToken}`,
			...(init.headers ?? {})
		}
	});

	if (!res.ok) {
		let message = `Fly Machines API error: ${res.status}`;
		try {
			const body = (await res.json()) as { error?: string; message?: string };
			if (body?.error || body?.message) {
				message = body.error ?? body.message ?? message;
			}
		} catch {
			// ignore JSON parse errors and fall back to generic message
		}

		if (res.status === 401) {
			message = 'Invalid API token';
		}

		throw new Error(message);
	}

	return res;
}

export async function listMachines(apiToken: string, appId: string): Promise<FlyMachine[]> {
	const res = await machinesRequest(apiToken, `/v1/apps/${appId}/machines`, {
		method: 'GET'
	});
	const json = (await res.json()) as FlyMachine[] | unknown;
	if (!Array.isArray(json)) {
		throw new Error('Invalid response from Fly Machines API');
	}
	return json as FlyMachine[];
}

export async function startMachine(
	apiToken: string,
	appId: string,
	machineId: string
): Promise<StartMachineResponse> {
	const res = await machinesRequest(
		apiToken,
		`/v1/apps/${appId}/machines/${machineId}/start`,
		{
			method: 'POST'
		}
	);
	const json = (await res.json()) as StartMachineResponse | unknown;
	if (
		!json ||
		typeof json !== 'object' ||
		!('previous_state' in json) ||
		!('migrated' in json) ||
		!('new_host' in json)
	) {
		throw new Error('Invalid response from Fly Machines API');
	}
	return json as StartMachineResponse;
}

