import { useState } from 'react';
import Tooltip, { HelpIcon } from './Tooltip.jsx';
import { stateNameError } from '../machine/program.js';
import { deleteStateError } from '../machine/session.js';

export default function States({ session, dispatch }) {
  const { machine, run, running } = session;
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const add = event => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    const problem = stateNameError(trimmed)
      ?? (machine.states.includes(trimmed) ? `There is already a state called "${trimmed}"` : null);
    setError(problem ?? '');
    if (problem) return;
    dispatch({ type: 'addState', name: trimmed });
    setName('');
  };

  return (
    <section className="panel" aria-label="States">
      <h2 className="panel-title">
        States
        <HelpIcon text="☑ = halt state (machine stops). Click a state to set it as current. Start state is where Reset returns to. × deletes unused states." />
      </h2>
      <ul className="states">
        {machine.states.map(state => {
          const isCurrent = state === run.config.state;
          const isHalt = machine.haltStates.includes(state);
          const blocked = deleteStateError(session, state);
          return (
            <li key={state} className="row state-item">
              <div className={['state-pill', isHalt && 'halt', isCurrent && 'current'].filter(Boolean).join(' ')}>
                <Tooltip text={isHalt ? 'Uncheck to make this a regular state' : 'Check to make this a halt state'}>
                  <input
                    type="checkbox"
                    aria-label={`${state} is a halt state`}
                    checked={isHalt}
                    disabled={running}
                    onChange={() => dispatch({ type: 'toggleHalt', state })}
                  />
                </Tooltip>
                <Tooltip
                  text={isCurrent ? `Current state. The machine is "thinking" in ${state} mode.`
                    : isHalt ? `Halt state. The machine stops when it enters ${state}. Click to make it current.`
                      : `Click to set ${state} as the current state.`}
                >
                  <button
                    type="button"
                    className="state-name"
                    aria-pressed={isCurrent}
                    disabled={running}
                    onClick={() => !isCurrent && dispatch({ type: 'setState', state })}
                  >
                    {state}
                  </button>
                </Tooltip>
              </div>
              <Tooltip text={blocked ? `Can't delete: ${blocked}.` : `Delete state "${state}"`}>
                <button
                  type="button"
                  className="delete"
                  aria-label={`Delete state ${state}`}
                  aria-disabled={!!blocked || running}
                  onClick={() => !blocked && dispatch({ type: 'deleteState', state })}
                >
                  ×
                </button>
              </Tooltip>
            </li>
          );
        })}
      </ul>
      <label className="row start-state">
        <span>Start state</span>
        <select
          className="field"
          value={machine.initialState}
          disabled={running}
          onChange={event => dispatch({ type: 'setInitialState', state: event.target.value })}
        >
          {machine.states.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </label>
      <form className="row" onSubmit={add}>
        <input
          className="field grow"
          aria-label="New state name"
          value={name}
          onChange={event => {
            setName(event.target.value);
            setError('');
          }}
          placeholder="New state name"
          autoCapitalize="off"
          disabled={running}
        />
        <Tooltip text="Add a new state">
          <button type="submit" className="button tiny green strong" disabled={running}>Add</button>
        </Tooltip>
      </form>
      {error && <div role="alert" className="error">{error}</div>}
    </section>
  );
}
