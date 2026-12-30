import { useEffect, useRef } from 'react';
import Tooltip, { HelpIcon } from './Tooltip.jsx';

const WINDOW = 100;

function SeekButton({ tip, label, className, disabled, onClick, children }) {
  return (
    <Tooltip text={tip}>
      <button type="button" className={`seek ${className}`} aria-label={label} disabled={disabled} onClick={onClick}>
        {children}
      </button>
    </Tooltip>
  );
}

function Entry({ step, entry, origin }) {
  if (!entry) {
    return (
      <span className="muted">
        <span className="log-number">{step}.</span>{' '}
        Initial state: <span className="goto">{origin.state}</span> at position <span className="log-number">{origin.head}</span>
      </span>
    );
  }
  return (
    <span>
      <span className="log-number">{step}.</span>{' '}
      <span className="goto">{entry.from}</span>{' '}
      <span className="read">&apos;{entry.read}&apos;</span>
      {' → '}
      <span className="write">&apos;{entry.write}&apos;</span>{' '}
      <span className="move">{entry.move}</span>{' '}
      <span className="goto">{entry.to}</span>
    </span>
  );
}

export default function History({ run, disabled, onSeek }) {
  const { entries, index, dropped, origin } = run;
  const logRef = useRef(null);
  const atStart = disabled || index <= 0;
  const atEnd = disabled || index >= entries.length;

  // Scroll the log itself only: scrollIntoView would also move the page.
  useEffect(() => {
    const log = logRef.current;
    const active = log?.querySelector('[aria-current="step"]');
    if (!active) return;
    const offset = active.getBoundingClientRect().top - log.getBoundingClientRect().top;
    if (offset < 0) log.scrollTop += offset;
    else if (offset + active.offsetHeight > log.clientHeight) log.scrollTop += offset + active.offsetHeight - log.clientHeight;
  }, [index, dropped]);

  const first = Math.max(0, index - WINDOW);
  const last = Math.min(entries.length, index + WINDOW);

  return (
    <section className="panel" aria-label="History and execution log">
      <h2 className="panel-title">
        History &amp; Execution Log
        <HelpIcon text="Use ←/→ keys or slider to navigate. Click any log entry to jump to that step. Home/End to jump to start/finish." />
      </h2>
      <div className="row history-slider">
        <SeekButton tip="Jump to beginning (Home)" label="Jump to beginning" className="small" disabled={atStart} onClick={() => onSeek(0)}>⏮</SeekButton>
        <SeekButton tip="Go back one step (←)" label="Back one step" className="" disabled={atStart} onClick={() => onSeek(index - 1)}>◀</SeekButton>
        <input
          type="range"
          aria-label="History position"
          min={dropped}
          max={dropped + entries.length}
          value={dropped + index}
          onChange={event => onSeek(Number(event.target.value) - dropped)}
          disabled={disabled || !entries.length}
        />
        <SeekButton tip="Go forward one step (→)" label="Forward one step" className="" disabled={atEnd} onClick={() => onSeek(index + 1)}>▶</SeekButton>
        <SeekButton tip="Jump to end (End)" label="Jump to end" className="small" disabled={atEnd} onClick={() => onSeek(entries.length)}>⏭</SeekButton>
      </div>
      <div className="step-of">
        Step {dropped + index} of {dropped + entries.length}
        {dropped > 0 && ` (history before step ${dropped} was discarded)`}
      </div>
      {!entries.length && !dropped && <p className="step-of">No steps yet. Press Step or Run to begin.</p>}
      <ol ref={logRef} className="log">
        {Array.from({ length: last - first + 1 }, (_, i) => {
          const position = first + i;
          const entry = position ? entries[position - 1] : null;
          const step = dropped + position;
          return (
            <li key={step}>
              <button
                type="button"
                className="log-entry"
                aria-current={position === index ? 'step' : undefined}
                disabled={disabled}
                onClick={() => onSeek(position)}
              >
                {!entry && dropped > 0
                  ? <span className="muted">{step}. Oldest step kept</span>
                  : <Entry step={step} entry={entry} origin={origin} />}
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
