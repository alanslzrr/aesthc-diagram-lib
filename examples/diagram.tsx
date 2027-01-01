import type { DiagramSpec } from '@aesthc/diagram-lib'
import { Diagram } from '@aesthc/diagram-lib/diagram'
import '@aesthc/diagram-lib/styles.css'

const spec: DiagramSpec = {
  type: 'flowchart',
  direction: 'left-right',
  caption: 'Request flow',
  legend: { main: 'Main path', branch: 'Alternative' },
  nodes: [
    { id: 'request', label: 'Request', description: 'Receives the request.' },
    { id: 'response', label: 'Response', description: 'Returns the response.' },
  ],
  edges: [{ id: 'reply', from: 'request', to: 'response', label: 'valid' }],
}

export function RequestFlow() {
  return <Diagram spec={spec} />
}
