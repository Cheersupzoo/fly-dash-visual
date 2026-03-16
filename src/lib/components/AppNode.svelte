<script lang="ts">
	import type { AppStatus } from '$lib/stores/workspace.svelte';

	interface Props {
		data: {
			name: string;
			status: AppStatus;
			healthyCount?: number;
			machineTotalCount?: number;
			machineActiveCount?: number;
			editMode?: boolean;
			refreshing?: boolean;
		};
	}

	let { data }: Props = $props();

	const statusColors: Record<AppStatus, { bg: string; text: string; dot: string }> = {
		running: { bg: 'bg-green-50', text: 'text-green-700', dot: 'bg-green-500' },
		stopped: { bg: 'bg-red-50', text: 'text-red-700', dot: 'bg-red-500' },
		pending: { bg: 'bg-yellow-50', text: 'text-yellow-700', dot: 'bg-yellow-500' }
	};

	let colors = $derived(statusColors[data.status]);
</script>

<div class="relative px-4 py-3 shadow-md rounded-lg border-2 border-gray-200 bg-white min-w-48">
	{#if data.editMode}
		<div
			class="node-drag-handle absolute left-1/2 top-0 h-4 w-8 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full bg-gray-300 hover:bg-gray-400 active:cursor-grabbing"
			aria-hidden="true"
		></div>
	{/if}
	<div class="flex items-start justify-between gap-2">
		<div class="flex-1 min-w-0">
			<div class="font-semibold text-gray-900 truncate">{data.name}</div>
			<div class="flex items-center gap-2 mt-1">
				<div class={`w-2 h-2 rounded-full ${colors.dot}`}></div>
				<span class={`text-xs font-medium ${colors.text}`}>
					{data.status.toUpperCase()}
				</span>
				{#if data.refreshing}
					<span class="inline-block h-3 w-3 animate-spin rounded-full border-2 border-gray-300 border-t-gray-600" aria-label="Refreshing"></span>
				{/if}
			</div>
			<div class="text-xs text-gray-500 mt-1 space-y-0.5">
				{#if data.healthyCount !== undefined}
					<div>Healthy: {data.healthyCount}</div>
				{/if}
				{#if data.machineTotalCount !== undefined}
					<div>
						Machines: {data.machineActiveCount ?? 0} / {data.machineTotalCount}
					</div>
				{/if}
			</div>
		</div>
	</div>
</div>
