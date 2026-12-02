import { SHOP } from './config.js';
import { isConfigured, db } from './api.js';
import { mountLayout, euro, esc, qtyLabel, STATUS, PAYMENT } from './ui.js';

await mountLayout();
const box = document.getElementById('invoice');
const id = new URLSearchParams(location.search).get('id');

if (!isConfigured) {
  box.innerHTML = '<p>Disponible une fois Supabase configuré.</p>';
} else {
  const c = await db();
  const { data: o } = await c.from('orders').select('*, order_items(*)').eq('id', id).maybeSingle();
  if (!o) {
    box.innerHTML = '<p>Commande introuvable. <a href="compte.html">Connectez-vous</a> avec le compte qui a passé la commande.</p>';
  } else {
    const d = (x) => new Date(x).toLocaleDateString('fr-FR');
    const paid = o.status === 'livree';
    box.innerHTML = `
      <div class="inv-head">
        <div style="display:flex;gap:1rem;align-items:center">
          <img src="images/logo.jpg" alt="">
          <div><h1>${esc(SHOP.name)}</h1><div class="muted small">${esc(SHOP.tagline)}<br>${esc(SHOP.address)} · ${esc(SHOP.phone)} · ${esc(SHOP.email)}<br>${esc(SHOP.siret)}</div></div>
        </div>
        <div style="text-align:right">
          <h1>${paid ? 'Facture' : 'Bon de commande'}</h1>
          <div>N° ${paid ? 'F-' : ''}${o.id}</div>
          <div class="muted small">Date : ${d(o.created_at)}<br>Statut : ${STATUS[o.status]}</div>
        </div>
      </div>
      <div class="inv-cols">
        <div><strong>Client</strong><br>${esc(o.customer_name)}<br>${esc(o.address_line)}<br>${esc(o.postcode)} ${esc(o.city)}<br>${esc(o.phone)}${o.email ? `<br>${esc(o.email)}` : ''}</div>
        <div><strong>Livraison</strong><br>Le ${d(o.delivery_date + 'T12:00')}, ${esc(o.delivery_slot)}<br><strong>Paiement</strong><br>${esc(PAYMENT[o.payment_method])}${paid ? ' — réglé' : ''}</div>
      </div>
      <table>
        <thead><tr><th>Désignation</th><th class="num">Quantité</th><th class="num">Prix unitaire</th><th class="num">Montant</th></tr></thead>
        <tbody>
          ${o.order_items.map((i) => `<tr><td>${esc(i.product_name)}</td><td class="num">${qtyLabel(Number(i.quantity), i.unit)}</td><td class="num">${euro(i.unit_price)} ${i.unit === 'kg' ? '/kg' : '/pièce'}</td><td class="num">${euro(i.line_total)}</td></tr>`).join('')}
          <tr><td colspan="3" class="num">Sous-total</td><td class="num">${euro(o.subtotal)}</td></tr>
          <tr><td colspan="3" class="num">Livraison (${esc(o.city)})</td><td class="num">${euro(o.delivery_fee)}</td></tr>
          <tr class="tot"><td colspan="3" class="num">Total TTC</td><td class="num">${euro(o.total)}</td></tr>
        </tbody>
      </table>
      ${o.notes ? `<p class="small"><strong>Instructions :</strong> ${esc(o.notes)}</p>` : ''}
      <p class="muted small" style="margin-top:2rem">Prix TTC. Les produits vendus au poids peuvent présenter un léger écart ; le montant définitif est celui constaté à la livraison. Merci de votre confiance !</p>`;
  }
}
