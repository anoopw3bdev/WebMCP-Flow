import { useState, type DragEvent } from 'react'
import { DND_MIME, shapeCatalog } from '../nodes/shapeCatalog'
import type { FlowNodeType } from '../nodes/types'
import { useRegisteredTools } from '../webmcp/toolRegistry'
import { WebMcpToolsModal } from './WebMcpToolsModal'

function onDragStart(event: DragEvent<HTMLDivElement>, type: FlowNodeType) {
  event.dataTransfer.setData(DND_MIME, type)
  // Fallback for browsers that only expose text/plain mid-drag.
  event.dataTransfer.setData('text/plain', type)
  event.dataTransfer.effectAllowed = 'move'
}

/*
 * Left sidebar — shape palette + a read-only "WebMCP Tools" section
 * (opens a modal describing the tools this page currently registers).
 */
export function Sidebar() {
  const [toolsOpen, setToolsOpen] = useState(false)
  const tools = useRegisteredTools()

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-border bg-panel">
      <div className="border-b border-border-soft px-4 py-4">
        <h1 className="text-sm font-semibold tracking-tight text-content">
          EasyFloww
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

      <div className="mt-auto border-t border-border-soft px-3 py-3">
        <button
          type="button"
          onClick={() => setToolsOpen(true)}
          className="group flex w-full items-center gap-3 rounded-md border border-border-soft bg-surface px-3 py-2.5 text-left transition-colors hover:border-border hover:bg-elevated"
        >
          <span className="flex h-8 w-9 shrink-0 items-center justify-center rounded border border-border-soft bg-panel text-muted group-hover:text-accent">
            <svg viewBox="0 0 20 20" className="w-5" aria-hidden>
              <path
                d="M7.5 5.5 4 10l3.5 4.5M12.5 5.5 16 10l-3.5 4.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5">
              <span className="text-sm font-medium text-content">
                WebMCP Tools
              </span>
              <span className="rounded-full bg-elevated px-1.5 text-[10px] font-semibold text-muted">
                {tools.length}
              </span>
            </span>
            <span className="block truncate text-xs text-faint">
              What agents can call
            </span>
          </span>
        </button>
      </div>

      {toolsOpen && (
        <WebMcpToolsModal onClose={() => setToolsOpen(false)} />
      )}
    </aside>
  )
}
