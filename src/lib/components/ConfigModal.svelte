<script lang="ts">
	import { workspaceStore, type FlyApp } from '$lib/stores/workspace.svelte';
	import { fetchFlyApps, type FlyAppListItem } from '$lib/services/fly-api';

	interface Props {
		workspaceId: string | null;
		onClose: () => void;
	}

	let { workspaceId, onClose }: Props = $props();

	let step = $state<'name-token' | 'select-apps'>('name-token');
	let name = $state('');
	let apiToken = $state('');
	let availableApps = $state<FlyAppListItem[]>([]);
	let selectedAppIds = $state<Set<string>>(new Set());
	let loading = $state(false);
	let error = $state('');

	// Initialize form when editing existing workspace (run in effect so we read current workspace + token)
	$effect(() => {
		const id = workspaceId;
		if (id) {
			const workspace = workspaceStore.workspaces.find((w) => w.id === id);
			if (workspace) {
				name = workspace.name;
				apiToken = workspace.apiToken || '';
				if (workspace.apps.length > 0) {
					step = 'select-apps';
					selectedAppIds = new Set(workspace.apps.map((a) => a.id));
					const token = workspace.apiToken?.trim();
					if (token) {
						loading = true;
						fetchFlyApps(token)
							.then((apps) => {
								availableApps = apps;
							})
							.catch((e) => {
								console.error('Failed to fetch apps:', e);
								step = 'name-token';
								error = 'Failed to fetch apps. Please verify your API token.';
							})
							.finally(() => {
								loading = false;
							});
					}
				}
			}
		} else {
			name = '';
			apiToken = '';
			step = 'name-token';
			selectedAppIds = new Set();
		}
	});

	async function handleNext() {
		error = '';
		if (step === 'name-token') {
			if (!name.trim()) {
				error = 'Please enter a workspace name';
				return;
			}
			if (!apiToken.trim()) {
				error = 'Please enter an API token';
				return;
			}

			// Fetch available apps
			loading = true;
			try {
				availableApps = await fetchFlyApps(apiToken);
				step = 'select-apps';
			} catch (e) {
				error = e instanceof Error ? e.message : 'Failed to fetch apps';
			} finally {
				loading = false;
			}
		} else {
			// Save workspace: include apps from current list + any selected apps only in existing workspace (preserve position)
			const workspace = workspaceId
				? workspaceStore.workspaces.find((w) => w.id === workspaceId)
				: null;
			const selectedFromApi = availableApps.filter((app) => selectedAppIds.has(app.id));
			// Use original position for apps that existed in the workspace; place new apps in a grid
			const existingPositions = new Map(
				workspace?.apps.map((a) => [a.id, a.position]) ?? []
			);
			let newAppIndex = 0;
			const fromApi = selectedFromApi.map((app) => {
				const existingPosition = existingPositions.get(app.id);
				const position =
					existingPosition ??
					{ x: 100 + newAppIndex * 250, y: 100 + (newAppIndex % 2) * 150 };
				if (existingPosition == null) newAppIndex += 1;
				return {
					id: app.id,
					name: app.name,
					status: app.status,
					healthyCount: app.healthyCount,
					position
				};
			});
			const fromWorkspace =
				workspace?.apps.filter(
					(a) => selectedAppIds.has(a.id) && !availableApps.some((api) => api.id === a.id)
				) ?? [];
			const selectedApps: FlyApp[] = [...fromApi, ...fromWorkspace];

			if (workspaceId) {
				workspaceStore.updateWorkspace(workspaceId, {
					name,
					apiToken,
					apps: selectedApps
				});
			} else {
				workspaceStore.addWorkspace({
					name,
					apiToken,
					apps: selectedApps,
					connections: []
				});
			}
			onClose();
		}
	}

	function toggleApp(appId: string) {
		if (selectedAppIds.has(appId)) {
			selectedAppIds.delete(appId);
		} else {
			selectedAppIds.add(appId);
		}
		selectedAppIds = new Set(selectedAppIds);
	}

	// List for the UI: current API apps + placeholders for selected apps not in the current list (so user can unselect them)
	const displayApps = $derived.by(() => {
		const availableIds = new Set(availableApps.map((a) => a.id));
		const missingIds = [...selectedAppIds].filter((id) => !availableIds.has(id));
		const workspace = workspaceId
			? workspaceStore.workspaces.find((w) => w.id === workspaceId)
			: null;
		const placeholders: FlyAppListItem[] = missingIds.map((id) => ({
			id,
			name: workspace?.apps.find((a) => a.id === id)?.name ?? id,
			status: (workspace?.apps.find((a) => a.id === id)?.status ?? 'pending') as FlyAppListItem['status'],
			appUrl: '',
			healthyCount: 0,
			totalCount: 0
		}));
		return [...placeholders, ...availableApps];
	});

	function isAppInCurrentList(appId: string) {
		return availableApps.some((a) => a.id === appId);
	}
</script>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	class="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
	onclick={onClose}
>
	<!-- svelte-ignore a11y_click_events_have_key_events -->
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="bg-white rounded-lg shadow-xl w-full max-w-md p-6"
		onclick={(e) => e.stopPropagation()}
	>
		<h2 class="text-2xl font-bold mb-4">
			{workspaceId ? 'Configure Workspace' : 'New Workspace'}
		</h2>

		{#if step === 'name-token'}
			<div class="space-y-4">
				<div>
					<label for="workspace-name" class="block text-sm font-medium text-gray-700 mb-1">
						Workspace Name
					</label>
					<input
						id="workspace-name"
						type="text"
						bind:value={name}
						class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
						placeholder="e.g., Production"
					/>
				</div>

				<div>
					<label for="api-token" class="block text-sm font-medium text-gray-700 mb-1">
						Fly.io API Token
					</label>
					<input
						id="api-token"
						type="password"
						bind:value={apiToken}
						class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
						placeholder="Enter your API token"
					/>
				</div>

				{#if error}
					<p class="text-red-600 text-sm">{error}</p>
				{/if}
			</div>
		{:else}
			<div class="space-y-4">
				<p class="text-sm text-gray-600">Select apps to display on the canvas:</p>
				<div class="max-h-64 overflow-y-auto border border-gray-200 rounded-md">
					{#if loading}
						<div class="flex flex-col items-center justify-center p-8 text-gray-500">
							<svg
								class="animate-spin h-8 w-8 mb-2"
								xmlns="http://www.w3.org/2000/svg"
								fill="none"
								viewBox="0 0 24 24"
							>
								<circle
									class="opacity-25"
									cx="12"
									cy="12"
									r="10"
									stroke="currentColor"
									stroke-width="4"
								></circle>
								<path
									class="opacity-75"
									fill="currentColor"
									d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
								></path>
							</svg>
							<p class="text-sm">Loading apps...</p>
						</div>
					{:else if displayApps.length === 0}
						<div class="flex items-center justify-center p-8 text-gray-500">
							<p class="text-sm">No apps available</p>
						</div>
					{:else}
						{#each displayApps as app}
							<label
								class="flex items-center p-3 hover:bg-gray-50 cursor-pointer border-b last:border-b-0 {!isAppInCurrentList(app.id)
									? 'bg-amber-50/50'
									: ''}"
							>
								<input
									type="checkbox"
									checked={selectedAppIds.has(app.id)}
									onchange={() => toggleApp(app.id)}
									class="mr-3"
								/>
								<div class="flex-1">
									<div class="font-medium">{app.name}</div>
									<div class="text-sm text-gray-500">
										{#if isAppInCurrentList(app.id)}
											{app.status}
										{:else}
											<span class="text-amber-700">Not in current list — uncheck to remove</span>
										{/if}
									</div>
								</div>
							</label>
						{/each}
					{/if}
				</div>

				{#if error}
					<p class="text-red-600 text-sm">{error}</p>
				{/if}
			</div>
		{/if}

		<div class="flex justify-end gap-2 mt-6">
			{#if step === 'select-apps'}
				<button
					onclick={() => (step = 'name-token')}
					class="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
				>
					Back
				</button>
			{/if}
			<button
				onclick={onClose}
				class="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
			>
				Cancel
			</button>
			<button
				onclick={handleNext}
				disabled={loading}
				class="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50"
			>
				{#if loading}
					Loading...
				{:else if step === 'name-token'}
					Next
				{:else}
					Save
				{/if}
			</button>
		</div>
	</div>
</div>
