// Éléments communs : en-tête, pied de page, panier latéral, utilitaires.
import { SHOP } from './config.js';
import { isConfigured, fetchProducts, getProfile } from './api.js';
import { cart } from './cart.js';

export const euro = (n) => Number(n).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const unitLabel = (u) => (u === 'kg' ? 'le kg' : 'la pièce');
export const qtyLabel = (q, u) => (u === 'kg' ? `${Number(q).toLocaleString('fr-FR')} kg` : `${q} pièce${q > 1 ? 's' : ''}`);
export const step = (u) => (u === 'kg' ? 0.5 : 1);
export const feeLabel = (f) => (Number(f) > 0 ? euro(f) : 'Offerte');
export const effectivePrice = (p) => (p.promo_price != null ? Number(p.promo_price) : Number(p.price));

export const STATUS = {
  nouvelle: 'Nouvelle',
  en_preparation: 'En préparation',
  en_livraison: 'En livraison',
  livree: 'Livrée',
  annulee: 'Annulée',
};
export const PAYMENT = { especes: 'Espèces à la livraison', cb_livraison: 'Carte bancaire à la livraison', virement: 'Virement / Wero' };

export function toast(msg, type = 'ok') {
  let box = document.querySelector('.toasts');
  if (!box) { box = document.createElement('div'); box.className = 'toasts'; document.body.append(box); }
  const t = document.createElement('div');
  t.className = `toast toast-${type}`;
  t.textContent = msg;
  box.append(t);
  setTimeout(() => t.remove(), 4200);
}

const telHref = 'tel:+33' + SHOP.phone.replace(/\s/g, '').slice(1);

export async function mountLayout(active = '') {
  const header = document.createElement('header');
  header.className = 'site-header';
  header.innerHTML = `
    <div class="container header-inner">
      <a href="index.html" class="brand">
        <img src="images/logo.jpg" alt="Logo F.M. Boucherie" width="48" height="48">
        <span><strong>F.M</strong> BOUCHERIE<small>Viandes fumées artisanales</small></span>
      </a>
      <nav class="main-nav" id="main-nav">
        <a href="index.html#catalogue" class="${active === 'shop' ? 'active' : ''}">Nos produits</a>
        <a href="index.html#livraison">Livraison</a>
        <a href="index.html#contact">Contact</a>
        <a href="compte.html" class="${active === 'account' ? 'active' : ''}" id="nav-account">Mon compte</a>
        <a href="admin.html" class="nav-admin hidden ${active === 'admin' ? 'active' : ''}" id="nav-admin">Back-office</a>
      </nav>
      <button class="cart-btn" id="cart-open" aria-label="Ouvrir le panier">
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M7 18a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm10 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM5.2 4l.4 2H20a1 1 0 0 1 1 1.2l-1.5 7A2 2 0 0 1 17.5 16H8a2 2 0 0 1-2-1.6L3.6 3H2V1h3a1 1 0 0 1 1 .8L5.2 4Z"/></svg>
        <span class="cart-count" id="cart-count">0</span>
      </button>
      <button class="burger" id="burger" aria-label="Menu"><span></span><span></span><span></span></button>
    </div>
    ${isConfigured ? '' : '<div class="demo-banner">Mode démo — Supabase n\'est pas encore configuré (voir README). Les commandes ne sont pas enregistrées.</div>'}`;
  document.body.prepend(header);

  const footer = document.createElement('footer');
  footer.className = 'site-footer';
  footer.innerHTML = `
    <div class="container footer-grid">
      <div>
        <img src="images/logo.jpg" alt="" width="64" height="64" class="footer-logo">
        <p class="script">${esc(SHOP.tagline)}</p>
        <p>Qualité premium · Livraison à ${esc(SHOP.zone)}</p>
      </div>
      <div>
        <h4>Contact</h4>
        <p><a href="${telHref}">${esc(SHOP.phone)}</a><br><a href="mailto:${esc(SHOP.email)}">${esc(SHOP.email)}</a></p>
      </div>
      <div>
        <h4>Informations</h4>
        <p><a href="index.html#livraison">Zones & créneaux</a><br><a href="compte.html">Mon compte</a><br><a href="mentions.html">Mentions légales & CGV</a></p>
      </div>
    </div>
    <div class="container footer-bottom">© ${new Date().getFullYear()} ${esc(SHOP.name)} — Tous droits réservés</div>`;
  document.body.append(footer);

  const drawer = document.createElement('aside');
  drawer.className = 'drawer';
  drawer.id = 'drawer';
  drawer.innerHTML = `
    <div class="drawer-backdrop" data-close></div>
    <div class="drawer-panel" role="dialog" aria-label="Panier">
      <div class="drawer-head"><h3>Votre panier</h3><button class="icon-btn" data-close aria-label="Fermer">✕</button></div>
      <div class="drawer-body" id="drawer-body"></div>
      <div class="drawer-foot">
        <div class="row-between"><span>Sous-total</span><strong id="drawer-total">0 €</strong></div>
        <p class="muted small">Frais de livraison calculés selon votre commune.</p>
        <a href="commande.html" class="btn btn-gold btn-block" id="drawer-checkout">Commander</a>
      </div>
    </div>`;
  document.body.append(drawer);

  document.getElementById('burger').onclick = () => document.getElementById('main-nav').classList.toggle('open');
  document.getElementById('cart-open').onclick = () => openCart();
  drawer.querySelectorAll('[data-close]').forEach((el) => (el.onclick = () => drawer.classList.remove('open')));

  const products = await fetchProducts().catch(() => []);
  const render = () => renderDrawer(products);
  window.addEventListener('cart:change', render);
  render();

  getProfile().then((p) => {
    if (p) document.getElementById('nav-account').textContent = 'Mon compte ✓';
    if (p?.is_admin) document.getElementById('nav-admin').classList.remove('hidden');
  }).catch(() => {});

  return { products };
}

export function openCart() { document.getElementById('drawer').classList.add('open'); }

function renderDrawer(products) {
  const items = cart.lines(products);
  document.getElementById('cart-count').textContent = items.length;
  const body = document.getElementById('drawer-body');
  const checkout = document.getElementById('drawer-checkout');
  checkout.classList.toggle('disabled', items.length === 0);
  if (!items.length) {
    body.innerHTML = '<p class="empty">Votre panier est vide.<br><a href="index.html#catalogue">Découvrir nos viandes fumées</a></p>';
    document.getElementById('drawer-total').textContent = euro(0);
    return;
  }
  body.innerHTML = items.map(({ product: p, qty, total }) => `
    <div class="cart-line">
      <img src="${esc(p.image_url)}" alt="">
      <div class="cart-line-info">
        <strong>${esc(p.name)}</strong>
        <span class="muted small">${euro(effectivePrice(p))} ${unitLabel(p.unit)}</span>
        <div class="qty qty-sm">
          <button data-dec="${p.id}" aria-label="Moins">−</button>
          <span>${qtyLabel(qty, p.unit)}</span>
          <button data-inc="${p.id}" aria-label="Plus">+</button>
        </div>
      </div>
      <div class="cart-line-end">
        <strong>${euro(total)}</strong>
        <button class="link-btn" data-del="${p.id}">Retirer</button>
      </div>
    </div>`).join('');
  document.getElementById('drawer-total').textContent = euro(cart.subtotal(products));
  const byId = Object.fromEntries(products.map((p) => [p.id, p]));
  body.querySelectorAll('[data-inc]').forEach((b) => (b.onclick = () => cart.add(b.dataset.inc, step(byId[b.dataset.inc].unit))));
  body.querySelectorAll('[data-dec]').forEach((b) => (b.onclick = () => cart.add(b.dataset.dec, -step(byId[b.dataset.dec].unit))));
  body.querySelectorAll('[data-del]').forEach((b) => (b.onclick = () => cart.remove(b.dataset.del)));
}
