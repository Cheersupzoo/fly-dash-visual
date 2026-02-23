<script lang="ts">
	import { Trash2 } from '@lucide/svelte';
	import {
		CONNECTION_COLORS,
		CONNECTION_COLOR_HEX,
		CONNECTION_EDGE_TYPES,
		type ConnectionColor,
		type ConnectionEdgeType
	} from '$lib/stores/workspace.svelte';

	interface Props {
		connectionId: string;
		currentColor: ConnectionColor;
		currentEdgeType: ConnectionEdgeType;
		top?: number;
		left?: number;
		right?: number;
		bottom?: number;
		onclose: () => void;
		onremove: () => void;
		onsetcolor: (color: ConnectionColor) => void;
		onsetedgetype: (edgeType: ConnectionEdgeType) => void;
	}

	let {
		connectionId: _connectionId,
		currentColor,
		currentEdgeType,
		top,
		left,
		right,
		bottom,
		onclose,
		onremove,
		onsetcolor,
		onsetedgetype
	}: Props = $props();

	function handleRemove() {
		onremove();
		onclose();
	}

	function handleSetColor(color: ConnectionColor) {
		onsetcolor(color);
		onclose();
	}

	function handleSetEdgeType(edgeType: ConnectionEdgeType) {
		onsetedgetype(edgeType);
	}

	$effect(() => {
		function onKeyDown(e: KeyboardEvent) {
			if (e.key === 'Delete' || e.key === 'Backspace') {
				e.preventDefault();
				handleRemove();
			}
		}
		document.addEventListener('keydown', onKeyDown);
		return () => document.removeEventListener('keydown', onKeyDown);
	});
</script>

<div
	class="fixed z-50 min-w-[160px] rounded-lg border border-gray-200 bg-white py-1 shadow-lg"
	style:top={top !== undefined ? `${top}px` : undefined}
	style:left={left !== undefined ? `${left}px` : undefined}
	style:right={right !== undefined ? `${right}px` : undefined}
	style:bottom={bottom !== undefined ? `${bottom}px` : undefined}
	role="menu"
	aria-label="Edge context menu"
	tabindex="-1"
	onclick={(e) => e.stopPropagation()}
	onkeydown={(e) => {
		if (e.key === 'Escape') onclose();
		if (e.key === 'Delete' || e.key === 'Backspace') {
			e.preventDefault();
			handleRemove();
		}
	}}
	onpointerdown={(e) => e.stopPropagation()}
>
	<div class="border-b border-gray-100 px-3 py-2 text-xs font-medium text-gray-500">
		Line color
	</div>
	<div class="flex gap-1 px-3 py-2">
		{#each CONNECTION_COLORS as color}
			<button
				type="button"
				class="h-6 w-6 rounded-full border-2 transition hover:scale-110 {currentColor === color
					? 'border-gray-900 ring-1 ring-gray-400'
					: 'border-gray-200'}"
				style:background={CONNECTION_COLOR_HEX[color]}
				title={color}
				aria-label="Set color to {color}"
				onclick={() => handleSetColor(color)}
			></button>
		{/each}
	</div>
	<div class="border-b border-gray-100 px-3 py-2 text-xs font-medium text-gray-500">
		Edge type
	</div>
	<div class="flex gap-1 px-3 py-2">
		{#each CONNECTION_EDGE_TYPES as edgeType}
			<button
				type="button"
				class="flex h-8 w-8 items-center justify-center rounded border-2 transition hover:bg-gray-100 {currentEdgeType === edgeType
					? 'border-gray-900 bg-gray-100 ring-1 ring-gray-400'
					: 'border-gray-200'}"
				title={edgeType}
				aria-label="Edge type: {edgeType}"
				onclick={() => handleSetEdgeType(edgeType)}
			>
				{#if edgeType === 'bezier'}
					<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">
						<path d="M2 6 Q10 2 18 14" />
					</svg>
				{:else if edgeType === 'straight'}
					<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">
						<path d="M3 4 L17 16" />
					</svg>
				{:else if edgeType === 'step'}
					<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<path d="M4 5 L12 5 L12 15" />
					</svg>
				{:else}
					<!-- smoothstep: rounded step -->
					<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<path d="M4 5 H10 Q12 5 12 7 V15" />
					</svg>
				{/if}
			</button>
		{/each}
	</div>
	<button
		type="button"
		class="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
		role="menuitem"
		title="Delete (Del)"
		onclick={handleRemove}
	>
		<Trash2 size={14} aria-hidden="true" />
		Remove connection
	</button>
</div>
