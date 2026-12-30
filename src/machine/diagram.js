// Lays the states out on a circle and merges the rules between each pair into one edge.
import { parseKey } from './core.js';

export const NODE_RADIUS = 26;
const MARGIN = 115;
const LINE = 13;

export function layoutDiagram(states, transitions) {
  const radius = states.length < 2 ? 0 : Math.max(120, states.length * 36);
  const size = 2 * (radius + NODE_RADIUS + MARGIN);
  const center = size / 2;
  const nodes = states.map((id, i) => {
    // Start at the left and go clockwise.
    const angle = Math.PI + (2 * Math.PI * i) / Math.max(1, states.length);
    return { id, x: center + radius * Math.cos(angle), y: center + radius * Math.sin(angle) };
  });
  const byId = new Map(nodes.map(node => [node.id, node]));
  // The start arrow comes in from the side, clear of the outward loop and the inward edges.
  for (const node of nodes) {
    const angle = (radius ? Math.atan2(node.y - center, node.x - center) : -Math.PI / 2) - 1.35;
    const at = distance => `${node.x + distance * Math.cos(angle)},${node.y + distance * Math.sin(angle)}`;
    node.startPath = `M${at(NODE_RADIUS + 26)} L${at(NODE_RADIUS + 2)}`;
  }

  const edges = new Map();
  for (const [key, rule] of Object.entries(transitions)) {
    const [from, symbol] = parseKey(key);
    if (!byId.has(from) || !byId.has(rule.next)) continue;
    const id = `${from},${rule.next}`;
    if (!edges.has(id)) edges.set(id, { id, from, to: rule.next, rules: [] });
    edges.get(id).rules.push({ key, text: `${symbol}→${rule.write},${rule.move}` });
  }

  for (const edge of edges.values()) {
    const a = byId.get(edge.from);
    const b = byId.get(edge.to);
    const height = (edge.rules.length - 1) * LINE;
    if (a === b) {
      // A loop pointing away from the middle of the circle.
      const out = radius ? Math.atan2(a.y - center, a.x - center) : -Math.PI / 2;
      const at = (angle, distance) => [a.x + distance * Math.cos(angle), a.y + distance * Math.sin(angle)];
      const [sx, sy] = at(out - 0.45, NODE_RADIUS);
      const [ex, ey] = at(out + 0.45, NODE_RADIUS);
      const [c1x, c1y] = at(out - 0.6, NODE_RADIUS * 3.2);
      const [c2x, c2y] = at(out + 0.6, NODE_RADIUS * 3.2);
      edge.path = `M${sx},${sy} C${c1x},${c1y} ${c2x},${c2y} ${ex},${ey}`;
      const [lx, ly] = at(out, NODE_RADIUS * 3.3 + height / 2);
      edge.label = { x: lx, y: ly - height / 2 };
    } else {
      // Always bend to the same side of travel, so a->b and b->a separate.
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const length = Math.hypot(dx, dy);
      const bend = 36;
      const cx = (a.x + b.x) / 2 + (dy / length) * bend;
      const cy = (a.y + b.y) / 2 - (dx / length) * bend;
      const trim = (from, gap) => {
        const d = Math.hypot(cx - from.x, cy - from.y);
        return [from.x + ((cx - from.x) / d) * gap, from.y + ((cy - from.y) / d) * gap];
      };
      const [sx, sy] = trim(a, NODE_RADIUS);
      const [ex, ey] = trim(b, NODE_RADIUS + 2);
      edge.path = `M${sx},${sy} Q${cx},${cy} ${ex},${ey}`;
      edge.label = {
        x: (a.x + b.x) / 2 + (dy / length) * bend * 0.75,
        y: (a.y + b.y) / 2 - (dx / length) * bend * 0.75 - height / 2,
      };
    }
  }

  return { size, nodes, edges: [...edges.values()], lineHeight: LINE };
}
