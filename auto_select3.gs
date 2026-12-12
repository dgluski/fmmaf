function novembre_event_1_new() { traiterColonnes_new(3); }
function novembre_event_2_new() { traiterColonnes_new(8); }
function novembre_event_3_new() { traiterColonnes_new(13); }

// Nombre de lignes traitées (lignes 10 à 69)
var NB_LIGNES = 60;

// ===================== CONFIGURATION =====================
const SS_OFFICIELS_ID = "xxxx";
const SHEET_OFFICIELS = "Feuille1";

const SS_EVAL_ID      = "xxxx";
const SHEET_EVAL      = "avg_evaluation";

const SS_COMBATS_ID   = "xxxx";
const SHEET_COMBATS   = "avg_combats";

const TEMPLATE_ID = "xxxxx";

const DOSSIER_SORTIE_ID = "xxxxx";

// Réglage de certification en dur (n'est plus lu dans la feuille).
// Exception : si la rotation est en "coeff_3+", la certification passe à "haut".
const REGLAGE_CERTIF = null;   // "haut" | "moyen" | null

// Index (base 0) des colonnes de Feuille1
const OFF_NAME_COL   = 0;
const OFF_ZONE_COL   = 1;
const OFF_NIVEAU_COL = 2;
const OFF_CERTIF_COL = 5;

const ROLES_NOTES = ["do", "arbitre", "juge", "timekeeper", "scorekeeper", "inspecteur", "pit"];

// Numéro de ligne tel qu'affiché dans Google Sheets (base 1)  ⚠️ À ADAPTER
// (ex : 5 = la ligne "5" visible dans la feuille calendrier, dans la colonne `col` de l'évènement)
// Ligne "Date" du calendrier (base 1)
const LIGNE_DATE_EVENT = 5;

// Écart (en jours) attribué si l'officiel n'a aucune date (≈ 6 mois) ; sert aussi de plafond
const ECART_DEFAUT_JOURS = 183;

// Part de l'écart dans le score de rotation (0 = seulement nb de sélections, 1 = seulement l'écart)
const POIDS_ECART_DANS_ROTATION = 0.5;

// Niveaux autorisés par poste (un classement sera créé pour chacun)
const NIVEAUX_PAR_ROLE = {
  "arbitre":     ["N3"],
  "juge":        ["N3", "N2"],
  "inspecteur":  ["N1", "N2"],
  "scorekeeper": ["N1", "N2"],
  "timekeeper":  ["N1", "N2"],
  "pit":  ["N1", "N2"]
};

// ===================== OUTILS =====================
function norm_txt(v) {
  return (v === null || v === undefined) ? "" : v.toString().trim();
}

function to_number(v) {
  if (v === "" || v === null || v === undefined) return null;
  var n = Number(String(v).replace(",", ".").trim());
  return isNaN(n) ? null : n;
}

// Convertit une valeur (Date Sheets, "2026-11-24" ou "24/11/2026") en objet Date
function parse_date(value) {
  if (value instanceof Date) return isNaN(value.getTime()) ? null : value;
  var m = String(value).match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
  if (!m) return null;
  var year = Number(m[3]);
  if (year < 100) year += 2000;
  return new Date(year, Number(m[2]) - 1, Number(m[1]));
}

// Convertit "date1|date2|date3" en tableau de Date
function parse_liste_dates(v) {
  if (v instanceof Date) return [v];
  var s = norm_txt(v);
  if (s === "") return [];
  return s.split("|").map(parse_date).filter(function(d) { return d !== null; });
}

// Écart absolu (en jours) entre la date de l'évènement et la sélection la plus proche
function ecart_jours(dates, dateEvenement) {
  if (!dateEvenement || !dates || dates.length === 0) return ECART_DEFAUT_JOURS;
  var min = ECART_DEFAUT_JOURS;
  dates.forEach(function(d) {
    console.log("date event", dateEvenement.getTime())
    console.log("date etudie", d.getTime())
    
    var ecart = Math.abs(Math.round((d.getTime() - dateEvenement.getTime()) / 86400000));
    if (ecart < min) min = ecart;
  });
  console.log("choix :", min)
  return min;
}

function lire_tableau_new(spreadsheetId, sheetName) {
  var sheet = SpreadsheetApp.openById(spreadsheetId).getSheetByName(sheetName);
  if (!sheet) throw new Error("Onglet '" + sheetName + "' introuvable dans le classeur " + spreadsheetId);
  var data = sheet.getDataRange().getValues();
  if (data.length < 2) return [];
  var headers = data[0].map(function(h) { return norm_txt(h); });
  var rows = [];
  for (var i = 1; i < data.length; i++) {
    var obj = {};
    for (var j = 0; j < headers.length; j++) obj[headers[j]] = data[i][j];
    rows.push(obj);
  }
  return rows;
}

// ===================== FONCTION PRINCIPALE =====================
function traiterColonnes_new(col) {

  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();

  // ⚠️ À ADAPTER : cellule contenant le nom de l'évènement
  var nomEvenement = norm_txt(sheet.getRange(4, col).getValue()) || ("Evenement_col_" + col);

  afficherBoiteEnCours(nomEvenement);

  try {
    var zoneEvenement = norm_txt(sheet.getRange(6, col + 2).getValue());
    var dateEvenement = parse_date(sheet.getRange(LIGNE_DATE_EVENT, col + 1).getValue());
    if (!dateEvenement) console.log("⚠️ Date de l'évènement introuvable, écart = " + ECART_DEFAUT_JOURS + " pour tous.");

    // 4 réglages : localisation, évaluation, rotation, certif_mg
    // (le 4e est lu mais ignoré : la certification est gérée dans calculer_ranking)
    var reglages = sheet.getRange(9, col, 1, 4).getValues()[0];

    // 1. Officiels de la colonne + enrichissement
    var officiels = recupererOfficiels_new(sheet, col);
    officiels = enrichirOfficiels_new(officiels);

    // 2. Un classement par poste
    var rankings = {};
    for (var role in NIVEAUX_PAR_ROLE) {
      rankings[role] = calculer_ranking(officiels, zoneEvenement, NIVEAUX_PAR_ROLE[role], role, reglages, dateEvenement);
    }

    // 3. Fichier de sortie + fenêtre avec bouton
    var fichier = creer_fichier_classements(nomEvenement, rankings, sheet.getName(), col);
    afficherBoiteDialogueLien(fichier.url, nomEvenement);

  } catch (err) {
    // Remplace la fenêtre "en cours" pour qu'elle ne tourne pas indéfiniment
    SpreadsheetApp.getUi().alert("Erreur pendant la génération", err.message, SpreadsheetApp.getUi().ButtonSet.OK);
    throw err;
  }
}

// ===================== LECTURE DES OFFICIELS =====================
function recupererOfficiels_new(sheet, col) {
  var officiels = {};

  var noms       = sheet.getRange(10, col,     NB_LIGNES, 1).getValues();
  var zones      = sheet.getRange(10, col + 1, NB_LIGNES, 1).getValues();
  var niveaux    = sheet.getRange(10, col + 2, NB_LIGNES, 1).getValues();
  var exclusions = sheet.getRange(10, col + 3, NB_LIGNES, 1).getValues();

  for (var i = 0; i < NB_LIGNES; i++) {
    var nom  = norm_txt(noms[i][0]);
    var excl = norm_txt(exclusions[i][0]);

    if (nom !== "" && excl !== "delegue_officiel") {
      officiels[nom] = {
        "zone":   norm_txt(zones[i][0]),
        "niveau": norm_txt(niveaux[i][0]).split("-")[0].trim()
      };
    }
  }
  return officiels;
}

// ===================== ENRICHISSEMENT =====================
function enrichirOfficiels_new(officiels) {

  // 1. Feuille1 : zone, niveau, certification
  var dataOff = SpreadsheetApp.openById(SS_OFFICIELS_ID).getSheetByName(SHEET_OFFICIELS).getDataRange().getValues();
  var mapOff = {};
  for (var i = 1; i < dataOff.length; i++) {
    var nomOff = norm_txt(dataOff[i][OFF_NAME_COL]);
    if (nomOff !== "") {
      mapOff[nomOff] = {
        "zone":   norm_txt(dataOff[i][OFF_ZONE_COL]),
        "niveau": norm_txt(dataOff[i][OFF_NIVEAU_COL]).split("-")[0].trim(),
        "certif": dataOff[i][OFF_CERTIF_COL]
      };
      console.log("CERTIF ", dataOff[i][OFF_CERTIF_COL])
    }
  }

  // 2. avg_evaluation : notes par poste
  var rowsEval = lire_tableau_new(SS_EVAL_ID, SHEET_EVAL);
  var mapEval = {};
  for (var e = 0; e < rowsEval.length; e++) {
    var nomEval = norm_txt(rowsEval[e]["officiel"]);
    if (nomEval === "") continue;
    var notes = {};
    for (var r = 0; r < ROLES_NOTES.length; r++) {
      var n = to_number(rowsEval[e][ROLES_NOTES[r]]);
      notes[ROLES_NOTES[r]] = (n === null) ? "" : n;
    }
    mapEval[nomEval] = notes;
  }

  // 3. avg_combats : sélections + dates des sélections récentes
  var rowsCombats = lire_tableau_new(SS_COMBATS_ID, SHEET_COMBATS);
  var mapCombats = {};
  for (var c = 0; c < rowsCombats.length; c++) {
    var nomC = norm_txt(rowsCombats[c]["officiel"]);
    if (nomC === "") continue;
    mapCombats[nomC] = {
      "select":  to_number(rowsCombats[c]["nbr_selection"]) || 0,
      "coeff_3": to_number(rowsCombats[c]["nbr_selection_coeff_3"]) || 0,
      "coeff_5": to_number(rowsCombats[c]["nbr_selection_coeff_5"]) || 0,
      "dates":   parse_liste_dates(rowsCombats[c]["dates_calendrier_6_mois"])
    };
  }

  // 4. Fusion
  var notesVides = {};
  for (var k = 0; k < ROLES_NOTES.length; k++) notesVides[ROLES_NOTES[k]] = "";

  for (var nom in officiels) {
    var o = officiels[nom];

    if (mapOff.hasOwnProperty(nom)) {
      o.zone   = mapOff[nom].zone;
      o.niveau = mapOff[nom].niveau;
      o.certif = mapOff[nom].certif;
    } else {
      o.certif = false;
    }

    o.notes = mapEval.hasOwnProperty(nom) ? mapEval[nom] : Object.assign({}, notesVides);

    if (mapCombats.hasOwnProperty(nom)) {
      o.select         = mapCombats[nom].select;
      o.select_coeff3p = mapCombats[nom].coeff_3 + mapCombats[nom].coeff_5;
      o.dates          = mapCombats[nom].dates;
    } else {
      o.select = 0;
      o.select_coeff3p = 0;
      o.dates = [];
    }
  }
  return officiels;
}

// ===================== CLASSEMENT D'UN POSTE =====================
function calculer_ranking(officiels, zoneEvenement, niveaux, role, reglages, dateEvenement) {

  var isRotationCoeff = (norm_txt(reglages[2]).toLowerCase() === "coeff_3+");

  function poids(valeur, type) {
    var v = norm_txt(valeur).toLowerCase();
    if (v === "") v = "null";
    var table = {
      localisation: { "haut": 3, "moyen": 1, "null": 0 },
      evaluation:   { "haut": 3, "moyen": 1, "null": 0 },
      rotation:     { "haut": 3, "moyen": 1, "coeff_3+": 3, "null": 0 },
      certif:       { "haut": 3, "moyen": 1, "null": 0 }
    };
    return table[type][v] !== undefined ? table[type][v] : 0;
  }

  var pLoc   = poids(reglages[0], "localisation");
  var pEval  = poids(reglages[1], "evaluation");
  var pRot   = poids(reglages[2], "rotation");
  // Certification : en dur (REGLAGE_CERTIF), sauf si rotation = coeff_3+ => "haut"
  var pCert  = isRotationCoeff ? poids("haut", "certif") : poids(REGLAGE_CERTIF, "certif");

  // FILTRAGE PAR NIVEAU : TOUS 
  // FILTRAGE PAR NOTE : SI COEFF3+
  // FILTRAGE PAR CERTIFICATION MG : SI COEFF3+
  var candidats = [];
  for (var nom in officiels) {

    // FILTRAGE PAR NIVEAU
    // si le niveau de l'officiel (unique) n'est pas dans la liste des niveaux permits,
    //  on passe a lautre iteration (on ne rajoute donc pas le nom)
    var o = officiels[nom];
    if (niveaux.indexOf(o.niveau) === -1) continue;

    // FILTRAGE PAR NOTE SI COEFF3+
    // si il n a pas de note sur le role,  on continue 
    var note = null;
    if (o.notes && o.notes[role] !== "" && o.notes[role] !== undefined) {
      var n = Number(o.notes[role]);
      note = isNaN(n) ? null : n;
    }
    if (isRotationCoeff && note === null) continue;

    // FILTRAGE PAR CERTIFICATION SI COEFF3+
    // si il n a pas la certitifcation requise,  on continue
    const certif_requiered_matrix = {
        "arbitre": "certif_mg_pro_arbitre",
        "juge": "certif_mg_pro_juge",
        "inspecteur": "certif_mg",
        "scorekeeper": "certif_mg",
        "timekeeper": "certif_mg",
        "pit": "certif_mg"
    };

    var certif = null
    const certif_requiered = certif_requiered_matrix[role];
    console.log('TYPE of certif:', o.certif);
    if (!certif_requiered || !o.certif || !String(o.certif).includes(certif_requiered)) {
      certif = null;
    } else {
      certif = o.certif;
    }
    console.log("officiel studi", nom)
    candidats.push({
      nom: nom,
      zone: norm_txt(o.zone),
      note: note,
      selections: isRotationCoeff ? (Number(o.select_coeff3p) || 0) : (Number(o.select) || 0),
      ecart: ecart_jours(o.dates, dateEvenement),
      certif: certif
    });
  }

  if (candidats.length === 0) return [];

  // Bornes de rotation (nombre de sélections)
  var rots = candidats.map(function(c) { return c.selections; });
  var minRot = Math.min.apply(null, rots);
  var maxRot = Math.max.apply(null, rots);

  // Bornes de l'écart (jours)
  var ecarts = candidats.map(function(c) { return c.ecart; });
  var minEcart = Math.min.apply(null, ecarts);
  var maxEcart = Math.max.apply(null, ecarts);

  // Scores
  var zoneClean = norm_txt(zoneEvenement);
  candidats.forEach(function(c) {
    var sLoc = (c.zone === zoneClean) ? 1 : 0;

    var pEvalActif = pEval;
    var sEval = 0;
    if (c.note !== null) sEval = Math.max(0, Math.min(5, c.note)) / 5;
    else pEvalActif = 0;

    // Rotation = mix du nombre de sélections (moins = mieux) et de l'écart en jours (plus = mieux)
    var sSel   = (maxRot === minRot) ? 1 : (maxRot - c.selections) / (maxRot - minRot);
    var sEcart = (maxEcart === minEcart) ? 1 : (c.ecart - minEcart) / (maxEcart - minEcart);
    var sRot   = (1 - POIDS_ECART_DANS_ROTATION) * sSel + POIDS_ECART_DANS_ROTATION * sEcart;

    var sCert = c.certif ? 1 : 0;

    var pTotal = pLoc + pEvalActif + pRot + pCert;
    c.score = (pTotal === 0) ? 0 :
      100 * (pLoc * sLoc + pEvalActif * sEval + pRot * sRot + pCert * sCert) / pTotal;
  });

  // Tri décroissant
  candidats.sort(function(a, b) {
    if (b.score !== a.score) return b.score - a.score;
    var na = a.note === null ? 0 : a.note;
    var nb = b.note === null ? 0 : b.note;
    if (nb !== na) return nb - na;
    if (a.selections !== b.selections) return a.selections - b.selections;
    if (a.ecart !== b.ecart) return a.ecart - b.ecart;
    return a.nom.localeCompare(b.nom);
  });

  return candidats;
}

function creer_fichier_classements(nomEvenement, rankings, nomOngletSource, col) {
  var ts = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyMMdd_HH_mm");

  // 1. Duplication du template directement dans le dossier de sortie
  var copie = DriveApp.getFileById(TEMPLATE_ID)
    .makeCopy(nomEvenement + "_" + ts, DriveApp.getFolderById(DOSSIER_SORTIE_ID));
  var ss = SpreadsheetApp.openById(copie.getId());

  // 2. Suppression des tableaux déjà présents dans le template
  //    (sinon conflit de noms / de plages avec les nouveaux tableaux)
  var meta = Sheets.Spreadsheets.get(ss.getId(), { fields: "sheets(properties(sheetId,title),tables(tableId))" });
  var requetesSuppression = [];
  meta.sheets.forEach(function(s) {
    if (s.properties.title === "recap") return;   // on garde les tableaux du recap
    if (s.tables) {
      s.tables.forEach(function(t) {
        requetesSuppression.push({ deleteTable: { tableId: t.tableId } });
      });
    }
  });
  if (requetesSuppression.length > 0) {
    Sheets.Spreadsheets.batchUpdate({ requests: requetesSuppression }, ss.getId());
  }

  // 3. Remplissage des onglets existants
  var headers = ["select", "officiel", "score", "zone", "evaluation", "rotation (sél. | écart)", "certification"];
  var requetesTableaux = [];

  for (var role in rankings) {
    var liste = rankings[role];

    var onglet = ss.getSheetByName(role);
    if (!onglet) {
      // Onglet absent du template (ex : timekeeper) : on le crée
      console.log("Onglet '" + role + "' absent du template, création.");
      onglet = ss.insertSheet(role);
    }

    // Nettoyage du contenu (le format du template est conservé)
    onglet.clearContents();
    onglet.clearConditionalFormatRules();
    onglet.getDataRange().clearDataValidations();

    var matrix = [headers];
    liste.forEach(function(o) {
      matrix.push([
        "",
        o.nom,
        Number(o.score.toFixed(2)),
        o.zone,
        (o.note === null) ? "-" : o.note,
        o.selections + " | " + o.ecart + "j",
        o.certif ? "oui" : "non"
      ]);
    });

    onglet.getRange(1, 1, matrix.length, headers.length).setValues(matrix);
    onglet.setFrozenRows(1);

    if (liste.length > 0) {
      // Dégradé de couleur selon le score (rouge -> jaune -> vert)
      var plageScore = onglet.getRange(2, 3, liste.length, 1);

      var regleDegrade = SpreadsheetApp.newConditionalFormatRule()
        .setGradientMinpoint("#f4c7c3")                                                              // score le plus bas : rouge
        .setGradientMidpointWithValue("#fff2cc", SpreadsheetApp.InterpolationType.PERCENTILE, "50")  // médiane : jaune
        .setGradientMaxpoint("#b7e1cd")                                                              // score le plus haut : vert
        .setRanges([plageScore])
        .build();

      onglet.setConditionalFormatRules([regleDegrade]);

      // Tableau (en-tête + données), colonne select en liste déroulante oui / non
      requetesTableaux.push({
        addTable: {
          table: {
            name: "classement_" + role,
            range: {
              sheetId: onglet.getSheetId(),
              startRowIndex: 0,
              endRowIndex: liste.length + 1,
              startColumnIndex: 0,
              endColumnIndex: headers.length
            },
            columnProperties: [
              {
                columnIndex: 0,
                columnName: "select",
                columnType: "DROPDOWN",
                dataValidationRule: {
                  condition: {
                    type: "ONE_OF_LIST",
                    values: [
                      { userEnteredValue: "oui" },
                      { userEnteredValue: "non" }
                    ]
                  }
                }
              }
            ]
          }
        }
      });
    }
  }

  SpreadsheetApp.flush();

  // 4. Création de tous les tableaux en un seul appel
  if (requetesTableaux.length > 0) {
    Sheets.Spreadsheets.batchUpdate({ requests: requetesTableaux }, ss.getId());
  }

  // 5. Remplissage du petit tableau de l'onglet recap
  remplir_recap(ss, nomOngletSource, nomEvenement, col);

  return { id: ss.getId(), url: ss.getUrl() };
}

// ===================== FENÊTRE =====================
function afficherBoiteDialogueLien(url, nomEvenement) {
  var ts = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyMMdd_HH_mm");
  var htmlContent =
    '<!DOCTYPE html><html><head><base target="_top"><style>' +
    'body { font-family: Arial, sans-serif; padding: 20px; text-align: center; background: #f8f9fa; color: #333; }' +
    'h2 { color: #1a73e8; font-size: 1.1em; margin: 0 0 20px 0; }' +
    '.btn { display: inline-block; background: #1a73e8; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: bold; }' +
    '.btn:hover { background: #1557b0; }' +
    '</style></head><body>' +
    '<h2>' + nomEvenement + '_'+ts+'</h2>' +
    '<a class="btn" href="' + url + '" target="_blank" onclick="setTimeout(function(){google.script.host.close();}, 300);">Ouvrir le fichier des classements</a>' +
    '</body></html>';

  SpreadsheetApp.getUi().showModalDialog(
    HtmlService.createHtmlOutput(htmlContent).setWidth(380).setHeight(160),
    'Classements générés'
  );
}

// ===================== ONGLET RECAP =====================
function remplir_recap(ss, nomOngletSource, nomEvenement, col) {
  var recap = ss.getSheetByName("recap");
  if (!recap) {
    console.log("Onglet 'recap' introuvable, rien à remplir.");
    return;
  }

  // On repère l'en-tête "Onglet" pour ne pas dépendre de la position du tableau
  var entete = recap.createTextFinder("Onglet").matchEntireCell(true).findNext();
  if (!entete) {
    console.log("En-tête 'Onglet' introuvable dans recap.");
    return;
  }

  var ligne = entete.getRow() + 1;      // première ligne de données du tableau
  var colDebut = entete.getColumn();

  recap.getRange(ligne, colDebut, 1, 3).setValues([[nomOngletSource, nomEvenement, col]]);
}

function afficherBoiteEnCours(nomEvenement) {
  var htmlContent =
    '<!DOCTYPE html><html><head><style>' +
    'body { font-family: Arial, sans-serif; text-align: center; background: #f8f9fa; color: #333; padding: 15px; }' +
    '.spinner { width: 36px; height: 36px; margin: 0 auto 15px; border: 4px solid #ddd; border-top-color: #1a73e8; border-radius: 50%; animation: tourne 1s linear infinite; }' +
    '@keyframes tourne { to { transform: rotate(360deg); } }' +
    '</style></head><body>' +
    '<div class="spinner"></div>' +
    '<p><b>' + nomEvenement + '</b></p>' +
    '<p>Génération des classements en cours, merci de patienter…</p>' +
    '</body></html>';

  SpreadsheetApp.getUi().showModalDialog(
    HtmlService.createHtmlOutput(htmlContent).setWidth(380).setHeight(180),
    'Traitement en cours'
  );
}
