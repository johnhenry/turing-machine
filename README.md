# Turing Machine

Interactive Turing machine simulator - explore the foundations of computation.

Live at https://turing-machine.johnhenry.me

```bash
npm install
npm run dev
npm test          # Vitest
npm run lint      # ESLint
npm run build     # output in dist/
./deploy.sh       # publish a committed build
```

## What it does

- Step, run or "run to halt" (with a step limit) and scrub back through the history.
- Edit the tape and the rule table; optional "stay" moves and multi-character symbols.
- State diagram, worked examples and checked exercises.
- Machines are saved in the browser, shared as links (encoded in the URL hash) and
  imported or exported as JSON (the format is documented in `src/machine/program.js`).

The machine itself is pure JavaScript in `src/machine/`; the React UI is in `src/components/`.

Requires Node.js 20.19+, 22.13+ or 24+. Split out of [sun-in-sky](https://github.com/johnhenry/sun-in-sky). MIT License.
