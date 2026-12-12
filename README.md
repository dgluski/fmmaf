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
- L'écart en jours depuis la sélection la plus proche de la date de l'événement.
- La certification.

### Calcul de la rotation

La rotation combine deux indicateurs :

- Le nombre de sélections : moins un officiel
