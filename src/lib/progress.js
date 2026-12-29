// Finished lessons are remembered in this browser only.
const KEY = 'finished-lessons';
export const read = () => { try { return new Set(JSON.parse(localStorage.getItem(KEY)) ?? []); } catch { return new Set(); } };
export const save = (set) => { try { localStorage.setItem(KEY, JSON.stringify([...set])); } catch { /* private mode: nothing to remember */ } };
