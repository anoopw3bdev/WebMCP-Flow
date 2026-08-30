import type { Node } from '@xyflow/react'

/* The five custom node kinds understood by the canvas + the agent. */
export type FlowNodeType = 'start_end' | 'process' | 'decision' | 'io' | 'note'

/* Runtime list of the node kinds — for validating imported/shared data. */
export const NODE_TYPES: readonly FlowNodeType[] = [
  'start_end',
  'process',
  'decision',
  'io',
  'note',
]

/* Who last touched a node/edge — drives the agent-edit glow treatment. */
export type EditSource = 'agent' | 'user'

/* How long the agent-edit glow / badge stays up after the change. */
export const AGENT_EDIT_WINDOW_MS = 2200

/* Attached to node data (and edge data) by the store's mutation actions. */
export type EditMeta = {
  lastEditedBy?: EditSource | null
  lastEditedAt?: number | null
}

/*
 * Optional persistent visual marker on a node. `borderColor` is a CSS
 * colour string OR one of the preset names in BORDER_COLOR_PRESETS;
 * undefined / null means the node keeps its default border styling.
 */
export type NodeStyle = {
  borderColor?: string | null
}

export type StartEndData = EditMeta &
  NodeStyle & {
    label: string
    variant: 'start' | 'end'
  }

export type ProcessData = EditMeta &
  NodeStyle & {
    label: string
    description?: string
  }

export type DecisionData = EditMeta &
  NodeStyle & {
    label: string
    condition?: string
  }

export type IoData = EditMeta &
  NodeStyle & {
    label: string
    description?: string
  }

export type NoteData = EditMeta &
  NodeStyle & {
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

/* Named border-colour presets → the CSS colour actually rendered. */
export const BORDER_COLOR_PRESETS = {
  red: '#ef4444',
  amber: '#f59e0b',
  green: '#22c55e',
  blue: '#3b82f6',
  purple: '#a855f7',
} as const

export type BorderColorPreset = keyof typeof BORDER_COLOR_PRESETS

/*
 * Resolve a stored `borderColor` to a concrete CSS colour, or undefined
 * for "use the default border styling". Preset names win; any other
 * string is passed through as a raw CSS colour (an invalid one is
 * simply ignored by the browser, so it falls back to the default).
 */
export function resolveBorderColor(
  value: string | null | undefined,
): string | undefined {
  if (!value || typeof value !== 'string') return undefined
  const key = value.trim().toLowerCase()
  if (key in BORDER_COLOR_PRESETS) {
    return BORDER_COLOR_PRESETS[key as BorderColorPreset]
  }
  return value.trim() || undefined
}

/* Sensible starting data for a freshly created node of each type. */
export const defaultNodeData: Record<FlowNodeType, FlowNode['data']> = {
  start_end: { label: 'Start', variant: 'start' } satisfies StartEndData,
  process: { label: 'Process' } satisfies ProcessData,
  decision: { label: 'Decision', condition: '' } satisfies DecisionData,
  io: { label: 'Input / Output' } satisfies IoData,
  note: { label: 'Note' } satisfies NoteData,
}
