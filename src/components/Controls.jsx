import { useState } from 'react';
import Tooltip from './Tooltip.jsx';

/** Slider position 0-100 to steps per second, on a log scale from 1 to 1000. */
export const stepsPerSecond = position => Math.round(1000 ** (position / 100));
export const MAX_STEP_LIMIT = 1_000_000;

export default function Controls({
  config, last, stopped, running, stepCount, speed, onSpeed, onRun, onPause, onStep, onReset, onRunToHalt, notice,
}) {
  const [limit, setLimit] = useState('10000');
  const ready = stopped.kind === 'ready';
  const statusText = stopped.kind === 'halted' ? '✓ HALTED'
    : stopped.kind === 'norule' ? '✕ NO RULE'
      : running ? '● RUNNING' : '○ READY';
  const statusDetail = stopped.kind === 'halted' ? `halted in “${stopped.state}”`
    : stopped.kind === 'norule' ? `no rule for (${stopped.state}, ${stopped.symbol})` : '';

  const runToHalt = () => {
    const value = Math.min(MAX_STEP_LIMIT, Math.max(1, Math.floor(Number(limit)) || 10000));
    setLimit(String(value));
    onRunToHalt(value);
  };

  return (
    <section className="panel controls" aria-label="Controls">
      <div className="control-bar">
        <div className="row wrap">
          {running ? (
            <Tooltip text="Pause execution (Enter)" position="bottom">
              <button type="button" className="button purple" onClick={onPause}>⏸ Pause</button>
            </Tooltip>
          ) : (
            <Tooltip text="Run continuously until halt (Enter)" position="bottom">
              <button type="button" className="button orange" onClick={onRun} disabled={!ready}>▶ Run</button>
            </Tooltip>
          )}
          <Tooltip text="Execute one step (Space)" position="bottom">
            <button type="button" className="button" onClick={onStep} disabled={running || !ready}>→ Step</button>
          </Tooltip>
          <Tooltip text="Back to the start tape, head and state (R). Your rules are kept." position="bottom">
            <button type="button" className="button danger" onClick={onReset}>↺ Reset</button>
          </Tooltip>
        </div>
        <label className="row speed">
          <span>Speed:</span>
          <input
            type="range"
            min={0}
            max={100}
            value={speed}
            aria-valuetext={`${stepsPerSecond(speed)} steps per second`}
            onChange={event => onSpeed(Number(event.target.value))}
          />
          <span className="speed-value">{stepsPerSecond(speed)}/s</span>
        </label>
      </div>

      <div className="row wrap run-to-halt">
        <Tooltip text="Run at once until the machine stops or reaches the step limit">
          <button type="button" className="button compact" onClick={runToHalt} disabled={running || !ready}>
            ⏩ Run to halt
          </button>
        </Tooltip>
        <label className="row">
          <span>Step limit</span>
          <input
            className="field step-limit"
            type="number"
            min={1}
            max={MAX_STEP_LIMIT}
            value={limit}
            onChange={event => setLimit(event.target.value)}
          />
        </label>
      </div>

      <dl className="stats">
        <div>
          <dt>STATE</dt>
          <dd className="stat-state">{config.state}</dd>
        </div>
        <div>
          <dt>POSITION</dt>
          <dd className="stat-position">{config.head}</dd>
        </div>
        <div>
          <dt>STEPS</dt>
          <dd className="stat-steps">{stepCount}</dd>
        </div>
        <div>
          <dt>STATUS</dt>
          <dd className={`stat-status ${stopped.kind === 'ready' && running ? 'running' : stopped.kind}`}>
            {statusText}
            {statusDetail && <span className="stat-detail">{statusDetail}</span>}
          </dd>
        </div>
      </dl>

      {notice && <div className="notice" role="status">{notice}</div>}

      {last && (
        <div className="last-action">
          Read <strong className="read">{last.read}</strong>
          {' → '}
          Write <strong className="write">{last.write}</strong>
          {', Move '}
          <strong className="move">{last.move === 'R' ? 'Right →' : last.move === 'L' ? '← Left' : 'Stay'}</strong>
          {', Goto '}
          <strong className="goto">{last.to}</strong>
        </div>
      )}
    </section>
  );
}
