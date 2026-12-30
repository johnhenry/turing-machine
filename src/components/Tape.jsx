import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Tooltip, { HelpIcon } from './Tooltip.jsx';
import { BLANK, clampSymbol, readCell } from '../machine/core.js';

const MAX_CELLS = 11;
const GAP = 4;

function TapeCell({ symbol, index, isHead, stepCount, multiChar, disabled, onEdit, onMoveHead }) {
  const [draft, setDraft] = useState(null); // null when not editing
  const draftRef = useRef(null);
  const cellRef = useRef(null);
  const inputRef = useRef(null);
  const refocus = useRef(false);
  const editing = draft !== null && !disabled;

  useEffect(() => {
    if (editing) inputRef.current?.select();
    else if (refocus.current) {
      refocus.current = false;
      cellRef.current?.focus();
    }
  }, [editing]);

  // A short pulse on the cell the head has just arrived at.
  useEffect(() => {
    if (!isHead || !stepCount || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    cellRef.current?.animate?.([{ scale: 1 }, { scale: 1.1 }, { scale: 1 }], { duration: 200 });
  }, [isHead, stepCount]);

  const setValue = value => {
    draftRef.current = value;
    setDraft(value);
  };

  const finish = (save, keepFocus) => {
    const value = draftRef.current;
    if (value === null) return;
    draftRef.current = null;
    refocus.current = keepFocus;
    setDraft(null);
    const next = value || BLANK;
    if (save && next !== symbol) onEdit(index, next);
  };

  const beginEdit = () => !disabled && setValue(symbol);
  const classes = ['cell', isHead && 'head', symbol === BLANK && 'blank', [...symbol].length > 2 && 'long']
    .filter(Boolean).join(' ');
  const label = `Cell ${index}: ${symbol === BLANK ? 'blank' : symbol}. ${isHead ? 'Under the head. Edit' : 'Move head here'}`;

  let cell;
  if (editing) {
    cell = (
      <div className={classes} ref={cellRef}>
        <input
          ref={inputRef}
          className="cell-input"
          aria-label={`Symbol in cell ${index}`}
          value={draft}
          autoCapitalize="off"
          autoCorrect="off"
          onChange={event => setValue(clampSymbol(event.target.value, multiChar))}
          onBlur={() => finish(true, false)}
          onKeyDown={event => {
            if (event.key === 'Enter' || event.key === 'Escape') {
              event.preventDefault();
              finish(event.key === 'Enter', true);
            }
          }}
        />
      </div>
    );
  } else {
    cell = (
      <Tooltip
        position="bottom"
        text={disabled ? '' : isHead
          ? 'Click to edit symbol, or use ← → buttons to move head'
          : 'Click to move head here. Double-click to edit.'}
      >
        <button
          type="button"
          ref={cellRef}
          className={classes}
          aria-label={label}
          aria-current={isHead ? 'true' : undefined}
          title={[...symbol].length > 2 ? symbol : undefined}
          disabled={disabled}
          onClick={() => (isHead ? beginEdit() : onMoveHead(index))}
          onDoubleClick={beginEdit}
        >
          {symbol}
        </button>
      </Tooltip>
    );
  }

  return (
    <div className="cell-slot">
      {isHead && (
        <div className="head-marker" aria-hidden="true">
          <span className="head-label">HEAD</span>
          <span className="head-arrow" />
        </div>
      )}
      {cell}
      <span className="cell-index" aria-hidden="true">{index}</span>
    </div>
  );
}

/** As many cells as fit, always an odd number so the head stays in the middle. */
function useCellCount() {
  const ref = useRef(null);
  const [layout, setLayout] = useState({ count: MAX_CELLS, narrow: false });

  useLayoutEffect(() => {
    const element = ref.current;
    const measure = () => {
      const width = element.clientWidth;
      if (!width) return;
      const narrow = width < 480;
      const cell = narrow ? 42 : 52;
      let count = Math.min(MAX_CELLS, Math.max(3, Math.floor((width + GAP) / (cell + GAP))));
      if (count % 2 === 0) count--;
      setLayout(previous => (previous.count === count && previous.narrow === narrow ? previous : { count, narrow }));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return [ref, layout];
}

export default function Tape({ tape, head, stepCount, multiChar, disabled, onEdit, onMoveHead }) {
  const [ref, { count, narrow }] = useCellCount();
  const start = head - Math.floor(count / 2);

  return (
    <section className="panel tape-panel" aria-label="Tape">
      <div className="panel-bar">
        <h2 className="panel-title">
          Infinite Tape
          <HelpIcon text="Click a cell to move the head there. Click the head cell (or double-click any cell) to edit it. Use ← → buttons to nudge the head." />
        </h2>
        <div className="row">
          <Tooltip text="Move head left">
            <button type="button" className="button nudge" disabled={disabled} onClick={() => onMoveHead(head - 1)}>
              ← Head
            </button>
          </Tooltip>
          <Tooltip text="Move head right">
            <button type="button" className="button nudge" disabled={disabled} onClick={() => onMoveHead(head + 1)}>
              Head →
            </button>
          </Tooltip>
        </div>
      </div>
      <div ref={ref} className={narrow ? 'tape narrow' : 'tape'}>
        {Array.from({ length: count }, (_, i) => {
          const index = start + i;
          return (
            <TapeCell
              key={index}
              index={index}
              symbol={readCell(tape, index)}
              isHead={index === head}
              stepCount={stepCount}
              multiChar={multiChar}
              disabled={disabled}
              onEdit={onEdit}
              onMoveHead={onMoveHead}
            />
          );
        })}
      </div>
    </section>
  );
}
