# Cahier des charges — Maktabi Mobile

**Projet de développement mobile avec React Native — Décembre 2026**  
**Équipe :** WAHBI Mohamed Amine (Responsable), ZAARI Anass, OUAKI Youness.

---

## 1. Contexte et besoin

Un cabinet d'avocats suit quotidiennement des clients, des dossiers judiciaires, des dates d'audiences et des conventions d'honoraires. Lorsque ces informations sont dispersées entre agendas papier, fichiers tableurs et messageries, elles deviennent difficiles à consulter rapidement au tribunal ou en déplacement.

## 2. Objectif

Concevoir et développer une application mobile multiplateforme (**Android et iOS**) en **React Native** et **JavaScript**, entièrement en français, centralisant la gestion du cabinet avec authentification sécurisée, consommation d'une API REST et stockage local persistant.

## 3. Profils utilisateurs et droits

| Profil | Rôle en base | Droits dans l'application |
| --- | --- | --- |
| **Propriétaire du cabinet** | `owner` | Création, consultation, modification et suppression sur tous les modules |
| **Avocat** | `lawyer` | Création, consultation et modification des clients, dossiers, audiences et honoraires |
| **Secrétaire** | `secretary` | Saisie (création) et consultation des informations du cabinet |

Chaque cabinet est strictement isolé grâce aux politiques **Row Level Security (RLS)** côté base de données (`firm_id`).

## 4. Besoins fonctionnels

| Réf. | Fonctionnalité | Description détaillée |
| --- | --- | --- |
| **F1** | Authentification | Connexion par e-mail et mot de passe, mémorisation locale du dernier e-mail, persistance sécurisée de session et déconnexion |
| **F2** | Création de compte | Inscription d'un nouveau propriétaire et création automatique de son cabinet |
| **F3** | Tableau de bord | Compteurs en direct (clients, dossiers en cours, audiences à venir, total honoraires MAD) et prochaines audiences urgentes |
| **F4** | Gestion des clients | Consulter, rechercher, ajouter, modifier, supprimer : nom, téléphone, e-mail, CIN |
| **F5** | Gestion des dossiers | Numéro, statut (*En cours*, *Clôturé*, *Archivé*), type, tribunal, partie adverse, rattaché à un client, avec filtres par statut |
| **F6** | Fiches détaillées | **Fiche Client** (appel téléphonique et e-mail en 1 clic, liste de ses dossiers) et **Fiche Dossier** (client lié, audiences et honoraires du dossier) |
| **F7** | Agenda et audiences | Date, heure, tribunal, notes, filtres (*Toutes*, *À venir*, *Passées*) et badges d'urgence (*Aujourd'hui*, *Demain*) |
| **F8** | Honoraires et finances | Montant convenu en MAD et notes par dossier, avec calcul automatique du total facturé |
| **F9** | Paramètres & stockage local | Basculement **Mode Sombre / Mode Clair** et cache local hors-ligne conservés dans `AsyncStorage` |

## 5. Règles de gestion et gestion des erreurs

- Le nom complet du client est obligatoire ; si un e-mail est saisi, son format est vérifié.
- Un dossier doit obligatoirement avoir un numéro et être rattaché à un client existant.
- Une audience doit comporter une date calendaire valide (`AAAA-MM-JJ`), une heure valide (`HH:MM` optionnelle) et un dossier rattaché.
- Le montant des honoraires doit être strictement positif (accepte la virgule ou le point décimal) et rattaché à un dossier.
- **Intégrité référentielle** : un client possédant au moins un dossier ne peut pas être supprimé tant que ses dossiers existent ; un dossier possédant une audience ou des honoraires ne peut pas être supprimé avant eux.
- Toute suppression demande une confirmation explicite à l'utilisateur.

## 6. Architecture des écrans et navigation (8 écrans)

La navigation est assurée par **React Navigation** (`NativeStack`) entre 8 écrans :
1. **Accueil** (Connexion ou Tableau de bord du cabinet)
2. **Créer un compte** (`Inscription`)
3. **Clients** (`clients`)
4. **Dossiers** (`cases`)
5. **Fiche client / Fiche dossier** (`FicheDetail`)
6. **Agenda et audiences** (`hearings`)
7. **Honoraires et finances** (`finances`)
8. **Paramètres** (`settings`)

## 7. Choix techniques obligatoires

| Élément | Choix retenu |
| --- | --- |
| **Framework** | React Native avec Expo SDK 58 |
| **Langage** | JavaScript (composants fonctionnels et Hooks) |
| **Navigation** | React Navigation (`@react-navigation/native-stack`) |
| **Gestion d'état** | React Context API (`SessionContext` & `PreferencesContext`) |
| **API REST & Base distante** | Supabase Auth & Supabase REST Data API (PostgreSQL + RLS) |
| **Stockage local** | `AsyncStorage` (thème sombre/clair, e-mail mémorisé, cache hors-ligne) + `Expo SecureStore` (jeton JWT) |
| **Versionnement** | Git et GitHub |
