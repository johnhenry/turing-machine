import Tooltip from './Tooltip.jsx';
import { examplePrograms } from '../machine/programs.js';
import { isModified, pristine } from '../machine/session.js';

const OWN_SLOTS = [['imported', '★ Imported machine'], ['shared', '★ Shared machine']];

export default function Programs({ session, onSelect, onRestore }) {
  const { slot, machine, drafts } = session;
  const edited = id => {
    const version = id === slot ? machine : drafts[id];
    return !!version && isModified(id, version);
  };
  const buttons = [
    ...Object.entries(examplePrograms).map(([id, program]) => [id, program.name, program.description]),
    ...OWN_SLOTS.filter(([id]) => id === slot || drafts[id])
      .map(([id, label]) => [id, label, (id === slot ? machine : drafts[id]).name]),
  ];
  const original = pristine(slot);

  return (
    <section className="panel" aria-label="Programs">
      <div className="row wrap">
        <h2 className="programs-label">PROGRAMS:</h2>
        {buttons.map(([id, label, tip]) => (
          <Tooltip key={id} text={tip} position="bottom">
            <button type="button" className="button chip" aria-pressed={id === slot} onClick={() => onSelect(id)}>
              {label}
              {pristine(id) && edited(id) && ' (edited)'}
            </button>
          </Tooltip>
        ))}
      </div>
      <p className="program-description">
        {machine.description}
        {original && edited(slot) && (
          <>
            {' '}
            <button type="button" className="link" onClick={onRestore}>Restore original</button>
          </>
        )}
      </p>
    </section>
  );
}
