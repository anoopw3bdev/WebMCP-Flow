# store/

`flowStore.ts` — the canvas state, a vanilla Zustand store.

Single source of truth for `nodes` / `edges` plus the graph
mutations (`addNode`, `updateNodeConfig`, `deleteNode`,
`onNodesChange` / `onEdgesChange` / `onConnect`). Consumed by the
canvas, shape sidebar, and config panel; the WebMCP agent will drive
the same actions in the next step.

Initial state lives in [`../data/initialFlow.ts`](../data/initialFlow.ts).
