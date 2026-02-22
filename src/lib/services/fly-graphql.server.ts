const FLY_GRAPHQL_ENDPOINT = 'https://api.fly.io/graphql';

export interface GraphQLResponse<T> {
	data?: T;
	errors?: Array<{ message: string }>;
}

/**
 * Execute a GraphQL query or mutation against Fly.io's API (server-side only).
 * Use from +server.ts or other server code; never import in client bundles.
 */
export async function query<T>(
	apiToken: string,
	document: string,
	variables?: Record<string, unknown>
): Promise<T> {
	const res = await fetch(FLY_GRAPHQL_ENDPOINT, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			Authorization: `Bearer ${apiToken}`
		},
		body: JSON.stringify({ query: document, variables: variables ?? {} })
	});

	const json = (await res.json()) as GraphQLResponse<T>;

	if (!res.ok) {
		const message =
			res.status === 401
				? 'Invalid API token'
				: json.errors?.[0]?.message ?? `Fly API error: ${res.status}`;
		throw new Error(message);
	}

	if (json.errors?.length) {
		throw new Error(json.errors[0].message ?? 'Fly API error');
	}

	if (json.data === undefined) {
		throw new Error('Fly API returned no data');
	}

	return json.data;
}
