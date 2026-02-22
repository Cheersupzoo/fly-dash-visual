<script lang="ts">
	import {
		SvelteFlow,
		Background,
		Controls,
		type Node,
		type Edge,
		type NodeEventWithPointer
	} from '@xyflow/svelte';
	import '@xyflow/svelte/dist/style.css';
	import { Eye, Pencil } from '@lucide/svelte';
	import { workspaceStore, type FlyApp } from '$lib/stores/workspace.svelte';
	import AppNode from './AppNode.svelte';
	import NodeContextMenu from './NodeContextMenu.svelte';

	interface Props {
		workspaceId: string;
	}

	let { workspaceId }: Props = $props();

	const nodeTypes = {
		app: AppNode
	};

	let editMode = $state(false);
	let workspace = $derived(workspaceStore.workspaces.find((w) => w.id === workspaceId));

	let nodes = $derived.by(() => {
		if (!workspace) return [];
		const refreshingIds = workspaceStore.refreshingAppIds[workspaceId] ?? [];
		return workspace.apps.map((app) => {
			const data = {
				name: app.name,
				status: app.status,
				healthyCount: app.healthyCount,
				editMode,
				refreshing: refreshingIds.includes(app.id)
			};
			const node: Node = {
				id: app.id,
				type: 'app',
				position: app.position,
				data,
				draggable: editMode
			};
			if (editMode) {
				node.dragHandle = '.node-drag-handle';
			}
			return node;
		});
	});

	let edges = $state<Edge[]>([]);
	let error = $state<string | null>(null);
	let refreshing = $derived((workspaceStore.refreshingAppIds[workspaceId]?.length ?? 0) > 0);

	let menu = $state<{
		id: string;
		top?: number;
		left?: number;
		right?: number;
		bottom?: number;
	} | null>(null);
	let clientWidth = $state(0);
	let clientHeight = $state(0);

	const handleNodeContextMenu: NodeEventWithPointer<MouseEvent> = ({ event, node }) => {
		event.preventDefault();
		const menuWidth = 200;
		const menuHeight = 120;
		menu = {
			id: node.id,
			top: event.clientY < clientHeight - menuHeight ? event.clientY : undefined,
			left: event.clientX < clientWidth - menuWidth ? event.clientX : undefined,
			right: event.clientX >= clientWidth - menuWidth ? clientWidth - event.clientX : undefined,
			bottom:
				event.clientY >= clientHeight - menuHeight ? clientHeight - event.clientY : undefined
		};
	};

	function closeContextMenu() {
		menu = null;
	}

	async function handleContextMenuRefresh() {
		if (!menu?.id) return;
		error = null;
		try {
			await workspaceStore.refreshSingleAppState(workspaceId, menu.id);
		} catch (e) {
			error = e instanceof Error ? e.message : 'Failed to refresh';
		}
	}

	function handleContextMenuRemove() {
		if (!menu?.id) return;
		workspaceStore.removeApp(workspaceId, menu.id);
	}

	function handleNodeDragStop(event: { targetNode: Node | null; nodes: Node[] }) {
		if (!workspace) return;

		const updatedApps: FlyApp[] = workspace.apps.map((app) => {
			const node = event.targetNode;
			if (node && node.id === app.id) {
				return {
					...app,
					position: node.position
				};
			}
			return app;
		});

		workspaceStore.updateAppPositions(workspaceId, updatedApps);
	}

	async function handleRefresh() {
		if (!workspace?.apiToken?.trim()) return;
		refreshing = true;
		error = null;
		try {
			await workspaceStore.refreshAppStates(workspaceId);
		} catch (e) {
			error = e instanceof Error ? e.message : 'Failed to refresh';
		} finally {
			refreshing = false;
		}
	}
</script>

<div class="w-full h-full relative" bind:clientWidth bind:clientHeight>
	<div
		class="absolute top-2 right-2 z-10 flex flex-col items-end gap-1"
		title={workspace?.apiToken ? 'Refresh app status from Fly.io' : 'Add API token in workspace settings to refresh'}
	>
		<button
			type="button"
			class="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
			disabled={!workspace?.apiToken?.trim() || refreshing}
			onclick={handleRefresh}
		>
			{#if refreshing}
				<span class="inline-block h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-gray-600" aria-hidden="true"></span>
			{:else}
				Refresh
			{/if}
		</button>
		{#if error}
			<p class="max-w-[200px] rounded bg-red-50 px-2 py-1 text-xs text-red-700">{error}</p>
		{/if}
	</div>
	<SvelteFlow
		{nodes}
		{edges}
		{nodeTypes}
		snapGrid={[20, 20]}
		onnodedragstop={handleNodeDragStop}
		onnodecontextmenu={handleNodeContextMenu}
		onpaneclick={closeContextMenu}
		onpointerdown={closeContextMenu}
		fitView
	>
		<Background />
		<Controls after={editModeButton} />
		{#if menu}
			<NodeContextMenu
				id={menu.id}
				top={menu.top}
				left={menu.left}
				right={menu.right}
				bottom={menu.bottom}
				refreshing={workspaceStore.refreshingAppIds[workspaceId]?.includes(menu.id) ?? false}
				canRefresh={!!workspace?.apiToken?.trim()}
				onclose={closeContextMenu}
				onrefresh={handleContextMenuRefresh}
				onremove={handleContextMenuRemove}
			/>
		{/if}
	</SvelteFlow>
	{#snippet editModeButton()}
		<button
			type="button"
			class="svelte-flow__controls-button"
			onclick={() => (editMode = !editMode)}
			title={editMode ? 'Switch to Display mode' : 'Switch to Edit mode'}
			aria-label={editMode ? 'Switch to Display mode' : 'Switch to Edit mode'}
		>
			{#if editMode}
				<Eye strokeWidth={0.2} size={16} color={'red'} aria-hidden="true" />
			{:else}
				<Pencil strokeWidth={0.2} size={16} stroke-width={0.2} aria-hidden="true" />
			{/if}
		</button>
	{/snippet}
</div>
