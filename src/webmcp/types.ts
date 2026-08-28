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

export type ModelContext = {
  registerTool: (
    tool: WebMCPToolDefinition,
  ) => void | ToolRegistrationHandle | Promise<void | ToolRegistrationHandle>
  unregisterTool?: (name: string) => void
}

export function getModelContext(): ModelContext | null {
  if (typeof document !== 'undefined' && 'modelContext' in document) {
    return (document as unknown as { modelContext: ModelContext }).modelContext
  }
  if (typeof navigator !== 'undefined' && 'modelContext' in navigator) {
    return (navigator as unknown as { modelContext: ModelContext }).modelContext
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
