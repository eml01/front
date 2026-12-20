# Guide Shyfter — Les contrats

Ce guide explique, pas à pas, comment gérer les **contrats** de vos collaborateurs dans Shyfter : créer un contrat, utiliser des modèles, placer les champs et la signature sur le document, et activer les automatisations (contrats automatiques, renouvellements, Dimona).

> Où trouver les contrats ? Dans le menu **Documents → Contrats**.
> Vous y trouverez trois onglets : **Contrats** (la liste), **Modèles de contrat**, et **Signatures**.

---

## 1. Créer un contrat

Depuis **Documents → Contrats**, cliquez sur **« Créer un contrat »**.

Le formulaire se remplit en deux parties.

### À gauche — Le destinataire et la période
1. **« À qui s'adresse ce contrat ? »** — choisissez le collaborateur concerné.
2. **« Modèle de contrat »** *(facultatif)* — sélectionnez un modèle pour pré-remplir le contrat (voir §3).
3. **Date de début** et **« Fin de la période »** *(la fin est facultative — laissez vide pour un contrat à durée indéterminée).*
4. **« Signataire du contrat »** — la personne (côté entreprise) dont la signature apparaîtra sur le document.

> 💡 **Application automatique des valeurs du collaborateur.** Si le collaborateur sélectionné possède un modèle et des valeurs par défaut, Shyfter vous propose de les appliquer en **une seule fenêtre** récapitulative (« avant → après »). Cliquez sur **Confirmer** pour tout appliquer, ou **Ignorer** pour ne rien changer.

> ⚠️ **Chevauchement de contrats.** Si la période saisie chevauche un contrat déjà existant pour ce collaborateur, Shyfter affiche un avertissement avant de poursuivre.

### À droite — Le contenu du contrat
- **Salaire et temps de travail** : montant du salaire, **« Période de salaire »** (Heure / Jour / Semaine / Mois) et **« Heures par semaine »**.
- **Détails complémentaires** : **« Jours prestés par semaine »**, **« Jours de congé par an »**, **« Heure max. par jour »**.
- **Plan de temps de travail** : Temps plein, Temps partiel, ou Sans horaire contractuel.

Enfin, cliquez sur **« Sauvegarder »**. Un message confirme : *« Votre contrat a été créé avec succès. »*

---

## 2. Le contenu du contrat : trois façons de procéder

Quand vous créez un contrat (ou un modèle), vous choisissez **comment** le document est construit :

| Type | Pour quoi faire | Comment |
|---|---|---|
| **Éditeur de texte** | Rédiger le contrat directement dans Shyfter | Tapez votre texte et insérez des **variables** (voir ci-dessous) via le menu **Variables**. |
| **Fichier importé** | Réutiliser votre propre document Word | Cliquez sur **« Télécharger le modèle de contrat »** → **« Parcourir »** et choisissez un fichier `.docx`. |
| **Zones (placement visuel)** | Importer un document et **placer visuellement** les champs et la signature dessus | Voir l'**éditeur de zones** au §4. |

### Les variables
Les **variables** sont des champs qui se remplissent tout seuls au moment de générer le document (nom du collaborateur, salaire, dates, coordonnées de l'entreprise, etc.). Insérez-les via le bouton **Variables**. Exemples : nom et prénom du collaborateur, email, fonction, adresse, nom de la société, date du document…

---

## 3. Les modèles de contrat

Un **modèle** vous évite de tout recommencer à chaque contrat : vous le créez une fois, puis vous le réutilisez.

1. Allez dans **Documents → Contrats → Modèles de contrat**.
2. Cliquez sur **« Créer un modèle de contrat »**.
3. Donnez-lui un **nom**, choisissez le **signataire**, et construisez son contenu (éditeur, fichier importé, ou zones — voir §2).
4. Pré-remplissez les valeurs habituelles (heures/semaine, salaire, etc.) : elles seront reprises automatiquement à chaque utilisation.

Sur chaque modèle, vous pouvez **Modifier**, **Télécharger** ou **Supprimer**.

---

## 4. L'éditeur de zones (documents avec champs placés)

L'éditeur de zones permet de **poser des champs directement sur un document importé** (PDF / Word converti) : nom, date, signature, etc. — un peu comme DocuSign.

### Y accéder
- Sur un modèle (ou un contrat) de type **« zones »**, ouvrez l'**éditeur de zones**.
- Si votre modèle est un **fichier importé** classique, vous pouvez le **convertir** : un message *« Passer à l'éditeur de zones »* vous propose **« Activer l'éditeur de zones »**. Le fichier d'origine est conservé.

### Poser un champ
À gauche, la palette **« Champs »** liste les champs disponibles. **Cliquez** sur un champ ou **glissez-le** sur la page :
- **Signature**
- **Nom - Prénom**, **Date**, **Email**, **Fonction**, **Date de naissance**
- **Adresse + Numéro**, **Ville + CP**, **Pays**
- **Champ personnalisé** (texte libre que vous choisissez)
- **Texte libre** (champ que **le signataire** remplira lui-même)

Au centre, chaque page du document s'affiche. Déplacez et redimensionnez les zones à la souris. Utilisez les boutons de **zoom** (− / + ) si besoin.

### Configurer un champ
Sélectionnez une zone : ses **propriétés** apparaissent à droite.
- **Variable liée** : à quelle donnée le champ est rattaché. *Une zone liée à une variable est **pré-remplie automatiquement** lors de la génération du document.*
- **À compléter par** *(si aucune variable n'est liée)* :
  - **Signataire** — le collaborateur complète au moment de signer ;
  - **Administrateur** — un responsable complète avant l'envoi.
- **Valeur par défaut**, **Alignement**, **Taille de police**.
- **Obligatoire** — pour les champs que le signataire doit impérativement remplir (la signature l'est automatiquement).
- Pour une signature : **« Afficher le nom en dessous »**.

Cliquez sur **« Sauvegarder »** : *« Les zones ont été enregistrées avec succès. »*

---

## 5. Les contrats automatiques

Shyfter peut **créer les contrats tout seul** lorsque vous publiez vos plannings.

**Comment l'activer :**
1. **Réglages → Documents** : activez **« Activer les contrats automatiques »**.
2. Dans la fiche de chaque collaborateur, indiquez son **modèle de contrat automatique**.

> ⚠️ Sans modèle de contrat défini dans la fiche du collaborateur, l'automatisation ne se déclenchera pas pour lui. Le contrat est généré à partir de ce modèle (type, contenu, champs).

---

## 6. Le renouvellement automatique

Sur un contrat, cochez **« Renouvellement automatique »** pour que Shyfter recrée le contrat à échéance.

Deux réglages apparaissent :

**« Récurrence »** — à quelle fréquence le contrat est recréé :
Même nombre de jours · Tous les jours · Toutes les semaines · Toutes les deux semaines · Tous les mois · Tous les deux mois · Tous les trimestres · Tous les six mois · Tous les ans.

**« Période »** *(pour les récurrences hebdo / mensuelle / trimestrielle / annuelle)* — sur quelles dates portent les nouveaux contrats :
- **Aux mêmes dates** — mêmes dates exactes que le contrat actuel.
- **Pour toute la semaine** — du lundi au dimanche.
- **Pour tout le mois** — du premier au dernier jour du mois.
- **Pour tout le trimestre** — du premier au dernier jour du trimestre.
- **Pour toute l'année** — du 1er janvier au 31 décembre.

> 💡 Un contrat **déjà envoyé** ne modifie plus son renouvellement : réglez-le avant l'envoi.

---

## 7. La Dimona automatique sur les contrats

*(Disponible si la fonctionnalité **Dimona** est active sur votre compte.)*

### Au cas par cas, sur le contrat
Cochez **« Créer une Dimona »**, puis renseignez le **type de travailleur**. Selon le type (étudiant, etc.), des champs complémentaires apparaissent : **« Nombre d'heures »** et éventuellement **« Lieu de travail »**.

### Les automatisations (Réglages → Documents)
- **« Activer l'automatisation des déclarations Dimona »** — les Dimona sont créées automatiquement lorsque vous **validez** vos shifts. *(Le type de Dimona doit être renseigné dans la fiche du collaborateur.)*
- **« Faire une déclaration Dimona dès la création d'un contrat et non à la signature »** — avec cette option, la Dimona part **à la création** du contrat plutôt qu'à sa signature.

---

## 8. La signature

### Côté entreprise
Le **signataire** choisi à la création du contrat appose sa signature sur le document. Gérez vos signatures dans **Documents → Signatures** (vous pouvez **dessiner** une signature ou **importer** un fichier, et en définir une **par défaut**).

### Côté collaborateur
Le collaborateur signe son contrat depuis l'application **Shyfter Mobile** (ou Shyfter POS), ou via l'interface web.

> ⚠️ **Pour autoriser la signature sur mobile :** allez dans **Réglages → Documents → Shyfter Mobile** et activez **« Autoriser la signature des contrats »**. *(Cette option n'apparaît que si la fonctionnalité **Dimona** est active sur le compte.)*

---

## 9. Gérer un contrat existant

Depuis la liste des contrats, chaque ligne propose : **Modifier**, **Envoyer le contrat**, **Renvoyer le contrat**, **Dupliquer le contrat**, **Télécharger le contrat**, **Supprimer le contrat**.

Vous pouvez filtrer la liste : contrats **actifs**, **inactifs**, **signés**, **non signés**, ou **tous**.

> ⚠️ **Contrat verrouillé après envoi.** Une fois le contrat envoyé, il devient en lecture seule (vous ne pouvez plus modifier la plupart des champs). **Renvoyer** un contrat supprime la signature précédente.

---

## En résumé

1. **Documents → Contrats → « Créer un contrat »**.
2. Choisissez le collaborateur, la période, le signataire, le contenu (éditeur / fichier / zones).
3. Réutilisez vos **modèles** pour gagner du temps.
4. Activez les **contrats automatiques**, le **renouvellement automatique** et la **Dimona** selon vos besoins.
5. Faites **signer** côté entreprise et côté collaborateur (pensez au réglage de signature mobile).
