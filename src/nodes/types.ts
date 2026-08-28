import type { Node } from '@xyflow/react'

/* The five custom node kinds understood by the canvas + the agent. */
export type FlowNodeType = 'start_end' | 'process' | 'decision' | 'io' | 'note'

/* Who last touched a node/edge — drives the agent-edit glow treatment. */
export type EditSource = 'agent' | 'user'

/* How long the agent-edit glow / badge stays up after the change. */
export const AGENT_EDIT_WINDOW_MS = 2200

/* Attached to node data (and edge data) by the store's mutation actions. */
export type EditMeta = {
  lastEditedBy?: EditSource | null
  lastEditedAt?: number | null
}

export type StartEndData = EditMeta & {
  label: string
  variant: 'start' | 'end'
}

export type ProcessData = EditMeta & {
  label: string
  description?: string
}

export type DecisionData = EditMeta & {
  label: string
  condition?: string
}

export type IoData = EditMeta & {
  label: string
  description?: string
}

export type NoteData = EditMeta & {
  label: string
}

export type StartEndNode = Node<StartEndData, 'start_end'>
export type ProcessNode = Node<ProcessData, 'process'>
export type DecisionNode = Node<DecisionData, 'decision'>
export type IoNode = Node<IoData, 'io'>
export type NoteNode = Node<NoteData, 'note'>

export type FlowNode =
  | StartEndNode
  | ProcessNode
  | DecisionNode
  | IoNode
  | NoteNode

/* Sensible starting data for a freshly created node of each type. */
export const defaultNodeData: Record<FlowNodeType, FlowNode['data']> = {
  start_end: { label: 'Start', variant: 'start' } satisfies StartEndData,
  process: { label: 'Process' } satisfies ProcessData,
  decision: { label: 'Decision', condition: '' } satisfies DecisionData,
  io: { label: 'Input / Output' } satisfies IoData,
  note: { label: 'Note' } satisfies NoteData,
}
