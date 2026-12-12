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
  - Authentification via `supabase.auth.signInWithPassword`, `signUp` et création atomique du cabinet via la fonction RPC `create_new_firm_with_owner`.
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
