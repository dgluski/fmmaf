# Génération automatique des classements d'officiels

## 📌 Présentation du projet

Ce projet est un script **Google Apps Script** permettant d'automatiser la génération de classements d'officiels pour différents événements.

À partir des informations présentes dans plusieurs Google Sheets, le script récupère les officiels inscrits à un événement, enrichit leurs données (niveau, zone, évaluations, historique des sélections et certifications), puis calcule un classement pour chaque poste.

Les classements sont ensuite générés automatiquement dans un nouveau Google Sheets, à partir d'un modèle prédéfini.

## 🎯 Objectifs

- Automatiser la sélection et le classement des officiels.
- Prendre en compte les compétences et les évaluations individuelles.
- Équilibrer la répartition des sélections entre les officiels.
- Favoriser les officiels en fonction de leur proximité géographique avec l'événement.
- Intégrer les certifications nécessaires selon le type de rotation.
- Générer automatiquement un fichier de classement exploitable.

## ⚙️ Fonctionnement général

Le script suit plusieurs étapes :

1. **Lecture de l'événement**
   - Récupération du nom de l'événement.
   - Récupération de sa zone géographique.
   - Récupération de sa date.
   - Lecture des paramètres de classement.

2. **Récupération des officiels**
   - Lecture de la liste des officiels inscrits.
   - Exclusion des personnes identifiées comme `delegue_officiel`.
   - Récupération de leur zone et de leur niveau.

3. **Enrichissement des données**
   - Consultation de la base des officiels.
   - Récupération des évaluations par poste.
   - Récupération du nombre de sélections.
   - Récupération de l'historique des dates de sélection.
   - Récupération des certifications.

4. **Calcul des classements**
   - Filtrage des officiels selon leur niveau.
   - Prise en compte des notes lorsque la rotation est en mode `coeff_3+`.
   - Calcul d'un score pondéré.
   - Classement des candidats par ordre décroissant de score.

5. **Génération du fichier de sortie**
   - Copie du modèle Google Sheets.
   - Création ou mise à jour des onglets correspondant aux différents postes.
   - Création des tableaux et des listes déroulantes.
   - Application d'une mise en forme conditionnelle.
   - Remplissage de l'onglet `recap`.
   - Affichage d'un lien permettant d'ouvrir le fichier généré.

## 📊 Critères de classement

Le classement repose sur quatre critères principaux.

| Critère | Description |
|---|---|
| Localisation | Favorise les officiels appartenant à la même zone que l'événement. |
| Évaluation | Prend en compte la note moyenne de l'officiel pour le poste concerné. |
| Rotation | Favorise les officiels ayant été moins sélectionnés et ceux dont la dernière sélection est la plus éloignée. |
| Certification | Valorise les officiels possédant la certification correspondant au poste. |

### Calcul du score

Chaque critère possède un poids défini par les paramètres de l'événement.

Les poids possibles sont :

- `haut` : 3 points de pondération.
- `moyen` : 1 point de pondération.
- `null` : critère non pris en compte.
- `coeff_3+` : mode spécifique de rotation.

Le score final est normalisé sur 100 :

**Score = (Somme des scores pondérés / Somme des poids actifs) × 100**

Le score prend en compte :
- La correspondance géographique.
- La note moyenne sur 5.
- Le nombre de sélections.
- Nombre de jours entre la derniere (ou prochaine) activité et l'evenement sur lequel postule l'officiel (periode sans activité)
- La certification.

### Calcul de la rotation

La rotation combine deux indicateurs :

- Le nombre de sélections : moins un officiel a été sélectionné, meilleur est son score.
- L'écart en jours entre la dernière (ou prochaine) activité et l'évènement sur lequel postule l'officiel (période sans activité)

La pondération actuelle est de 50 % pour chacun de ces deux indicateurs.

La valeur peut être modifiée avec :

`POIDS_ECART_DANS_ROTATION`

## 👥 Postes et niveaux autorisés

Les classements sont générés séparément pour chaque poste.

| Poste | Niveaux autorisés |
|---|---|
| Arbitre | N3 |
| Juge | N3, N2 |
| Inspecteur | N1, N2 |
| Scorekeeper | N1, N2 |
| Timekeeper | N1, N2 |
| Pit | N1, N2 |

## 📁 Sources de données

Le script utilise plusieurs Google Sheets :

| Source | Onglet | Informations récupérées |
|---|---|---|
| Base des officiels | `Feuille1` | Nom, zone, niveau, certification |
| Évaluations | `avg_evaluation` | Notes moyennes par poste |
| Historique des sélections | `avg_combats` | Nombre de sélections et dates |
| Modèle de classement | Plusieurs onglets | Structure du fichier généré |

Les identifiants des classeurs sont configurés directement dans le script.

## 🚀 Installation et configuration

### 1. Prérequis

- Un compte Google.
- Un Google Sheets contenant le calendrier des événements.
- L'accès aux différentes bases de données.
- Un modèle Google Sheets de classement.
- Un dossier Google Drive destiné à recevoir les fichiers générés.

### 2. Installation du script

1. Ouvrir le Google Sheets contenant le calendrier.
2. Aller dans **Extensions → Apps Script**.
3. Copier le contenu du script dans l'éditeur.
4. Enregistrer le projet.

### 3. Configuration

Les paramètres principaux sont regroupés au début du script :

- `SS_OFFICIELS_ID` : identifiant de la base des officiels.
- `SS_EVAL_ID` : identifiant de la base des évaluations.
- `SS_COMBATS_ID` : identifiant de l'historique des sélections.
- `TEMPLATE_ID` : identifiant du modèle de classement.
- `DOSSIER_SORTIE_ID` : identifiant du dossier de destination.

Il est également possible de modifier :
- Les lignes et colonnes utilisées dans le calendrier.
- Les niveaux autorisés par poste.
- Le nombre de lignes traitées.
- Les paramètres de pondération du classement.

**Attention :** les identifiants doivent correspondre à des fichiers auxquels le compte exécutant le script a accès.

### 4. Activation des services Google

Le script utilise les services suivants :

- Google Apps Script Spreadsheet Service (`SpreadsheetApp`).
- Google Drive Service (`DriveApp`).
- Google Sheets API avancée (`Sheets`).

Le service Google Sheets API avancé doit être activé dans le projet Apps Script.

## ▶️ Utilisation

Trois fonctions permettent de lancer la génération des classements :

| Fonction | Colonne de départ |
|---|---|
| `novembre_event_1_new()` | 3 |
| `novembre_event_2_new()` | 8 |
| `novembre_event_3_new()` | 13 |

Chaque fonction lance le traitement de l'événement correspondant dans le calendrier.

Une fenêtre indique que le traitement est en cours, puis une seconde fenêtre propose un lien vers le fichier généré.

## 📄 Structure du fichier généré

Le fichier de sortie contient un onglet par poste :

- `arbitre`
- `juge`
- `inspecteur`
- `scorekeeper`
- `timekeeper`
- `pit`
- `recap`

Chaque classement contient les colonnes suivantes :

| Colonne | Contenu |
|---|---|
| select | Sélection de l'officiel (oui/non) |
| officiel | Nom de l'officiel |
| score | Score final sur 100 |
| zone | Zone géographique |
| evaluation | Note moyenne |
| rotation (sél. \| écart) | Nombre de sélections et écart en jours |
| certification | Présence de la certification requise |

Une mise en forme conditionnelle permet de visualiser les scores :
- Rouge : score faible.
- Jaune : score intermédiaire.
- Vert : score élevé.

## ⚠️ Points d'attention

- Les noms des officiels doivent être cohérents entre les différentes bases de données.
- Les noms des onglets doivent correspondre à ceux définis dans le script.
- La date de l'événement doit être renseignée dans le calendrier.
- En l'absence de date d'événement ou d'historique exploitable, un écart par défaut de 183 jours est utilisé.
- Le script traite actuellement 60 lignes d'officiels (lignes 10 à 69).
- Le mode `coeff_3+` impose la présence d'une note pour le poste concerné.
- Les paramètres et identifiants des fichiers sont actuellement configurés directement dans le code.

## 🛠️ Technologies utilisées

- JavaScript
- Google Apps Script
- Google Sheets
- Google Drive
- Google Sheets API

## 📌 État du projet

Projet d'automatisation de la génération des classements d'officiels à partir de données centralisées dans Google Sheets.

