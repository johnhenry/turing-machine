import { useEffect, useRef } from 'react';

/**
 * Global keys. Anything with its own use for a key keeps it: fields take everything,
 * buttons, links and summaries take Enter and Space, and dialogs take all of it.
 */
export function useShortcuts(actions) {
  const latest = useRef(actions);
  useEffect(() => {
    latest.current = actions;
  });

  useEffect(() => {
    const onKeyDown = event => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      const { target } = event;
      if (document.querySelector('dialog[open]')) return;
      if (target.closest?.('input, textarea, select, [contenteditable="true"]')) return;
      const activates = event.code === 'Space' || event.code === 'Enter' || event.code === 'NumpadEnter';
      if (activates && target.closest?.('button, a, summary, [role="button"]')) return;
      const action = latest.current[event.code];
      if (!action) return;
      event.preventDefault();
      action();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}
