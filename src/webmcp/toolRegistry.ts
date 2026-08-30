import { useSyncExternalStore } from 'react'
import type { JSONSchema, WebMCPToolDefinition } from './types'

/*
 * App-level mirror of the WebMCP tools this page currently has
 * registered. `useWebMCPTool` writes here on every register /
 * unregister — same ref-counted lifecycle as the real
 * `document.modelContext` registration — so this reflects the live set
 * even when no browser modelContext is present (plain dev), and it
 * updates if any tool is conditionally mounted / unmounted.
 *
 * Read-only, informational — this holds the tool's name / description /
 * inputSchema, never its `execute`.
 */

export type RegisteredTool = {
  name: string
  description: string
  inputSchema: JSONSchema
}

const tools = new Map<string, RegisteredTool>()
const listeners = new Set<() => void>()
let snapshot: RegisteredTool[] = []

function emit() {
  // Insertion order = registration order (a sensible reading order).
  snapshot = Array.from(tools.values())
  for (const listener of listeners) listener()
}

export const toolRegistry = {
  register(tool: WebMCPToolDefinition) {
    tools.set(tool.name, {
      name: tool.name,
      description: tool.description,
      inputSchema: tool.inputSchema,
    })
    emit()
  },
  unregister(name: string) {
    if (tools.delete(name)) emit()
  },
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
  getSnapshot(): RegisteredTool[] {
    return snapshot
  },
}

/** Live list of every WebMCP tool this app currently has registered. */
export function useRegisteredTools(): RegisteredTool[] {
  return useSyncExternalStore(
    toolRegistry.subscribe,
    toolRegistry.getSnapshot,
    toolRegistry.getSnapshot,
  )
}
