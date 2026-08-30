import { useEffect, useState } from 'react'
import { useRegisteredTools, type RegisteredTool } from '../webmcp/toolRegistry'
import type { JSONSchema } from '../webmcp/types'

type Param = { name: string; type: string; required: boolean }

/* Turn a tool's inputSchema into a readable parameter list. */
function describeParams(schema: JSONSchema | undefined): Param[] {
  const props = (schema?.properties ?? {}) as Record<
    string,
    Record<string, unknown>
  >
  const required = new Set(schema?.required ?? [])

  return Object.entries(props).map(([name, def]) => {
    let type = (def.type as string | undefined) ?? 'any'
    if (Array.isArray(def.enum)) {
      type = `one of: ${(def.enum as unknown[]).join(' | ')}`
    } else if (def.type === 'object' && def.properties) {
      type = `object { ${Object.keys(def.properties as object).join(', ')} }`
    } else if (def.type === 'array') {
      const items = def.items as { type?: string } | undefined
      type = `${items?.type ?? 'any'}[]`
    }
    return { name, type, required: required.has(name) }
  })
}

function ToolCard({ tool }: { tool: RegisteredTool }) {
  const [rawOpen, setRawOpen] = useState(false)
  const params = describeParams(tool.inputSchema)

  return (
    <div className="rounded-lg border border-border bg-surface">
      <div className="border-b border-border-soft px-4 py-3">
        <code className="text-sm font-semibold text-content">{tool.name}</code>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          {tool.description}
        </p>
      </div>

      <div className="px-4 py-3">
        <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-faint">
          Parameters
        </div>
        {params.length === 0 ? (
          <p className="text-xs text-faint">No parameters.</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {params.map((p) => (
              <li key={p.name} className="flex flex-wrap items-baseline gap-x-2 text-xs">
                <code className="text-content">{p.name}</code>
                <span className="text-faint">{p.type}</span>
                {p.required ? (
                  <span className="rounded bg-accent/10 px-1 text-[10px] font-medium text-accent">
                    required
                  </span>
                ) : (
                  <span className="text-[10px] text-faint">optional</span>
                )}
              </li>
            ))}
          </ul>
        )}

        <button
          type="button"
          onClick={() => setRawOpen((v) => !v)}
          className="mt-2 text-[11px] text-faint underline-offset-2 hover:text-muted hover:underline"
        >
          {rawOpen ? 'Hide raw schema' : 'View raw schema'}
        </button>
        {rawOpen && (
          <pre className="mt-1.5 max-h-56 overflow-auto rounded-md border border-border-soft bg-panel px-3 py-2 text-[11px] leading-snug text-muted">
            {JSON.stringify(tool.inputSchema, null, 2)}
          </pre>
        )}
      </div>
    </div>
  )
}

/*
 * Read-only documentation of the WebMCP tools this page currently
 * exposes. The list comes from `useRegisteredTools()` (live), and the
 * modal mounts fresh on each open, so it never shows a stale snapshot.
 * Nothing here can execute a tool.
 *
 * `tools` is a plain array — a search/filter box would just filter it
 * before `.map`, no restructuring needed.
 */
export function WebMcpToolsModal({ onClose }: { onClose: () => void }) {
  const tools = useRegisteredTools()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6"
      onClick={onClose}
    >
      <div
        className="flex max-h-[80vh] w-full max-w-lg flex-col rounded-xl border border-border bg-panel shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border-soft px-5 py-3.5">
          <div>
            <h2 className="text-sm font-semibold text-content">WebMCP Tools</h2>
            <p className="text-xs text-faint">
              {tools.length} tool{tools.length === 1 ? '' : 's'} currently
              registered by this page
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded p-1 text-muted transition-colors hover:bg-elevated hover:text-content"
          >
            <svg viewBox="0 0 14 14" className="h-4 w-4" aria-hidden>
              <path
                d="M3 3l8 8M11 3l-8 8"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <div className="flex flex-col gap-3 overflow-y-auto px-5 py-4">
          {tools.length === 0 ? (
            <p className="text-sm text-faint">
              No tools are currently registered.
            </p>
          ) : (
            tools.map((t) => <ToolCard key={t.name} tool={t} />)
          )}
        </div>
      </div>
    </div>
  )
}
