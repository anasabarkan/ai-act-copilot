/* Noyau partagé : langue, stockage local, appels à l'API, navigation, petits utilitaires. */
import { icone } from "./icones.js";

export { icone };
export const DEPOT = "https://github.com/anasabarkan/ai-act-copilot";
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Stockage local : enveloppé, car il peut être indisponible (navigation privée, données bloquées)
export const stocke = {
  lire(k, d = null) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch { return d; } },
  ecrire(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } },
  lireJSON(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  ecrireJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
  effacer(k) { try { localStorage.removeItem(k); } catch { /* rien */ } },
};

export const etat = {
  langue: stocke.lire("langue", (navigator.language || "fr").startsWith("fr") ? "fr" : "en"),
  sante: null,
};

/** Texte dans la langue courante : tx("Bonjour", "Hello"), ou tx({fr, en}). */
export function tx(fr, en) {
  if (fr && typeof fr === "object") return fr[etat.langue] ?? fr.fr;
  return etat.langue === "en" ? en : fr;
}
export const L = (o) => (o && typeof o === "object" ? o[etat.langue] ?? o.fr : o ?? "");

/** Remplace {cle} par la valeur correspondante. */
export const format = (s, vars = {}) => String(s).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");

// ---------------------------------------------------------------- API
export async function api(chemin, options = {}) {
  try {
    const r = await fetch(chemin, { headers: { "Content-Type": "application/json" }, ...options });
    let donnees = null;
    try { donnees = await r.json(); } catch { /* corps vide */ }
    return { ok: r.ok, statut: r.status, donnees };
  } catch {
    return { ok: false, statut: 0, donnees: null };
  }
}

const memoire = {};
/** GET mis en cache pour la session (sommaire, évaluation…). */
export async function apiCache(chemin) {
  if (!memoire[chemin]) memoire[chemin] = api(chemin).then((r) => { if (!r.ok) delete memoire[chemin]; return r; });
  return memoire[chemin];
}

// ---------------------------------------------------------------- Navigation
const auditeurs = new Set();
export function surNavigation(f) { auditeurs.add(f); }
export function naviguer(url, { remplacer = false } = {}) {
  if (remplacer) history.replaceState({}, "", url);
  else history.pushState({}, "", url);
  auditeurs.forEach((f) => f());
}

// ---------------------------------------------------------------- Retours visuels
export function toast(message, nomIcone = "rond_ok") {
  const el = $("#toast");
  el.innerHTML = `${icone(nomIcone)}<span>${esc(message)}</span>`;
  el.hidden = false;
  clearTimeout(toast.minuterie);
  toast.minuterie = setTimeout(() => (el.hidden = true), 2400);
}

export async function copier(texte, message) {
  try { await navigator.clipboard.writeText(texte); toast(message); } catch { toast(tx("Copie impossible", "Copy failed"), "alerte"); }
}

// ---------------------------------------------------------------- Dates
export const jour = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
export const joursAvant = (date) => Math.round((jour(date) - jour(new Date())) / 86400000);

export function dateLongue(d) {
  return new Date(d).toLocaleDateString(etat.langue === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "long", year: "numeric" });
}
export function dateCourte(d) {
  return new Date(d).toLocaleDateString(etat.langue === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "short", year: "numeric" });
}
export function moisCourt(d) {
  return new Date(d).toLocaleDateString(etat.langue === "fr" ? "fr-FR" : "en-GB", { month: "short" }).replace(".", "");
}
/** « il y a 3 min », « dans 240 jours »… */
export function relatif(d) {
  const ecart = (new Date(d) - new Date()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(etat.langue, { numeric: "auto" });
  const unites = [["year", 31536000], ["month", 2592000], ["week", 604800], ["day", 86400], ["hour", 3600], ["minute", 60]];
  for (const [u, s] of unites) if (Math.abs(ecart) >= s) return rtf.format(Math.round(ecart / s), u);
  return tx("à l'instant", "just now");
}
export function dureeJours(n) {
  if (n === 0) return tx("aujourd'hui", "today");
  const abs = Math.abs(n);
  const s = etat.langue === "fr" ? `${abs} jour${abs > 1 ? "s" : ""}` : `${abs} day${abs > 1 ? "s" : ""}`;
  return n > 0 ? tx(`dans ${s}`, `in ${s}`) : tx(`il y a ${s}`, `${s} ago`);
}

export const pct = (x) => `${Math.round(x * 100)} %`;
export const nombre = (n) => new Intl.NumberFormat(etat.langue === "fr" ? "fr-FR" : "en-GB").format(n);
export const normaliser = (s) => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
export const identifiant = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

/** Libellé court d'un passage à partir de son identifiant (même règles que generate.libelle). */
export function libelleLocal(id) {
  let m = id.match(/^article-(\d+)(?:-par-(\d+)|-point-(\d+))?$/);
  if (m) return m[2] ? `Art. ${m[1]} §${m[2]}` : m[3] ? (etat.langue === "fr" ? `Art. ${m[1]}, ${m[3]})` : `Art. ${m[1]}(${m[3]})`) : `Art. ${m[1]}`;
  if ((m = id.match(/^considerant-(\d+)$/))) return `${tx("Considérant", "Recital")} ${m[1]}`;
  if ((m = id.match(/^annexe-([IVXLC]+)$/))) return `${tx("Annexe", "Annex")} ${m[1]}`;
  return id;
}

/** Petite puce qui ouvre un passage du règlement dans le panneau latéral. */
export const refArticle = (id, texte) =>
  `<button type="button" class="ref-article" data-article="${esc(id)}" title="${esc(tx("Lire le passage", "Read the passage"))}">${esc(texte || libelleLocal(id))}</button>`;

export function telechargerFichier(nom, contenu, type = "application/json") {
  const url = URL.createObjectURL(new Blob([contenu], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: nom });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
