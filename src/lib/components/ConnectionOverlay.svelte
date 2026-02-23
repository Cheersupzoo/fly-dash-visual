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

	/** Approximate node center and size for the full card (not just title). min-w-48 = 192px; full height = padding + title + status + healthy. */
	const NODE_CENTER_X = 96;
	const NODE_CENTER_Y = 36;
	/** Full node card bounds for edge connection points (entire node, not just title area). */
	const NODE_WIDTH = 192;
	const NODE_HEIGHT = 72;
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

	/** Get the (x, y) point on a node's boundary for the given side (midpoint of that edge). */
	function getPointOnNodeBoundary(
		nodeX: number,
		nodeY: number,
		position: (typeof Position)[keyof typeof Position]
	): { x: number; y: number } {
		switch (position) {
			case Position.Top:
				return { x: nodeX + NODE_WIDTH / 2, y: nodeY };
			case Position.Right:
				return { x: nodeX + NODE_WIDTH, y: nodeY + NODE_HEIGHT / 2 };
			case Position.Bottom:
				return { x: nodeX + NODE_WIDTH / 2, y: nodeY + NODE_HEIGHT };
			case Position.Left:
				return { x: nodeX, y: nodeY + NODE_HEIGHT / 2 };
			default:
				return { x: nodeX + NODE_CENTER_X, y: nodeY + NODE_CENTER_Y };
		}
	}

	function getPathD(
		sourceX: number,
		sourceY: number,
		targetX: number,
		targetY: number,
		edgeType: ConnectionEdgeType,
		pos?: { sourcePosition: (typeof Position)[keyof typeof Position]; targetPosition: (typeof Position)[keyof typeof Position] }
	): string {
		const resolvedPos = pos ?? getSourceTargetPosition(sourceX, sourceY, targetX, targetY);
		const params = {
			sourceX,
			sourceY,
			targetX,
			targetY,
			sourcePosition: resolvedPos.sourcePosition,
			targetPosition: resolvedPos.targetPosition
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
				const sourceCenterX = source.position.x + NODE_CENTER_X;
				const sourceCenterY = source.position.y + NODE_CENTER_Y;
				const targetCenterX = target.position.x + NODE_CENTER_X;
				const targetCenterY = target.position.y + NODE_CENTER_Y;
				const pos = getSourceTargetPosition(sourceCenterX, sourceCenterY, targetCenterX, targetCenterY);
				const sourcePoint = getPointOnNodeBoundary(source.position.x, source.position.y, pos.sourcePosition);
				const targetPoint = getPointOnNodeBoundary(target.position.x, target.position.y, pos.targetPosition);
				const edgeType = c.edgeType ?? 'bezier';
				return {
					id: c.id,
					d: getPathD(sourcePoint.x, sourcePoint.y, targetPoint.x, targetPoint.y, edgeType, pos),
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
