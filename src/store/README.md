# store/

`flowStore.ts` — the canvas state, a vanilla Zustand store.

Holds multiple flows keyed by id (`flows`), an ordered `flowOrder` for
the tab bar, and `activeFlowId`. Every graph mutation (`addNode`,
`addEdge`, `moveNode`, `updateNodeConfig`, `deleteNode`,
`onNodesChange` / `onEdgesChange` / `onConnect`, `clearActiveFlow`)
operates on the active flow only. Tab actions: `createFlow`,
`closeFlow`, `renameFlow`, `setActiveFlow`.

Consumed by the canvas, shape sidebar, config panel, tab bar, and the
WebMCP tools. New flows start empty. All flows plus the active tab are
persisted to localStorage.
