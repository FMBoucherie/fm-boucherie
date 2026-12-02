// Accès aux données : Supabase si configuré, sinon données de démo.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';
import { DEMO_PRODUCTS, DEMO_ZONES } from './demo-data.js';

export const isConfigured = !SUPABASE_URL.includes('VOTRE-PROJET') && !SUPABASE_ANON_KEY.includes('VOTRE_CLE');

let _client = null;
export async function db() {
  if (!isConfigured) return null;
  if (!_client) {
    const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
    _client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
  return _client;
}

function check({ data, error }) {
  if (error) throw new Error(error.message);
  return data;
}

export async function fetchProducts({ all = false } = {}) {
  const c = await db();
  if (!c) return DEMO_PRODUCTS;
  let q = c.from('products').select('*').order('position').order('id');
  if (!all) q = q.eq('active', true);
  return check(await q);
}

export async function fetchZones({ all = false } = {}) {
  const c = await db();
  if (!c) return DEMO_ZONES;
  let q = c.from('delivery_zones').select('*').order('postcode');
  if (!all) q = q.eq('active', true);
  return check(await q);
}

export async function placeOrder(customer, items) {
  const c = await db();
  if (!c) {
    // Mode démo : rien n'est enregistré
    return { id: 'DÉMO', demo: true };
  }
  return check(await c.rpc('place_order', { p_customer: customer, p_items: items }));
}

// ---------- Authentification ----------
export async function getSession() {
  const c = await db();
  if (!c) return null;
  const { data } = await c.auth.getSession();
  return data.session;
}

export async function getProfile() {
  const c = await db();
  const s = await getSession();
  if (!c || !s) return null;
  const { data } = await c.from('profiles').select('*').eq('id', s.user.id).maybeSingle();
  return data ? { ...data, email: s.user.email } : { id: s.user.id, email: s.user.email, is_admin: false };
}
