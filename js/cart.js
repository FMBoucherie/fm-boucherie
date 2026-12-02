// Panier stocké dans le navigateur : { [productId]: quantité }
const KEY = 'fm_cart_v1';

function read() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}
function write(data) {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* navigation privée */ }
  window.dispatchEvent(new CustomEvent('cart:change'));
}
const round = (n) => Math.round(n * 100) / 100;

export const cart = {
  get: read,
  add(id, qty) {
    const d = read();
    const next = round((d[id] || 0) + Number(qty));
    if (next <= 0) delete d[id]; else d[id] = next;
    write(d);
  },
  set(id, qty) { const d = read(); if (qty <= 0) delete d[id]; else d[id] = round(qty); write(d); },
  remove(id) { const d = read(); delete d[id]; write(d); },
  clear() { write({}); },
  // Associe le panier au catalogue (ignore les produits retirés de la vente)
  lines(products) {
    const d = read();
    return products
      .filter((p) => d[p.id])
      .map((p) => {
        const price = p.promo_price != null ? Number(p.promo_price) : Number(p.price);
        return { product: p, qty: d[p.id], total: round(price * d[p.id]) };
      });
  },
  subtotal(products) { return round(this.lines(products).reduce((s, l) => s + l.total, 0)); },
};

// Synchronise les onglets ouverts
window.addEventListener('storage', (e) => { if (e.key === KEY) window.dispatchEvent(new CustomEvent('cart:change')); });
