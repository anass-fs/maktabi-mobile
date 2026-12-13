# Rapport de tests — Maktabi Mobile

## 1. Tests automatisés et contrôles statiques

| Vérification | Commande | Résultat | Portée |
| --- | --- | --- | --- |
| Tests unitaires (validation & stockage local) | `node --test tests/validation.test.mjs` ; `npm test` | **6/6 ciblés et 9/9 au total réussis** | Validation clients/e-mail, statuts dossiers, dates/heures audiences, montants MAD, synthèse des honoraires convenus et cache local |
| Qualité du code JavaScript | `npm run lint` | **0 erreur, 0 avertissement** | Vérification ESLint (`eslint-config-expo` SDK 58) sur `App.js` et `src/` |
| Vérification statique des types | `npx tsc --noEmit` | **Réussi (code 0)** | Contrôle de cohérence des imports et JSX |
| Compatibilité Expo SDK 58 | `npx expo install --check` | **Dépendances à jour** | Alignement complet avec Expo Go SDK 58 |

## 2. Scénarios de tests fonctionnels sur smartphone (Expo Go SDK 58)

| Scénario de test | Étapes vérifiées | Résultat attendu | État / Observation à compléter |
| --- | --- | --- | --- |
| **T1 — Création de compte & cabinet** | Créer un compte avec nom, cabinet, e-mail et mot de passe >= 8 caractères | Compte créé, cabinet initialisé en rôle *Propriétaire*, redirection vers le tableau de bord | À consigner (date, appareil, testeur) |
| **T2 — Connexion & erreurs Auth** | Tester un mauvais mot de passe puis le bon mot de passe | Message *« Adresse e-mail ou mot de passe incorrect. »* puis ouverture de session persistée dans `SecureStore` | À consigner (date, appareil, testeur) |
| **T3 — Parcours Client → Fiche Client** | Créer un client avec téléphone, e-mail et CIN ; ouvrir sa fiche | Carte affichée, fiche complète accessible avec boutons *Appeler*, *Envoyer un e-mail* et *+ Nouveau dossier* | À consigner (date, appareil, testeur) |
| **T4 — Parcours Dossier & filtres de statut** | Créer un dossier lié au client, filtrer *En cours / Clôturés / Archivés*, modifier le statut | Filtres opérationnels, badge de statut mis à jour, fiche dossier accessible | À consigner (date, appareil, testeur) |
| **T5 — Audiences & Honoraires MAD** | Ajouter une audience et un honoraire depuis la fiche dossier ou les modules | Badge d'urgence calculé sur l'audience ; total en MAD mis à jour dans *Finances* et sur l'accueil | À consigner (date, appareil, testeur) |
| **T6 — Protection des suppressions** | Tenter de supprimer un client ayant un dossier | Suppression refusée avec le message *« Supprimez d'abord les dossiers de ce client. »* | À consigner (date, appareil, testeur) |
| **T7 — Stockage local (`AsyncStorage`)** | Activer le **Mode sombre** et l'affichage **Compact**, fermer puis relancer Expo Go | Le thème sombre, la densité compacte et le dernier e-mail sont conservés au redémarrage | À consigner (date, appareil, testeur) |

### Essais déclarés effectués par Youness

Essais manuels réalisés sur téléphone physique avec **Expo Go (SDK 58)**. Le serveur Expo a été lancé avec `npx expo start --lan -c`. La date et le modèle du téléphone ne sont pas renseignés dans les éléments transmis.

| Scénario | Résultat attendu | Résultat obtenu | Statut |
| --- | --- | --- | --- |
| **Authentification Supabase** | Une connexion valide ouvre la session du cabinet et affiche l'accueil ; une erreur d'identifiants reste signalée. | Connexion au compte de test réussie et accès à la session du cabinet confirmé. | **OK** |
| **Gestion Clients / Dossiers** | Créer un client, lui rattacher un dossier, puis ouvrir les fiches correspondantes. | Client et dossier consultables ; le rattachement et l'accès aux fiches sont opérationnels. | **OK** |
| **Agenda des audiences** | Enregistrer une audience liée à un dossier et la retrouver dans l'agenda avec sa date, son heure et son tribunal si renseignés. | Audience enregistrée et visible dans l'agenda avec les informations saisies. | **OK** |
| **Synthèse financière en MAD** | Ajouter des honoraires convenus à des dossiers et voir le total convenu en MAD ainsi que le nombre de dossiers facturés s'actualiser. | Les honoraires et leur synthèse en MAD s'affichent après enregistrement. | **OK** |

> La synthèse actuellement disponible porte sur les montants convenus et les dossiers facturés. L'interface ne suit pas encore les paiements reçus ni le reste à payer.
