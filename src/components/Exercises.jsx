import { useState } from 'react';
import { checkExercise, exercises } from '../machine/exercises.js';

export default function Exercises({ slot, machine, onSelect }) {
  const id = slot.startsWith('ex:') ? slot.slice(3) : null;
  const exercise = id && exercises[id];
  const [checked, setChecked] = useState(null);
  // Results belong to the machine they were computed for.
  const results = checked?.machine === machine ? checked.results : null;
  const passed = results?.filter(r => r.passed).length;

  return (
    <details className="panel exercises" open={!!exercise || undefined}>
      <summary className="panel-title">Exercises</summary>
      <div className="row wrap">
        {Object.entries(exercises).map(([key, item]) => (
          <button
            key={key}
            type="button"
            className="button chip"
            aria-pressed={key === id}
            onClick={() => onSelect(`ex:${key}`)}
          >
            {item.name}
          </button>
        ))}
      </div>
      {exercise && (
        <div className="exercise">
          <p>{exercise.goal}</p>
          <p className="muted small">Your machine is run on several tapes, with the head on the leftmost symbol.</p>
          <button
            type="button"
            className="button compact green strong"
            onClick={() => setChecked({ machine, results: checkExercise(machine, exercise) })}
          >
            Check my machine
          </button>
          {results && (
            <div role="status">
              <p className={passed === results.length ? 'pass' : 'fail'}>
                {passed === results.length ? '✓ Solved: every test passes.' : `${passed} of ${results.length} tests pass.`}
              </p>
              <ul className="results">
                {results.map(result => (
                  <li key={result.input} className={result.passed ? 'pass' : 'fail'}>
                    {result.passed ? '✓' : '✕'} <code>{result.input || 'empty tape'}</code>
                    {result.problem && `: ${result.problem}`}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </details>
  );
}
