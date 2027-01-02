import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import type { DiagramSpec } from '../../dist/index.js'
import { Diagram, type DiagramProps } from '../../dist/diagram/index.js'

const query = new URLSearchParams(location.search)
const chain = Array.from({ length: 8 }, (_, index) => `n${index}`)
const nodes = [
  { id: 'a', label: 'Source', weight: 'primary' as const, description: 'First node.' },
  { id: 'b', label: 'Target', description: 'Second node.' },
  ...(query.has('wide')
    ? chain.map((id) => ({ id, label: id, description: id }))
    : [{ id: 'alone', label: 'Alone', description: 'No relations.' }]),
]
const spec: DiagramSpec = {
  type: 'flowchart',
  direction: 'left-right',
  caption: 'Fixture',
  legend: { main: 'Main', branch: 'Branch' },
  nodes,
  edges: [
    { from: 'a', to: 'b', variant: 'main' as const },
    ...(query.has('wide') ? chain.map((id, i) => ({ from: i ? chain[i - 1] : 'b', to: id })) : []),
  ],
}
const host = window as unknown as { changes: unknown[]; dropLast: () => void }
host.changes = []

function Page() {
  const [current, setCurrent] = useState(spec)
  host.dropLast = () => setCurrent({ ...spec, nodes: nodes.slice(0, -1) } as DiagramSpec)
  return (
    <Diagram
      spec={current}
      visuals={{ a: { source: 'svgl', key: 'mcp' } }}
      theme={(query.get('theme') as DiagramProps['theme']) ?? undefined}
      fit={(query.get('fit') as DiagramProps['fit']) ?? undefined}
      onSelectedNodeChange={(id) => host.changes.push(id)}
    />
  )
}
createRoot(document.getElementById('root')!).render(<Page />)
