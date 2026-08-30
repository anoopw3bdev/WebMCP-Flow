import { ReactFlowProvider } from '@xyflow/react'
import { CanvasToolbar } from './components/CanvasToolbar'
import { FlowCanvas } from './components/FlowCanvas'
import { FlowTabs } from './components/FlowTabs'
import { NodeConfigPanel } from './components/NodeConfigPanel'
import { Sidebar } from './components/Sidebar'
import { useLoadSharedFlow } from './lib/useLoadSharedFlow'

function App() {
  useLoadSharedFlow()

  return (
    <ReactFlowProvider>
      <div className="flex h-screen w-screen overflow-hidden bg-canvas text-content">
        <Sidebar />
        <main className="flex h-full flex-1 flex-col">
          <FlowTabs />
          <div className="relative flex-1">
            <FlowCanvas />
            <CanvasToolbar />
            <NodeConfigPanel />
          </div>
        </main>
      </div>
    </ReactFlowProvider>
  )
}

export default App
