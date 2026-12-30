export const examplePrograms = {
  binaryIncrement: {
    name: 'Binary Increment',
    description: 'Adds 1 to a binary number. Try: 1011 → 1100',
    initialTape: '1011',
    startPosition: 3,
    states: ['scan', 'carry', 'done'],
    initialState: 'scan',
    haltStates: ['done'],
    transitions: {
      'scan,0': { write: '0', move: 'R', next: 'scan' },
      'scan,1': { write: '1', move: 'R', next: 'scan' },
      'scan,□': { write: '□', move: 'L', next: 'carry' },
      'carry,0': { write: '1', move: 'L', next: 'done' },
      'carry,1': { write: '0', move: 'L', next: 'carry' },
      'carry,□': { write: '1', move: 'L', next: 'done' },
    }
  },
  binaryDecrement: {
    name: 'Binary Decrement',
    description: 'Subtracts 1 from a binary number. Try: 1100 → 1011. Zero has nothing to borrow from: it turns to all 1s and halts in "underflow".',
    initialTape: '1100',
    startPosition: 3,
    states: ['scan', 'borrow', 'done', 'underflow'],
    initialState: 'scan',
    haltStates: ['done', 'underflow'],
    transitions: {
      'scan,0': { write: '0', move: 'R', next: 'scan' },
      'scan,1': { write: '1', move: 'R', next: 'scan' },
      'scan,□': { write: '□', move: 'L', next: 'borrow' },
      'borrow,1': { write: '0', move: 'L', next: 'done' },
      'borrow,0': { write: '1', move: 'L', next: 'borrow' },
      'borrow,□': { write: '□', move: 'R', next: 'underflow' },
    }
  },
  unaryStringCopy: {
    name: 'Unary String Copy',
    description: 'Copies a string of 1s. Try: 111 → 111#111. Start the head on the leftmost 1: started elsewhere it stops with no rule.',
    initialTape: '111',
    startPosition: 0,
    states: ['findOne', 'goRight', 'atSep', 'return', 'toStart', 'clean', 'done'],
    initialState: 'findOne',
    haltStates: ['done'],
    transitions: {
      // Find a 1 to copy, mark it X
      'findOne,1': { write: 'X', move: 'R', next: 'goRight' },
      'findOne,X': { write: 'X', move: 'R', next: 'findOne' },
      'findOne,#': { write: '#', move: 'L', next: 'toStart' },
      'findOne,□': { write: '□', move: 'L', next: 'toStart' },
      
      // Go right to find # or end of input
      'goRight,1': { write: '1', move: 'R', next: 'goRight' },
      'goRight,X': { write: 'X', move: 'R', next: 'goRight' },
      'goRight,#': { write: '#', move: 'R', next: 'atSep' },
      'goRight,□': { write: '#', move: 'R', next: 'atSep' },
      
      // Past separator, find end to place Y
      'atSep,Y': { write: 'Y', move: 'R', next: 'atSep' },
      'atSep,□': { write: 'Y', move: 'L', next: 'return' },
      
      // Return left to find the X we marked
      'return,Y': { write: 'Y', move: 'L', next: 'return' },
      'return,#': { write: '#', move: 'L', next: 'return' },
      'return,1': { write: '1', move: 'L', next: 'return' },
      'return,X': { write: 'X', move: 'R', next: 'findOne' },
      
      // Go to start before cleanup
      'toStart,X': { write: 'X', move: 'L', next: 'toStart' },
      'toStart,□': { write: '□', move: 'R', next: 'clean' },
      
      // Clean up: X→1, Y→1, keep #
      'clean,X': { write: '1', move: 'R', next: 'clean' },
      'clean,1': { write: '1', move: 'R', next: 'clean' },
      'clean,#': { write: '#', move: 'R', next: 'clean' },
      'clean,Y': { write: '1', move: 'R', next: 'clean' },
      'clean,□': { write: '□', move: 'L', next: 'done' },
    }
  },
  binaryStringCopy: {
    name: 'Binary String Copy',
    description: 'Copies a binary string. Try: 101 → 101#101',
    initialTape: '101',
    startPosition: 0,
    states: ['find', 'go0', 'go1', 'place0', 'place1', 'return', 'toStart', 'clean', 'done'],
    initialState: 'find',
    haltStates: ['done'],
    transitions: {
      // Find next symbol to copy
      'find,0': { write: 'A', move: 'R', next: 'go0' },
      'find,1': { write: 'B', move: 'R', next: 'go1' },
      'find,A': { write: 'A', move: 'R', next: 'find' },
      'find,B': { write: 'B', move: 'R', next: 'find' },
      'find,#': { write: '#', move: 'L', next: 'toStart' },
      'find,□': { write: '□', move: 'L', next: 'toStart' },
      
      // Go right carrying a 0
      'go0,0': { write: '0', move: 'R', next: 'go0' },
      'go0,1': { write: '1', move: 'R', next: 'go0' },
      'go0,A': { write: 'A', move: 'R', next: 'go0' },
      'go0,B': { write: 'B', move: 'R', next: 'go0' },
      'go0,#': { write: '#', move: 'R', next: 'place0' },
      'go0,□': { write: '#', move: 'R', next: 'place0' },
      
      // Go right carrying a 1
      'go1,0': { write: '0', move: 'R', next: 'go1' },
      'go1,1': { write: '1', move: 'R', next: 'go1' },
      'go1,A': { write: 'A', move: 'R', next: 'go1' },
      'go1,B': { write: 'B', move: 'R', next: 'go1' },
      'go1,#': { write: '#', move: 'R', next: 'place1' },
      'go1,□': { write: '#', move: 'R', next: 'place1' },
      
      // Place a 0 at the end
      'place0,0': { write: '0', move: 'R', next: 'place0' },
      'place0,1': { write: '1', move: 'R', next: 'place0' },
      'place0,□': { write: '0', move: 'L', next: 'return' },
      
      // Place a 1 at the end
      'place1,0': { write: '0', move: 'R', next: 'place1' },
      'place1,1': { write: '1', move: 'R', next: 'place1' },
      'place1,□': { write: '1', move: 'L', next: 'return' },
      
      // Return left to find the marker
      'return,0': { write: '0', move: 'L', next: 'return' },
      'return,1': { write: '1', move: 'L', next: 'return' },
      'return,#': { write: '#', move: 'L', next: 'return' },
      'return,A': { write: 'A', move: 'R', next: 'find' },
      'return,B': { write: 'B', move: 'R', next: 'find' },
      
      // Go to start before cleanup
      'toStart,A': { write: 'A', move: 'L', next: 'toStart' },
      'toStart,B': { write: 'B', move: 'L', next: 'toStart' },
      'toStart,□': { write: '□', move: 'R', next: 'clean' },
      
      // Clean up: A→0, B→1
      'clean,A': { write: '0', move: 'R', next: 'clean' },
      'clean,B': { write: '1', move: 'R', next: 'clean' },
      'clean,0': { write: '0', move: 'R', next: 'clean' },
      'clean,1': { write: '1', move: 'R', next: 'clean' },
      'clean,#': { write: '#', move: 'R', next: 'clean' },
      'clean,□': { write: '□', move: 'L', next: 'done' },
    }
  },
  balancedParens: {
    name: 'Balanced Parens',
    description: 'Checks if parentheses are balanced. Matched pairs are left as X. Y is written one cell left of the input; N goes over an unmatched "(", or left of the input for an extra ")".',
    initialTape: '(())',
    startPosition: 0,
    states: ['scan', 'match', 'check', 'yes', 'no'],
    initialState: 'scan',
    haltStates: ['yes', 'no'],
    transitions: {
      // Scan right looking for )
      'scan,(': { write: '(', move: 'R', next: 'scan' },
      'scan,)': { write: 'X', move: 'L', next: 'match' },
      'scan,X': { write: 'X', move: 'R', next: 'scan' },
      'scan,□': { write: '□', move: 'L', next: 'check' },
      
      // Found ), go left to find matching (
      'match,(': { write: 'X', move: 'R', next: 'scan' },
      'match,X': { write: 'X', move: 'L', next: 'match' },
      'match,□': { write: 'N', move: 'R', next: 'no' },
      
      // Check if any ( remain (unmatched)
      'check,X': { write: 'X', move: 'L', next: 'check' },
      'check,(': { write: 'N', move: 'R', next: 'no' },
      'check,□': { write: 'Y', move: 'R', next: 'yes' },
    }
  },
  busyBeaver3: {
    name: 'Busy Beaver (3-state)',
    description: 'The famous Busy Beaver: writes six 1s, the most a halting 3-state machine can, in 13 steps. (The longest-running 3-state machine takes 21.)',
    initialTape: '',
    startPosition: 10,
    states: ['A', 'B', 'C', 'HALT'],
    initialState: 'A',
    haltStates: ['HALT'],
    transitions: {
      'A,□': { write: '1', move: 'R', next: 'B' },
      'A,1': { write: '1', move: 'L', next: 'C' },
      'B,□': { write: '1', move: 'L', next: 'A' },
      'B,1': { write: '1', move: 'R', next: 'B' },
      'C,□': { write: '1', move: 'L', next: 'B' },
      'C,1': { write: '1', move: 'R', next: 'HALT' },
    }
  },
  unaryDouble: {
    name: 'Unary Doubler',
    description: 'Doubles a unary number (count of 1s). Try: 111 → 111111',
    initialTape: '111',
    startPosition: 0,
    states: ['mark', 'goRight', 'return', 'clean', 'done'],
    initialState: 'mark',
    haltStates: ['done'],
    transitions: {
      'mark,1': { write: 'X', move: 'R', next: 'goRight' },
      'mark,□': { write: '□', move: 'L', next: 'clean' },
      'mark,X': { write: 'X', move: 'R', next: 'mark' },
      'mark,Y': { write: 'Y', move: 'R', next: 'mark' },
      'goRight,1': { write: '1', move: 'R', next: 'goRight' },
      'goRight,X': { write: 'X', move: 'R', next: 'goRight' },
      'goRight,Y': { write: 'Y', move: 'R', next: 'goRight' },
      'goRight,□': { write: 'Y', move: 'L', next: 'return' },
      'return,1': { write: '1', move: 'L', next: 'return' },
      'return,X': { write: 'X', move: 'L', next: 'return' },
      'return,Y': { write: 'Y', move: 'L', next: 'return' },
      'return,□': { write: '□', move: 'R', next: 'mark' },
      'clean,X': { write: '1', move: 'L', next: 'clean' },
      'clean,Y': { write: '1', move: 'L', next: 'clean' },
      'clean,1': { write: '1', move: 'L', next: 'clean' },
      'clean,□': { write: '□', move: 'R', next: 'done' },
    }
  },
  palindrome: {
    name: 'Palindrome Check',
    description: 'Is a binary string the same both ways? Try: 10101 or 1011. Halts in "yes" or "no"; the string is erased as it is compared.',
    initialTape: '10101',
    startPosition: 0,
    states: ['start', 'has0', 'has1', 'end0', 'end1', 'back', 'yes', 'no'],
    initialState: 'start',
    haltStates: ['yes', 'no'],
    transitions: {
      'start,0': { write: '□', move: 'R', next: 'has0' },
      'start,1': { write: '□', move: 'R', next: 'has1' },
      'start,□': { write: '□', move: 'R', next: 'yes' },
      'has0,0': { write: '0', move: 'R', next: 'has0' },
      'has0,1': { write: '1', move: 'R', next: 'has0' },
      'has0,□': { write: '□', move: 'L', next: 'end0' },
      'has1,0': { write: '0', move: 'R', next: 'has1' },
      'has1,1': { write: '1', move: 'R', next: 'has1' },
      'has1,□': { write: '□', move: 'L', next: 'end1' },
      'end0,0': { write: '□', move: 'L', next: 'back' },
      'end0,1': { write: '1', move: 'L', next: 'no' },
      'end0,□': { write: '□', move: 'R', next: 'yes' },
      'end1,1': { write: '□', move: 'L', next: 'back' },
      'end1,0': { write: '0', move: 'L', next: 'no' },
      'end1,□': { write: '□', move: 'R', next: 'yes' },
      'back,0': { write: '0', move: 'L', next: 'back' },
      'back,1': { write: '1', move: 'L', next: 'back' },
      'back,□': { write: '□', move: 'R', next: 'start' },
    }
  },
  unaryAddition: {
    name: 'Unary Addition',
    description: 'Adds two unary numbers. Try: 111+11 → 11111',
    initialTape: '111+11',
    startPosition: 0,
    states: ['join', 'seek', 'trim', 'done'],
    initialState: 'join',
    haltStates: ['done'],
    transitions: {
      'join,1': { write: '1', move: 'R', next: 'join' },
      'join,+': { write: '1', move: 'R', next: 'seek' },
      'seek,1': { write: '1', move: 'R', next: 'seek' },
      'seek,□': { write: '□', move: 'L', next: 'trim' },
      'trim,1': { write: '□', move: 'L', next: 'done' },
    }
  },
  busyBeaver4: {
    name: 'Busy Beaver (4-state)',
    description: 'The 4-state champion: 107 steps and thirteen 1s before it halts. Try "Run to halt".',
    initialTape: '',
    startPosition: 0,
    states: ['A', 'B', 'C', 'D', 'HALT'],
    initialState: 'A',
    haltStates: ['HALT'],
    transitions: {
      'A,□': { write: '1', move: 'R', next: 'B' },
      'A,1': { write: '1', move: 'L', next: 'B' },
      'B,□': { write: '1', move: 'L', next: 'A' },
      'B,1': { write: '□', move: 'L', next: 'C' },
      'C,□': { write: '1', move: 'R', next: 'HALT' },
      'C,1': { write: '1', move: 'L', next: 'D' },
      'D,□': { write: '1', move: 'R', next: 'D' },
      'D,1': { write: '□', move: 'R', next: 'A' },
    }
  },
  neverHalts: {
    name: 'Never Halts (counter)',
    description: 'Counts in binary for ever. Here you can see why it never halts, but the halting problem says no program can decide that for every machine. "Run to halt" can only give up at the step limit.',
    initialTape: '0',
    startPosition: 0,
    states: ['inc', 'rewind'],
    initialState: 'inc',
    haltStates: [],
    transitions: {
      'inc,0': { write: '1', move: 'R', next: 'rewind' },
      'inc,1': { write: '0', move: 'L', next: 'inc' },
      'inc,□': { write: '1', move: 'R', next: 'rewind' },
      'rewind,0': { write: '0', move: 'R', next: 'rewind' },
      'rewind,1': { write: '1', move: 'R', next: 'rewind' },
      'rewind,□': { write: '□', move: 'L', next: 'inc' },
    }
  },
  blank: {
    name: 'Blank (Custom)',
    description: 'Start from scratch - add your own transitions using the editor',
    initialTape: '',
    startPosition: 5,
    states: ['q0', 'q1', 'HALT'],
    initialState: 'q0',
    haltStates: ['HALT'],
    transitions: {}
  }
};
