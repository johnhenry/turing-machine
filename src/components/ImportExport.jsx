import { useState } from 'react';
import Dialog from './Dialog.jsx';
import { parseProgramText, serializeProgram } from '../machine/program.js';
import { copyText } from './copyText.js';

export default function ImportExport({ machine, onImport, onClose }) {
  // Taken once when the dialog opens, so a running machine cannot overwrite what is being edited.
  const [text, setText] = useState(() => JSON.stringify(serializeProgram(machine), null, 2));
  const [message, setMessage] = useState(null);

  const handleImport = () => {
    try {
      onImport(parseProgramText(text));
      onClose();
    } catch (error) {
      setMessage({ error: true, text: `Error: ${error.message}` });
    }
  };

  const handleCopy = async () => {
    const copied = await copyText(text);
    setMessage(copied ? { text: 'Copied.' } : { error: true, text: 'Could not copy. Select the text and copy it by hand.' });
  };

  return (
    <Dialog title="Import / Export Program" onClose={onClose} className="import-export">
      <p className="dialog-note">Copy this JSON to save your program, or paste JSON to load a program.</p>
      <textarea
        aria-label="Program JSON"
        spellCheck={false}
        value={text}
        onChange={event => {
          setText(event.target.value);
          setMessage(null);
        }}
      />
      {message && <div role="alert" className={message.error ? 'error' : 'muted small'}>{message.text}</div>}
      <div className="dialog-actions">
        <button type="button" className="button compact" onClick={handleCopy}>📋 Copy</button>
        <button type="button" className="button compact green strong" onClick={handleImport}>Import</button>
      </div>
    </Dialog>
  );
}
