import { useState } from 'react';
import Tooltip, { HelpIcon } from './Tooltip.jsx';
import { BLANK, formatTapeText, tapeBounds, tapeSymbols } from '../machine/core.js';
import { LIMITS } from '../machine/program.js';

/** Mounted afresh (by key) whenever the start tape changes, so the fields always show it. */
export default function QuickTape({ startTape, startHead, multiChar, disabled, onSet }) {
  const bounds = tapeBounds(startTape);
  // The text starts at cell 0, or further left if the tape already has symbols there.
  const offset = Math.min(0, bounds?.[0] ?? 0);
  const padding = Array(bounds ? bounds[0] - offset : 0).fill(BLANK);
  const [text, setText] = useState(() => formatTapeText([...padding, ...tapeSymbols(startTape)], multiChar));
  const [head, setHead] = useState(String(startHead));
  const [error, setError] = useState('');

  const submit = event => {
    event.preventDefault();
    const position = head.trim() === '' ? 0 : Number(head);
    if (!Number.isInteger(position) || Math.abs(position) > LIMITS.position) {
      setError('The head position must be a whole number.');
      return;
    }
    setError('');
    onSet(text, position, offset);
  };

  return (
    <section className="panel" aria-label="Quick tape input">
      <h2 className="panel-title">
        Quick Tape Input
        <HelpIcon text={`Type tape contents and head position, then click Set. The first symbol goes in cell ${offset}; spaces ${multiChar ? 'separate symbols (type □ for a blank)' : 'are blank cells'}.`} />
      </h2>
      <form className="row" onSubmit={submit}>
        <input
          className="field tape-text"
          aria-label="Tape contents"
          value={text}
          onChange={event => setText(event.target.value)}
          placeholder={multiChar ? 'Symbols separated by spaces' : 'Tape contents (e.g., 1011)'}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          disabled={disabled}
        />
        <Tooltip text="Head starting position (cell index)">
          <input
            className="field head-position"
            aria-label="Head start position"
            value={head}
            onChange={event => setHead(event.target.value)}
            placeholder="Pos"
            inputMode="numeric"
            disabled={disabled}
          />
        </Tooltip>
        <button type="submit" className="button compact green strong" disabled={disabled}>Set</button>
      </form>
      {error && <div role="alert" className="error">{error}</div>}
    </section>
  );
}
