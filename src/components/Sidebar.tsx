import type { DragEvent } from 'react'
import { DND_MIME, shapeCatalog } from '../nodes/shapeCatalog'
import type { FlowNodeType } from '../nodes/types'

function onDragStart(event: DragEvent<HTMLDivElement>, type: FlowNodeType) {
  event.dataTransfer.setData(DND_MIME, type)
  // Fallback for browsers that only expose text/plain mid-drag.
  event.dataTransfer.setData('text/plain', type)
  event.dataTransfer.effectAllowed = 'move'
}

/*
 * Left sidebar — shape palette. Drag an item onto the canvas to add
 * a node (see FlowCanvas onDrop). No wiring back to the store here;
 * the drag payload is just the node type string.
 */
export function Sidebar() {
  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-border bg-panel">
      <div className="border-b border-border-soft px-4 py-4">
        <h1 className="text-sm font-semibold tracking-tight text-content">
          Flowline
        </h1>
        <p className="mt-0.5 text-xs text-faint">Node canvas · human + agent</p>
      </div>

      <div className="px-4 py-3 text-[10px] font-semibold uppercase tracking-wider text-faint">
        Shapes
        <span className="ml-1 lowercase tracking-normal text-faint/80">
          — drag onto the canvas
        </span>
      </div>

      <div className="flex flex-col gap-1.5 px-3 pb-4">
        {shapeCatalog.map(({ type, name, hint, Glyph }) => (
          <div
            key={type}
            draggable
            onDragStart={(e) => onDragStart(e, type)}
            className="group flex cursor-grab items-center gap-3 rounded-md border border-border-soft bg-surface px-3 py-2.5 transition-colors hover:border-border hover:bg-elevated active:cursor-grabbing"
          >
            <span className="flex h-8 w-9 shrink-0 items-center justify-center rounded border border-border-soft bg-panel text-muted group-hover:text-accent">
              <Glyph className="w-6" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium text-content">
                {name}
              </span>
              <span className="block truncate text-xs text-faint">{hint}</span>
            </span>
          </div>
        ))}
      </div>

      <div className="flex-1" />
    </aside>
  )
}
