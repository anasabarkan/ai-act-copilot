/* Espace de travail : systèmes d'IA évalués, journal d'activité et conversations.
   Tout est stocké dans le navigateur du visiteur (aucun compte, rien n'est envoyé au serveur). */
import { stocke, identifiant, tx, L, etat } from "./noyau.js";
import { classer, obligationsApplicables, echeanceObligation, OBLIGATION_PAR_ID, CATEGORIES, DATE_PAR_ID, REPONSES_VIDES } from "./reglement.js";

const CLES = { systemes: "aiac.systemes", activite: "aiac.activite", conversations: "aiac.conversations" };
const MAX_ACTIVITE = 120, MAX_CONVERSATIONS = 40;

const auditeurs = new Set();
export const surChangement = (f) => auditeurs.add(f);
const prevenir = () => auditeurs.forEach((f) => f());

// ---------------------------------------------------------------- Systèmes
export const systemes = () => stocke.lireJSON(CLES.systemes, []).sort((a, b) => b.maj.localeCompare(a.maj));
export const systeme = (id) => systemes().find((s) => s.id === id) || null;
const ecrireSystemes = (liste) => { stocke.ecrireJSON(CLES.systemes, liste); prevenir(); };

/** Crée ou met à jour un système ; les obligations déjà cochées et toujours applicables sont conservées. */
export function enregistrerSysteme({ id, nom, description, secteur, reponses, exemple = false, faites, date }) {
  const liste = stocke.lireJSON(CLES.systemes, []);
  const maintenant = date || new Date().toISOString();
  const existant = id && liste.find((s) => s.id === id);
  const applicables = obligationsApplicables(reponses);
  const s = existant || { id: identifiant(), cree: maintenant, faites: [] };
  const ancienNiveau = existant ? classer(existant.reponses).niveau : null;
  Object.assign(s, { nom: nom.trim(), description: (description || "").trim(), secteur, reponses, maj: maintenant, exemple: existant ? existant.exemple && exemple : exemple });
  s.faites = (faites || s.faites).filter((o) => applicables.includes(o));
  if (!existant) liste.push(s);
  ecrireSystemes(liste);
  const niveau = classer(reponses).niveau;
  journal(existant ? "reevalue" : "cree", { systeme: s.id, nom: s.nom, niveau, ancien: ancienNiveau }, maintenant);
  return s;
}

export function basculerObligation(idSysteme, idObligation) {
  const liste = stocke.lireJSON(CLES.systemes, []);
  const s = liste.find((x) => x.id === idSysteme);
  if (!s) return;
  const faite = !s.faites.includes(idObligation);
  s.faites = faite ? [...s.faites, idObligation] : s.faites.filter((o) => o !== idObligation);
  s.maj = new Date().toISOString();
  ecrireSystemes(liste);
  journal(faite ? "faite" : "rouverte", { systeme: s.id, nom: s.nom, obligation: idObligation });
  return faite;
}

export function supprimerSysteme(id) {
  const liste = stocke.lireJSON(CLES.systemes, []);
  const s = liste.find((x) => x.id === id);
  ecrireSystemes(liste.filter((x) => x.id !== id));
  if (s) journal("supprime", { nom: s.nom });
}

/** Tout ce qu'il faut pour afficher un système : classement, obligations, progression par catégorie. */
export function analyser(s) {
  const c = classer(s.reponses);
  const obligations = obligationsApplicables(s.reponses, c).map((id) => ({
    ...OBLIGATION_PAR_ID[id], faite: s.faites.includes(id), echeance: echeanceObligation(id, c),
  }));
  const faites = obligations.filter((o) => o.faite).length;
  const parCategorie = {};
  for (const cat of Object.keys(CATEGORIES)) parCategorie[cat] = { total: 0, faites: 0 };
  for (const o of obligations) { parCategorie[o.cat].total++; if (o.faite) parCategorie[o.cat].faites++; }
  return {
    ...c, obligations, total: obligations.length, faites, ouvertes: obligations.length - faites,
    taux: obligations.length ? faites / obligations.length : 0, parCategorie,
    dateApplication: DATE_PAR_ID[c.echeance].date,
    prochaine: obligations.find((o) => !o.faite) || null,
  };
}

/** Indicateurs agrégés pour le tableau de bord, calculés uniquement à partir des systèmes enregistrés. */
export function synthese() {
  const liste = systemes().map((s) => ({ s, a: analyser(s) }));
  const parNiveau = { interdit: 0, haut: 0, limite: 0, minimal: 0 };
  const parCategorie = {};
  for (const cat of Object.keys(CATEGORIES)) parCategorie[cat] = { total: 0, faites: 0 };
  let total = 0, faites = 0, gpai = 0;
  for (const { a } of liste) {
    parNiveau[a.niveau]++;
    if (a.gpai) gpai++;
    total += a.total; faites += a.faites;
    for (const [cat, v] of Object.entries(a.parCategorie)) { parCategorie[cat].total += v.total; parCategorie[cat].faites += v.faites; }
  }
  return { liste, parNiveau, parCategorie, total, faites, ouvertes: total - faites, taux: total ? faites / total : 0, gpai };
}

// ---------------------------------------------------------------- Journal d'activité
export function journal(type, donnees, date) {
  const liste = stocke.lireJSON(CLES.activite, []);
  liste.unshift({ type, ...donnees, date: date || new Date().toISOString() });
  liste.sort((a, b) => b.date.localeCompare(a.date));
  stocke.ecrireJSON(CLES.activite, liste.slice(0, MAX_ACTIVITE));
  prevenir();
}
export const activites = () => stocke.lireJSON(CLES.activite, []);

// ---------------------------------------------------------------- Conversations du Copilot
export const conversations = () => stocke.lireJSON(CLES.conversations, []).sort((a, b) => b.maj.localeCompare(a.maj));
export const conversation = (id) => conversations().find((c) => c.id === id) || null;

export function enregistrerConversation(c) {
  let liste = stocke.lireJSON(CLES.conversations, []).filter((x) => x.id !== c.id);
  c.maj = new Date().toISOString();
  liste.unshift(c);
  liste = liste.sort((a, b) => b.maj.localeCompare(a.maj)).slice(0, MAX_CONVERSATIONS);
  // Si le stockage est plein, on oublie les plus anciennes conversations
  while (!stocke.ecrireJSON(CLES.conversations, liste) && liste.length > 1) liste.pop();
  prevenir();
}
export function supprimerConversation(id) {
  stocke.ecrireJSON(CLES.conversations, stocke.lireJSON(CLES.conversations, []).filter((x) => x.id !== id));
  prevenir();
}

// ---------------------------------------------------------------- Exemples, export, réinitialisation
const EXEMPLES = () => [
  {
    nom: tx("Présélection de CV", "CV pre-screening"), secteur: "rh", jours: 9,
    description: tx("Classe les candidatures reçues et propose une liste restreinte aux recruteurs.", "Ranks incoming applications and proposes a shortlist to recruiters."),
    reponses: { ...REPONSES_VIDES(), role: "deployeur", annexe3: ["emploi"], derogation: true, profilage: true },
    faites: ["litteratie", "d_usage", "d_supervision", "d_travailleurs"],
  },
  {
    nom: tx("Score de crédit", "Credit scoring model"), secteur: "finance", jours: 7,
    description: tx("Modèle maison qui estime la solvabilité des demandeurs de prêt.", "In-house model estimating the creditworthiness of loan applicants."),
    reponses: { ...REPONSES_VIDES(), role: "les_deux", annexe3: ["services"] },
    faites: ["litteratie", "f_risques", "f_donnees", "f_doc", "f_journaux", "f_notice", "f_supervision", "d_usage", "d_supervision", "d_donnees"],
  },
  {
    nom: tx("Assistant du service client", "Customer support assistant"), secteur: "commerce", jours: 5,
    description: tx("Chatbot qui répond aux questions des clients sur le site et rédige des réponses par e-mail.", "Chatbot answering customer questions on the website and drafting email replies."),
    reponses: { ...REPONSES_VIDES(), role: "les_deux", transparence: ["interaction", "synthetique"] },
    faites: ["litteratie", "t_interaction"],
  },
  {
    nom: tx("Prévision de la demande", "Demand forecasting"), secteur: "industrie", jours: 4,
    description: tx("Prévoit les volumes de vente pour planifier la production.", "Forecasts sales volumes to plan production."),
    reponses: { ...REPONSES_VIDES(), role: "les_deux" },
    faites: ["litteratie"],
  },
  {
    nom: tx("Analyse des émotions en entretien", "Interview emotion analysis"), secteur: "rh", jours: 2,
    description: tx("Outil proposé par un éditeur : analyse les expressions des candidats en entretien vidéo.", "Vendor tool analysing candidates' facial expressions in video interviews."),
    reponses: { ...REPONSES_VIDES(), role: "deployeur", interdits: ["emotions_travail"] },
    faites: [],
  },
];

export function chargerExemples() {
  for (const e of EXEMPLES()) {
    const date = new Date(Date.now() - e.jours * 86400000).toISOString();
    enregistrerSysteme({ ...e, exemple: true, date });
  }
}
export function supprimerExemples() {
  const liste = stocke.lireJSON(CLES.systemes, []);
  const exemples = new Set(liste.filter((s) => s.exemple).map((s) => s.id));
  ecrireSystemes(liste.filter((s) => !s.exemple));
  stocke.ecrireJSON(CLES.activite, activites().filter((a) => !exemples.has(a.systeme)));
  prevenir();
}
export const aDesExemples = () => systemes().some((s) => s.exemple);

export function exporter() {
  return JSON.stringify({
    format: "ai-act-copilot/espace", version: 1, exporte: new Date().toISOString(),
    systemes: stocke.lireJSON(CLES.systemes, []), activite: activites(), conversations: stocke.lireJSON(CLES.conversations, []),
  }, null, 2);
}

export function importer(texte) {
  const d = JSON.parse(texte);
  if (d.format !== "ai-act-copilot/espace" || !Array.isArray(d.systemes)) throw new Error("format");
  const valides = d.systemes.filter((s) => s && s.id && s.nom && s.reponses && Array.isArray(s.faites));
  stocke.ecrireJSON(CLES.systemes, valides);
  stocke.ecrireJSON(CLES.activite, Array.isArray(d.activite) ? d.activite.slice(0, MAX_ACTIVITE) : []);
  stocke.ecrireJSON(CLES.conversations, Array.isArray(d.conversations) ? d.conversations.slice(0, MAX_CONVERSATIONS) : []);
  prevenir();
  return valides.length;
}

export function reinitialiser() {
  Object.values(CLES).forEach((k) => stocke.effacer(k));
  prevenir();
}

/** Texte d'une entrée du journal, dans la langue courante. */
export function texteActivite(a) {
  const n = `<a href="/systemes/${a.systeme}" data-lien>${escTexte(a.nom)}</a>`;
  const nom = escTexte(a.nom);
  const o = a.obligation && OBLIGATION_PAR_ID[a.obligation];
  const titre = escTexte(o ? L({ fr: o.fr[0], en: o.en[0] }) : "");
  switch (a.type) {
    case "cree": return tx(`${n} ajouté à l'inventaire`, `${n} added to the inventory`);
    case "reevalue": return tx(`${n} réévalué`, `${n} re-assessed`);
    case "faite": return tx(`${n} : « ${titre} » terminée`, `${n}: “${titre}” completed`);
    case "rouverte": return tx(`${n} : « ${titre} » rouverte`, `${n}: “${titre}” reopened`);
    case "supprime": return tx(`${nom} supprimé de l'inventaire`, `${nom} removed from the inventory`);
    default: return escTexte(a.type);
  }
}
const escTexte = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const langueCourante = () => etat.langue;
