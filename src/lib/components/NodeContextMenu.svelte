<script lang="ts">
	import { RefreshCw, Trash2, Link2, Soup } from '@lucide/svelte';
	import {
		CONNECTION_COLORS,
		CONNECTION_COLOR_HEX,
		type ConnectionColor
	} from '$lib/stores/workspace.svelte';

	interface Props {
		id: string;
		otherNodes: { id: string; name: string }[];
		top?: number;
		left?: number;
		right?: number;
		bottom?: number;
		refreshing?: boolean;
		canRefresh?: boolean;
		onclose: () => void;
		onrefresh: () => void;
		onremove: () => void;
		onaddconnection: (targetId: string, color: ConnectionColor) => void;
		/** Start "click a node on canvas" mode (menu will close, next node click completes connection) */
		onstartclickconnect?: (color: ConnectionColor) => void;
		onwarmup?: () => void;
	}

	let {
		id,
		otherNodes = [],
		top,
		left,
		right,
		bottom,
		refreshing = false,
		canRefresh = true,
		onclose,
		onrefresh,
		onremove,
		onaddconnection,
		onstartclickconnect,
		onwarmup
	}: Props = $props();

	let selectedColor = $state<ConnectionColor>('grey');
	let showAddConnection = $state(false);

	function handleRefresh() {
		if (!canRefresh || refreshing) return;
		onrefresh();
		onclose();
	}

	function handleRemove() {
		onremove();
		onclose();
	}

	function handleWarmUp() {
		if (!onwarmup) return;
		onwarmup();
		onclose();
	}

	function handleAddConnection(targetId: string) {
		onaddconnection(targetId, selectedColor);
		onclose();
	}
</script>

<div
	class="fixed z-50 min-w-[180px] rounded-lg border border-gray-200 bg-white py-1 shadow-lg"
	style:top={top !== undefined ? `${top}px` : undefined}
	style:left={left !== undefined ? `${left}px` : undefined}
	style:right={right !== undefined ? `${right}px` : undefined}
	style:bottom={bottom !== undefined ? `${bottom}px` : undefined}
	role="menu"
	aria-label="Node context menu"
	tabindex="-1"
	onclick={(e) => e.stopPropagation()}
	onkeydown={(e) => e.key === 'Escape' && onclose()}
	onpointerdown={(e) => e.stopPropagation()}
>
	<button
		type="button"
		class="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
		role="menuitem"
		onclick={handleRefresh}
		disabled={!canRefresh || refreshing}
	>
		{#if refreshing}
			<span class="inline-block h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-gray-600" aria-hidden="true"></span>
		{:else}
			<RefreshCw size={14} aria-hidden="true" />
		{/if}
		Refresh
	</button>
	{#if otherNodes.length > 0}
		<button
			type="button"
			class="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-100"
			role="menuitem"
			onclick={() => (showAddConnection = !showAddConnection)}
		>
			<Link2 size={14} aria-hidden="true" />
			Add connection
		</button>
		{#if showAddConnection}
			<div class="border-t border-gray-100 px-2 py-2">
				<div class="mb-2 text-xs font-medium text-gray-500">Line color</div>
				<div class="mb-2 flex gap-1">
					{#each CONNECTION_COLORS as color}
						<button
							type="button"
							class="h-5 w-5 rounded-full border-2 transition hover:scale-110 {selectedColor === color
								? 'border-gray-900 ring-1 ring-gray-400'
								: 'border-gray-200'}"
							style:background={CONNECTION_COLOR_HEX[color]}
							title={color}
							aria-label="Color {color}"
							onclick={() => (selectedColor = color)}
						></button>
					{/each}
				</div>
				<div class="text-xs font-medium text-gray-500">Connect to</div>
				<div class="mt-1 max-h-32 overflow-y-auto">
					{#each otherNodes as node}
						<button
							type="button"
							class="block w-full rounded px-2 py-1.5 text-left text-sm text-gray-700 hover:bg-gray-100"
							onmousedown={(e) => {
								e.preventDefault();
								e.stopPropagation();
								handleAddConnection(node.id);
							}}
						>
							{node.name}
						</button>
					{/each}
				</div>
				{#if onstartclickconnect}
					<button
						type="button"
						class="mt-2 w-full rounded border border-dashed border-gray-300 px-2 py-1.5 text-xs text-gray-500 hover:border-gray-400 hover:bg-gray-50"
						onmousedown={(e) => {
							e.preventDefault();
							e.stopPropagation();
							onstartclickconnect(selectedColor);
							onclose();
						}}
					>
						Or click a node on the canvas
					</button>
				{/if}
			</div>
		{/if}
	{/if}
	{#if onwarmup}
		<button
			type="button"
			class="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-100"
			role="menuitem"
			onclick={handleWarmUp}
		>
			<Soup size={14} aria-hidden="true" />
			Warm Up
		</button>
	{/if}
	<button
		type="button"
		class="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
		role="menuitem"
		onclick={handleRemove}
	>
		<Trash2 size={14} aria-hidden="true" />
		Remove
	</button>
</div>
