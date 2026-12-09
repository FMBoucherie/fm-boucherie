import { SHOP, SLOTS } from './config.js';
import { fetchZones } from './api.js';
import { cart } from './cart.js';
import { mountLayout, euro, esc, unitLabel, qtyLabel, step, toast, openCart, feeLabel } from './ui.js';

const { products } = await mountLayout('shop');

// ---------- Catalogue ----------
const grid = document.getElementById('products');
const pending = {}; // quantité choisie sur chaque fiche avant ajout

function card(p) {
  const out = p.stock != null && Number(p.stock) <= 0;
  const q = pending[p.id] ?? step(p.unit) * (p.unit === 'kg' ? 2 : 1);
  pending[p.id] = q;
  const price = p.promo_price != null
    ? `<span class="price-old">${euro(p.price)}</span> <span class="price">${euro(p.promo_price)}</span>`
    : `<span class="price">${euro(p.price)}</span>`;
  return `
    <article class="card ${out ? 'card-out' : ''}" data-cat="${esc(p.category)}">
      <div class="card-img">
        <img src="${esc(p.image_url)}" alt="${esc(p.name)}" loading="lazy">
        ${p.promo_price != null ? '<span class="tag tag-promo">Promo</span>' : ''}
        ${out ? '<span class="tag tag-out">Épuisé</span>' : ''}
      </div>
      <div class="card-body">
        <h3>${esc(p.name)}</h3>
        <p class="muted">${esc(p.description)}</p>
        <div class="card-price">${price} <small>${unitLabel(p.unit)}</small></div>
        <div class="card-actions">
          <div class="qty">
            <button data-minus="${p.id}" aria-label="Moins" ${out ? 'disabled' : ''}>−</button>
            <span id="q-${p.id}">${qtyLabel(q, p.unit)}</span>
            <button data-plus="${p.id}" aria-label="Plus" ${out ? 'disabled' : ''}>+</button>
          </div>
          <button class="btn btn-red" data-add="${p.id}" ${out ? 'disabled' : ''}>Ajouter</button>
        </div>
      </div>
    </article>`;
}

function render(cat = 'all') {
  const list = products.filter((p) => cat === 'all' || p.category === cat);
  grid.innerHTML = list.length ? list.map(card).join('') : '<p class="muted">Aucun produit dans cette catégorie.</p>';
}
render();

const byId = Object.fromEntries(products.map((p) => [String(p.id), p]));
grid.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const id = b.dataset.plus || b.dataset.minus || b.dataset.add;
  const p = byId[id];
  if (!p) return;
  if (b.dataset.add) {
    cart.add(p.id, pending[p.id]);
    toast(`${p.name} — ${qtyLabel(pending[p.id], p.unit)} ajouté au panier`);
    if (window.innerWidth > 900) openCart();
    return;
  }
  const s = step(p.unit);
  pending[p.id] = Math.max(s, Math.min(50, pending[p.id] + (b.dataset.plus ? s : -s)));
  document.getElementById(`q-${p.id}`).textContent = qtyLabel(pending[p.id], p.unit);
});

document.getElementById('filters').addEventListener('click', (e) => {
  const chip = e.target.closest('.chip');
  if (!chip) return;
  document.querySelectorAll('.chip').forEach((c) => c.classList.toggle('active', c === chip));
  render(chip.dataset.cat);
});

// ---------- Livraison ----------
document.getElementById('slots-info').innerHTML = SLOTS.map((s) => `<span class="slot">${esc(s)}</span>`).join('');
fetchZones().then((zones) => {
  const byCity = {};
  zones.forEach((z) => { (byCity[z.city] ||= { fee: z.fee, min: z.min_order, cps: [] }).cps.push(z.postcode); });
  document.getElementById('zones').innerHTML = Object.entries(byCity).map(([city, z]) => `
    <div class="zone"><strong>${esc(city)}</strong>
      <span class="muted small">${z.cps.length > 3 ? `${z.cps[0]} → ${z.cps[z.cps.length - 1]}` : z.cps.join(', ')}</span>
      <span class="small">Livraison ${Number(z.fee) > 0 ? euro(z.fee) : '<strong class="free">offerte</strong>'} · min. ${euro(z.min)}</span></div>`).join('');
}).catch(() => {});

// ---------- Contact ----------
const tel = '+33' + SHOP.phone.replace(/\s/g, '').slice(1);
const ph = document.getElementById('contact-phone');
ph.href = `tel:${tel}`; ph.querySelector('strong').textContent = SHOP.phone;
const ml = document.getElementById('contact-mail');
ml.href = `mailto:${SHOP.email}`; ml.querySelector('strong').textContent = SHOP.email;
