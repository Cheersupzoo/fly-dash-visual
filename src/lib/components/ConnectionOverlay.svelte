<script lang="ts">
	import { ViewportPortal, getBezierPath, getStraightPath, getSmoothStepPath, Position } from '@xyflow/svelte';
	import { CONNECTION_COLOR_HEX } from '$lib/stores/workspace.svelte';
	import type { Workspace, ConnectionEdgeType } from '$lib/stores/workspace.svelte';

	interface Props {
		workspace: Workspace | undefined;
		editMode: boolean;
		onConnectionOpen: (connectionId: string, event: MouseEvent) => void;
	}

	let { workspace, editMode = false, onConnectionOpen }: Props = $props();

	/** Approximate node center offset (node cards are ~min-w-48 and have padding) */
	const NODE_CENTER_X = 96;
	const NODE_CENTER_Y = 24;
	/** Normal line thickness; hit box in edit mode is this × 5 */
	const STROKE_WIDTH = 2;
	const HIT_BOX_STROKE_WIDTH = STROKE_WIDTH * 5;

	function getSourceTargetPosition(
		sourceX: number,
		sourceY: number,
		targetX: number,
		targetY: number
	): { sourcePosition: (typeof Position)[keyof typeof Position]; targetPosition: (typeof Position)[keyof typeof Position] } {
		const dx = targetX - sourceX;
		const dy = targetY - sourceY;
		if (Math.abs(dx) >= Math.abs(dy)) {
			return dx >= 0 ? { sourcePosition: Position.Right, targetPosition: Position.Left } : { sourcePosition: Position.Left, targetPosition: Position.Right };
		}
		return dy >= 0 ? { sourcePosition: Position.Bottom, targetPosition: Position.Top } : { sourcePosition: Position.Top, targetPosition: Position.Bottom };
	}

	function getPathD(
		sourceX: number,
		sourceY: number,
		targetX: number,
		targetY: number,
		edgeType: ConnectionEdgeType
	): string {
		const pos = getSourceTargetPosition(sourceX, sourceY, targetX, targetY);
		const params = {
			sourceX,
			sourceY,
			targetX,
			targetY,
			sourcePosition: pos.sourcePosition,
			targetPosition: pos.targetPosition
		};
		switch (edgeType) {
			case 'straight': {
				const [path] = getStraightPath(params);
				return path;
			}
			case 'step': {
				const [path] = getSmoothStepPath({ ...params, borderRadius: 0 });
				return path;
			}
			case 'smoothstep': {
				const [path] = getSmoothStepPath(params);
				return path;
			}
			default: {
				const [path] = getBezierPath(params);
				return path;
			}
		}
	}

	let connectionPaths = $derived.by(() => {
		if (!workspace?.connections?.length) return [];
		const appById = new Map(workspace.apps.map((a) => [a.id, a]));
		return workspace.connections
			.map((c) => {
				const source = appById.get(c.sourceId);
				const target = appById.get(c.targetId);
				if (!source?.position || !target?.position) return null;
				const x1 = source.position.x + NODE_CENTER_X;
				const y1 = source.position.y + NODE_CENTER_Y;
				const x2 = target.position.x + NODE_CENTER_X;
				const y2 = target.position.y + NODE_CENTER_Y;
				const edgeType = c.edgeType ?? 'bezier';
				return {
					id: c.id,
					d: getPathD(x1, y1, x2, y2, edgeType),
					stroke: CONNECTION_COLOR_HEX[c.color]
				};
			})
			.filter((conn): conn is NonNullable<typeof conn> => conn != null);
	});

	function handlePathEvent(conn: { id: string }, e: MouseEvent) {
		e.preventDefault();
		e.stopPropagation();
		onConnectionOpen(conn.id, e);
	}

	function handlePathKeydown(conn: { id: string }, e: KeyboardEvent) {
		if (e.key !== 'Enter' && e.key !== ' ') return;
		e.preventDefault();
		const pathEl = (e.currentTarget as SVGPathElement);
		const rect = pathEl.getBoundingClientRect();
		onConnectionOpen(conn.id, new MouseEvent('click', { clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 }));
	}
</script>

{#if connectionPaths.length > 0}
	<ViewportPortal target={editMode ? 'front' : 'back'}>
		<svg
			class="connection-overlay"
			style="position: absolute; left: 0; top: 0; width: 100%; height: 100%; overflow: visible; {editMode
				? ''
				: 'pointer-events: none;'}"
			aria-hidden="true"
		>
			<g style={editMode ? 'pointer-events: none' : ''}>
				{#if editMode}
					<!-- Invisible hit box (5x thickness) for easier clicking in edit mode -->
					{#each connectionPaths as conn (conn.id)}
						<path
							data-connection-id={conn.id}
							data-hitbox
							d={conn.d}
							stroke="transparent"
							stroke-width={HIT_BOX_STROKE_WIDTH}
							fill="none"
							stroke-linecap="round"
							style="pointer-events: stroke; cursor: pointer;"
							role="button"
							aria-label="Select connection to change color or delete"
							onclick={(e) => handlePathEvent(conn, e)}
							oncontextmenu={(e) => handlePathEvent(conn, e)}
							onkeydown={(e) => handlePathKeydown(conn, e)}
						/>
					{/each}
				{/if}
				<!-- Visible line (normal thickness) -->
				{#each connectionPaths as conn (conn.id)}
					<path
						data-connection-id={conn.id}
						d={conn.d}
						stroke={conn.stroke}
						stroke-width={STROKE_WIDTH}
						fill="none"
						stroke-linecap="round"
						style={editMode ? 'pointer-events: none;' : ''}
					/>
				{/each}
			</g>
		</svg>
	</ViewportPortal>
{/if}
