<script lang="ts">
	import { page } from '$app/stores';
	import { goto } from '$app/navigation';
	import Sidebar from '$lib/components/Sidebar.svelte';
	import Canvas from '$lib/components/Canvas.svelte';
	import BlankState from '$lib/components/BlankState.svelte';
	import ConfigModal from '$lib/components/ConfigModal.svelte';
	import { workspaceStore } from '$lib/stores/workspace.svelte';

	const WORKSPACE_PARAM = 'workspace';

	let showConfigModal = $state(false);
	let editingWorkspaceId = $state<string | null>(null);
	let hasAppliedInitialUrl = $state(false);

	// Select workspace from URL search param only on initial load (so we don't revert user clicks)
	$effect(() => {
		if (hasAppliedInitialUrl) return;
		hasAppliedInitialUrl = true;
		const name = $page.url.searchParams.get(WORKSPACE_PARAM);
		if (!name) return;
		const decoded = decodeURIComponent(name);
		const workspace = workspaceStore.workspaces.find(
			(w) => w.name.toLowerCase() === decoded.toLowerCase()
		);
		if (workspace && workspace.id !== workspaceStore.activeWorkspaceId) {
			workspaceStore.setActiveWorkspace(workspace.id);
		}
	});

	// Keep URL search param in sync with current workspace
	$effect(() => {
		const active = workspaceStore.activeWorkspace;
		const currentInUrl = $page.url.searchParams.get(WORKSPACE_PARAM);
		const expected = active ? encodeURIComponent(active.name) : null;
		if (expected && currentInUrl !== expected) {
			const url = new URL($page.url);
			url.searchParams.set(WORKSPACE_PARAM, expected);
			goto(url.toString(), { replaceState: true });
		} else if (!active && currentInUrl !== null) {
			const url = new URL($page.url);
			url.searchParams.delete(WORKSPACE_PARAM);
			goto(url.toString(), { replaceState: true });
		}
	});

	function handleAddWorkspace() {
		editingWorkspaceId = null;
		showConfigModal = true;
	}

	function handleConfigureWorkspace(workspaceId: string) {
		editingWorkspaceId = workspaceId;
		showConfigModal = true;
	}

	function handleCloseModal() {
		showConfigModal = false;
		editingWorkspaceId = null;
	}
</script>

<div class="h-screen w-screen flex overflow-hidden">
	<Sidebar onAddWorkspace={handleAddWorkspace} onConfigureWorkspace={handleConfigureWorkspace} />

	<div class="flex-1 relative">
		{#if workspaceStore.activeWorkspace}
			<Canvas workspaceId={workspaceStore.activeWorkspace.id} />
		{:else}
			<BlankState onAddWorkspace={handleAddWorkspace} />
		{/if}
	</div>
</div>

{#if showConfigModal}
	<ConfigModal workspaceId={editingWorkspaceId} onClose={handleCloseModal} />
{/if}