# Maktabi Mobile — Gestion d'un cabinet d'avocats

Application mobile multiplateforme (Android et iOS) développée en **React Native (Expo SDK 58)** et **JavaScript**, permettant à un cabinet d'avocats de gérer en mobilité ses clients, ses dossiers, son agenda d'audiences et ses honoraires en MAD.

## Équipe du projet

- **WAHBI Mohamed Amine** (Responsable du groupe)
- **ZAARI Anass**
- **OUAKI Youness**

## Technologies utilisées

- **Framework** : React Native avec Expo SDK 58
- **Langage** : JavaScript (100 % composants fonctionnels et Hooks React)
- **Navigation** : React Navigation (`@react-navigation/native` & `@react-navigation/native-stack` — 8 écrans)
- **Gestion d'état** : React Context API (`SessionContext` et `PreferencesContext`)
- **Consommation d'API REST** : Supabase Auth & Supabase Data API (PostgreSQL + Row Level Security par cabinet)
- **Stockage local (obligatoire)** :
  - `AsyncStorage` : conservation du thème Clair/Sombre, du dernier e-mail de connexion et du cache local hors-ligne des données du cabinet.
  - `Expo SecureStore` : stockage chiffré du jeton de session JWT sur smartphone.
- **Versionnement** : Git et GitHub

## Fonctionnalités principales (8 écrans)

1. **Accueil / Connexion & Tableau de bord (`Home.js`)** : connexion sécurisée, statistiques en temps réel (Clients, Dossiers en cours, Audiences à venir, Total des honoraires en MAD) et liste des prochaines audiences avec badges d'urgence (*Aujourd'hui*, *Demain*, *À venir*).
2. **Création de compte et de cabinet (`SignUp.js`)** : inscription d'un nouveau propriétaire et création automatique de son espace cabinet isolé.
3. **Gestion des Clients (`Section.js`)** : recherche instantanée, ajout, modification et suppression protégée (nom, téléphone, e-mail, CIN).
4. **Gestion des Dossiers (`Section.js`)** : rattachement au client, filtre par statut (*Tous*, *En cours*, *Clôturés*, *Archivés*), type, tribunal et partie adverse.
5. **Fiche Détail Client & Fiche Détail Dossier (`Detail.js`)** : vue complète d'un client (appel téléphonique et envoi d'e-mail en 1 clic, liste de ses dossiers) et vue complète d'un dossier (client rattaché, audiences et total des honoraires du dossier).
6. **Agenda et audiences (`Section.js`)** : sélecteur de date et d'heure natif, filtres (*Toutes*, *À venir*, *Passées*) et badges d'échéance.
7. **Honoraires et finances (`Section.js`)** : synthèse financière automatique (total convenu en MAD et nombre de dossiers facturés) et gestion des honoraires par dossier.
8. **Paramètres (`Section.js`)** : basculement **Mode Sombre / Mode Clair**, gestion du cache local hors-ligne et déconnexion.

## Démarrage rapide

1. Copier `.env.example` vers `.env` et renseigner `EXPO_PUBLIC_SUPABASE_URL` ainsi que `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
2. Installer **Expo Go (SDK 58)** sur Android ou iOS.
3. Lancer le serveur de développement :
   ```bash
   npm install
   npx expo start --lan -c
   ```
4. Scanner le QR code depuis **Expo Go** (Android) ou l'appareil photo (iOS).

## Vérifications automatisées

```bash
npm test                     # Exécuter les tests unitaires automatisés
npm run lint                 # Vérifier la qualité du code avec ESLint
npx tsc --noEmit             # Vérification statique
npx expo install --check     # Vérifier l'alignement des paquets avec Expo SDK 58
```

## Livrables (`docs/`)

- [Cahier des charges](docs/CAHIER_DES_CHARGES.md)
- [Guide utilisateur](docs/GUIDE_UTILISATEUR.md)
- [Documentation technique](docs/DOCUMENTATION_TECHNIQUE.md)
- [Rapport de tests](docs/RAPPORT_TESTS.md)
- [Présentation finale](docs/PRESENTATION_FINALE.md)
- [Suivi de l'équipe et comptes-rendus](docs/SUIVI_EQUIPE.md)
