import { isConfigured, db, getProfile, fetchProducts, fetchZones } from './api.js';
import { mountLayout, euro, esc, qtyLabel, toast, STATUS, PAYMENT } from './ui.js';

await mountLayout('admin');
const denied = document.getElementById('denied');

const profile = isConfigured ? await getProfile().catch(() => null) : null;
if (!isConfigured) {
  denied.classList.remove('hidden');
  denied.innerHTML = '<h2>Back-office</h2><p>Configurez Supabase dans <code>js/config.js</code> pour activer le back-office (voir README).</p>';
} else if (!profile) {
  denied.classList.remove('hidden');
  denied.innerHTML = '<h2>Accès réservé</h2><p><a href="compte.html?retour=admin.html">Connectez-vous</a> avec le compte gérant.</p>';
} else if (!profile.is_admin) {
  denied.classList.remove('hidden');
  denied.innerHTML = '<h2>Accès refusé</h2><p>Ce compte n\'a pas les droits gérant. Voir la section « Créer le compte gérant » du README.</p>';
} else {
  document.getElementById('admin').classList.remove('hidden');
  start();
}

async function start() {
  const c = await db();
  let orders = [];

  // ---------- Onglets ----------
  document.querySelectorAll('#admin .tab').forEach((t) => (t.onclick = () => {
    document.querySelectorAll('#admin .tab').forEach((x) => x.classList.toggle('active', x === t));
    document.querySelectorAll('[data-panel]').forEach((p) => p.classList.toggle('hidden', p.dataset.panel !== t.dataset.pane));
  }));

  // ---------- Commandes ----------
  async function loadOrders() {
    const since = new Date(); since.setDate(since.getDate() - 60);
    const { data, error } = await c.from('orders').select('*, order_items(*)')
      .gte('created_at', since.toISOString()).order('created_at', { ascending: false }).limit(500);
    if (error) return toast(error.message, 'err');
    orders = data;
    renderOrders(); renderStats();
  }

  function renderStats() {
    const t = new Date(); t.setDate(t.getDate() + 1);
    const tomorrow = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
    const month = new Date().toISOString().slice(0, 7);
    document.getElementById('st-new').textContent = orders.filter((o) => o.status === 'nouvelle').length;
    document.getElementById('st-prep').textContent = orders.filter((o) => ['en_preparation', 'en_livraison'].includes(o.status)).length;
    document.getElementById('st-tomorrow').textContent = orders.filter((o) => o.delivery_date === tomorrow && o.status !== 'annulee').length;
    document.getElementById('st-ca').textContent = euro(orders.filter((o) => o.created_at.startsWith(month) && o.status !== 'annulee').reduce((s, o) => s + Number(o.total), 0));
  }

  const fStatus = document.getElementById('f-status');
  const fDate = document.getElementById('f-date');
  const fQ = document.getElementById('f-q');
  [fStatus, fDate, fQ].forEach((el) => el.addEventListener('input', renderOrders));
  document.getElementById('f-reset').onclick = () => { fStatus.value = 'actives'; fDate.value = ''; fQ.value = ''; renderOrders(); };

  function renderOrders() {
    const q = fQ.value.trim().toLowerCase();
    const list = orders.filter((o) =>
      (fStatus.value === 'all' || (fStatus.value === 'actives' ? !['livree', 'annulee'].includes(o.status) : o.status === fStatus.value)) &&
      (!fDate.value || o.delivery_date === fDate.value) &&
      (!q || `${o.id} ${o.customer_name} ${o.phone} ${o.city}`.toLowerCase().includes(q)));
    const box = document.getElementById('orders');
    if (!list.length) return (box.innerHTML = '<div class="panel muted">Aucune commande.</div>');
    box.innerHTML = list.map((o) => `
      <article class="order s-${o.status}">
        <div class="order-head">
          <div>
            <h3>N° ${o.id} — ${esc(o.customer_name)}</h3>
            <span class="muted small">Reçue le ${new Date(o.created_at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}</span>
          </div>
          <span class="status status-${o.status}">${STATUS[o.status]}</span>
        </div>
        <div class="order-grid">
          <div>
            <strong>📅 ${new Date(o.delivery_date + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })} · ${esc(o.delivery_slot)}</strong><br>
            📍 ${esc(o.address_line)}, ${esc(o.postcode)} ${esc(o.city)}<br>
            📞 <a href="tel:${esc(o.phone.replace(/\s/g, ''))}">${esc(o.phone)}</a>${o.email ? ` · ${esc(o.email)}` : ''}<br>
            ${o.notes ? `📝 <em>${esc(o.notes)}</em><br>` : ''}
            💶 ${esc(PAYMENT[o.payment_method])}
          </div>
          <div>
            <ul>${o.order_items.map((i) => `<li>${esc(i.product_name)} × <strong>${qtyLabel(Number(i.quantity), i.unit)}</strong> — ${euro(i.line_total)}</li>`).join('')}</ul>
            <div style="margin-top:.4rem">Livraison ${euro(o.delivery_fee)} · <strong>Total ${euro(o.total)}</strong></div>
          </div>
        </div>
        <div class="order-actions">
          <label class="checkbox">Statut
            <select data-status="${o.id}">${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${k === o.status ? 'selected' : ''}>${v}</option>`).join('')}</select>
          </label>
          <a class="btn btn-ghost btn-sm" href="facture.html?id=${o.id}" target="_blank">🖨️ Bon / facture</a>
          <a class="btn btn-ghost btn-sm" target="_blank" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${o.address_line}, ${o.postcode} ${o.city}`)}">🗺️ Itinéraire</a>
        </div>
      </article>`).join('');
    box.querySelectorAll('[data-status]').forEach((sel) => (sel.onchange = async () => {
      const { error } = await c.from('orders').update({ status: sel.value }).eq('id', sel.dataset.status);
      if (error) return toast(error.message, 'err');
      toast(`Commande ${sel.dataset.status} : ${STATUS[sel.value]}`);
      const o = orders.find((x) => String(x.id) === sel.dataset.status);
      if (o) o.status = sel.value;
      renderOrders(); renderStats();
    }));
  }

  // Temps réel : nouvelles commandes et changements de statut
  c.channel('orders-admin')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, (payload) => {
      if (payload.eventType === 'INSERT') {
        toast(`🔔 Nouvelle commande n° ${payload.new.id} — ${payload.new.customer_name}`);
        beep();
        document.title = '🔔 Nouvelle commande — Back-office';
      }
      setTimeout(loadOrders, 600); // laisse le temps aux lignes de commande d'être écrites
    })
    .subscribe((status) => {
      document.getElementById('live').textContent = status === 'SUBSCRIBED' ? '● Temps réel actif' : '○ Temps réel déconnecté';
    });
  window.addEventListener('focus', () => { document.title = 'Back-office — F.M. Boucherie'; });

  function beep() {
    try {
      const ctx = new AudioContext(); const o = ctx.createOscillator(); const g = ctx.createGain();
      o.connect(g); g.connect(ctx.destination); o.frequency.value = 880; g.gain.value = 0.15;
      o.start(); o.stop(ctx.currentTime + 0.35);
    } catch { /* son bloqué par le navigateur */ }
  }

  // ---------- Produits ----------
  const num = (v) => (v === '' || v == null ? null : Number(v));
  async function loadProducts() {
    const products = await fetchProducts({ all: true });
    document.getElementById('products').innerHTML = products.map((p) => `
      <tr data-id="${p.id}">
        <td><img src="${esc(p.image_url)}" alt=""></td>
        <td><input data-f="name" value="${esc(p.name)}"></td>
        <td>${p.unit === 'kg' ? 'kg' : 'pièce'}</td>
        <td><input data-f="price" type="number" step="0.01" min="0" value="${p.price}"></td>
        <td><input data-f="promo_price" type="number" step="0.01" min="0" value="${p.promo_price ?? ''}"></td>
        <td><input data-f="stock" type="number" step="0.5" min="0" value="${p.stock ?? ''}" placeholder="∞"></td>
        <td><input data-f="active" type="checkbox" ${p.active ? 'checked' : ''} style="width:auto"></td>
        <td><button class="btn btn-gold btn-sm" data-save>Enregistrer</button></td>
      </tr>`).join('');
    document.querySelectorAll('#products [data-save]').forEach((b) => (b.onclick = async () => {
      const tr = b.closest('tr');
      const v = (f) => tr.querySelector(`[data-f="${f}"]`);
      const patch = { name: v('name').value, price: Number(v('price').value), promo_price: num(v('promo_price').value), stock: num(v('stock').value), active: v('active').checked };
      const { error } = await c.from('products').update(patch).eq('id', tr.dataset.id);
      toast(error ? error.message : `${patch.name} mis à jour`, error ? 'err' : 'ok');
    }));
  }
  document.getElementById('new-product').onsubmit = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    const slug = f.name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Date.now().toString(36);
    const { error } = await c.from('products').insert({ ...f, price: Number(f.price), slug, image_url: f.image_url || 'images/logo.jpg' });
    if (error) return toast(error.message, 'err');
    e.target.reset(); toast('Produit ajouté'); loadProducts();
  };

  // ---------- Zones ----------
  async function loadZones() {
    const zones = await fetchZones({ all: true });
    document.getElementById('zones').innerHTML = zones.map((z) => `
      <tr data-cp="${esc(z.postcode)}" data-city="${esc(z.city)}">
        <td>${esc(z.postcode)}</td><td>${esc(z.city)}</td>
        <td><input data-f="fee" type="number" step="0.5" min="0" value="${z.fee}"></td>
        <td><input data-f="min_order" type="number" step="1" min="0" value="${z.min_order}"></td>
        <td><input data-f="active" type="checkbox" ${z.active ? 'checked' : ''} style="width:auto"></td>
        <td><button class="btn btn-gold btn-sm" data-save>Enregistrer</button></td>
      </tr>`).join('');
    document.querySelectorAll('#zones [data-save]').forEach((b) => (b.onclick = async () => {
      const tr = b.closest('tr');
      const v = (f) => tr.querySelector(`[data-f="${f}"]`);
      const { error } = await c.from('delivery_zones')
        .update({ fee: Number(v('fee').value), min_order: Number(v('min_order').value), active: v('active').checked })
        .eq('postcode', tr.dataset.cp).eq('city', tr.dataset.city);
      toast(error ? error.message : 'Zone mise à jour', error ? 'err' : 'ok');
    }));
  }
  document.getElementById('new-zone').onsubmit = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    const { error } = await c.from('delivery_zones').insert({ ...f, fee: Number(f.fee), min_order: Number(f.min_order) });
    if (error) return toast(error.message, 'err');
    e.target.reset(); toast('Commune ajoutée'); loadZones();
  };

  loadOrders(); loadProducts(); loadZones();
}
