import type { Node } from '@xyflow/react'

/* The five custom node kinds understood by the canvas + (later) the agent. */
export type FlowNodeType =
  | 'start_end'
  | 'process'
  | 'decision'
  | 'io'
  | 'note'

export type StartEndData = {
  label: string
  variant: 'start' | 'end'
}

export type ProcessData = {
  label: string
  description?: string
}

export type DecisionData = {
  label: string
  condition?: string
}

export type IoData = {
  label: string
  description?: string
}

export type NoteData = {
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
