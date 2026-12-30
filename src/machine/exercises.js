import { run, startConfig, tapeFromSymbols, tapeSymbols } from './core.js';

export const EXERCISE_STEP_LIMIT = 10000;

const decides = { states: ['q0', 'yes', 'no'], haltStates: ['yes', 'no'] };
const computes = { states: ['q0', 'done'], haltStates: ['done'] };

/** `expect` is the final tape (blanks at both ends ignored); `halt` is the required halt state. */
export const exercises = {
  flip: {
    name: 'Flip the bits',
    goal: 'Write a machine that turns every 0 into 1 and every 1 into 0, then halts in "done".',
    sample: '1010',
    ...computes,
    cases: [
      { input: '1010', expect: '0101' },
      { input: '0', expect: '1' },
      { input: '111', expect: '000' },
      { input: '', expect: '' },
    ],
  },
  successor: {
    name: 'Unary plus one',
    goal: 'Write a machine that adds one more 1 to a row of 1s, then halts in "done".',
    sample: '111',
    ...computes,
    cases: [
      { input: '111', expect: '1111' },
      { input: '1', expect: '11' },
      { input: '', expect: '1' },
    ],
  },
  erase: {
    name: 'Clean the tape',
    goal: 'Write a machine that erases a binary string completely, then halts in "done".',
    sample: '1011',
    ...computes,
    cases: [
      { input: '1011', expect: '' },
      { input: '0', expect: '' },
      { input: '', expect: '' },
    ],
  },
  evenOnes: {
    name: 'Even number of 1s',
    goal: 'Halt in "yes" if the binary string has an even number of 1s, otherwise in "no". Add states as you need them.',
    sample: '1011',
    ...decides,
    cases: [
      { input: '', halt: 'yes' },
      { input: '1', halt: 'no' },
      { input: '11', halt: 'yes' },
      { input: '1011', halt: 'no' },
      { input: '010100', halt: 'yes' },
    ],
  },
  double: {
    name: 'Times two',
    goal: 'Double a binary number (append a 0), then halt in "done".',
    sample: '101',
    ...computes,
    cases: [
      { input: '101', expect: '1010' },
      { input: '1', expect: '10' },
      { input: '111', expect: '1110' },
    ],
  },
};

export const exerciseProgram = exercise => ({
  name: exercise.name,
  description: `${exercise.goal} The head starts on the leftmost symbol.`,
  initialTape: exercise.sample,
  startPosition: 0,
  states: exercise.states,
  initialState: 'q0',
  haltStates: exercise.haltStates,
  transitions: {},
});

export function checkExercise(machine, exercise) {
  return exercise.cases.map(testCase => {
    const start = { ...startConfig(machine), tape: tapeFromSymbols(testCase.input), head: 0 };
    const result = run(machine, start, EXERCISE_STEP_LIMIT);
    const tape = tapeSymbols(result.config.tape).join('');
    const { state } = result.config;
    let problem = null;
    if (result.status === 'ready') problem = `still running after ${EXERCISE_STEP_LIMIT} steps`;
    else if (result.status === 'norule') problem = `stopped with no rule in "${state}"`;
    else if (testCase.halt && state !== testCase.halt) problem = `halted in "${state}", expected "${testCase.halt}"`;
    else if (testCase.expect !== undefined && tape !== testCase.expect) {
      problem = `left "${tape || 'an empty tape'}", expected "${testCase.expect || 'an empty tape'}"`;
    }
    return { input: testCase.input, passed: !problem, problem };
  });
}
