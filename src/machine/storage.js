// Saving to localStorage and share links (the machine encoded in the URL hash).
import { parseProgram, serializeProgram, parseProgramText } from './program.js';
import { createSession, pristine, DEFAULT_SLOT } from './session.js';

export const STORAGE_KEY = 'turing-machine:session';
export const SHARE_PREFIX = '#m=';

export function saveSession({ slot, machine, drafts }, storage) {
  try {
    const saved = Object.fromEntries(Object.entries(drafts).map(([id, m]) => [id, serializeProgram(m)]));
    (storage ?? localStorage).setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 1, slot, machine: serializeProgram(machine), drafts: saved }),
    );
    return true;
  } catch {
    return false; // storage full or blocked; the app still works
  }
}

const tryParse = data => {
  try {
    return parseProgram(data);
  } catch {
    return null;
  }
};

export function loadSession(storage) {
  try {
    const saved = JSON.parse((storage ?? localStorage).getItem(STORAGE_KEY));
    const drafts = {};
    for (const [id, data] of Object.entries(saved.drafts ?? {})) {
      const machine = tryParse(data);
      if (machine) drafts[id] = machine;
    }
    const machine = tryParse(saved.machine);
    if (machine && typeof saved.slot === 'string') return createSession(saved.slot, machine, drafts);
    return createSession(DEFAULT_SLOT, pristine(DEFAULT_SLOT), drafts);
  } catch {
    return createSession();
  }
}

export function encodeShare(machine) {
  const bytes = new TextEncoder().encode(JSON.stringify(serializeProgram(machine)));
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return SHARE_PREFIX + btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** The machine in a `#m=...` hash, or null if the hash is not a share link. Throws if it is damaged. */
export function decodeShare(hash) {
  if (!hash.startsWith(SHARE_PREFIX)) return null;
  const binary = atob(hash.slice(SHARE_PREFIX.length).replace(/-/g, '+').replace(/_/g, '/'));
  return parseProgramText(new TextDecoder().decode(Uint8Array.from(binary, c => c.charCodeAt(0))));
}
