import { describe, expect, it } from 'vitest';
import { BLANK, run, startConfig, status, step, tapeFromSymbols, tapeSymbols } from '../src/machine/core.js';
import { parseProgram, parseProgramText, serializeProgram } from '../src/machine/program.js';
import { examplePrograms } from '../src/machine/programs.js';
import { checkExercise, exerciseProgram, exercises } from '../src/machine/exercises.js';
import { decodeShare, encodeShare } from '../src/machine/storage.js';
import { layoutDiagram } from '../src/machine/diagram.js';

const load = id => parseProgram(examplePrograms[id]);

function execute(id, input, head) {
  const machine = load(id);
  const start = startConfig(machine);
  if (input !== undefined) start.tape = tapeFromSymbols(input);
  if (head !== undefined) start.head = head;
  const result = run(machine, start);
  return { ...result, tape: tapeSymbols(result.config.tape).join('').replaceAll(BLANK, ' '), state: result.config.state };
}

describe('the step rule', () => {
  it('does not mutate the configuration it is given', () => {
    const machine = load('binaryIncrement');
    const config = startConfig(machine);
    const copy = structuredClone(config);
    expect(step(machine, config)).not.toEqual(copy);
    expect(config).toEqual(copy);
  });

  it('tells halting apart from having no rule', () => {
    const machine = load('blank');
    expect(status(machine, startConfig(machine))).toMatchObject({ kind: 'norule', state: 'q0', symbol: BLANK });
    expect(status(machine, { tape: {}, head: 0, state: 'HALT' }).kind).toBe('halted');
  });

  it('supports stay moves', () => {
    const machine = parseProgram({
      states: ['a', 'b'], initialState: 'a', haltStates: ['b'], transitions: { 'a,□': { write: 'x', move: 'S', next: 'b' } },
    });
    expect(run(machine).config).toEqual({ tape: { 0: 'x' }, head: 0, state: 'b' });
  });
});

describe('example programs', () => {
  const cases = [
    ['binaryIncrement', '1011', '1100', { head: 3 }],
    ['binaryIncrement', '111', '1000', { head: 2 }],
    ['binaryIncrement', '0', '1', { head: 0 }],
    ['binaryIncrement', '', '1', { head: 0 }],
    ['binaryIncrement', '1011', '1100', { head: 0 }],
    ['binaryDecrement', '1100', '1011', { head: 3 }],
    ['binaryDecrement', '1000', '0111', { head: 3 }],
    ['binaryDecrement', '1', '0', { head: 0 }],
    ['unaryStringCopy', '111', '111#111'],
    ['unaryStringCopy', '1', '1#1'],
    ['unaryStringCopy', '11111', '11111#11111'],
    ['binaryStringCopy', '101', '101#101'],
    ['binaryStringCopy', '0', '0#0'],
    ['binaryStringCopy', '110010', '110010#110010'],
    ['unaryDouble', '111', '111111'],
    ['unaryDouble', '1', '11'],
    ['unaryDouble', '', ''],
    ['unaryDouble', '11111', '1111111111'],
    ['unaryAddition', '111+11', '11111'],
    ['unaryAddition', '1+1', '11'],
  ];

  it.each(cases)('%s turns "%s" into "%s"', (id, input, expected, options = {}) => {
    const result = execute(id, input, options.head);
    expect(result.status).toBe('halted');
    expect(result.tape).toBe(expected);
  });

  it.each(['0', '000'])('decrementing %s ends in the underflow state', input => {
    const result = execute('binaryDecrement', input, input.length - 1);
    expect(result).toMatchObject({ status: 'halted', state: 'underflow', tape: '1'.repeat(input.length) });
  });

  it.each([
    ['(())', 'yes'], ['()()', 'yes'], ['((()))()', 'yes'], ['', 'yes'],
    ['(()', 'no'], ['())', 'no'], [')(', 'no'], ['(()))(', 'no'],
  ])('balanced parens: "%s" → %s', (input, answer) => {
    const result = execute('balancedParens', input, 0);
    expect(result.state).toBe(answer);
    expect(Object.values(result.config.tape)).toContain(answer === 'yes' ? 'Y' : 'N');
    if (answer === 'yes') expect(result.config.tape[-1]).toBe('Y');
  });

  it.each([
    ['', 'yes'], ['0', 'yes'], ['11', 'yes'], ['10101', 'yes'], ['0110', 'yes'],
    ['10', 'no'], ['1011', 'no'], ['100', 'no'],
  ])('palindrome: "%s" → %s', (input, answer) => {
    expect(execute('palindrome', input, 0).state).toBe(answer);
  });

  it.each([['busyBeaver3', 13, 6], ['busyBeaver4', 107, 13]])('%s takes %i steps and leaves %i ones', (id, steps, ones) => {
    const result = execute(id);
    expect(result).toMatchObject({ status: 'halted', steps });
    expect(Object.values(result.config.tape)).toEqual(Array(ones).fill('1'));
  });

  it('the counter never halts', () => {
    expect(run(load('neverHalts'), undefined, 100000)).toMatchObject({ status: 'ready', steps: 100000 });
  });

  it('every example is valid and only the blank one has unreachable states', () => {
    for (const [id, program] of Object.entries(examplePrograms)) {
      const machine = parseProgram(program);
      const reached = new Set([machine.initialState]);
      for (let grew = true; grew;) {
        grew = false;
        for (const [key, rule] of Object.entries(machine.transitions)) {
          if (reached.has(key.slice(0, key.indexOf(','))) && !reached.has(rule.next)) grew = !!reached.add(rule.next);
        }
      }
      if (id !== 'blank') expect([...reached].sort(), id).toEqual([...machine.states].sort());
    }
  });
});

describe('import and export', () => {
  it.each(Object.keys(examplePrograms))('%s survives a round trip', id => {
    const machine = load(id);
    expect(parseProgramText(JSON.stringify(serializeProgram(machine)))).toEqual(machine);
  });

  it('keeps negative cells, gaps, multi-character symbols and settings', () => {
    const machine = { ...load('binaryIncrement'), startTape: { '-3': '1', 2: 'ab' }, startHead: -3 };
    machine.settings = { stay: true, multiChar: true };
    const data = serializeProgram(machine);
    expect(data).toMatchObject({ tapeOffset: -3, startPosition: -3, initialTape: ['1', '□', '□', '□', '□', 'ab'] });
    expect(parseProgram(data)).toEqual(machine);
  });

  it('accepts the old format, with spaces as blanks and a comma as a symbol', () => {
    const machine = parseProgram({
      states: ['a'], initialState: 'a', initialTape: '1 ,', transitions: { 'a,,': { write: ',', move: 'R', next: 'a' } },
    });
    expect(machine.startTape).toEqual({ 0: '1', 2: ',' });
    expect(machine.haltStates).toEqual([]);
    expect(Object.keys(machine.transitions)).toEqual(['a,,']);
  });

  const good = () => serializeProgram(load('binaryIncrement'));
  it.each([
    ['states', d => { d.states = 'scan'; }],
    ['states[0]', d => { d.states[0] = 'a,b'; }],
    ['initialState', d => { d.initialState = 'nowhere'; }],
    ['haltStates', d => { d.haltStates = 'done'; }],
    ['transitions', d => { d.transitions = []; }],
    ['transitions["scan,0"].move', d => { d.transitions['scan,0'].move = 'up'; }],
    ['transitions["scan,0"].next', d => { d.transitions['scan,0'].next = 'x'; }],
    ['transitions["scan,0"].write', d => { d.transitions['scan,0'].write = ''; }],
    ['initialTape', d => { d.initialTape = 7; }],
    ['startPosition', d => { d.startPosition = 1.5; }],
  ])('names the bad field: %s', (field, damage) => {
    const data = good();
    damage(data);
    expect(() => parseProgram(data)).toThrow(field);
  });

  it('rejects text that is not JSON', () => {
    expect(() => parseProgramText('{')).toThrow('Not valid JSON');
  });

  it('round-trips through a share link', () => {
    const machine = load('balancedParens');
    const hash = encodeShare(machine);
    expect(hash).toMatch(/^#m=[\w-]+$/);
    expect(decodeShare(hash)).toEqual(machine);
    expect(decodeShare('#elsewhere')).toBeNull();
    expect(() => decodeShare('#m=!!!')).toThrow();
  });
});

describe('exercises', () => {
  const rules = table => Object.fromEntries(table.map(([state, symbol, write, move, next]) =>
    [`${state},${symbol}`, { write, move, next }]));
  const solutions = {
    flip: [['q0', '0', '1', 'R', 'q0'], ['q0', '1', '0', 'R', 'q0'], ['q0', '□', '□', 'L', 'done']],
    successor: [['q0', '1', '1', 'R', 'q0'], ['q0', '□', '1', 'R', 'done']],
    erase: [['q0', '0', '□', 'R', 'q0'], ['q0', '1', '□', 'R', 'q0'], ['q0', '□', '□', 'R', 'done']],
    evenOnes: [
      ['q0', '0', '0', 'R', 'q0'], ['q0', '1', '1', 'R', 'odd'], ['q0', '□', '□', 'R', 'yes'],
      ['odd', '0', '0', 'R', 'odd'], ['odd', '1', '1', 'R', 'q0'], ['odd', '□', '□', 'R', 'no'],
    ],
    double: [['q0', '0', '0', 'R', 'q0'], ['q0', '1', '1', 'R', 'q0'], ['q0', '□', '0', 'R', 'done']],
  };

  it.each(Object.keys(exercises))('%s can be solved, and is not solved to begin with', id => {
    const exercise = exercises[id];
    const data = exerciseProgram(exercise);
    expect(checkExercise(parseProgram(data), exercise).every(r => r.passed)).toBe(false);
    const states = id === 'evenOnes' ? [...data.states, 'odd'] : data.states;
    const results = checkExercise(parseProgram({ ...data, states, transitions: rules(solutions[id]) }), exercise);
    expect(results.filter(r => !r.passed)).toEqual([]);
  });
});

describe('diagram layout', () => {
  it('has one node per state and one edge per connected pair', () => {
    const machine = load('binaryIncrement');
    const { nodes, edges, size } = layoutDiagram(machine.states, machine.transitions);
    expect(nodes.map(n => n.id)).toEqual(machine.states);
    expect(edges.map(e => e.id).sort()).toEqual(['carry,carry', 'carry,done', 'scan,carry', 'scan,scan']);
    for (const edge of edges) {
      expect(edge.path).not.toContain('NaN');
      expect(edge.label.x).toBeGreaterThan(0);
      expect(edge.label.x).toBeLessThan(size);
    }
  });
});
