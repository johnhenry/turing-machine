import { useState } from 'react';
import Dialog from './Dialog.jsx';
import { tutorialSteps } from './tutorialSteps.js';

export default function Tutorial({ onClose }) {
  const [current, setCurrent] = useState(0);
  const step = tutorialSteps[current];
  const last = current === tutorialSteps.length - 1;

  return (
    <Dialog title={step.title} onClose={onClose} className="tutorial">
      <p className="tutorial-text" aria-live="polite">{step.content}</p>
      <div className="tutorial-footer">
        <span className="muted small">{current + 1} of {tutorialSteps.length}</span>
        <div className="row">
          {current > 0 && (
            <button type="button" className="button compact" onClick={() => setCurrent(current - 1)}>
              ← Back
            </button>
          )}
          <button
            type="button"
            className="button compact purple strong"
            onClick={() => (last ? onClose() : setCurrent(current + 1))}
          >
            {last ? 'Start Exploring!' : 'Next →'}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
