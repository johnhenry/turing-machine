export const tutorialSteps = [
  {
    title: 'Welcome to the Turing Machine!',
    content: 'A Turing machine is the theoretical foundation of all modern computers. Despite being incredibly simple, it can compute anything a laptop or supercomputer can. Let\'s learn how it works!',
  },
  {
    title: 'The Infinite Tape',
    content: 'This is the tape - an infinite strip of cells, each holding a symbol. The tape is the machine\'s memory. Click the cell under the head to edit it (or double-click any cell), or use the Quick Tape Input to set the whole tape at once. The □ symbol represents a blank cell.',
  },
  {
    title: 'The Read/Write Head',
    content: 'The purple HEAD marker shows which cell the machine is currently reading. On each step, it reads this cell, potentially writes a new symbol, then moves left or right.',
  },
  {
    title: 'States (The Machine\'s "Mind")',
    content: 'The machine is always in exactly one state - like its current "mode" of thinking. The highlighted state is active, and you choose which state it starts in. Check the box to make a state a halt state. Click × to delete unused states.',
  },
  {
    title: 'Transition Rules',
    content: 'These rules are the machine\'s program. Each rule says: "If I\'m in STATE and I read SYMBOL, then WRITE this, MOVE left/right, and go to NEXT state." Leave Read or Write empty (or press □) to mean a blank cell.',
  },
  {
    title: 'Controls & Keyboard Shortcuts',
    content: 'Use Step to execute one rule at a time. Keyboard shortcuts: Space=Step, Enter=Run/Pause, R=Reset, ←/→ and Home/End=History navigation. The speed slider controls continuous execution, and Run to halt jumps straight to the end.',
  },
  {
    title: 'Execution Log & History',
    content: 'The execution log shows every step in detail. The history slider lets you rewind and replay. Click any log entry to jump to that point in time!',
  },
  {
    title: 'Keep, Share & Build Your Own',
    content: 'Your machine is saved in this browser. Share copies a link to it, and Import/Export gives you the JSON. Select "Blank (Custom)" to start fresh, or try an Exercise and have your machine checked.',
  },
];
