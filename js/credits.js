import { h, loadData, photo } from './core.js';
const app = document.getElementById('app');
try {
  const { foods } = await loadData(), list = foods.foods.filter(f => f.photo && f.credit);
  app.replaceChildren(h('div', { class: 'credits' }, h('span', { class: 'mark' }, 'GT'), h('h1', {}, 'Photo credits'), h('p', {}, !list.length ? 'There are no credited photos yet.' : 'These photos come from Pexels and are free to use under the Pexels License. We cropped them, made them smaller and saved them as WebP. Portions in the photos are not the portions in a plan.'),
    h('ul', {}, list.map(f => h('li', {}, h('span', { class: 'thumb' }, photo(f)), h('div', {}, h('strong', {}, f.name), h('p', {}, h('a', { href: f.credit.page, target: '_blank', rel: 'noopener noreferrer' }, f.credit.title), ` by ${f.credit.by}. `, f.credit.url ? h('a', { href: f.credit.url, target: '_blank', rel: 'noopener noreferrer' }, f.credit.lic) : f.credit.lic)))))));
} catch { app.replaceChildren(h('p', { class: 'center' }, 'The credits did not load. Check your internet connection, then refresh this page.')); }
