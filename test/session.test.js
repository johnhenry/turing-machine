import { describe, expect, it } from 'vitest';
import { status } from '../src/machine/core.js';
import { serializeProgram } from '../src/machine/program.js';
import { createSession, reducer, HISTORY_CAP } from '../src/machine/session.js';
import { loadSession, saveSession, STORAGE_KEY } from '../src/machine/storage.js';

const apply = (session, ...actions) => actions.reduce(reducer, session);
const halt = session => reducer(session, { type: 'runToHalt', limit: 1000 });
const addRule = { type: 'setRule', state: 'q0', symbol: '', rule: { write: '', move: 'R', next: 'HALT' } };

describe('reset', () => {
  it('keeps rules and states, and restores tape, head and state', () => {
    let session = apply(createSession('blank'), { type: 'addState', name: 'mine' }, addRule, { type: 'advance', steps: 1 });
    expect(session.run.config.state).toBe('HALT');
    session = reducer(session, { type: 'reset' });
    expect(session.run.config).toEqual({ tape: {}, head: 5, state: 'q0' });
    expect(session.machine.transitions).toHaveProperty(['q0,□']);
    expect(session.machine.states).toContain('mine');
  });
});

describe('export after running', () => {
  it('keeps the start state, start tape and name', () => {
    const session = halt(createSession());
    expect(session.run.config.state).toBe('done');
    expect(serializeProgram(session.machine)).toMatchObject({
      name: 'Binary Increment', initialState: 'scan', initialTape: '1011', startPosition: 3,
    });
  });

  it('includes cells edited by hand before running, also at negative positions', () => {
    const session = halt(apply(createSession(), { type: 'editCell', index: -2, symbol: '1' }));
    expect(serializeProgram(session.machine)).toMatchObject({ initialTape: '1□1011', tapeOffset: -2 });
  });

  it('a mid-run edit does not replace the start tape', () => {
    const session = apply(createSession(), { type: 'advance', steps: 1 }, { type: 'editCell', index: 0, symbol: '0' });
    expect(session.run.config.tape[0]).toBe('0');
    expect(apply(session, { type: 'reset' }).run.config.tape[0]).toBe('1');
  });
});

describe('quick tape input', () => {
  it('sets the tape from a given cell, treats spaces as blanks and restarts from the start state', () => {
    const session = apply(halt(createSession()), { type: 'setTape', text: '1 0', head: -1, offset: -1 });
    expect(session.run.config).toEqual({ tape: { '-1': '1', 1: '0' }, head: -1, state: 'scan' });
  });
});

describe('history', () => {
  it('keeps "no rule" after seeking back and forth', () => {
    let session = halt(apply(createSession('blank'), { ...addRule, rule: { write: '1', move: 'R', next: 'q1' } }));
    session = apply(session, { type: 'seek', index: 0 }, { type: 'seek', index: 1 });
    expect(status(session.machine, session.run.config).kind).toBe('norule');
  });

  it('replays the same configurations in both directions', () => {
    const end = halt(createSession('binaryStringCopy'));
    const back = reducer(end, { type: 'seek', index: 0 });
    expect(back.run.config).toEqual(createSession('binaryStringCopy').run.config);
    expect(reducer(back, { type: 'seek', index: end.run.entries.length }).run.config).toEqual(end.run.config);
  });

  it('caps the steps kept while still counting all of them', () => {
    const session = reducer(createSession('neverHalts'), { type: 'runToHalt', limit: HISTORY_CAP * 3 + 7 });
    expect(session.run.entries).toHaveLength(HISTORY_CAP);
    expect(session.run.dropped + session.run.index).toBe(HISTORY_CAP * 3 + 7);
    expect(session.notice).toContain('step limit');
  });
});

describe('while running', () => {
  it('locks the rules, states and tape', () => {
    const session = reducer(createSession(), { type: 'run' });
    for (const action of [
      { type: 'deleteRule', key: 'scan,0' }, { type: 'editCell', index: 0, symbol: '0' },
      { type: 'addState', name: 'x' }, { type: 'toggleHalt', state: 'scan' }, { type: 'seek', index: 0 },
    ]) expect(reducer(session, action)).toBe(session);
  });

  it('stops by itself when the machine halts', () => {
    expect(apply(createSession(), { type: 'run' }, { type: 'advance', steps: 100 }).running).toBe(false);
  });
});

describe('states', () => {
  it('cannot delete the current, start or used states, or add a comma', () => {
    let session = createSession('blank');
    session = apply(session, { type: 'setState', state: 'q1' }, { type: 'deleteState', state: 'q0' }, { type: 'deleteState', state: 'q1' });
    expect(session.machine.states).toEqual(['q0', 'q1', 'HALT']);
    expect(reducer(session, { type: 'addState', name: 'a,b' })).toBe(session);
  });
});

describe('switching and saving', () => {
  const memory = () => {
    const data = new Map();
    return { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  };

  it('keeps an edited machine when another program is opened', () => {
    let session = apply(createSession('blank'), addRule, { type: 'load', slot: 'binaryIncrement' });
    expect(session.drafts).toHaveProperty('blank');
    session = reducer(session, { type: 'load', slot: 'blank' });
    expect(session.machine.transitions).toHaveProperty(['q0,□']);
    expect(reducer(session, { type: 'restore' }).machine.transitions).toEqual({});
  });

  it('survives a reload, and damaged storage falls back to the default', () => {
    const storage = memory();
    const session = apply(createSession('blank'), addRule);
    saveSession(session, storage);
    expect(loadSession(storage)).toMatchObject({ slot: 'blank', machine: session.machine });
    storage.setItem(STORAGE_KEY, '{oops');
    expect(loadSession(storage).slot).toBe('binaryIncrement');
  });
});
