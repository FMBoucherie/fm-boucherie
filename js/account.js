import { isConfigured, db, getProfile, fetchZones } from './api.js';
import { mountLayout, euro, esc, qtyLabel, toast, STATUS } from './ui.js';

await mountLayout('account');
const show = (id) => ['demo', 'auth', 'reset', 'me'].forEach((x) => document.getElementById(x).classList.toggle('hidden', x !== id));

if (!isConfigured) {
  show('demo');
} else {
  const c = await db();
  const params = new URLSearchParams(location.search);
  const back = /^[\w-]+\.html$/.test(params.get('retour') || '') ? params.get('retour') : null; // évite les redirections externes
  const here = new URL('compte.html', location.href).href;
  const msg = document.getElementById('auth-msg');
  const say = (t, cls = '') => { msg.className = `hint ${cls}`; msg.textContent = t; };

  c.auth.onAuthStateChange((event) => {
    if (event === 'PASSWORD_RECOVERY') show('reset');
  });

  // ---------- Onglets connexion / inscription ----------
  document.querySelectorAll('#auth .tab').forEach((t) => (t.onclick = () => {
    document.querySelectorAll('#auth .tab').forEach((x) => x.classList.toggle('active', x === t));
    document.getElementById('login-form').classList.toggle('hidden', t.dataset.tab !== 'login');
    document.getElementById('signup-form').classList.toggle('hidden', t.dataset.tab !== 'signup');
    say('');
  }));

  document.getElementById('google').onclick = async () => {
    const { error } = await c.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: here + (back ? `?retour=${encodeURIComponent(back)}` : '') } });
    if (error) say(error.message, 'err');
  };

  document.getElementById('login-form').onsubmit = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    const { error } = await c.auth.signInWithPassword({ email: f.email, password: f.password });
    if (error) return say(error.message === 'Invalid login credentials' ? 'E-mail ou mot de passe incorrect.' : error.message, 'err');
    back ? (location.href = back) : init();
  };

  document.getElementById('signup-form').onsubmit = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    const { data, error } = await c.auth.signUp({
      email: f.email, password: f.password,
      options: { data: { full_name: f.full_name, phone: f.phone }, emailRedirectTo: here },
    });
    if (error) return say(error.message, 'err');
    if (data.session) { back ? (location.href = back) : init(); }
    else say('Compte créé ! Cliquez sur le lien reçu par e-mail pour l\'activer.', 'ok');
  };

  document.getElementById('forgot').onclick = async () => {
    const email = document.querySelector('#login-form [name=email]').value;
    if (!email) return say('Saisissez d\'abord votre e-mail.', 'err');
    const { error } = await c.auth.resetPasswordForEmail(email, { redirectTo: here });
    say(error ? error.message : 'Un lien de réinitialisation vous a été envoyé.', error ? 'err' : 'ok');
  };

  document.getElementById('reset-form').onsubmit = async (e) => {
    e.preventDefault();
    const { error } = await c.auth.updateUser({ password: e.target.password.value });
    if (error) return toast(error.message, 'err');
    toast('Mot de passe mis à jour'); init();
  };

  document.getElementById('logout').onclick = async () => { await c.auth.signOut(); location.href = 'index.html'; };

  // ---------- Espace connecté ----------
  document.querySelectorAll('#me .tab').forEach((t) => (t.onclick = () => {
    document.querySelectorAll('#me .tab').forEach((x) => x.classList.toggle('active', x === t));
    document.querySelectorAll('[data-panel]').forEach((p) => p.classList.toggle('hidden', p.dataset.panel !== t.dataset.pane));
  }));

  async function loadOrders() {
    const { data, error } = await c.from('orders').select('*, order_items(*)').order('created_at', { ascending: false });
    const box = document.getElementById('orders');
    if (error) return (box.innerHTML = `<p class="hint err">${esc(error.message)}</p>`);
    if (!data.length) return (box.innerHTML = '<div class="panel">Aucune commande pour le moment. <a href="index.html#catalogue">Découvrir nos produits</a></div>');
    box.innerHTML = data.map((o) => `
      <article class="order s-${o.status}">
        <div class="order-head">
          <div><h3>Commande n° ${o.id}</h3><span class="muted small">Passée le ${new Date(o.created_at).toLocaleDateString('fr-FR')} · livraison le ${new Date(o.delivery_date + 'T12:00').toLocaleDateString('fr-FR')} (${esc(o.delivery_slot)})</span></div>
          <span class="status status-${o.status}">${STATUS[o.status]}</span>
        </div>
        <div class="order-grid">
          <ul>${o.order_items.map((i) => `<li>${esc(i.product_name)} × ${qtyLabel(i.quantity, i.unit)} — ${euro(i.line_total)}</li>`).join('')}</ul>
          <div><strong>Total : ${euro(o.total)}</strong><br><span class="muted small">${esc(o.address_line)}, ${esc(o.postcode)} ${esc(o.city)}</span></div>
        </div>
        <div class="order-actions"><a class="btn btn-ghost btn-sm" href="facture.html?id=${o.id}">Bon de commande / facture</a></div>
      </article>`).join('');
  }

  const zones = await fetchZones();
  const addrForm = document.getElementById('addr-form');
  addrForm.postcode.oninput = () => {
    const m = zones.filter((z) => z.postcode === addrForm.postcode.value.trim());
    addrForm.city.innerHTML = m.length ? m.map((z) => `<option>${esc(z.city)}</option>`).join('') : '<option value="">Hors zone de livraison</option>';
  };
  addrForm.postcode.oninput();

  async function loadAddresses() {
    const { data } = await c.from('addresses').select('*').order('created_at');
    document.getElementById('addresses').innerHTML = (data || []).map((a) => `
      <div class="panel row-between"><div><strong>${esc(a.label)}</strong><br><span class="muted">${esc(a.line1)}, ${esc(a.postcode)} ${esc(a.city)}</span></div>
      <button class="btn btn-ghost btn-sm" data-del="${a.id}">Supprimer</button></div>`).join('') || '<p class="muted">Aucune adresse enregistrée.</p>';
    document.querySelectorAll('[data-del]').forEach((b) => (b.onclick = async () => {
      await c.from('addresses').delete().eq('id', b.dataset.del); loadAddresses();
    }));
  }
  addrForm.onsubmit = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(addrForm));
    if (!f.city) return toast('Ce code postal est hors zone de livraison', 'err');
    const { error } = await c.from('addresses').insert(f);
    if (error) return toast(error.message, 'err');
    addrForm.reset(); addrForm.label.value = 'Domicile'; toast('Adresse ajoutée'); loadAddresses();
  };

  async function init() {
    const p = await getProfile();
    if (!p) return show('auth');
    // Retour vers la page d'origine (ex. commande) après connexion, y compris via Google
    if (back) { location.href = back; return; }
    show('me');
    document.getElementById('me-name').textContent = (p.full_name || p.email || '').split(' ')[0];
    const pf = document.getElementById('profile-form');
    pf.full_name.value = p.full_name || ''; pf.phone.value = p.phone || ''; pf.email.value = p.email || '';
    pf.onsubmit = async (e) => {
      e.preventDefault();
      const { error } = await c.from('profiles').update({ full_name: pf.full_name.value, phone: pf.phone.value }).eq('id', p.id);
      toast(error ? error.message : 'Informations enregistrées', error ? 'err' : 'ok');
    };
    loadOrders(); loadAddresses();
  }
  init();
}
