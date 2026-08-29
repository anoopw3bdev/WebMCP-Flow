import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlow,
  useReactFlow,
} from '@xyflow/react'
import { useCallback, useEffect, type DragEvent } from 'react'
import { edgeTypes } from '../edges'
import { nodeTypes } from '../nodes'
import { DND_MIME, defaultLabelFor } from '../nodes/shapeCatalog'
import type { FlowNodeType } from '../nodes/types'
import {
  useActiveEdges,
  useActiveFlowId,
  useActiveNodes,
  useFlowStore,
} from '../store/flowStore'
import { useCanvasTools } from '../webmcp/useCanvasTools'
import { useExportPng } from './useExportPng'

const NODE_TYPES: FlowNodeType[] = [
  'start_end',
  'process',
  'decision',
  'io',
  'note',
]

const isFlowNodeType = (value: string): value is FlowNodeType =>
  (NODE_TYPES as string[]).includes(value)

export function FlowCanvas() {
  const activeFlowId = useActiveFlowId()
  const nodes = useActiveNodes()
  const edges = useActiveEdges()
  const onNodesChange = useFlowStore((s) => s.onNodesChange)
  const onEdgesChange = useFlowStore((s) => s.onEdgesChange)
  const onConnect = useFlowStore((s) => s.onConnect)
  const addNode = useFlowStore((s) => s.addNode)

  const { exportPng } = useExportPng()

  // Expose the canvas to external agents via WebMCP (same store actions).
  useCanvasTools(exportPng)

  const { screenToFlowPosition } = useReactFlow()

  // Delete / Backspace removes the currently selected edge(s). React
  // Flow's built-in delete key is turned off (`deleteKeyCode={null}`)
  // so this stays scoped to edges — node deletion is via the panel.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Backspace' && event.key !== 'Delete') return
      const el = document.activeElement
      if (
        el instanceof HTMLElement &&
        (el.tagName === 'INPUT' ||
          el.tagName === 'TEXTAREA' ||
          el.isContentEditable)
      ) {
        return
      }
      const state = useFlowStore.getState()
      const flow = state.flows[state.activeFlowId]
      const selectedEdges = flow?.edges.filter((e) => e.selected) ?? []
      if (selectedEdges.length === 0) return
      event.preventDefault()
      selectedEdges.forEach((e) => state.removeEdge(e.id))
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const onDragOver = useCallback((event: DragEvent) => {
    // Required for the drop event to fire.
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
  }, [])

  const onDrop = useCallback(
    (event: DragEvent) => {
      event.preventDefault()
      const raw =
        event.dataTransfer.getData(DND_MIME) ||
        event.dataTransfer.getData('text/plain')
      if (!isFlowNodeType(raw)) return

      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      })
      addNode(raw, position, { label: defaultLabelFor(raw) })
    },
    [screenToFlowPosition, addNode],
  )

  return (
    <ReactFlow
      key={activeFlowId}
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      edgeTypes={edgeTypes}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnect={onConnect}
      onDragOver={onDragOver}
      onDrop={onDrop}
      deleteKeyCode={null}
      fitView
      fitViewOptions={{ padding: 0.25 }}
      proOptions={{ hideAttribution: false }}
      colorMode="dark"
    >
      <Background
        variant={BackgroundVariant.Dots}
        gap={22}
        size={1}
        color="#2a2d36"
      />
      <Controls />
      <MiniMap
        pannable
        zoomable
        maskColor="rgba(10, 11, 14, 0.7)"
        nodeColor="#20222a"
        nodeStrokeColor="#3a3d46"
      />
    </ReactFlow>
  )
}
