# Guide utilisateur — Maktabi Mobile

## 1. Connexion et création d'un cabinet

1. Ouvrir **Maktabi** sur le téléphone.
2. **Cabinet existant** : dans la carte **Connexion au cabinet**, renseigner **Adresse e-mail** et **Mot de passe**, puis appuyer sur **Se connecter**. Le dernier e-mail utilisé est mémorisé sur le téléphone.
3. **Nouveau cabinet** : appuyer sur **Créer un compte et un cabinet**. Renseigner **Votre nom complet**, **Nom du cabinet d'avocats**, **Adresse e-mail**, **Mot de passe (minimum 8 caractères)** et **Confirmer le mot de passe**, puis appuyer sur **Créer le compte et le cabinet**. Si Supabase demande une confirmation, ouvrir le lien reçu par e-mail puis revenir à la connexion.

![Écran de connexion](images/01-login.png)

## 2. Tableau de bord (Accueil)

Une fois connecté, l'accueil affiche :
- Votre profil, le nom du cabinet et votre rôle (**Propriétaire**, **Avocat** ou **Secrétaire**).
- Quatre cartes cliquables : **Clients**, **Dossiers en cours**, **Audiences à venir** et **Honoraires** (total convenu en MAD). Toucher une carte ouvre le module correspondant.
- **Prochaines audiences** : jusqu'à cinq échéances, avec un badge (**Aujourd'hui**, **Demain**, **À venir** ou **Passée**). Toucher une audience ouvre la fiche du dossier lié. **Voir tout** ouvre l'agenda.
- Les modules sont également accessibles en touchant leur carte dans la section **Modules**.

![Tableau de bord](images/02-dashboard.png)

## 3. Gestion des clients et des dossiers

1. Depuis **Modules**, ouvrir **Clients** puis appuyer sur **+ Ajouter**.
2. Remplir **Nom complet \*** (obligatoire), puis au besoin **Téléphone**, **Adresse e-mail** et **Numéro de carte d'identité (CIN)**. Appuyer sur **Enregistrer**.
3. Toucher une carte client pour ouvrir **Fiche client**. Les boutons **📞 Appeler** et **✉️ Envoyer un e-mail** apparaissent lorsque les coordonnées correspondantes sont renseignées. Toucher **+ Nouveau dossier** pour créer un dossier déjà rattaché à ce client.
4. Pour créer un dossier depuis **Dossiers**, appuyer sur **+ Ajouter**, choisir le **Client du dossier \***, puis saisir **Numéro du dossier \***. Le **Type de dossier**, **Tribunal** et **Partie adverse** sont facultatifs. Choisir le **Statut du dossier** et appuyer sur **Enregistrer**.
5. Dans **Dossiers**, rechercher avec la barre de recherche ou filtrer par **Tous / En cours / Clôturés / Archivés**. Toucher une ligne ouvre **Fiche dossier**, qui regroupe le client lié, le statut, le tribunal, la partie adverse, les audiences et les honoraires enregistrés.

![Gestion des clients et dossiers](images/05-clients-dossiers.png)

## 4. Planification d'une audience

1. Ouvrir **Agenda et audiences**, puis toucher **+ Ajouter**.
2. Choisir le **Dossier concerné \***. Toucher **Choisir la date** et sélectionner la date de l'audience. La date est obligatoire et doit être une vraie date au format `AAAA-MM-JJ`.
3. Au besoin, toucher **Choisir l'heure**, puis renseigner **Tribunal / Salle** et **Notes**. L'heure et le tribunal sont facultatifs dans l'application.
4. Appuyer sur **Enregistrer**. Les filtres **Toutes / À venir / Passées** permettent de retrouver les audiences; les badges signalent notamment **Aujourd'hui** et **Demain**.
5. Depuis une fiche dossier, **+ Audience** ouvre également le formulaire avec le dossier déjà sélectionné.

![Agenda des audiences](images/03-audiences.png)

## 5. Suivi financier en MAD

1. Ouvrir **Honoraires et finances**, puis toucher **+ Ajouter**.
2. Choisir le **Dossier concerné \*** et saisir **Montant convenu (MAD) \***. Ajouter éventuellement des **Notes de facturation**, puis appuyer sur **Enregistrer**.
3. En haut du module, consulter **Total convenu** et **Dossiers facturés**. Le total est calculé à partir des montants convenus enregistrés; les montants sont affichés en MAD.
4. Depuis une fiche dossier, **+ Honoraires** ouvre le même formulaire avec le dossier pré-sélectionné.

> Cette version enregistre les honoraires convenus. Elle ne propose pas encore la saisie des paiements reçus et ne calcule donc pas le reste à payer.

![Synthèse financière MAD](images/04-finances.png)

## 6. Paramètres et personnalisation locale

Dans **Paramètres**, vous pouvez :
- Toucher **🌙 Activer le mode sombre** ou **☀️ Passer en mode clair**.
- Basculer entre **Affichage : Confortable (toucher pour Compact)** et **Affichage : Compact (toucher pour Confortable)**.
- Appuyer sur **Vider le cache local** pour effacer les données hors-ligne du cabinet, ou sur **Se déconnecter** pour fermer la session.
- Retrouver les préférences d'apparence sur le téléphone après redémarrage.

## Captures d'écran

Les images ci-dessus sont des emplacements. Déposer les captures correspondantes dans [`docs/images/`](images/README.md); les noms de fichiers attendus sont listés dans son README.
