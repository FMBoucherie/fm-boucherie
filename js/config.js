// =====================================================================
//  CONFIGURATION — à compléter avec les infos de VOTRE projet Supabase
//  Supabase > Project Settings > API  (Project URL + clé "anon public")
//  La clé "anon" est faite pour être publique : la sécurité est assurée
//  par les règles RLS du fichier supabase/schema.sql.
//  ⚠️ Ne mettez JAMAIS la clé "service_role" ici.
// =====================================================================
export const SUPABASE_URL = 'https://frcrfakckjhdrenlxisj.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_I4APiTwtw8FNKOB_bMDNQg_j2zQHGtL';

// Informations de la boutique (affichées sur le site et les factures)
export const SHOP = {
  name: 'F.M. Boucherie',
  tagline: 'Spécialités de viandes fumées artisanales',
  phone: '06 85 37 08 70',
  email: 'fleurexmako@gmail.com',
  zone: 'Marseille et ses environs',
  address: 'Marseille (13)',          // adresse du siège à compléter
  siret: 'SIRET : à compléter',        // mention légale obligatoire sur les factures
};

// Créneaux de livraison (doivent correspondre à ceux de place_order() dans schema.sql)
export const SLOTS = ['10h-12h', '14h-16h', '17h-19h'];
export const DELIVERY_DAYS_AHEAD = 14;
