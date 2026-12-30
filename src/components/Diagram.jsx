import { useId, useMemo } from 'react';
import { layoutDiagram, NODE_RADIUS } from '../machine/diagram.js';
import { makeKey, readCell } from '../machine/core.js';

export default function Diagram({ machine, config }) {
  const { size, nodes, edges, lineHeight } = useMemo(
    () => layoutDiagram(machine.states, machine.transitions),
    [machine.states, machine.transitions],
  );
  const arrow = useId();
  const activeArrow = useId();
  const activeKey = makeKey(config.state, readCell(config.tape, config.head));
  const halts = state => machine.haltStates.includes(state);

  return (
    <details className="panel diagram-panel" open>
      <summary className="panel-title">State Diagram</summary>
      <div className="diagram-scroll">
        <svg
          className="diagram"
          viewBox={`0 0 ${size} ${size}`}
          style={{ maxWidth: size, minWidth: Math.min(size, 280 + nodes.length * 30) }}
          role="img"
          aria-label={`State diagram: ${nodes.length} states, current state ${config.state}. The transition editor lists every rule.`}
        >
          <defs>
            {[[arrow, 'arrow'], [activeArrow, 'arrow active']].map(([id, className]) => (
              <marker key={id} id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0,0 L10,5 L0,10 z" className={className} />
              </marker>
            ))}
          </defs>
          {edges.map(edge => {
            const active = edge.rules.some(rule => rule.key === activeKey);
            return <path key={edge.id} d={edge.path} className={active ? 'edge active' : 'edge'} markerEnd={`url(#${active ? activeArrow : arrow})`} />;
          })}
          {nodes.map(node => (
            <g key={node.id} className={['node', halts(node.id) && 'halt', node.id === config.state && 'current'].filter(Boolean).join(' ')}>
              <circle cx={node.x} cy={node.y} r={NODE_RADIUS} />
              {halts(node.id) && <circle cx={node.x} cy={node.y} r={NODE_RADIUS - 4} />}
              {node.id === machine.initialState && (
                <path d={node.startPath} className="start-arrow" markerEnd={`url(#${arrow})`} />
              )}
              <text x={node.x} y={node.y}>{node.id.length > 8 ? `${node.id.slice(0, 7)}…` : node.id}</text>
              <title>{node.id}</title>
            </g>
          ))}
          {edges.map(edge => edge.rules.map((rule, i) => (
            <text
              key={rule.key}
              className={rule.key === activeKey ? 'edge-label active' : 'edge-label'}
              x={edge.label.x}
              y={edge.label.y + i * lineHeight}
            >
              {rule.text}
            </text>
          )))}
        </svg>
      </div>
    </details>
  );
}
