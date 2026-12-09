import { SLOTS, DELIVERY_DAYS_AHEAD } from './config.js';
import { fetchZones, placeOrder, getProfile, db } from './api.js';
import { cart } from './cart.js';
import { mountLayout, euro, esc, qtyLabel, PAYMENT, feeLabel } from './ui.js';

const { products } = await mountLayout();
const zones = await fetchZones().catch(() => []);
const form = document.getElementById('checkout');
const $ = (n) => form.elements[n];
let zone = null;

if (!cart.lines(products).length) {
  document.getElementById('empty').classList.remove('hidden');
} else {
  form.classList.remove('hidden');
}

// ---------- Jours et créneaux ----------
const fmt = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const days = [];
for (let i = 1; i <= DELIVERY_DAYS_AHEAD; i++) {
  const d = new Date(); d.setDate(d.getDate() + i);
  if (d.getDay() !== 0) days.push(d); // pas de livraison le dimanche
}
$('delivery_date').innerHTML = days.map((d) => `<option value="${iso(d)}">${fmt.format(d).replace(/^\w/, (c) => c.toUpperCase())}</option>`).join('');
document.getElementById('slots').innerHTML = SLOTS.map((s, i) =>
  `<label class="radio-card"><input type="radio" name="delivery_slot" value="${esc(s)}" ${i === 0 ? 'checked' : ''}><span>${esc(s)}</span></label>`).join('');

// ---------- Zone de livraison ----------
function onPostcode() {
  const cp = $('postcode').value.trim();
  const sel = $('city');
  const hint = document.getElementById('zone-hint');
  const matches = zones.filter((z) => z.postcode === cp);
  zone = null;
  if (cp.length < 5) {
    sel.innerHTML = '<option value="">Saisissez le code postal</option>'; sel.disabled = true;
    hint.className = 'hint'; hint.textContent = 'Nous livrons Marseille et ses environs.';
  } else if (!matches.length) {
    sel.innerHTML = '<option value="">Hors zone</option>'; sel.disabled = true;
    hint.className = 'hint err'; hint.textContent = 'Désolé, nous ne livrons pas encore ce code postal. Appelez-nous pour une solution sur mesure.';
  } else {
    sel.innerHTML = matches.map((z) => `<option value="${esc(z.city)}">${esc(z.city)}</option>`).join('');
    sel.disabled = false;
    onCity();
  }
  updateSummary();
}
function onCity() {
  zone = zones.find((z) => z.postcode === $('postcode').value.trim() && z.city === $('city').value) || null;
  const hint = document.getElementById('zone-hint');
  if (zone) { hint.className = 'hint ok'; hint.textContent = `✓ Nous livrons ${zone.city} — livraison ${Number(zone.fee) > 0 ? euro(zone.fee) : 'offerte'}, minimum ${euro(zone.min_order)}.`; }
  updateSummary();
}
$('postcode').addEventListener('input', onPostcode);
$('city').addEventListener('change', onCity);

// ---------- Récapitulatif ----------
function updateSummary() {
  const lines = cart.lines(products);
  const sub = cart.subtotal(products);
  document.getElementById('lines').innerHTML = lines.map(({ product: p, qty, total }) =>
    `<div class="summary-line"><span>${esc(p.name)} <span class="muted">× ${qtyLabel(qty, p.unit)}</span></span><span>${euro(total)}</span></div>`).join('');
  document.getElementById('s-sub').textContent = euro(sub);
  document.getElementById('s-fee').textContent = zone ? feeLabel(zone.fee) : '—';
  document.getElementById('s-total').textContent = euro(sub + (zone ? Number(zone.fee) : 0));
  const minHint = document.getElementById('min-hint');
  const below = zone && sub < Number(zone.min_order);
  minHint.classList.toggle('hidden', !below);
  if (below) minHint.textContent = `Minimum de commande pour ${zone.city} : ${euro(zone.min_order)} (il manque ${euro(zone.min_order - sub)}).`;
  if (!lines.length && !form.classList.contains('hidden') && document.getElementById('done').classList.contains('hidden')) {
    form.classList.add('hidden'); document.getElementById('empty').classList.remove('hidden');
  }
}
window.addEventListener('cart:change', updateSummary);
updateSummary();

// ---------- Client connecté : pré-remplissage ----------
const profile = await getProfile().catch(() => null);
let savedAddresses = [];
if (profile) {
  document.getElementById('login-hint').classList.add('hidden');
  document.getElementById('save-addr-wrap').classList.remove('hidden');
  $('customer_name').value = profile.full_name || '';
  $('phone').value = profile.phone || '';
  $('email').value = profile.email || '';
  const c = await db();
  const { data } = await c.from('addresses').select('*').order('created_at');
  savedAddresses = data || [];
  if (savedAddresses.length) {
    const sel = document.getElementById('saved');
    document.getElementById('saved-wrap').classList.remove('hidden');
    sel.innerHTML += savedAddresses.map((a) => `<option value="${a.id}">${esc(a.label)} — ${esc(a.line1)}, ${esc(a.postcode)} ${esc(a.city)}</option>`).join('');
    sel.onchange = () => {
      const a = savedAddresses.find((x) => String(x.id) === sel.value);
      $('address_line').value = a?.line1 || '';
      $('postcode').value = a?.postcode || '';
      onPostcode();
      if (a) { $('city').value = a.city; onCity(); }
    };
    sel.value = savedAddresses[0].id; sel.onchange();
  }
}

// ---------- Validation & envoi ----------
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = document.getElementById('form-error');
  err.textContent = '';
  const data = Object.fromEntries(new FormData(form));
  data.city = $('city').value;
  if (!data.customer_name?.trim() || !data.phone?.trim() || !data.address_line?.trim()) return (err.textContent = 'Merci de remplir les champs obligatoires (*).');
  if (!/^[0-9+ .()-]{10,}$/.test(data.phone.trim())) return (err.textContent = 'Numéro de téléphone invalide.');
  if (!zone) return (err.textContent = 'Adresse hors zone de livraison.');
  if (cart.subtotal(products) < Number(zone.min_order)) return (err.textContent = 'Le minimum de commande n\'est pas atteint.');
  if (!document.getElementById('cgv').checked) return (err.textContent = 'Merci d\'accepter les conditions générales de vente.');

  const items = cart.lines(products).map(({ product, qty }) => ({ product_id: product.id, quantity: qty }));
  const btn = document.getElementById('submit');
  btn.disabled = true; btn.textContent = 'Envoi en cours…';
  try {
    const res = await placeOrder(data, items);
    if (profile && document.getElementById('save-addr').checked) {
      const c = await db();
      const exists = savedAddresses.some((a) => a.line1 === data.address_line && a.postcode === data.postcode);
      if (!exists) await c.from('addresses').insert({ label: 'Domicile', line1: data.address_line, postcode: data.postcode, city: data.city });
    }
    showDone(res, data);
    cart.clear();
  } catch (ex) {
    err.textContent = ex.message;
  } finally {
    btn.disabled = false; btn.textContent = 'Valider ma commande';
  }
});

function showDone(res, data) {
  const lines = cart.lines(products);
  const sub = cart.subtotal(products);
  const total = res.total ?? sub + Number(zone.fee);
  const day = fmt.format(new Date(data.delivery_date + 'T12:00:00'));
  form.classList.add('hidden');
  const done = document.getElementById('done');
  done.classList.remove('hidden');
  done.innerHTML = `
    <div class="big">✅</div>
    <h2>Merci ${esc(data.customer_name.split(' ')[0])} ! Commande n° ${esc(res.id)} reçue</h2>
    ${res.demo ? '<p class="hint err">Mode démo : cette commande n\'a pas été enregistrée.</p>' : ''}
    <p>Livraison prévue le <strong>${esc(day)}</strong>, créneau <strong>${esc(data.delivery_slot)}</strong><br>
    au ${esc(data.address_line)}, ${esc(data.postcode)} ${esc(data.city)}.</p>
    <div class="panel" style="max-width:480px;margin:1.5rem auto;text-align:left">
      ${lines.map(({ product: p, qty, total: t }) => `<div class="summary-line"><span>${esc(p.name)} × ${qtyLabel(qty, p.unit)}</span><span>${euro(t)}</span></div>`).join('')}
      <div class="summary-line"><span>Livraison</span><span>${feeLabel(zone.fee)}</span></div>
      <div class="summary-line summary-total"><span>Total</span><span>${euro(total)}</span></div>
      <p class="hint">Paiement : ${esc(PAYMENT[data.payment_method])}</p>
    </div>
    <p class="muted">Nous vous appellerons au ${esc(data.phone)} si besoin.</p>
    <div class="hero-cta" style="justify-content:center">
      ${profile && !res.demo ? `<a class="btn btn-outline" href="facture.html?id=${encodeURIComponent(res.id)}">Voir le bon de commande</a>` : ''}
      <a class="btn btn-gold" href="index.html">Retour à la boutique</a>
    </div>`;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
