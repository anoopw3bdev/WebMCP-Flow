import type { FC } from 'react'
import type { FlowNodeType } from './types'

/* MIME-ish key used on the drag dataTransfer payload. */
export const DND_MIME = 'application/easyfloww-node'

type ShapeGlyphProps = { className?: string }

function PillGlyph({ className }: ShapeGlyphProps) {
  return (
    <svg viewBox="0 0 28 20" className={className} aria-hidden>
      <rect
        x="1.5"
        y="4"
        width="25"
        height="12"
        rx="6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </svg>
  )
}

function RectGlyph({ className }: ShapeGlyphProps) {
  return (
    <svg viewBox="0 0 28 20" className={className} aria-hidden>
      <rect
        x="2.5"
        y="3"
        width="23"
        height="14"
        rx="2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </svg>
  )
}

function DiamondGlyph({ className }: ShapeGlyphProps) {
  return (
    <svg viewBox="0 0 28 20" className={className} aria-hidden>
      <path
        d="M14 2 L26 10 L14 18 L2 10 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function ParallelogramGlyph({ className }: ShapeGlyphProps) {
  return (
    <svg viewBox="0 0 28 20" className={className} aria-hidden>
      <path
        d="M7 3 L26 3 L21 17 L2 17 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function NoteGlyph({ className }: ShapeGlyphProps) {
  return (
    <svg viewBox="0 0 28 20" className={className} aria-hidden>
      <rect
        x="2.5"
        y="3"
        width="23"
        height="14"
        rx="2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeDasharray="3 2.5"
      />
    </svg>
  )
}

export type ShapeCatalogEntry = {
  type: FlowNodeType
  name: string
  hint: string
  /** Label applied to a freshly dropped node — edited later in the config panel. */
  defaultLabel: string
  Glyph: FC<ShapeGlyphProps>
}

export const shapeCatalog: ShapeCatalogEntry[] = [
  {
    type: 'start_end',
    name: 'Start / End',
    hint: 'Entry or exit point',
    defaultLabel: 'Start',
    Glyph: PillGlyph,
  },
  {
    type: 'process',
    name: 'Process',
    hint: 'A step that does work',
    defaultLabel: 'New Process',
    Glyph: RectGlyph,
  },
  {
    type: 'decision',
    name: 'Decision',
    hint: 'Branches Yes / No',
    defaultLabel: 'Condition?',
    Glyph: DiamondGlyph,
  },
  {
    type: 'io',
    name: 'Input / Output',
    hint: 'Read or emit data',
    defaultLabel: 'New I/O',
    Glyph: ParallelogramGlyph,
  },
  {
    type: 'note',
    name: 'Note',
    hint: 'Annotation, no connectors',
    defaultLabel: 'New note',
    Glyph: NoteGlyph,
  },
]

export const defaultLabelFor = (type: FlowNodeType): string =>
  shapeCatalog.find((s) => s.type === type)?.defaultLabel ?? 'Node'
