<script lang="ts">
	import { workspaceStore } from '$lib/stores/workspace.svelte';

	interface Props {
		onAddWorkspace: () => void;
		onConfigureWorkspace: (workspaceId: string) => void;
	}

	let { onAddWorkspace, onConfigureWorkspace }: Props = $props();
</script>

<div class="w-16 bg-gray-100 border-r border-gray-300 flex flex-col">
	<!-- Workspace tabs -->
	<div class="flex-1 overflow-y-auto">
		{#each workspaceStore.workspaces as workspace}
			<div class="relative group">
				<button
					class="w-full h-16 border-b border-gray-300 flex items-center justify-center hover:bg-gray-200 transition-colors"
					class:bg-gray-200={workspaceStore.activeWorkspaceId === workspace.id}
					onclick={() => workspaceStore.setActiveWorkspace(workspace.id)}
				>
					<div class="text-sm font-medium text-gray-700 text-center px-2 break-all">
						{workspace.name.substring(0, 3).toUpperCase()}
					</div>
				</button>
				<button
					aria-label="Configure workspace"
					class="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-gray-300 rounded"
					onclick={(e) => {
						e.stopPropagation();
						onConfigureWorkspace(workspace.id);
					}}
				>
					<svg
						class="w-3 h-3 text-gray-600"
						fill="none"
						stroke="currentColor"
						viewBox="0 0 24 24"
					>
						<path
							stroke-linecap="round"
							stroke-linejoin="round"
							stroke-width="2"
							d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
						></path>
						<path
							stroke-linecap="round"
							stroke-linejoin="round"
							stroke-width="2"
							d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
						></path>
					</svg>
				</button>
			</div>
		{/each}
	</div>

	<!-- Add workspace button -->
	<button
		aria-label="Add new workspace"
		class="h-16 border-t border-gray-300 flex items-center justify-center hover:bg-gray-200 transition-colors"
		onclick={onAddWorkspace}
	>
		<svg class="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
			<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"
			></path>
		</svg>
	</button>
</div>
