# F.M. Boucherie — Site de vente en ligne

Site e-commerce de viandes fumées artisanales, livrées à Marseille et ses environs.
**Hébergement : GitHub Pages (gratuit) · Base de données & comptes : Supabase (gratuit pour démarrer)**

## Ce que fait le site

| Page | Rôle |
|---|---|
| `index.html` | Accueil, catalogue des 12 produits (filtres porc / volaille / accompagnements), zones de livraison, contact |
| Panier latéral | Ajout en 1 clic, quantités au poids (par 0,5 kg) ou à la pièce, sauvegardé dans le navigateur |
| `commande.html` | Coordonnées, vérification du code postal (Marseille + environs), choix du jour et du créneau, mode de paiement, récapitulatif |
| `compte.html` | Inscription / connexion (e-mail ou Google), historique des commandes, adresses enregistrées, mot de passe oublié |
| `admin.html` | Back-office du gérant : commandes en temps réel (avec son), statuts *Nouvelle → En préparation → En livraison → Livrée*, prix, promotions, stock, zones et frais de livraison |
| `facture.html` | Bon de commande / facture imprimable (ou « Enregistrer en PDF ») |
| `mentions.html` | Mentions légales et CGV (**modèle à compléter**) |

Sécurité : les prix et totaux sont **recalculés par la base de données** (fonction `place_order`), un client ne peut pas modifier un prix depuis son navigateur, ni voir les commandes des autres, ni se donner les droits gérant.

Sans configuration, le site tourne en **mode démo** (catalogue affiché, commandes non enregistrées) : pratique pour le montrer tout de suite.

---

## Étape 1 — Créer la base Supabase (10 min)

1. Créez un compte sur [supabase.com](https://supabase.com) → **New project**. Région conseillée : *West EU (Paris)* ou *Central EU (Frankfurt)*. Notez le mot de passe de la base.
2. Menu **SQL Editor** → **New query** → collez tout le contenu de `supabase/schema.sql` → **Run**.
3. Nouvelle requête → collez `supabase/seed.sql` → **Run** (ajoute les 12 produits et les 30 codes postaux).
4. Menu **Project Settings → API** : copiez **Project URL** et la clé **anon public**.
5. Ouvrez `js/config.js` et remplacez :
   ```js
   export const SUPABASE_URL = 'https://xxxxxxxx.supabase.co';
   export const SUPABASE_ANON_KEY = 'eyJhbGciOi...';
   ```
   La clé *anon* est faite pour être publique. **Ne mettez jamais la clé `service_role`** dans le site.

## Étape 2 — Mettre le site sur GitHub Pages (5 min)

1. Sur [github.com](https://github.com) → **New repository** → nom par ex. `fm-boucherie` → *Public* → **Create**.
2. **Add file → Upload files** → glissez **le contenu** du dossier (index.html, css/, js/, images/, etc. — pas le dossier lui-même) → **Commit changes**.
   *(Ou en ligne de commande : `git init && git add . && git commit -m "Site F.M. Boucherie" && git branch -M main && git remote add origin https://github.com/VOTRE-COMPTE/fm-boucherie.git && git push -u origin main`)*
3. **Settings → Pages** → *Source : Deploy from a branch* → *Branch : main / (root)* → **Save**.
4. Après 1 à 2 minutes, le site est en ligne sur `https://VOTRE-COMPTE.github.io/fm-boucherie/`.

## Étape 3 — Relier l'authentification au site

Dans Supabase → **Authentication → URL Configuration** :
- **Site URL** : `https://VOTRE-COMPTE.github.io/fm-boucherie/`
- **Redirect URLs** : ajoutez `https://VOTRE-COMPTE.github.io/fm-boucherie/compte.html`

*(Facultatif)* **Connexion Google** : Authentication → Providers → Google → activez-le et collez l'ID client / secret créés dans [Google Cloud Console](https://console.cloud.google.com/apis/credentials) (type « Application Web », URI de redirection autorisée = celle indiquée par Supabase). Sans cela, le bouton Google affichera une erreur : la connexion par e-mail fonctionne quand même.

*(Conseillé)* Authentication → Emails : personnalisez les e-mails de confirmation en français.

## Étape 4 — Créer le compte gérant

1. Sur le site en ligne, allez dans **Mon compte → Créer un compte** avec l'e-mail du gérant, puis validez l'e-mail reçu.
2. Dans Supabase → **SQL Editor**, exécutez (en remplaçant l'e-mail) :
   ```sql
   update public.profiles set is_admin = true
   where id = (select id from auth.users where email = 'fleurexmako@gmail.com');
   ```
3. Reconnectez-vous : le lien rouge **Back-office** apparaît dans le menu. Laissez la page ouverte sur la tablette / le téléphone de la boutique pour recevoir les commandes en temps réel.

---

## Personnaliser

| Quoi | Où |
|---|---|
| Téléphone, e-mail, SIRET, adresse (factures) | `js/config.js` → `SHOP` |
| Prix, promotions, stock, ajout de produits | Back-office → *Produits & prix* (ou Supabase → Table Editor → `products`) |
| Communes, frais de livraison, minimum de commande | Back-office → *Zones de livraison* |
| Créneaux horaires | `js/config.js` → `SLOTS` **et** la ligne `if v_slot not in (...)` de `place_order` dans `schema.sql` (réexécuter la fonction) |
| Couleurs (noir / or / rouge) | `css/style.css`, variables en haut du fichier |
| Photos | `images/produits/` (même nom de fichier pour remplacer) |

**Valeurs par défaut à valider avec le gérant** : livraison 5 € à Marseille (minimum 20 €), 8 à 12 € dans les environs (minimum 30 à 40 €), livraison du lundi au samedi, à partir du lendemain.

## Prochaines étapes possibles

- **Paiement en ligne Stripe** : créer une *Edge Function* Supabase qui ouvre une session Stripe Checkout à partir de la commande, puis un *webhook* qui passe la commande en « payée ». (Le site actuel encaisse à la livraison, sans frais bancaires en ligne.)
- **E-mails de confirmation** automatiques (Supabase Edge Function + Resend / Brevo).
- **Applications iOS / Android** : le site est déjà adapté au mobile et installable (« Ajouter à l'écran d'accueil »). Une app native Flutter / React Native pourra réutiliser la même base Supabase sans rien changer.
- **Nom de domaine** (ex. `fm-boucherie.fr`) : Settings → Pages → Custom domain.

## Structure

```
├── index.html, commande.html, compte.html, admin.html, facture.html, mentions.html
├── css/style.css
├── js/
│   ├── config.js      ← à compléter (Supabase + infos boutique)
│   ├── api.js         accès Supabase (+ mode démo)
│   ├── cart.js        panier
│   ├── ui.js          en-tête, pied de page, panier latéral
│   ├── shop.js, checkout.js, account.js, admin.js, invoice.js
│   └── demo-data.js   catalogue de démonstration
├── images/            logo + photos produits (extraites de l'affiche)
├── supabase/
│   ├── schema.sql     tables, sécurité RLS, fonction de commande
│   └── seed.sql       produits et zones de livraison
└── manifest.json      installation sur téléphone
```

**Tester en local** : `python3 -m http.server 8000` dans le dossier puis ouvrez http://localhost:8000 (ouvrir le fichier directement en double-cliquant ne fonctionne pas, à cause des modules JavaScript).
