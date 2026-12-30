import { useState } from 'react';
import Tooltip, { HelpIcon } from './Tooltip.jsx';
import { BLANK, clampSymbol, findRule, parseKey, readCell } from '../machine/core.js';
import { usesSetting } from '../machine/session.js';

const EMPTY = { state: '', symbol: '', write: '', move: 'R', next: '' };
const SETTINGS = [
  ['stay', 'Allow “stay” (S) moves'],
  ['multiChar', 'Multi-character symbols'],
];
const COLUMNS = [
  ['State', 'The state the machine must be in for this rule to apply'],
  ['Read', 'The symbol that must be under the HEAD'],
  ['Write', 'The symbol to write to the tape'],
  ['Move', 'Direction to move: L(eft) or R(ight)'],
  ['Next', 'The state to transition to'],
];

function Select({ label, value, onChange, options, placeholder, disabled }) {
  return (
    <select className="field" aria-label={label} value={value} disabled={disabled} onChange={e => onChange(e.target.value)}>
      {placeholder && <option value="" disabled>{placeholder}</option>}
      {options.map(option => <option key={option} value={option}>{option}</option>)}
    </select>
  );
}

export default function Transitions({ session, dispatch }) {
  const { machine, run, running } = session;
  const [draft, setDraft] = useState(EMPTY);
  const [message, setMessage] = useState('');
  const { multiChar, stay } = machine.settings;
  const moves = stay ? ['L', 'R', 'S'] : ['L', 'R'];
  const current = run.config.state;
  const reading = readCell(run.config.tape, run.config.head);

  const change = (field, value) => {
    setDraft(previous => ({ ...previous, [field]: value }));
    setMessage('');
  };

  const add = event => {
    event.preventDefault();
    const { state, next, move } = draft;
    if (!machine.states.includes(state) || !machine.states.includes(next)) {
      setMessage('Choose the “from” and “to” states first. Empty Read or Write fields mean blank.');
      return;
    }
    const symbol = draft.symbol || BLANK;
    const replaced = findRule(machine, state, symbol);
    dispatch({ type: 'setRule', state, symbol, rule: { write: draft.write || BLANK, move: moves.includes(move) ? move : 'R', next } });
    setDraft(EMPTY);
    setMessage(replaced ? `Replaced the rule for (${state}, ${symbol}).` : '');
  };

  const symbolField = (field, label) => (
    <span className="symbol-field">
      <input
        className="field"
        aria-label={label}
        placeholder={BLANK}
        value={draft[field]}
        autoCapitalize="off"
        autoCorrect="off"
        disabled={running}
        onFocus={e => e.target.select()}
        onChange={e => change(field, clampSymbol(e.target.value, multiChar))}
      />
      <button
        type="button"
        className="blank-button"
        aria-label={`${label}: blank`}
        disabled={running}
        onClick={() => change(field, BLANK)}
      >
        {BLANK} blank
      </button>
    </span>
  );

  return (
    <section className="panel" aria-label="Transition rules">
      <h2 className="panel-title">
        Transition Editor
        <HelpIcon text="Each rule: if in STATE reading SYMBOL → WRITE symbol, MOVE head, go to NEXT state. Highlighted row executes next. Rules are locked while running." />
      </h2>
      <div className="rules">
        <div className="rule rules-head">
          {COLUMNS.map(([name, tip]) => (
            <Tooltip key={name} text={tip}><span tabIndex={0}>{name}</span></Tooltip>
          ))}
          <span />
        </div>
        {Object.entries(machine.transitions).map(([key, rule]) => {
          const [state, symbol] = parseKey(key);
          const active = state === current && symbol === reading;
          const name = `rule for (${state}, ${symbol})`;
          const update = changes => dispatch({ type: 'setRule', state, symbol, rule: { ...rule, ...changes } });
          return (
            <div key={key} className={active ? 'rule active' : 'rule'} aria-current={active ? 'true' : undefined}>
              <span className="rule-state">{state}</span>
              <span className="rule-symbol">{symbol}</span>
              <input
                className="field"
                aria-label={`Write symbol, ${name}`}
                value={rule.write}
                autoCapitalize="off"
                autoCorrect="off"
                disabled={running}
                onFocus={e => e.target.select()}
                onChange={e => update({ write: clampSymbol(e.target.value, multiChar) || BLANK })}
              />
              <Select label={`Move, ${name}`} value={rule.move} options={moves} disabled={running} onChange={move => update({ move })} />
              <Select label={`Next state, ${name}`} value={rule.next} options={machine.states} disabled={running} onChange={next => update({ next })} />
              <Tooltip text="Delete this transition rule" position="left">
                <button
                  type="button"
                  className="delete"
                  aria-label={`Delete ${name}`}
                  disabled={running}
                  onClick={() => dispatch({ type: 'deleteRule', key })}
                >
                  ×
                </button>
              </Tooltip>
            </div>
          );
        })}
        <form className="rule rule-new" onSubmit={add}>
          <Select label="New rule: from state" value={draft.state} placeholder="from" options={machine.states} disabled={running} onChange={v => change('state', v)} />
          {symbolField('symbol', 'New rule: read symbol')}
          {symbolField('write', 'New rule: write symbol')}
          <Select label="New rule: move" value={draft.move} options={moves} disabled={running} onChange={v => change('move', v)} />
          <Select label="New rule: next state" value={draft.next} placeholder="to" options={machine.states} disabled={running} onChange={v => change('next', v)} />
          <Tooltip text="Add this new transition rule" position="left">
            <button type="submit" className="add-rule" aria-label="Add rule" disabled={running}>+</button>
          </Tooltip>
        </form>
      </div>
      {message && <div role="status" className="rule-message">{message}</div>}
      <div className="settings">
        {SETTINGS.map(([setting, label]) => {
          const inUse = machine.settings[setting] && usesSetting(machine, setting);
          return (
            <label key={setting} title={inUse ? 'In use by this machine' : undefined}>
              <input
                type="checkbox"
                checked={machine.settings[setting]}
                disabled={running || inUse}
                onChange={e => dispatch({ type: 'setSetting', setting, value: e.target.checked })}
              />
              {label}{inUse && ' (in use)'}
            </label>
          );
        })}
      </div>
    </section>
  );
}
