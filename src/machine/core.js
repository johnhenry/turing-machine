// Pure single-tape Turing machine. No React, no DOM.
//
// machine: { states, initialState, haltStates, transitions, settings, startTape, startHead, ... }
// config:  { tape: { [cell]: symbol }, head, state }   (blank cells are not stored)

export const BLANK = '□';
export const MOVES = { L: -1, R: 1, S: 0 };
export const MAX_SYMBOL_LENGTH = 8;

export const makeKey = (state, symbol) => `${state},${symbol}`;

/** State names cannot contain commas, so the first comma ends the state; the symbol may be ",". */
export function parseKey(key) {
  const comma = key.indexOf(',');
  return [key.slice(0, comma), key.slice(comma + 1)];
}

export const readCell = (tape, position) => tape[position] ?? BLANK;

/** Writes in place; blanks are removed so the map stays sparse. */
export function writeCell(tape, position, symbol) {
  if (!symbol || symbol === BLANK || !symbol.trim()) delete tape[position];
  else tape[position] = symbol;
  return tape;
}

export function tapeFromSymbols(symbols, offset = 0) {
  const tape = {};
  [...symbols].forEach((symbol, i) => writeCell(tape, offset + i, symbol));
  return tape;
}

/** Lowest and highest non-blank cell, or null for an empty tape. */
export function tapeBounds(tape) {
  let min = Infinity;
  let max = -Infinity;
  for (const key in tape) {
    const i = Number(key);
    if (i < min) min = i;
    if (i > max) max = i;
  }
  return min === Infinity ? null : [min, max];
}

/** Symbols from the first non-blank cell to the last, with interior blanks. */
export function tapeSymbols(tape) {
  const bounds = tapeBounds(tape);
  if (!bounds) return [];
  const [min, max] = bounds;
  return Array.from({ length: max - min + 1 }, (_, i) => readCell(tape, min + i));
}

/** Turns typed text into one symbol: the last character typed, or up to 8 characters when allowed. */
export function clampSymbol(text, multiChar) {
  const chars = [...text.replace(/\s/g, '')];
  return (multiChar ? chars.slice(0, MAX_SYMBOL_LENGTH) : chars.slice(-1)).join('');
}

/** Typed tape text to symbols. Spaces are blanks, or separators with multi-character symbols. */
export function parseTapeText(text, multiChar) {
  if (!multiChar) return [...text].map(c => (c.trim() ? c : BLANK));
  return text.split(/\s+/).filter(Boolean).map(token => clampSymbol(token, true));
}

export const formatTapeText = (symbols, multiChar) => symbols.join(multiChar ? ' ' : '');

export function findRule(machine, state, symbol) {
  const key = makeKey(state, symbol);
  return Object.hasOwn(machine.transitions, key) ? machine.transitions[key] : null;
}

/** 'halted' (in a halt state), 'norule' (stuck) or 'ready'. Always derived, never stored. */
export function status(machine, config) {
  const symbol = readCell(config.tape, config.head);
  let kind = 'ready';
  if (machine.haltStates.includes(config.state)) kind = 'halted';
  else if (!findRule(machine, config.state, symbol)) kind = 'norule';
  return { kind, state: config.state, symbol };
}

/** Applies one rule to `config` in place. Returns the history entry, or null if stopped. */
export function stepInPlace(machine, config) {
  const { kind, state, symbol } = status(machine, config);
  if (kind !== 'ready') return null;
  const rule = findRule(machine, state, symbol);
  const entry = { from: state, read: symbol, write: rule.write, move: rule.move, to: rule.next, head: config.head };
  writeCell(config.tape, config.head, rule.write);
  config.head += MOVES[rule.move];
  config.state = rule.next;
  return entry;
}

export function undoInPlace(config, entry) {
  config.head = entry.head;
  config.state = entry.from;
  writeCell(config.tape, entry.head, entry.read);
}

export function redoInPlace(config, entry) {
  writeCell(config.tape, entry.head, entry.write);
  config.head = entry.head + MOVES[entry.move];
  config.state = entry.to;
}

export const startConfig = machine => ({
  tape: { ...machine.startTape },
  head: machine.startHead,
  state: machine.initialState,
});

/** Pure single step: returns the next configuration (the same one if stopped). */
export function step(machine, config) {
  const next = { ...config, tape: { ...config.tape } };
  return stepInPlace(machine, next) ? next : config;
}

/** Runs from `config` until the machine stops or `limit` steps have been taken. */
export function run(machine, config = startConfig(machine), limit = 10000) {
  const next = { ...config, tape: { ...config.tape } };
  let steps = 0;
  while (steps < limit && stepInPlace(machine, next)) steps++;
  return { config: next, steps, status: status(machine, next).kind };
}
