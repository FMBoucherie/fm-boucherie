// Données utilisées tant que Supabase n'est pas configuré (mode démo).
// Une fois Supabase branché, le catalogue vient de la base de données.
export const DEMO_PRODUCTS = [
  { id: 1, slug: 'cotis', name: 'Cotis', description: 'Morceaux de porc fumés, idéaux pour les ragoûts ou grillades.', category: 'porc', unit: 'kg', price: 16, promo_price: null, stock: null, image_url: 'images/produits/cotis.jpg' },
  { id: 2, slug: 'pieds-porc', name: 'Pieds de porc fumé', description: 'Spécialité gélatineuse fumée de manière traditionnelle.', category: 'porc', unit: 'kg', price: 14, promo_price: null, stock: null, image_url: 'images/produits/pieds-porc.jpg' },
  { id: 3, slug: 'bout-cote', name: 'Bout de côte fumé', description: 'Travers de porc savoureux à chair tendre.', category: 'porc', unit: 'kg', price: 14, promo_price: null, stock: null, image_url: 'images/produits/bout-cote.jpg' },
  { id: 4, slug: 'jambonneau', name: 'Jambonneau fumé', description: 'Pièce entière sélectionnée pour sa texture et son goût prononcé.', category: 'porc', unit: 'kg', price: 16, promo_price: null, stock: null, image_url: 'images/produits/jambonneau.jpg' },
  { id: 5, slug: 'spare-ribs', name: 'Spare ribs fumé', description: 'Côtes levées de porc marinées et fumées à cœur.', category: 'porc', unit: 'kg', price: 18, promo_price: null, stock: null, image_url: 'images/produits/spare-ribs.jpg' },
  { id: 6, slug: 'saucisse', name: 'Saucisse piquante poulet & porc', description: 'Boudin piquant : mélange subtil et relevé de deux viandes sélectionnées.', category: 'porc', unit: 'piece', price: 2.5, promo_price: null, stock: null, image_url: 'images/produits/saucisse.jpg' },
  { id: 7, slug: 'ailes', name: 'Ailes de poulet et de dinde', description: 'Ailerons fumés, parfaits pour les apéritifs ou plats conviviaux.', category: 'volaille', unit: 'kg', price: 14, promo_price: null, stock: null, image_url: 'images/produits/ailes.jpg' },
  { id: 8, slug: 'pilons', name: 'Pilons de poulet', description: 'Pilons charnus fumés artisanalement.', category: 'volaille', unit: 'kg', price: 14, promo_price: null, stock: null, image_url: 'images/produits/pilons.jpg' },
  { id: 9, slug: 'croupions', name: 'Croupions', description: 'Morceaux gourmands et croustillants après réchauffage.', category: 'volaille', unit: 'kg', price: 14, promo_price: null, stock: null, image_url: 'images/produits/croupions.jpg' },
  { id: 10, slug: 'cotes-penzi', name: 'Côtes de porc (Penzi)', description: 'Sélection premium de côtes de porc fumées selon la recette Penzi.', category: 'porc', unit: 'kg', price: 14, promo_price: null, stock: null, image_url: 'images/produits/cotes-penzi.jpg' },
  { id: 11, slug: 'kwanga-kinshasa', name: 'Kwanga de Kinshasa', description: 'Pain de manioc traditionnel, importé de Kinshasa.', category: 'autre', unit: 'piece', price: 3.5, promo_price: null, stock: null, image_url: 'images/produits/kwanga.jpg' },
  { id: 12, slug: 'kwanga-paris', name: 'Kwanga de Paris', description: 'Pain de manioc traditionnel, fabriqué à Paris.', category: 'autre', unit: 'piece', price: 2, promo_price: null, stock: null, image_url: 'images/produits/kwanga.jpg' },
];

const mrs = Array.from({ length: 16 }, (_, i) => ({ postcode: String(13001 + i), city: 'Marseille', fee: 0, min_order: 20 }));
export const DEMO_ZONES = [
  ...mrs,
  { postcode: '13190', city: 'Allauch', fee: 8, min_order: 30 },
  { postcode: '13380', city: 'Plan-de-Cuques', fee: 8, min_order: 30 },
  { postcode: '13400', city: 'Aubagne', fee: 8, min_order: 30 },
  { postcode: '13821', city: 'La Penne-sur-Huveaune', fee: 8, min_order: 30 },
  { postcode: '13240', city: 'Septèmes-les-Vallons', fee: 8, min_order: 30 },
  { postcode: '13170', city: 'Les Pennes-Mirabeau', fee: 8, min_order: 30 },
  { postcode: '13740', city: 'Le Rove', fee: 8, min_order: 30 },
  { postcode: '13260', city: 'Cassis', fee: 10, min_order: 30 },
  { postcode: '13470', city: 'Carnoux-en-Provence', fee: 8, min_order: 30 },
  { postcode: '13420', city: 'Gémenos', fee: 10, min_order: 30 },
  { postcode: '13127', city: 'Vitrolles', fee: 10, min_order: 30 },
  { postcode: '13700', city: 'Marignane', fee: 10, min_order: 30 },
  { postcode: '13090', city: 'Aix-en-Provence', fee: 12, min_order: 40 },
  { postcode: '13100', city: 'Aix-en-Provence', fee: 12, min_order: 40 },
];
