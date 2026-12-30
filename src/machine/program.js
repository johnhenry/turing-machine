// The JSON form of a machine (import, export, storage, share links) and its validation.
//
// {
//   name, description,
//   initialTape: "1011" | ["ab", "□"], tapeOffset?: cell of the first symbol (default 0),
//   startPosition, states, initialState, haltStates,
//   transitions: { "state,symbol": { write, move: "L" | "R" | "S", next } },
//   settings?: { stay, multiChar }
// }
import {
  BLANK, MOVES, MAX_SYMBOL_LENGTH, parseKey, tapeBounds, tapeFromSymbols, readCell,
} from './core.js';

export const LIMITS = { states: 500, rules: 5000, tape: 1_000_000, position: 1_000_000_000 };

export class ProgramError extends Error {}

const fail = message => { throw new ProgramError(message); };
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

export function stateNameError(name) {
  if (typeof name !== 'string' || !name.trim()) return 'State names cannot be empty';
  if (name.includes(',')) return `State names cannot contain a comma: "${name}"`;
  if (name !== name.trim()) return `State names cannot start or end with a space: "${name}"`;
  return null;
}

function checkSymbol(value, field) {
  if (typeof value !== 'string' || !value) fail(`${field} must be a non-empty string`);
  if (/\s/.test(value)) fail(`${field} must not contain spaces (use "${BLANK}" for blank)`);
  if ([...value].length > MAX_SYMBOL_LENGTH) fail(`${field} is longer than ${MAX_SYMBOL_LENGTH} characters`);
  return value;
}

function checkPosition(value, field) {
  if (!Number.isInteger(value) || Math.abs(value) > LIMITS.position) fail(`${field} must be a whole number`);
  return value;
}

function checkText(value, field, fallback) {
  if (value === undefined) return fallback;
  if (typeof value !== 'string') fail(`${field} must be a string`);
  return value;
}

/** Checks a parsed program and returns the internal machine. Throws ProgramError naming the field. */
export function parseProgram(data) {
  if (!isObject(data)) fail('The program must be a JSON object');
  for (const field of ['states', 'initialState', 'transitions']) {
    if (data[field] === undefined) fail(`Missing required field: ${field}`);
  }

  const { states } = data;
  if (!Array.isArray(states) || !states.length) fail('states must be a non-empty array');
  if (states.length > LIMITS.states) fail(`states has more than ${LIMITS.states} entries`);
  states.forEach((name, i) => {
    const error = stateNameError(name);
    if (error) fail(`states[${i}]: ${error}`);
  });
  if (new Set(states).size !== states.length) fail('states contains duplicates');
  const known = new Set(states);
  const checkState = (value, field) => {
    if (!known.has(value)) fail(`${field} is not one of the states: ${JSON.stringify(value)}`);
    return value;
  };

  const initialState = checkState(data.initialState, 'initialState');
  const haltStates = data.haltStates ?? [];
  if (!Array.isArray(haltStates)) fail('haltStates must be an array');
  haltStates.forEach((name, i) => checkState(name, `haltStates[${i}]`));

  if (!isObject(data.transitions)) fail('transitions must be an object');
  const rules = Object.entries(data.transitions);
  if (rules.length > LIMITS.rules) fail(`transitions has more than ${LIMITS.rules} rules`);
  if (data.settings !== undefined && !isObject(data.settings)) fail('settings must be an object');
  const settings = { stay: !!data.settings?.stay, multiChar: !!data.settings?.multiChar };
  const noteSymbol = symbol => { if ([...symbol].length > 1) settings.multiChar = true; };

  const transitions = {};
  for (const [key, rule] of rules) {
    const at = `transitions[${JSON.stringify(key)}]`;
    if (!key.includes(',')) fail(`${at}: keys must look like "state,symbol"`);
    const [state, symbol] = parseKey(key);
    checkState(state, `${at}: the state`);
    noteSymbol(checkSymbol(symbol, `${at}: the symbol`));
    if (!isObject(rule)) fail(`${at} must be an object with write, move and next`);
    const write = checkSymbol(rule.write, `${at}.write`);
    noteSymbol(write);
    if (!Object.hasOwn(MOVES, rule.move)) fail(`${at}.move must be "L", "R" or "S"`);
    if (rule.move === 'S') settings.stay = true;
    transitions[key] = { write, move: rule.move, next: checkState(rule.next, `${at}.next`) };
  }

  const tape = data.initialTape ?? '';
  if (typeof tape !== 'string' && !Array.isArray(tape)) fail('initialTape must be a string or an array of symbols');
  const symbols = [...tape];
  if (symbols.length > LIMITS.tape) fail('initialTape is too long');
  if (Array.isArray(tape)) {
    symbols.forEach((symbol, i) => noteSymbol(checkSymbol(symbol, `initialTape[${i}]`)));
  }

  return {
    name: checkText(data.name, 'name', 'Custom Program'),
    description: checkText(data.description, 'description', ''),
    states: [...states],
    initialState,
    haltStates: [...new Set(haltStates)],
    transitions,
    settings,
    startTape: tapeFromSymbols(symbols, checkPosition(data.tapeOffset ?? 0, 'tapeOffset')),
    startHead: checkPosition(data.startPosition ?? 0, 'startPosition'),
  };
}

export function parseProgramText(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch (error) {
    fail(`Not valid JSON: ${error.message}`);
  }
  return parseProgram(data);
}

export function serializeProgram(machine) {
  const bounds = tapeBounds(machine.startTape);
  let offset = 0;
  let symbols = [];
  if (bounds) {
    const [min, max] = bounds;
    // Keep cell 0 as the first symbol where that is cheap, so the usual export has no offset.
    offset = min < 0 || min > 100 ? min : 0;
    symbols = Array.from({ length: max - offset + 1 }, (_, i) => readCell(machine.startTape, offset + i));
  }
  const oneCharEach = symbols.every(symbol => [...symbol].length === 1);
  const { stay, multiChar } = machine.settings;

  return {
    name: machine.name,
    description: machine.description,
    initialTape: oneCharEach ? symbols.join('') : symbols,
    ...(offset ? { tapeOffset: offset } : {}),
    startPosition: machine.startHead,
    states: [...machine.states],
    initialState: machine.initialState,
    haltStates: [...machine.haltStates],
    transitions: structuredClone(machine.transitions),
    ...(stay || multiChar ? { settings: { stay, multiChar } } : {}),
  };
}
