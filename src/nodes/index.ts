import type { NodeTypes } from '@xyflow/react'
import { DecisionNode } from './DecisionNode'
import { IoNode } from './IoNode'
import { NoteNode } from './NoteNode'
import { ProcessNode } from './ProcessNode'
import { StartEndNode } from './StartEndNode'

/* Passed to <ReactFlow nodeTypes={...} /> */
export const nodeTypes: NodeTypes = {
  start_end: StartEndNode,
  process: ProcessNode,
  decision: DecisionNode,
  io: IoNode,
  note: NoteNode,
}

export * from './types'
