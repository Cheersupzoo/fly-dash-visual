<script lang="ts">
	interface Props {
		onAddWorkspace: () => void;
	}

	let { onAddWorkspace }: Props = $props();
</script>

<div class="w-full h-full flex items-center justify-center bg-gray-50">
	<div class="text-center max-w-md px-4">
		<svg
			class="mx-auto h-24 w-24 text-gray-400 mb-4"
			fill="none"
			stroke="currentColor"
			viewBox="0 0 24 24"
		>
			<path
				stroke-linecap="round"
				stroke-linejoin="round"
				stroke-width="1"
				d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
			></path>
		</svg>
		<h2 class="text-2xl font-semibold text-gray-900 mb-2">No Workspace Yet</h2>
		<p class="text-gray-600 mb-6">
			Get started by creating your first workspace and connecting to Fly.io
		</p>
		<button
			onclick={onAddWorkspace}
			class="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
		>
			Create Workspace
		</button>
	</div>
</div>
