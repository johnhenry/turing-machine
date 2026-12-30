import { cloneElement, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';

const GAP = 8;

/**
 * Shown on mouse hover and keyboard focus. With `toggle`, a tap or click also shows it,
 * which is how touch screens reach the guidance.
 */
export default function Tooltip({ children, text, position = 'top', toggle = false }) {
  const [show, setShow] = useState(false);
  const triggerRef = useRef(null);
  const tipRef = useRef(null);
  const id = useId();

  // Place next to the trigger, then keep the whole box on screen.
  useLayoutEffect(() => {
    const tip = tipRef.current;
    if (!tip || !triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const { offsetWidth: width, offsetHeight: height } = tip;
    let left = rect.left + rect.width / 2 - width / 2;
    let top = position === 'bottom' ? rect.bottom + GAP : rect.top - GAP - height;
    if (position === 'left' || position === 'right') {
      left = position === 'left' ? rect.left - GAP - width : rect.right + GAP;
      top = rect.top + rect.height / 2 - height / 2;
    }
    if (top < 4) top = rect.bottom + GAP;
    tip.style.left = `${Math.max(4, Math.min(left, document.documentElement.clientWidth - width - 4))}px`;
    tip.style.top = `${Math.max(4, Math.min(top, window.innerHeight - height - 4))}px`;
  });

  useEffect(() => {
    if (!show) return undefined;
    const hide = event => {
      if (event.type === 'keydown' && event.key !== 'Escape') return;
      if (event.type === 'pointerdown' && triggerRef.current?.contains(event.target)) return;
      setShow(false);
    };
    const events = ['keydown', 'pointerdown', 'scroll'];
    events.forEach(name => window.addEventListener(name, hide, true));
    return () => events.forEach(name => window.removeEventListener(name, hide, true));
  }, [show]);

  return (
    <span
      ref={triggerRef}
      className="tooltip-anchor"
      onPointerEnter={e => e.pointerType === 'mouse' && setShow(true)}
      onPointerLeave={e => e.pointerType === 'mouse' && setShow(false)}
      onFocus={e => e.target.matches(':focus-visible') && setShow(true)}
      onBlur={() => setShow(false)}
      onClick={() => setShow(toggle)}
    >
      {show && text ? cloneElement(children, { 'aria-describedby': id }) : children}
      {show && text && (
        <span ref={tipRef} id={id} role="tooltip" className="tooltip">
          {text}
        </span>
      )}
    </span>
  );
}

export function HelpIcon({ text }) {
  return (
    <Tooltip text={text} toggle>
      <button type="button" className="help-icon" aria-label={`Help: ${text}`}>?</button>
    </Tooltip>
  );
}
