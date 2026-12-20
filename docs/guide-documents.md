# Guide Shyfter — Les documents

Ce guide explique comment gérer les **documents** de vos collaborateurs dans Shyfter : créer et envoyer un document, utiliser des modèles, insérer des variables, placer des champs et la signature, et faire signer vos collaborateurs.

> **Documents ou contrats ?** Les **contrats** ont leur propre espace et leurs automatisations (voir le *Guide des contrats*). Ce guide-ci concerne les **autres documents** (attestations, règlements, avenants, notes internes, etc.).

> Où trouver les documents ? Menu **Documents → Documents**.
> Onglets disponibles : **Documents** (la liste), **Modèles de document**, et **Signatures**.

---

## 1. Créer et envoyer un document

Depuis **Documents → Documents**, cliquez sur le bouton de création.

Remplissez le formulaire :

1. **« Destinataires »** — à qui envoyer le document :
   - **Tous** les collaborateurs,
   - des **Utilisateur(s)** précis,
   - un ou plusieurs **Statut(s) d'utilisateur** (catégories),
   - une ou plusieurs **Compétence(s)** *(si la fonctionnalité est activée).*
2. **« Nom du document »** — le titre visible par le collaborateur.
3. **« Modèles de documents »** *(facultatif)* — partez d'un modèle existant (voir §4).
4. **Contenu** — soit vous rédigez dans l'**éditeur de texte**, soit vous **chargez un document** (`pdf`, Word, etc.), soit vous utilisez l'**éditeur de zones** (voir §3).
5. **« Message »** *(facultatif)* — un mot qui sera inclus dans l'e-mail envoyé aux collaborateurs.
6. **« Date d'expiration »** *(facultatif)* — au-delà de cette date, le document expire.
7. **« Signature requise »** — cochez si le document doit être signé. Sélectionnez alors le **« Signataire »** (côté entreprise).

Cliquez sur **« Sauvegarder »** : *« Votre document a été créé avec succès. »*

### Envoyer le document
Depuis la liste, cliquez sur **« Envoyer le document »**. Une confirmation rappelle que *les utilisateurs le verront sur leur application mobile*. Une fois envoyé : *« Le document a été envoyé avec succès. »*

---

## 2. Le contenu du document : trois façons de procéder

| Type | Pour quoi faire | Comment |
|---|---|---|
| **Éditeur de texte** | Rédiger directement dans Shyfter | Tapez le texte et insérez des **variables** via le menu **Variables**. |
| **Fichier importé** | Réutiliser votre propre fichier | Cliquez sur **« Charger un document (pdf, word, xls, …) »**. |
| **Zones (placement visuel)** | Poser visuellement des champs et la signature sur un document importé | Voir l'**éditeur de zones** au §3. |

---

## 3. L'éditeur de zones (documents avec champs placés)

L'éditeur de zones permet de **poser des champs directement sur un document importé** : nom, date, signature, etc.

### Y accéder
- Sur un document/modèle de type **« zones »**, ouvrez l'**éditeur de zones**.
- Pour un **fichier importé** classique, convertissez-le : *« Passer à l'éditeur de zones »* → **« Activer l'éditeur de zones »**. Le fichier d'origine est conservé.

> ℹ️ Choisissez d'abord un fichier : *« Choisissez d'abord un fichier pour utiliser l'éditeur de zones. »* Les modèles en **texte (HTML)** ne sont pas compatibles avec l'éditeur de zones.

### Poser un champ
La palette **« Champs »** (à gauche) propose : **Signature**, **Nom - Prénom**, **Date**, **Email**, **Fonction**, **Date de naissance**, **Adresse + Numéro**, **Ville + CP**, **Pays**, **Champ personnalisé**, et **Texte libre** (rempli par le signataire).
**Cliquez** ou **glissez** un champ sur la page. Déplacez/redimensionnez à la souris ; ajustez le **zoom** si besoin.

### Configurer un champ (panneau « Propriétés », à droite)
- **Variable liée** — la donnée rattachée au champ. *Une zone liée est **pré-remplie automatiquement** à la génération du document.*
- **À compléter par** *(si aucune variable)* : **Signataire** (le collaborateur remplit en signant) ou **Administrateur** (rempli avant l'envoi).
- **Valeur par défaut**, **Alignement**, **Taille de police**, **Obligatoire**.
- Pour une signature : **« Afficher le nom en dessous »**.

Cliquez sur **« Sauvegarder »** : *« Les zones ont été enregistrées avec succès. »*

---

## 4. Les modèles de document

Créez un modèle réutilisable pour vos documents récurrents.

1. **Documents → Modèles de document**.
2. Cliquez sur **« Créer un modèle de document »**.
3. Donnez un **nom**, choisissez le contenu (éditeur de texte, fichier importé, ou zones) et, si besoin, la **signature** et **« Signature requise »**.

Sur chaque modèle : **Télécharger**, **Modifier**, **Dupliquer**, **Supprimer**.

---

## 5. Les variables

Les **variables** se remplissent automatiquement à la génération du document. Elles sont classées par catégories :

| Catégorie | Exemples |
|---|---|
| **Compte** | Nom de la société, adresse, TVA… |
| **Département** | Nom, adresse du département… |
| **Collaborateur (défaut)** | Nom - Prénom, Email, Fonction, Date de naissance, Adresse + Numéro, Ville + CP, Pays… |
| **Collaborateur (personnalisé)** | Vos champs personnalisés |
| **Document** | Date du document… |

**Comment les utiliser :**
- Dans l'**éditeur de texte** : menu **Variables** → choisissez la catégorie → insérez la variable.
- Dans l'**éditeur de zones** : reliez la zone à une variable via **« Variable liée »**.

---

## 6. La signature

### Préparer une signature (côté entreprise)
Dans **Documents → Signatures**, créez une signature : indiquez le **nom** et la **fonction du signataire**, puis **dessinez** la signature (*« Signez ici »*) ou **importez** un fichier image. Vous pouvez définir une **signature par défaut**.

### Faire signer le document
1. À la création du document, cochez **« Signature requise »** et choisissez le **« Signataire »**.
2. Envoyez le document : le collaborateur le signe depuis **Shyfter Mobile** (ou Shyfter POS), ou via l'interface web.

> ⚠️ **Pour autoriser la signature sur mobile :** **Réglages → Documents → Shyfter Mobile** → activez **« Autoriser la signature des contrats »**. *(Cette option n'apparaît que si la fonctionnalité **Dimona** est active sur le compte.)*

---

## 7. Les réglages des documents

Dans **Réglages → Documents**, vous pouvez notamment :
- **« Regrouper les signatures des documents et des contrats »** — le collaborateur ne signe **qu'une seule fois** pour l'ensemble de ses documents et contrats.
- **« Approuver automatiquement les documents et contrats »** — les nouveaux documents/contrats sont approuvés et envoyés automatiquement.
- **(Shyfter Mobile / Shyfter POS)** — **« Autoriser la signature des contrats »** sur chaque application.

*(Le réglage « Activer les contrats automatiques » concerne les contrats — voir le Guide des contrats.)*

---

## 8. Gérer un document existant

Depuis la liste, chaque document propose : **Modifier**, **Envoyer**, **Renvoyer**, **Dupliquer**, **Télécharger**, **Supprimer**. Les colonnes indiquent le **titre**, les **destinataires**, la date d'**envoi**, si une **signature est requise**, la **date d'expiration** et la date de **création**.

> ⚠️ **Document verrouillé après envoi.** Une fois envoyé, un document n'est plus modifiable.
> ⚠️ Une signature **utilisée dans des modèles** ne peut pas être supprimée tant qu'elle y est rattachée.

---

## En résumé

1. **Documents → Documents** → créez le document.
2. Choisissez les **destinataires**, le **contenu** (éditeur / fichier / zones), et l'éventuelle **signature**.
3. Utilisez les **variables** pour pré-remplir, et les **modèles** pour gagner du temps.
4. **Envoyez**, puis faites **signer** (pensez au réglage de signature mobile).
