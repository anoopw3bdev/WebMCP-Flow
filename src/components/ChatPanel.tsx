/*
 * Right chat panel — placeholder container.
 * The agent chat (WebMCP tool calls) will be built in a later step.
 */
export function ChatPanel() {
  return (
    <aside className="flex h-full w-80 shrink-0 flex-col border-l border-border bg-panel">
      <div className="border-b border-border-soft px-4 py-4">
        <h2 className="text-sm font-semibold tracking-tight text-content">
          Agent
        </h2>
        <p className="mt-0.5 text-xs text-faint">Chat coming soon</p>
      </div>
      <div className="flex-1" />
    </aside>
  )
}
