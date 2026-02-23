import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { query } from '$lib/services/fly-graphql.server';

export const POST: RequestHandler = async ({ request }) => {
	let body: { apiToken?: string; query?: string; variables?: Record<string, unknown> };
	try {
		body = await request.json();
	} catch {
		return json({ error: 'Invalid JSON body' }, { status: 400 });
	}

	const apiToken = body.apiToken?.trim();
	if (!apiToken) {
		return json({ error: 'Invalid API token' }, { status: 400 });
	}

	const document = body.query;
	if (typeof document !== 'string' || !document.trim()) {
		return json({ error: 'Missing or invalid query' }, { status: 400 });
	}

	const variables = body.variables;
	if (variables !== undefined && (typeof variables !== 'object' || variables === null)) {
		return json({ error: 'variables must be an object' }, { status: 400 });
	}

	try {
		const data = await query(apiToken, document, variables);
		return json({ data });
	} catch (err) {
		console.error(err);
		const message = err instanceof Error ? err.message : 'Fly API error';
		const status = message.toLowerCase().includes('token') ? 401 : 400;
		return json({ error: message }, { status });
	}
};
