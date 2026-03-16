import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { listMachines, startMachine } from '$lib/services/fly-machines.server';

type MachinesAction = 'list' | 'start';

interface MachinesRequestBody {
	apiToken?: string;
	appId?: string;
	action?: MachinesAction;
	machineId?: string;
}

export const POST: RequestHandler = async ({ request }) => {
	let body: MachinesRequestBody;
	try {
		body = await request.json();
	} catch {
		return json({ error: 'Invalid JSON body' }, { status: 400 });
	}

	const apiToken = body.apiToken?.trim();
	if (!apiToken) {
		return json({ error: 'Invalid API token' }, { status: 400 });
	}

	const appId = body.appId?.trim();
	if (!appId) {
		return json({ error: 'Missing appId' }, { status: 400 });
	}

	const action = body.action;
	if (action !== 'list' && action !== 'start') {
		return json({ error: 'Invalid or missing action' }, { status: 400 });
	}

	try {
		if (action === 'list') {
			const machines = await listMachines(apiToken, appId);
			return json({ machines });
		}

		const machineId = body.machineId?.trim();
		if (!machineId) {
			return json({ error: 'Missing machineId for start action' }, { status: 400 });
		}

		const result = await startMachine(apiToken, appId, machineId);
		return json({ result });
	} catch (err) {
		console.error(err);
		const message = err instanceof Error ? err.message : 'Fly Machines API error';
		const status = message.toLowerCase().includes('token') ? 401 : 400;
		return json({ error: message }, { status });
	}
};

