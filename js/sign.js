// Signed plan links. The private key stays in the dietitian's browser and cannot be read back out of it.
// The public half is published in data/config.json, so a patient's phone can check who made a plan.
import { b64, unb64, lock, unlock } from './core.js';
const ALG = { name: 'ECDSA', namedCurve: 'P-256' }, SIG = { name: 'ECDSA', hash: 'SHA-256' };
const bytes = t => new TextEncoder().encode('food-plan:v1:' + t);
const pub = j => ({ kty: 'EC', crv: 'P-256', x: j.x, y: j.y });
const same = (a, b) => a.x === b.x && a.y === b.y;

function db(mode, run) {
  return new Promise((ok, no) => {
    const r = indexedDB.open('foodplan', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('keys');
    r.onerror = () => no(r.error);
    r.onsuccess = () => { const t = r.result.transaction('keys', mode), q = run(t.objectStore('keys')); t.oncomplete = () => { r.result.close(); ok(q.result); }; t.onerror = () => no(t.error); };
  });
}
export const loadKey = () => db('readonly', s => s.get('signing')).catch(() => null);
async function store(jwk) {
  const key = await crypto.subtle.importKey('jwk', { ...pub(jwk), d: jwk.d }, ALG, false, ['sign']);
  const rec = { key, pub: pub(jwk) };
  await db('readwrite', s => s.put(rec, 'signing'));
  return rec;
}
/** Makes a key pair. Returns the stored key and the text of an encrypted backup file. */
export async function createKey(password) {
  const pair = await crypto.subtle.generateKey(ALG, true, ['sign', 'verify']);
  const jwk = await crypto.subtle.exportKey('jwk', pair.privateKey);
  const file = JSON.stringify({ type: 'food-plan-signing-key', data: await lock(JSON.stringify({ ...pub(jwk), d: jwk.d }), password) });
  return { rec: await store(jwk), file };
}
export async function restoreKey(text, password) {
  const o = JSON.parse(text); if (o.type !== 'food-plan-signing-key') throw new Error('wrong file');
  return store(JSON.parse(await unlock(o.data, password)));
}
export const published = (rec, cfg) => !!rec && (cfg.signing_keys || []).some(k => same(k, rec.pub));
export async function sign(payload, rec) {
  return payload + '.' + b64(new Uint8Array(await crypto.subtle.sign(SIG, rec.key, bytes(payload))));
}
/** 'ok' when a published key signed it, 'off' when no key is published yet, 'bad' otherwise. */
export async function check(text, cfg) {
  const keys = cfg.signing_keys || []; if (!keys.length) return 'off';
  const [payload, sig] = text.split('.'); if (!sig) return 'bad';
  for (const k of keys) {
    try { const key = await crypto.subtle.importKey('jwk', pub(k), ALG, false, ['verify']); if (await crypto.subtle.verify(SIG, key, unb64(sig), bytes(payload))) return 'ok'; } catch { /* try the next key */ }
  }
  return 'bad';
}
