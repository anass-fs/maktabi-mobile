# Fiche de suivi de l'équipe et comptes-rendus de réunion

**Projet :** Maktabi Mobile (React Native / Expo SDK 58)

---

## 1. Répartition des rôles et contributions individuelles

| Membre | E-mail | Rôle & Modules principaux | Tâches réalisées |
| --- | --- | --- | --- |
| **WAHBI Mohamed Amine** | `Mhetos444@gmail.com` | Authentification, Session, API REST & Documentation technique | Authentification Supabase, gestion des sessions (`SecureStore`), option « Mot de passe oublié » (`resetPasswordForEmail`), tableau de bord et documentation technique |
| **ZAARI Anass** | `zaaria46@gmail.com` | Gestion du dépôt GitHub, Clients, Dossiers, Fiches détaillées & Cahier des charges | Architecture Expo SDK 58, modules Clients & Dossiers, filtres de statut, fiches détaillées (`Detail.js`), protection des suppressions et cahier des charges |
| **OUAKI Youness** | `Younes.Ouaki@emsi-edu.ma` | Agenda des audiences, Honoraires (MAD), Tests & Guide utilisateur | Modules Audiences & Finances, synthèse financière en MAD, essais fonctionnels sur smartphone, rapport de tests et guide utilisateur |

---

## 2. Comptes-rendus des réunions de suivi

| Date | Participants | Ordre du jour | Décisions et actions validées |
| --- | --- | --- | --- |
| **12/12/2026** | Wahbi Mohamed Amine, Zaari Anass, Ouaki Youness | État de l'application, passage à Expo SDK 58, création du nouveau dépôt GitHub `maktabi-mobile` et répartition des tâches | Validation de l'architecture 8 écrans sans mode démonstration ; répartition des branches et tests sur smartphone |
| **19/12/2026** | À compléter | Avancement des modules, revue des Pull Requests et résultats des tests sur téléphone | À compléter lors de la réunion |
| **26/12/2026** | À compléter | Validation finale des livrables documentaires et répétition de la présentation (12 min) | À compléter lors de la réunion |

---

## 3. Avancement individuel — WAHBI Mohamed Amine

| Date | Branche | Travail réalisé | Vérifications |
| --- | --- | --- | --- |
| **24/12/2026** | `amine/auth-et-doc` | Ajout de l'option « Mot de passe oublié ? » dans `src/screens/Home.js` : validation locale de l'e-mail, appel à `supabase.auth.resetPasswordForEmail`, état d'envoi, message de confirmation générique et erreurs traduites en français. Complétion de la documentation technique (authentification, session `SecureStore`, réinitialisation du mot de passe et point de configuration Supabase à vérifier). | `npm test` : 7/7 réussis ; `npm run lint` : OK ; `npx tsc --noEmit` : OK. Essai sur iPhone avec Expo Go (SDK 58) et réception de l'e-mail de réinitialisation : à consigner après le test réel. |
