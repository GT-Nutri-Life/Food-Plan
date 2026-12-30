import { h, loadData, fromOpenHash, unlock, unpack, renderPlan } from './core.js';
const app = document.getElementById('app');
const show = (...n) => app.replaceChildren(...n);
const msg = (t, p) => h('div', { class: 'center' }, h('h1', {}, t), h('p', {}, p));
async function start() {
  const hash = location.hash;
  if (!/^#[px]=./.test(hash)) return show(h('div', { class: 'center' }, h('h1', {}, 'Open the link from your dietitian'), h('p', {}, 'Your food plan is inside the link you were sent. Tap that link again to see it.'), h('p', {}, h('a', { href: 'builder.html' }, 'I am the dietitian'))));
  let data; try { data = await loadData(); } catch { return show(msg('The food list did not load', 'Check your internet connection, then refresh this page.')); }
  const draw = plan => { show(renderPlan(plan, data), h('div', { class: 'tools' }, h('button', { class: 'btn ghost', type: 'button', onclick: bigger }, 'Larger text'), h('button', { class: 'btn ghost', type: 'button', onclick: () => print() }, 'Print or save as PDF'))); scrollTo(0, 0); };
  const bad = () => show(msg('This link is not complete', 'Part of the link may be missing. Ask your dietitian to send it again.'));
  if (hash.startsWith('#p=')) { try { draw(fromOpenHash(hash)); } catch { bad(); } return; }
  const inp = h('input', { type: 'password', id: 'pc', autocomplete: 'off', required: true }), err = h('p', { class: 'warn', role: 'alert' });
  const b = h('button', { class: 'btn', type: 'submit' }, 'Open plan');
  show(h('form', { class: 'center', onsubmit: async e => { e.preventDefault(); b.disabled = true; err.textContent = ''; try { draw(unpack(await unlock(hash.slice(3), inp.value))); } catch { err.textContent = 'That passcode did not open the plan. Check it and try again.'; b.disabled = false; } } },
    h('h1', {}, 'Enter your passcode'), h('p', {}, 'Your dietitian gave you a passcode for this plan.'), h('label', { for: 'pc' }, 'Passcode'), inp, err, b));
}
let big = false; function bigger(e) { big = !big; document.documentElement.classList.toggle('big', big); e.target.textContent = big ? 'Normal text' : 'Larger text'; }
addEventListener('hashchange', start); start();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
// Open every food before printing so the cooking steps are on paper too.
let closed = [];
addEventListener('beforeprint', () => { closed = [...document.querySelectorAll('details:not([open])')]; closed.forEach(d => { d.open = true; }); });
addEventListener('afterprint', () => { closed.forEach(d => { d.open = false; }); closed = []; });
