import { useEffect, useRef, useState } from 'react'
import { useFlowStore } from '../store/flowStore'
import { ExportPngButton } from './ExportPngButton'
import { ShareModal } from './ShareModal'

/*
 * Browser-style tab bar, one tab per flow. Click to switch,
 * double-click the label to rename, the copy icon to duplicate the
 * flow into a new tab, "×" to close (hidden when only one tab remains),
 * "+" to create a new empty flow.
 */
export function FlowTabs() {
  const flowOrder = useFlowStore((s) => s.flowOrder)
  const flows = useFlowStore((s) => s.flows)
  const activeFlowId = useFlowStore((s) => s.activeFlowId)
  const setActiveFlow = useFlowStore((s) => s.setActiveFlow)
  const createFlow = useFlowStore((s) => s.createFlow)
  const cloneFlow = useFlowStore((s) => s.cloneFlow)
  const closeFlow = useFlowStore((s) => s.closeFlow)
  const renameFlow = useFlowStore((s) => s.renameFlow)
  const clearAllData = useFlowStore((s) => s.clearAllData)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [shareOpen, setShareOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (editingId) inputRef.current?.select()
  }, [editingId])

  const startEditing = (id: string) => {
    setDraft(flows[id]?.name ?? '')
    setEditingId(id)
  }

  const commitEditing = () => {
    if (editingId) renameFlow(editingId, draft)
    setEditingId(null)
  }

  const handleClearAll = () => {
    const ok = window.confirm(
      'Permanently delete ALL flows and clear saved data?\n\n' +
        'This wipes every tab and the browser-stored copy. It cannot be undone.',
    )
    if (ok) clearAllData()
  }

  const canClose = flowOrder.length > 1

  return (
    <div className="flex items-stretch gap-1 border-b border-border bg-surface px-2 pt-1.5">
      {flowOrder.map((id) => {
        const flow = flows[id]
        if (!flow) return null
        const active = id === activeFlowId

        return (
          <div
            key={id}
            onClick={() => setActiveFlow(id)}
            onDoubleClick={() => startEditing(id)}
            className={[
              'group flex min-w-0 max-w-44 cursor-pointer items-center gap-1.5 rounded-t-md border border-b-0 px-3 py-1.5 text-xs transition-colors',
              active
                ? 'border-border bg-canvas text-content'
                : 'border-transparent bg-transparent text-muted hover:bg-panel hover:text-content',
            ].join(' ')}
          >
            {editingId === id ? (
              <input
                ref={inputRef}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onClick={(e) => e.stopPropagation()}
                onBlur={commitEditing}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitEditing()
                  if (e.key === 'Escape') setEditingId(null)
                }}
                className="w-28 rounded border border-accent/60 bg-surface px-1 py-0.5 text-xs text-content outline-none"
              />
            ) : (
              <span className="truncate">{flow.name}</span>
            )}

            {editingId !== id && (
              <button
                type="button"
                aria-label={`Duplicate ${flow.name}`}
                title="Duplicate this flow"
                onClick={(e) => {
                  e.stopPropagation()
                  cloneFlow(id)
                }}
                className="flex h-4 w-4 shrink-0 items-center justify-center rounded text-faint opacity-0 transition-opacity hover:bg-elevated hover:text-content group-hover:opacity-100"
              >
                <svg viewBox="0 0 12 12" className="h-3 w-3" aria-hidden>
                  <rect
                    x="3.75"
                    y="3.75"
                    width="6"
                    height="6"
                    rx="1"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.2"
                  />
                  <path
                    d="M2.25 8V2.25H8"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            )}

            {canClose && editingId !== id && (
              <button
                type="button"
                aria-label={`Close ${flow.name}`}
                onClick={(e) => {
                  e.stopPropagation()
                  closeFlow(id)
                }}
                className="-mr-1 flex h-4 w-4 shrink-0 items-center justify-center rounded text-faint opacity-0 transition-opacity hover:bg-elevated hover:text-content group-hover:opacity-100"
              >
                <svg viewBox="0 0 12 12" className="h-3 w-3" aria-hidden>
                  <path
                    d="M3 3l6 6M9 3l-6 6"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            )}
          </div>
        )
      })}

      <button
        type="button"
        aria-label="New flow"
        onClick={() => createFlow()}
        className="mb-1 ml-0.5 flex h-6 w-6 items-center justify-center self-center rounded text-muted transition-colors hover:bg-panel hover:text-content"
      >
        <svg viewBox="0 0 14 14" className="h-3.5 w-3.5" aria-hidden>
          <path
            d="M7 2v10M2 7h10"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </button>

      <div className="ml-auto mr-1 flex items-stretch gap-1">
        <button
          type="button"
          onClick={() => setShareOpen(true)}
          title="Share this flow (link or image)"
          className="mb-1 flex items-center gap-1 self-center rounded px-2 py-1 text-[11px] font-medium text-muted transition-colors hover:bg-panel hover:text-content"
        >
          <svg viewBox="0 0 14 14" className="h-3 w-3" aria-hidden>
            <path
              d="M4.5 7.5 9 5M4.5 6.5 9 9M10.5 4.5a1.5 1.5 0 1 0 0-.01M10.5 10.5a1.5 1.5 0 1 0 0-.01M3.5 7a1.5 1.5 0 1 0 0-.01"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          </svg>
          Share
        </button>
        <ExportPngButton />
        <button
          type="button"
          onClick={handleClearAll}
          title="Delete all flows and clear saved data"
          className="mb-1 self-center rounded px-2 py-1 text-[11px] font-medium text-faint transition-colors hover:bg-red-500/10 hover:text-red-400"
        >
          Clear all data
        </button>
      </div>

      {shareOpen && <ShareModal onClose={() => setShareOpen(false)} />}
    </div>
  )
}
