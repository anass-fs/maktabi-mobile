# Documentation technique — Maktabi Mobile

## 1. Architecture logicielle

- **React Native / Expo SDK 58** en **JavaScript** (100 % composants fonctionnels).
- **React Navigation** (`@react-navigation/native-stack`) : pile de navigation configurée dans `App.js` avec 8 écrans (`Accueil`, `Inscription`, `clients`, `cases`, `hearings`, `finances`, `settings`, `FicheDetail`), adaptée dynamiquement au thème clair ou sombre et enveloppée dans `SafeAreaProvider`.
- **Gestion d'état (React Context)** :
  - `src/context/Session.js` : gère la session d'authentification Supabase, le profil membre (`owner`, `lawyer`, `secretary`), le cabinet (`firm`) et les états de chargement/erreur.
  - `src/context/Preferences.js` : gère les préférences utilisateur persistées localement dans `AsyncStorage` (`darkMode`, `lastEmail`).
- **Stockage local obligatoire (`AsyncStorage` & `SecureStore`)** :
  - `AsyncStorage` (`src/context/Preferences.js`) : sauvegarde durablement le choix du thème **Mode Sombre / Clair** et le dernier e-mail de connexion (`maktabi_mobile_preferences_v2`).
  - `AsyncStorage` (`src/lib/localCache.js`) : met automatiquement en cache les tables du cabinet (`maktabi_mobile_cache_v1:<firmId>:<table>`) lors des lectures REST afin de permettre une consultation de secours en cas de perte momentanée d'Internet.
  - `Expo SecureStore` (`src/lib/backend.js`) : conserve de manière chiffrée le jeton JWT de session sur Android et iOS (`localStorage` sur le Web).
- **Consommation de l'API REST (`src/lib/backend.js` & `src/lib/records.js`)** :
  - Authentification via `supabase.auth.signInWithPassword`, `signUp`, réinitialisation du mot de passe via `supabase.auth.resetPasswordForEmail` (option « Mot de passe oublié ? » de `src/screens/Home.js`) et création atomique du cabinet via la fonction RPC `create_new_firm_with_owner`.
  - Opérations CRUD REST (`SELECT`, `INSERT`, `UPDATE`, `DELETE`) sur les tables `clients`, `cases`, `hearings` et `case_fees` filtrées par `firm_id` et protégées côté PostgreSQL par Row Level Security (`supabase/schema.sql`).
  - Vérification d'intégrité référentielle dans `deleteRecord` empêchant la suppression d'un client lié à un dossier ou d'un dossier lié à une audience/honoraire.
- **Validation et gestion des erreurs** :
  - `src/lib/validation.js` : validation des champs obligatoires, du format e-mail, des statuts de dossier, des dates calendaires réelles (`AAAA-MM-JJ`), des heures (`HH:MM`) et des montants positifs en MAD.
  - `src/lib/errors.js` : normalisation Unicode et traduction de toutes les erreurs techniques en messages clairs en français.

## 2. Configuration

Copier `.env.example` vers `.env` (ignoré par Git via `.gitignore`) et définir :
- `EXPO_PUBLIC_SUPABASE_URL` : URL HTTPS de l'instance Supabase.
- `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` : clé publique `anon` (ne jamais inclure de clé `service_role`).

## 3. Commandes de développement et de contrôle qualité

```bash
npm install
npx expo start --lan -c
npm test
npm run lint
npx tsc --noEmit
npx expo install --check
```

## 4. Authentification, session et mot de passe oublié

### Connexion et session

1. L'écran `Accueil` (`src/screens/Home.js`) saisit l'adresse e-mail et le mot de passe, puis appelle `supabase.auth.signInWithPassword`.
2. Le dernier e-mail utilisé est conservé dans `AsyncStorage` via `src/context/Preferences.js` afin de pré-remplir le formulaire à la prochaine ouverture.
3. Le jeton de session Supabase est conservé par `Expo SecureStore` sur Android et iOS (`src/lib/backend.js`) ; sur le Web, le stockage du navigateur est utilisé. `persistSession` et `autoRefreshToken` sont activés, tandis que `detectSessionInUrl` est désactivé.
4. `src/context/Session.js` charge ensuite le membre et son cabinet. Toutes les lectures et écritures métier sont filtrées par `firm_id` et protégées côté PostgreSQL par les politiques Row Level Security de `supabase/schema.sql`.

### Réinitialisation du mot de passe

1. Depuis l'écran de connexion, l'utilisateur saisit son adresse e-mail puis touche « Mot de passe oublié ? ».
2. L'application vérifie localement le format de l'adresse avant tout appel réseau ; une adresse invalide affiche un message en français sans contacter Supabase.
3. Si le format est valide, `backend.auth.resetPasswordForEmail(email)` demande à Supabase d'envoyer l'e-mail de réinitialisation. Le bouton est désactivé pendant l'envoi afin d'éviter les demandes répétées.
4. Le message affiché est volontairement générique (« Si un compte existe avec cette adresse... ») : l'interface ne confirme ni n'infirme l'existence d'un compte pour l'adresse saisie.
5. Les erreurs techniques éventuelles (réseau, limitation d'envoi, configuration) sont traduites par `messageErreur` (`src/lib/errors.js`) avant affichage.

### Point de configuration à vérifier

L'envoi de l'e-mail est assuré par Supabase, mais la destination du lien reçu dépend de la configuration du projet Supabase (URL du site et URL de redirection autorisées dans les réglages d'authentification). Avant la démonstration finale, l'équipe doit vérifier sur un téléphone réel que le lien reçu permet bien de définir un nouveau mot de passe, puis de se reconnecter dans l'application. Ce test de bout en bout fait partie des essais sur smartphone à consigner dans `docs/RAPPORT_TESTS.md`.

## 5. Vérifications réalisées pour cette branche

- `npm test` : 7 tests réussis, 0 échec.
- `npm run lint` : aucune erreur ESLint.
- `npx tsc --noEmit` : aucune erreur de vérification statique.
- Essai sur téléphone réel (Expo Go SDK 58) : à consigner après le test de l'écran de connexion et de l'envoi de l'e-mail de réinitialisation.
