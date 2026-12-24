import type { DiagramSpec } from '@aesthc/diagram-lib'
import { DiagramCanvas } from '@aesthc/diagram-lib/canvas'
import { layoutDiagram } from '@aesthc/diagram-lib/layouts'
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

const ignore = () => {}

export function RequestFlow() {
  return (
    <DiagramCanvas
      layout={layoutDiagram(spec)}
      ariaLabel={spec.caption}
      instanceId="request-flow"
      nodeVisuals={{}}
      highlight={null}
      activeNodeId={null}
      focusedNodeId={null}
      selectedNodeId={null}
      onTooltipNodeChange={ignore}
      onFocusNode={ignore}
      onSelectNode={ignore}
      onDismissNode={ignore}
    />
  )
}
