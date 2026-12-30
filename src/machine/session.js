// The whole app state as a pure reducer: the machine being edited, the run in progress
// (configuration plus a capped list of step diffs) and drafts of other machines.
import {
  BLANK, startConfig, status, stepInPlace, undoInPlace, redoInPlace, writeCell, makeKey, parseKey,
  tapeFromSymbols, parseTapeText,
} from './core.js';
import { parseProgram, serializeProgram, stateNameError } from './program.js';
import { examplePrograms } from './programs.js';
import { exercises, exerciseProgram } from './exercises.js';

export const HISTORY_CAP = 5000;
export const DEFAULT_SLOT = 'binaryIncrement';

/** The unmodified machine of a slot, or null for slots that only hold the user's own machines. */
export function pristine(slot) {
  if (Object.hasOwn(examplePrograms, slot)) return parseProgram(examplePrograms[slot]);
  const id = slot.startsWith('ex:') ? slot.slice(3) : '';
  return Object.hasOwn(exercises, id) ? parseProgram(exerciseProgram(exercises[id])) : null;
}

export function isModified(slot, machine) {
  const original = pristine(slot);
  return !original || JSON.stringify(serializeProgram(original)) !== JSON.stringify(serializeProgram(machine));
}

/** `fromStart` is true while step 0 of the history is the machine's own start tape. */
function freshRun(config, fromStart = true) {
  return {
    config,
    entries: [],
    index: 0,
    dropped: 0,
    fromStart,
    origin: { state: config.state, head: config.head },
  };
}

export function createSession(slot = DEFAULT_SLOT, machine = pristine(slot), drafts = {}) {
  return { slot, machine, drafts, run: freshRun(startConfig(machine)), running: false, notice: null };
}

function load(session, slot, machine) {
  const drafts = { ...session.drafts };
  if (slot !== session.slot) {
    if (isModified(session.slot, session.machine)) drafts[session.slot] = session.machine;
    else delete drafts[session.slot];
  }
  const next = machine ?? (slot === session.slot ? session.machine : drafts[slot] ?? pristine(slot));
  if (!next) return session;
  delete drafts[slot];
  return createSession(slot, next, drafts);
}

function advance(session, steps) {
  const { machine, run } = session;
  const config = { ...run.config, tape: { ...run.config.tape } };
  let entries = run.entries.slice(0, run.index);
  let { dropped } = run;
  const trim = () => {
    if (entries.length <= HISTORY_CAP) return;
    dropped += entries.length - HISTORY_CAP;
    entries = entries.slice(-HISTORY_CAP);
  };
  let taken = 0;
  for (; taken < steps; taken++) {
    const entry = stepInPlace(machine, config);
    if (!entry) break;
    entries.push(entry);
    if (entries.length >= HISTORY_CAP * 2) trim();
  }
  if (!taken) return { ...session, running: false };
  trim();
  return {
    ...session,
    run: { ...run, config, entries, dropped, index: entries.length },
    running: session.running && status(machine, config).kind === 'ready',
    notice: null,
  };
}

/** `index` counts from the first step still held in history. */
function seek(session, index) {
  const { run } = session;
  const target = Math.max(0, Math.min(run.entries.length, index));
  if (target === run.index) return session;
  const config = { ...run.config, tape: { ...run.config.tape } };
  for (let i = run.index; i > target; i--) undoInPlace(config, run.entries[i - 1]);
  for (let i = run.index; i < target; i++) redoInPlace(config, run.entries[i]);
  return { ...session, run: { ...run, config, index: target }, notice: null };
}

/**
 * A hand edit starts a new history from what is on screen. Made before any step, it also
 * becomes the machine's start tape and head; made mid-run, Reset still discards it.
 */
function editConfig(session, change) {
  const { run, machine } = session;
  const config = change({ ...run.config, tape: { ...run.config.tape } });
  const isSetup = run.fromStart && run.index === 0 && run.dropped === 0;
  return {
    ...session,
    machine: isSetup ? { ...machine, startTape: { ...config.tape }, startHead: config.head } : machine,
    run: freshRun(config, isSetup),
    notice: null,
  };
}

/** Changing the rules invalidates any steps ahead of the current one. */
function editMachine(session, changes) {
  const { run } = session;
  return {
    ...session,
    machine: { ...session.machine, ...changes },
    run: { ...run, entries: run.entries.slice(0, run.index) },
    notice: null,
  };
}

export function statesInUse(transitions) {
  const used = new Set();
  for (const [key, rule] of Object.entries(transitions)) {
    used.add(parseKey(key)[0]);
    used.add(rule.next);
  }
  return used;
}

/** Why a state cannot be deleted, or null if it can. */
export function deleteStateError({ machine, run }, state) {
  if (state === run.config.state) return 'this is the current state. Click another state first';
  if (state === machine.initialState) return 'this is the start state';
  if (statesInUse(machine.transitions).has(state)) return 'this state is used in transition rules';
  return null;
}

export function usesSetting(machine, setting) {
  const long = symbol => [...symbol].length > 1;
  if (setting === 'stay') return Object.values(machine.transitions).some(rule => rule.move === 'S');
  return Object.values(machine.startTape).some(long)
    || Object.entries(machine.transitions).some(([key, rule]) => long(parseKey(key)[1]) || long(rule.write));
}

// Actions that change the machine or tape are ignored while running.
const edits = {
  editCell: (session, { index, symbol }) =>
    editConfig(session, config => ({ ...config, tape: writeCell(config.tape, index, symbol || BLANK) })),

  moveHead: (session, { position }) => editConfig(session, config => ({ ...config, head: position })),

  setState: (session, { state }) => ({
    ...session,
    run: freshRun({ ...session.run.config, state }, session.run.fromStart && session.run.index === 0),
    notice: null,
  }),

  setTape: (session, { text, head, offset = 0 }) => {
    const { multiChar } = session.machine.settings;
    const machine = {
      ...session.machine,
      startTape: tapeFromSymbols(parseTapeText(text, multiChar), offset),
      startHead: head,
    };
    return { ...session, machine, run: freshRun(startConfig(machine)), notice: null };
  },

  setInitialState: (session, { state }) => {
    if (!session.machine.states.includes(state)) return session;
    const machine = { ...session.machine, initialState: state };
    return { ...session, machine, run: freshRun(startConfig(machine)), notice: null };
  },

  toggleHalt: (session, { state }) => {
    const { haltStates } = session.machine;
    return editMachine(session, {
      haltStates: haltStates.includes(state) ? haltStates.filter(s => s !== state) : [...haltStates, state],
    });
  },

  addState: (session, { name }) => {
    const { states } = session.machine;
    if (stateNameError(name) || states.includes(name)) return session;
    return editMachine(session, { states: [...states, name] });
  },

  deleteState: (session, { state }) => {
    if (deleteStateError(session, state)) return session;
    return editMachine(session, {
      states: session.machine.states.filter(s => s !== state),
      haltStates: session.machine.haltStates.filter(s => s !== state),
    });
  },

  setRule: (session, { state, symbol, rule }) => editMachine(session, {
    transitions: {
      ...session.machine.transitions,
      [makeKey(state, symbol || BLANK)]: { ...rule, write: rule.write || BLANK },
    },
  }),

  deleteRule: (session, { key }) => {
    const transitions = { ...session.machine.transitions };
    delete transitions[key];
    return editMachine(session, { transitions });
  },

  setSetting: (session, { setting, value }) => {
    if (!value && usesSetting(session.machine, setting)) return session;
    return { ...session, machine: { ...session.machine, settings: { ...session.machine.settings, [setting]: value } } };
  },
};

export function reducer(session, action) {
  switch (action.type) {
    case 'run':
      return status(session.machine, session.run.config).kind === 'ready'
        ? { ...session, running: true, notice: null }
        : session;
    case 'pause':
      return { ...session, running: false };
    case 'advance':
      return advance(session, action.steps);
    case 'runToHalt': {
      const next = advance({ ...session, running: false }, action.limit);
      if (status(next.machine, next.run.config).kind !== 'ready') return next;
      return {
        ...next,
        notice: `Still going after ${action.limit.toLocaleString('en-US')} more steps, so it stopped at the step limit. It may never halt.`,
      };
    }
    case 'seek':
      return session.running ? session : seek(session, action.index);
    case 'reset':
      return { ...session, running: false, run: freshRun(startConfig(session.machine)), notice: null };
    case 'load':
      return load(session, action.slot, action.machine);
    case 'restore':
      return pristine(session.slot) ? createSession(session.slot, pristine(session.slot), session.drafts) : session;
    default:
      if (session.running || !Object.hasOwn(edits, action.type)) return session;
      return edits[action.type](session, action);
  }
}
