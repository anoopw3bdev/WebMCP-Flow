# EasyFloww

A small flowchart builder for the browser. Drag shapes onto a canvas, wire
them together, label them, export the result.

The reason it exists is the other half: the canvas is exposed to AI agents
through [WebMCP](https://github.com/webmachinelearning/webmcp), so an
assistant can read and edit the same diagram you're working on, live, and
you can see exactly what it changed. Agent edits get a brief amber glow and
an "Agent" badge so nothing moves behind your back.

Built with Vite, React 19, TypeScript, [React Flow](https://reactflow.dev/)
(`@xyflow/react` v12), Tailwind v4, and Zustand.

## Running it

```bash
npm install
npm run dev        # http://localhost:5173
```

Other scripts:

```bash
npm run build      # tsc -b && vite build
npm run preview    # serve the production build
npm run lint       # oxlint
```

No environment variables, no backend. Everything lives in `localStorage`.

## What it does

- **Five node types** — start/end, process, decision (diamond, yes/no
  branches), input/output, and note (annotation only, no connectors).
- **Multiple flows** as browser-style tabs. Each is saved separately;
  double-click a tab to rename, use the copy icon to duplicate.
- **Node config panel** on the right for the selected node — label,
  description/condition, and a border-colour marker.
- **Share** (the modal in the top bar) has four ways out, none needing a
  server:
  - *Copy link* — the whole flow is compressed into the URL with
    `lz-string`. Opening it imports a **snapshot** into the recipient's own
    browser; it's not a live link, and there's a size cap with a warning.
  - *Copy PNG* — image straight to the clipboard (falls back to a download
    where the browser won't allow the clipboard write).
  - *Copy as JSON* — the `{ name, nodes, edges }` shape the tools use.
  - *Copy as description* — a plain-English walk of the graph, for pasting
    into a chat with an assistant.
- **Export as PNG** — standalone download button, diagram only, framed to
  fit.

## How the AI integration works

On load, the app registers ~10 tools on `document.modelContext`
(`get_flow_state`, `add_node`, `connect_nodes`, `move_node`,
`update_node_config`, `delete_node`, `insert_node_between`, `remove_edge`,
`clone_flow`, `export_flow_as_png`). Any WebMCP-aware agent can discover
them with `getTools()` and run them with `executeTool()`.

The important design rule: **the tools have no logic of their own.**
`add_node` calls the exact same store action the sidebar drag-and-drop
calls; `connect_nodes` calls the same one the mouse does. The only
difference is that every tool passes `by: 'agent'`, which is what stamps
`lastEditedBy` on the node and triggers the glow. There's no separate
"agent path" that could drift from the human one, skip validation, or
corrupt state — and there's no automation detection, so a synthetic click
that goes through the UI is treated as a human edit, on purpose.

The left sidebar has a "WebMCP Tools" panel that lists what's currently
registered, with each tool's schema, so you can see what an agent has to
work with.

## Architecture

```
src/
  store/flowStore.ts     single source of truth — see below
  nodes/                  the 5 node components + shared types
    types.ts               node data shapes, defaults, border presets
    useAgentEditGlow.ts    component-local timer for the agent-edit glow
    shapeCatalog.tsx       sidebar drag source
  edges/FlowEdge.tsx     custom bezier edge (agent dash, inline delete)
  webmcp/
    useWebMCPTool.ts       registration lifecycle (ref-counted, survives
                           StrictMode double-mount + HMR)
    useCanvasTools.ts      the tool definitions
    toolRegistry.ts        observable mirror of registered tools, for the
                           in-app "WebMCP Tools" list
    types.ts               loose typings for the still-unstable WebMCP API
  lib/
    flowShare.ts           serialize / compress / validate for share links
    flowDescribe.ts         graph → plain-English summary
    useLoadSharedFlow.ts    reads ?flow= on startup, imports once
  components/             canvas, sidebar, tabs, config panel, share modal
```

**State.** `flowStore` is a vanilla Zustand store with the `persist`
middleware. It holds `flows` (keyed by id), `flowOrder` for the tab bar,
and `activeFlowId`. Every graph mutation runs through a `patchActive`
helper and touches the active flow only — an agent working in one tab
can't reach into another. Transient React Flow flags and the agent-edit
markers are stripped before anything is written to `localStorage`, so a
reload never shows a stale glow.

**Provenance.** Each mutating action (`addNode`, `addEdge`, `moveNode`,
`updateNodeConfig`, `insertNodeBetween`) takes an optional
`by: 'user' | 'agent'`, defaulting to `'user'`. UI call sites omit it;
WebMCP tools hardcode `'agent'`. That single tag drives the whole
highlight system in `useAgentEditGlow` + the CSS in `index.css`.

**Rendering.** React Flow owns the canvas. `nodeTypes` / `edgeTypes` map
the string types to the components in `nodes/` and `edges/`. The store's
`onNodesChange` / `onEdgesChange` / `onConnect` are wired straight to
`<ReactFlow>` so drag, select, and connect behave exactly as the library
intends.

## Known limitations

- Share links are snapshots. They don't sync, and a very large flow won't
  fit in a URL (the modal warns you).
- WebMCP is a moving target; the typings in `webmcp/types.ts` are
  deliberately permissive and the registration code tolerates several API
  shapes.
- Everything is per-browser. "Clear all data" really does wipe it.

## License

MIT — see [LICENSE](LICENSE).
