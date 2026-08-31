/*
 * Minimal typings for the WebMCP browser API.
 *
 * The July 2026 spec update moved the surface from
 * `navigator.modelContext` to `document.modelContext` (tools belong to
 * a document/page). We target `document.modelContext` and fall back to
 * `navigator.modelContext` for older browsers/extensions.
 *
 * The API is still unstable across implementations, so the types here
 * are deliberately loose:
 *  - `registerTool` may return nothing, a Promise, or a registration
 *    handle carrying an `unregister()` method.
 *  - `unregisterTool(name)` exists in some builds and not others.
 * `useWebMCPTool` copes with all of these shapes.
 *
 * This app only *registers* tools. Discovering and executing them is
 * done through `document.modelContext` itself (getTools / executeTool)
 * — there is no app-level mirror of the tool set.
 */

export type JSONSchema = {
  type: 'object'
  properties?: Record<string, unknown>
  required?: string[]
  additionalProperties?: boolean
}

export type ToolResult = {
  content: Array<{ type: 'text'; text: string }>
  isError?: boolean
}

export type WebMCPToolDefinition = {
  name: string
  description: string
  inputSchema: JSONSchema
  execute: (args: Record<string, unknown>) => ToolResult | Promise<ToolResult>
}

export type ToolRegistrationHandle = {
  unregister?: () => void
}

/** A tool as surfaced to consumers by `getTools()`. */
export type DiscoveredTool = {
  name: string
  description?: string
  inputSchema?: JSONSchema
}

export type ModelContext = {
  // --- page side: declare tools (what this app uses) ---
  registerTool: (
    tool: WebMCPToolDefinition,
  ) => void | ToolRegistrationHandle | Promise<void | ToolRegistrationHandle>
  unregisterTool?: (name: string) => void

  // --- consumer side: discover + run tools ---
  // The official way to invoke a registered tool by hand:
  //   const [t] = document.modelContext.getTools().filter(x => x.name === 'add_node')
  //   await document.modelContext.executeTool(t, JSON.stringify({ type: 'process', label: 'X' }))
  getTools?: () => DiscoveredTool[]
  executeTool?: (
    tool: DiscoveredTool | string,
    argsJson: string,
    options?: { signal?: AbortSignal },
  ) => Promise<unknown>
}

declare global {
  interface Document {
    modelContext?: ModelContext
  }
  interface Navigator {
    modelContext?: ModelContext
  }
}

export function getModelContext(): ModelContext | null {
  if (typeof document !== 'undefined' && document.modelContext) {
    return document.modelContext
  }
  if (typeof navigator !== 'undefined' && navigator.modelContext) {
    return navigator.modelContext
  }
  return null
}

/** JSON payload → the MCP text-content result shape. */
export function toolResult(payload: unknown, isError = false): ToolResult {
  return {
    content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
    isError,
  }
}
