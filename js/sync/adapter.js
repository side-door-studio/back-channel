// Any backend works if it provides this shape:
//   user(): Promise<string|null>   signIn(email)   verify(email, code)   signOut()   pull(): Promise<object|null>   push(progress)
import { SYNC } from '../config.js';
import { progress, absorb, onProgress } from '../state/store.js';
export const syncConfigured = () => Boolean(SYNC.url && SYNC.publishableKey);
let adapter, timer, busy = false;
export async function getAdapter() { if (!syncConfigured()) return null; return adapter ||= (await import('./supabase.js')).create(SYNC); }
export async function syncNow() {
  const a = await getAdapter(); if (!a || busy || !await a.user()) return false;
  busy = true;
  try { const remote = await a.pull(); if (remote) absorb(remote); await a.push(progress()); return true; } finally { busy = false; }
}
export function startSync() {
  if (!syncConfigured()) return;
  const quiet = () => syncNow().catch(() => { }); // offline is fine: local progress is always the working copy
  quiet(); addEventListener('online', quiet); document.addEventListener('visibilitychange', () => document.hidden || quiet());
  onProgress(() => { if (busy) return; clearTimeout(timer); timer = setTimeout(quiet, 4000); });
}
