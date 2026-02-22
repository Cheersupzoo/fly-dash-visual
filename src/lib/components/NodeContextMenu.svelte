<script lang="ts">
	import { RefreshCw, Trash2 } from '@lucide/svelte';

	interface Props {
		id: string;
		top?: number;
		left?: number;
		right?: number;
		bottom?: number;
		refreshing?: boolean;
		canRefresh?: boolean;
		onclose: () => void;
		onrefresh: () => void;
		onremove: () => void;
	}

	let { id, top, left, right, bottom, refreshing = false, canRefresh = true, onclose, onrefresh, onremove }: Props =
		$props();

	function handleRefresh() {
		if (!canRefresh || refreshing) return;
		onrefresh();
		onclose();
	}

	function handleRemove() {
		onremove();
		onclose();
	}
</script>

<div
	class="fixed z-50 min-w-[160px] rounded-lg border border-gray-200 bg-white py-1 shadow-lg"
	style:top={top !== undefined ? `${top}px` : undefined}
	style:left={left !== undefined ? `${left}px` : undefined}
	style:right={right !== undefined ? `${right}px` : undefined}
	style:bottom={bottom !== undefined ? `${bottom}px` : undefined}
	role="menu"
	aria-label="Node context menu"
	onclick={(e) => e.stopPropagation()}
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
