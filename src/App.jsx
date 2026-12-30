import { useEffect, useReducer, useState } from 'react';
import { readCell, status } from './machine/core.js';
import { reducer } from './machine/session.js';
import { decodeShare, encodeShare, loadSession, saveSession, SHARE_PREFIX } from './machine/storage.js';
import Controls, { stepsPerSecond } from './components/Controls.jsx';
import Diagram from './components/Diagram.jsx';
import Exercises from './components/Exercises.jsx';
import History from './components/History.jsx';
import ImportExport from './components/ImportExport.jsx';
import Programs from './components/Programs.jsx';
import QuickTape from './components/QuickTape.jsx';
import States from './components/States.jsx';
import Tape from './components/Tape.jsx';
import Tooltip from './components/Tooltip.jsx';
import Transitions from './components/Transitions.jsx';
import Tutorial from './components/Tutorial.jsx';
import { copyText } from './components/copyText.js';
import { useShortcuts } from './useShortcuts.js';

const MOVE_WORDS = { L: 'moved left', R: 'moved right', S: 'stayed' };

/** What a screen reader hears. Quiet while running, so it is not flooded. */
function announce(running, stopped, config, last, stepCount) {
  if (running) return 'Running.';
  const where = last
    ? `Step ${stepCount}: read ${last.read}, wrote ${last.write}, ${MOVE_WORDS[last.move]}, now in state ${config.state}.`
    : `Head at cell ${config.head} reading ${stopped.symbol}, state ${config.state}.`;
  if (stopped.kind === 'halted') return `${where} Halted in ${stopped.state}.`;
  if (stopped.kind === 'norule') return `${where} Stopped: no rule for state ${stopped.state} reading ${readCell(config.tape, config.head)}.`;
  return where;
}

export default function App() {
  const [session, dispatch] = useReducer(reducer, undefined, () => loadSession());
  const [speed, setSpeed] = useState(10);
  const [dialog, setDialog] = useState(null);
  const [message, setMessage] = useState(null);
  const { slot, machine, drafts, run, running } = session;
  const { config } = run;
  const stopped = status(machine, config);
  const stepCount = run.dropped + run.index;
  const last = run.index ? run.entries[run.index - 1] : null;

  useEffect(() => {
    saveSession({ slot, machine, drafts });
  }, [slot, machine, drafts]);

  // A share link replaces nothing of the user's: it gets its own slot.
  useEffect(() => {
    const openLink = () => {
      const { hash, pathname, search } = window.location;
      if (!hash.startsWith(SHARE_PREFIX)) return;
      try {
        dispatch({ type: 'load', slot: 'shared', machine: decodeShare(hash) });
        setMessage({ text: 'Opened a shared machine.' });
      } catch (error) {
        setMessage({ error: true, text: `That share link could not be opened: ${error.message}` });
      }
      window.history.replaceState(null, '', pathname + search);
    };
    openLink();
    window.addEventListener('hashchange', openLink);
    return () => window.removeEventListener('hashchange', openLink);
  }, []);

  useEffect(() => {
    if (!running) return undefined;
    const perSecond = stepsPerSecond(speed);
    const delay = Math.max(20, Math.round(1000 / perSecond));
    const steps = Math.max(1, Math.round((perSecond * delay) / 1000));
    const timer = setInterval(() => dispatch({ type: 'advance', steps }), delay);
    return () => clearInterval(timer);
  }, [running, speed]);

  const stepOnce = () => !running && dispatch({ type: 'advance', steps: 1 });
  const reset = () => dispatch({ type: 'reset' });
  const seek = index => dispatch({ type: 'seek', index });
  const select = id => {
    if (id !== slot) dispatch({ type: 'load', slot: id });
    setMessage(null);
  };

  useShortcuts({
    Space: stepOnce,
    Enter: () => dispatch({ type: running ? 'pause' : 'run' }),
    NumpadEnter: () => dispatch({ type: running ? 'pause' : 'run' }),
    KeyR: reset,
    ArrowLeft: () => seek(run.index - 1),
    ArrowRight: () => seek(run.index + 1),
    Home: () => seek(0),
    End: () => seek(run.entries.length),
  });

  const share = async () => {
    const { origin, pathname } = window.location;
    const link = `${origin}${pathname}${encodeShare(machine)}`;
    const copied = await copyText(link);
    setMessage(copied ? { text: 'Link to this machine copied.' } : { text: 'Copy this link to share the machine:', link });
  };

  return (
    <div className="app">
      {dialog === 'tutorial' && <Tutorial onClose={() => setDialog(null)} />}
      {dialog === 'import' && (
        <ImportExport
          machine={machine}
          onImport={imported => dispatch({ type: 'load', slot: 'imported', machine: imported })}
          onClose={() => setDialog(null)}
        />
      )}

      <div className="page">
        <header className="header">
          <div>
            <h1>Turing Machine Visualizer</h1>
            <p>Watch how a Turing machine reads, writes, and moves — or build your own program</p>
          </div>
          <div className="row wrap">
            <Tooltip text="Copy a link that opens this machine" position="bottom">
              <button type="button" className="button" onClick={share}>🔗 Share</button>
            </Tooltip>
            <Tooltip text="Import or export programs as JSON" position="bottom">
              <button type="button" className="button" onClick={() => setDialog('import')}>📦 Import/Export</button>
            </Tooltip>
            <Tooltip text="Learn how Turing machines work with an interactive walkthrough" position="left">
              <button type="button" className="button purple" onClick={() => setDialog('tutorial')}>📚 Tutorial</button>
            </Tooltip>
          </div>
        </header>

        {message && (
          <div className={message.error ? 'banner error' : 'banner'} role="status">
            <span>{message.text}</span>
            {message.link && <input className="field grow" aria-label="Share link" readOnly value={message.link} onFocus={e => e.target.select()} />}
            <button type="button" className="dialog-close" aria-label="Dismiss" onClick={() => setMessage(null)}>×</button>
          </div>
        )}

        <main className="layout">
          <div className="column">
            <Programs session={session} onSelect={select} onRestore={() => dispatch({ type: 'restore' })} />
            <Tape
              tape={config.tape}
              head={config.head}
              stepCount={stepCount}
              multiChar={machine.settings.multiChar}
              disabled={running}
              onEdit={(index, symbol) => dispatch({ type: 'editCell', index, symbol })}
              onMoveHead={position => dispatch({ type: 'moveHead', position })}
            />
            <QuickTape
              key={JSON.stringify([slot, machine.startTape, machine.startHead, machine.settings.multiChar])}
              startTape={machine.startTape}
              startHead={machine.startHead}
              multiChar={machine.settings.multiChar}
              disabled={running}
              onSet={(text, head, offset) => dispatch({ type: 'setTape', text, head, offset })}
            />
            <Controls
              config={config}
              last={last}
              stopped={stopped}
              running={running}
              stepCount={stepCount}
              speed={speed}
              onSpeed={setSpeed}
              onRun={() => dispatch({ type: 'run' })}
              onPause={() => dispatch({ type: 'pause' })}
              onStep={stepOnce}
              onReset={reset}
              onRunToHalt={limit => dispatch({ type: 'runToHalt', limit })}
              notice={session.notice}
            />
            <History run={run} disabled={running} onSeek={seek} />
            <Diagram machine={machine} config={config} />
          </div>

          <div className="column side">
            <section className="panel shortcuts" aria-label="Keyboard shortcuts">
              <h2 className="panel-title">Keyboard Shortcuts</h2>
              <div>
                <span><kbd>Space</kbd> Step</span>
                <span><kbd>Enter</kbd> Run/Pause</span>
                <span><kbd>R</kbd> Reset</span>
                <span><kbd>←→</kbd> History</span>
                <span><kbd>Home</kbd> First</span>
                <span><kbd>End</kbd> Last</span>
              </div>
            </section>
            <Exercises slot={slot} machine={machine} onSelect={select} />
            <States key={`states:${slot}`} session={session} dispatch={dispatch} />
            <Transitions key={`rules:${slot}`} session={session} dispatch={dispatch} />
          </div>
        </main>

        <footer className="panel footer">
          <h2>Understanding Turing Machines</h2>
          <p>
            A Turing machine has three parts: an <strong>infinite tape</strong> (memory),
            a <strong>head</strong> (reads/writes one cell at a time), and a
            <strong> state machine</strong> (the program logic).
          </p>
          <p>
            Each step follows one rule: <span className="read">read</span> the current cell →
            <span className="write"> write</span> a new symbol →
            <span className="move"> move</span> left or right →
            <span className="goto"> change state</span>. That&apos;s it!
          </p>
          <p>
            The <strong className="thesis">Church-Turing thesis</strong> states that this simple machine
            can compute anything computable. Your laptop? Fundamentally just a very fast Turing machine with finite
            (but large) tape.
          </p>
        </footer>
        <div className="sr-only" aria-live="polite">{announce(running, stopped, config, last, stepCount)}</div>
      </div>
    </div>
  );
}
