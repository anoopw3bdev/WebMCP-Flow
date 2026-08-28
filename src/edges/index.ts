import type { EdgeTypes } from '@xyflow/react'
import { FlowEdge } from './FlowEdge'

/* Passed to <ReactFlow edgeTypes={...} />. Every edge uses `flow`. */
export const edgeTypes: EdgeTypes = {
  flow: FlowEdge,
}

/* Set on every edge the store creates. */
export const DEFAULT_EDGE_TYPE = 'flow'
