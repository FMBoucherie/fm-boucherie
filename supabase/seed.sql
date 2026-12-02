-- =====================================================================
--  F.M. BOUCHERIE — Données initiales (catalogue + zones)
--  À exécuter APRÈS schema.sql. Prix repris de l'affiche.
-- =====================================================================
insert into public.products (slug, name, description, category, unit, price, image_url, position) values
 ('cotis',        'Cotis',                    'Morceaux de porc fumés, idéaux pour les ragoûts ou grillades.',            'porc',     'kg',    16.00, 'images/produits/cotis.jpg',       1),
 ('pieds-porc',   'Pieds de porc fumé',       'Spécialité gélatineuse fumée de manière traditionnelle.',                  'porc',     'kg',    14.00, 'images/produits/pieds-porc.jpg',  2),
 ('bout-cote',    'Bout de côte fumé',        'Travers de porc savoureux à chair tendre.',                                'porc',     'kg',    14.00, 'images/produits/bout-cote.jpg',   3),
 ('jambonneau',   'Jambonneau fumé',          'Pièce entière sélectionnée pour sa texture et son goût prononcé.',         'porc',     'kg',    16.00, 'images/produits/jambonneau.jpg',  4),
 ('spare-ribs',   'Spare ribs fumé',          'Côtes levées de porc marinées et fumées à cœur.',                          'porc',     'kg',    18.00, 'images/produits/spare-ribs.jpg',  5),
 ('saucisse',     'Saucisse piquante poulet & porc', 'Boudin piquant : mélange subtil et relevé de deux viandes sélectionnées.', 'porc', 'piece',  2.50, 'images/produits/saucisse.jpg',    6),
 ('ailes',        'Ailes de poulet et de dinde', 'Ailerons fumés, parfaits pour les apéritifs ou plats conviviaux.',     'volaille', 'kg',    14.00, 'images/produits/ailes.jpg',       7),
 ('pilons',       'Pilons de poulet',         'Pilons charnus fumés artisanalement.',                                     'volaille', 'kg',    14.00, 'images/produits/pilons.jpg',      8),
 ('croupions',    'Croupions',                'Morceaux gourmands et croustillants après réchauffage.',                   'volaille', 'kg',    14.00, 'images/produits/croupions.jpg',   9),
 ('cotes-penzi',  'Côtes de porc (Penzi)',    'Sélection premium de côtes de porc fumées selon la recette Penzi.',        'porc',     'kg',    14.00, 'images/produits/cotes-penzi.jpg', 10),
 ('kwanga-kinshasa', 'Kwanga de Kinshasa',    'Pain de manioc traditionnel, importé de Kinshasa.',                        'autre',    'piece',  3.50, 'images/produits/kwanga.jpg',      11),
 ('kwanga-paris', 'Kwanga de Paris',          'Pain de manioc traditionnel, fabriqué à Paris.',                           'autre',    'piece',  2.00, 'images/produits/kwanga.jpg',      12)
on conflict (slug) do nothing;

-- Frais et minimum de commande : valeurs PAR DÉFAUT, modifiables dans le back-office.
insert into public.delivery_zones (postcode, city, fee, min_order)
select lpad(n::text, 5, '0'), 'Marseille', 5.00, 20.00 from generate_series(13001, 13016) n
on conflict do nothing;

insert into public.delivery_zones (postcode, city, fee, min_order) values
 ('13190','Allauch',8,30), ('13380','Plan-de-Cuques',8,30), ('13400','Aubagne',8,30),
 ('13821','La Penne-sur-Huveaune',8,30), ('13240','Septèmes-les-Vallons',8,30),
 ('13170','Les Pennes-Mirabeau',8,30), ('13740','Le Rove',8,30), ('13260','Cassis',10,30),
 ('13470','Carnoux-en-Provence',8,30), ('13420','Gémenos',10,30), ('13127','Vitrolles',10,30),
 ('13700','Marignane',10,30), ('13090','Aix-en-Provence',12,40), ('13100','Aix-en-Provence',12,40)
on conflict do nothing;
