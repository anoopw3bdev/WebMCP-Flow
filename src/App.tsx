import { ReactFlowProvider } from '@xyflow/react'
import { ChatPanel } from './components/ChatPanel'
import { FlowCanvas } from './components/FlowCanvas'
import { NodeConfigPanel } from './components/NodeConfigPanel'
import { Sidebar } from './components/Sidebar'

function App() {
  return (
    <ReactFlowProvider>
      <div className="flex h-screen w-screen overflow-hidden bg-canvas text-content">
        <Sidebar />
        <main className="relative h-full flex-1">
          <FlowCanvas />
          <NodeConfigPanel />
        </main>
        <ChatPanel />
      </div>
    </ReactFlowProvider>
  )
}

export default App
