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
	import {
		workspaceStore,
		type FlyApp,
		CONNECTION_COLOR_HEX,
		type ConnectionColor,
		type ConnectionEdgeType
	} from '$lib/stores/workspace.svelte';
	import AppNode from './AppNode.svelte';
	import NodeContextMenu from './NodeContextMenu.svelte';
	import EdgeContextMenu from './EdgeContextMenu.svelte';
	import ConnectionOverlay from './ConnectionOverlay.svelte';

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

	$effect(() => {
		const ws = workspaceStore.workspaces.find((w) => w.id === workspaceId);
		if (!ws) {
			edges = [];
			return;
		}
		edges = ws.connections.map((c) => ({
			id: c.id,
			source: c.sourceId,
			target: c.targetId,
			style: `stroke: ${CONNECTION_COLOR_HEX[c.color]}; stroke-width: 2`
		}));
	});
	let error = $state<string | null>(null);
	let refreshing = $derived((workspaceStore.refreshingAppIds[workspaceId]?.length ?? 0) > 0);

	let menu = $state<{
		id: string;
		top?: number;
		left?: number;
		right?: number;
		bottom?: number;
	} | null>(null);
	let edgeMenu = $state<{
		connectionId: string;
		color: ConnectionColor;
		edgeType: ConnectionEdgeType;
		top?: number;
		left?: number;
		right?: number;
		bottom?: number;
	} | null>(null);
	/** When set, next node click creates a connection from this source to the clicked node */
	let pendingConnection = $state<{ sourceId: string; color: ConnectionColor } | null>(null);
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
		edgeMenu = null;
		// Don't clear pendingConnection here - user might have chosen "click a node"
	}

	function cancelPendingConnection() {
		pendingConnection = null;
	}

	const handleEdgeContextMenu = (params: { event: MouseEvent; edge: Edge }) => {
		params.event.preventDefault();
		const conn = workspace?.connections.find((c) => c.id === params.edge.id);
		if (!conn) return;
		openEdgeMenuForConnection(conn.id, conn.color, conn.edgeType ?? 'bezier', params.event);
	};

	function openEdgeMenuForConnection(connectionId: string, color: ConnectionColor, edgeType: ConnectionEdgeType, event: MouseEvent) {
		const conn = workspace?.connections.find((c) => c.id === connectionId);
		if (!conn) return;
		const menuWidth = 200;
		const menuHeight = 200;
		edgeMenu = {
			connectionId: conn.id,
			color: conn.color,
			edgeType: conn.edgeType ?? 'bezier',
			top: event.clientY < clientHeight - menuHeight ? event.clientY : undefined,
			left: event.clientX < clientWidth - menuWidth ? event.clientX : undefined,
			right: event.clientX >= clientWidth - menuWidth ? clientWidth - event.clientX : undefined,
			bottom:
				event.clientY >= clientHeight - menuHeight ? clientHeight - event.clientY : undefined
		};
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

	function handleAddConnection(targetId: string, color: ConnectionColor) {
		const sourceId = menu?.id ?? pendingConnection?.sourceId;
		if (!sourceId) return;
		workspaceStore.addConnection(workspaceId, sourceId, targetId, color);
		menu = null;
		edgeMenu = null;
		pendingConnection = null;
	}

	function startClickConnectMode(color: ConnectionColor) {
		if (!menu?.id) return;
		pendingConnection = { sourceId: menu.id, color };
		menu = null;
	}

	function handleNodeClick(params: { node: Node }) {
		if (pendingConnection && params.node.id !== pendingConnection.sourceId) {
			handleAddConnection(params.node.id, pendingConnection.color);
		} else if (!pendingConnection) {
			closeContextMenu();
		}
	}

	function handlePaneClick() {
		if (pendingConnection) cancelPendingConnection();
		closeContextMenu();
	}

	/** Close menu / cancel pending when clicking outside nodes (e.g. empty canvas). Don't run when clicking a node so "click a node to connect" still works. */
	function handlePointerDown(event: PointerEvent) {
		const target = event.target as Element;
		if (target?.closest?.('.svelte-flow__node')) return;
		if (target?.closest?.('.connection-overlay')) return;
		handlePaneClick();
	}

	function handleEdgeMenuRemove() {
		if (!edgeMenu) return;
		workspaceStore.removeConnection(workspaceId, edgeMenu.connectionId);
		edgeMenu = null;
	}

	function handleEdgeMenuSetColor(color: ConnectionColor) {
		if (!edgeMenu) return;
		workspaceStore.updateConnectionColor(workspaceId, edgeMenu.connectionId, color);
		edgeMenu = null;
	}

	function handleEdgeMenuSetEdgeType(edgeType: ConnectionEdgeType) {
		if (!edgeMenu) return;
		workspaceStore.updateConnectionEdgeType(workspaceId, edgeMenu.connectionId, edgeType);
		edgeMenu = { ...edgeMenu, edgeType };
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
	{#if pendingConnection}
		<div
			class="absolute left-1/2 top-2 z-20 -translate-x-1/2 rounded-lg border border-gray-200 bg-amber-50 px-4 py-2 text-sm text-amber-800 shadow-md"
			role="status"
		>
			Click a node to connect to · <button
				type="button"
				class="underline hover:no-underline"
				onclick={cancelPendingConnection}
			>Cancel</button>
		</div>
	{/if}
	<SvelteFlow
		{nodes}
		{edges}
		{nodeTypes}
		snapGrid={[20, 20]}
		onnodedragstop={handleNodeDragStop}
		onnodecontextmenu={handleNodeContextMenu}
		onedgecontextmenu={handleEdgeContextMenu}
		onnodeclick={handleNodeClick}
		onpaneclick={handlePaneClick}
		onpointerdown={handlePointerDown}
		fitView
	>
		<Background />
		<ConnectionOverlay
			{workspace}
			editMode={editMode}
			onConnectionOpen={(connectionId, event) => {
				const conn = workspace?.connections.find((c) => c.id === connectionId);
				if (conn) openEdgeMenuForConnection(conn.id, conn.color, conn.edgeType ?? 'bezier', event);
			}}
		/>
		<Controls after={editModeButton} />
		{#if menu}
			<NodeContextMenu
				id={menu.id}
				otherNodes={workspace?.apps.filter((a) => a.id !== menu?.id).map((a) => ({ id: a.id, name: a.name })) ?? []}
				top={menu.top}
				left={menu.left}
				right={menu.right}
				bottom={menu.bottom}
				refreshing={workspaceStore.refreshingAppIds[workspaceId]?.includes(menu.id) ?? false}
				canRefresh={!!workspace?.apiToken?.trim()}
				onclose={closeContextMenu}
				onrefresh={handleContextMenuRefresh}
				onremove={handleContextMenuRemove}
				onaddconnection={handleAddConnection}
				onstartclickconnect={startClickConnectMode}
			/>
		{/if}
		{#if edgeMenu}
			<EdgeContextMenu
				connectionId={edgeMenu.connectionId}
				currentColor={edgeMenu.color}
				currentEdgeType={edgeMenu.edgeType}
				top={edgeMenu.top}
				left={edgeMenu.left}
				right={edgeMenu.right}
				bottom={edgeMenu.bottom}
				onclose={() => (edgeMenu = null)}
				onremove={handleEdgeMenuRemove}
				onsetcolor={handleEdgeMenuSetColor}
				onsetedgetype={handleEdgeMenuSetEdgeType}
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
