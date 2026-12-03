/* Graphiques en SVG et CSS, sans bibliothèque : anneaux, barres, couleurs de la carte de chaleur. */
import { esc } from "./noyau.js";

/** Anneau découpé en segments. segments : [{ valeur, couleur, nom }] */
export function donut(segments, { taille = 148, epaisseur = 14, centre = "", label = "" } = {}) {
  const r = (taille - epaisseur) / 2, circ = 2 * Math.PI * r;
  const total = segments.reduce((s, x) => s + x.valeur, 0);
  const actifs = segments.filter((x) => x.valeur > 0);
  const espace = actifs.length > 1 ? 3 : 0;
  let decalage = 0;
  const arcs = actifs.map((x) => {
    const long = (x.valeur / total) * circ;
    const arc = `<circle cx="${taille / 2}" cy="${taille / 2}" r="${r}" stroke="${x.couleur}" stroke-width="${epaisseur}"
      stroke-dasharray="${Math.max(long - espace, 0.01)} ${circ}" stroke-dashoffset="${-decalage}"><title>${esc(x.nom)} : ${x.valeur}</title></circle>`;
    decalage += long;
    return arc;
  }).join("");
  return `<div class="donut" style="width:${taille}px;height:${taille}px" role="img" aria-label="${esc(label)}">
    <svg width="${taille}" height="${taille}" viewBox="0 0 ${taille} ${taille}">
      <circle cx="${taille / 2}" cy="${taille / 2}" r="${r}" stroke="var(--surface-3)" stroke-width="${epaisseur}"/>${total ? arcs : ""}
    </svg><div class="donut-centre">${centre}</div></div>`;
}

/** Anneau de progression (0 à 1). */
export function anneau(taux, { taille = 120, epaisseur = 10, couleur = couleurTaux(taux), centre = "", label = "" } = {}) {
  return donut([{ valeur: taux, couleur, nom: label }, { valeur: Math.max(1 - taux, 0), couleur: "transparent", nom: "" }],
    { taille, epaisseur, centre, label }).replace(/stroke-dasharray="([\d.]+) /, (m, a) => `stroke-linecap="round" stroke-dasharray="${a} `);
}

/** Couleur d'un taux d'avancement : rouge, ambre, vert. */
export function couleurTaux(taux) {
  if (taux >= 0.999) return "var(--r-minimal)";
  if (taux >= 0.5) return "var(--accent)";
  if (taux > 0) return "var(--r-limite)";
  return "var(--r-interdit)";
}

/** Fond d'une cellule de la carte de chaleur. */
export function fondCellule(taux) {
  const c = taux >= 0.999 ? "var(--r-minimal)" : taux >= 0.5 ? "color-mix(in srgb, var(--r-minimal) 55%, var(--r-limite))" : taux > 0 ? "var(--r-limite)" : "var(--r-interdit)";
  const force = taux >= 0.999 ? 34 : taux >= 0.5 ? 26 : taux > 0 ? 24 : 16;
  return `color-mix(in srgb, ${c} ${force}%, var(--surface))`;
}

export function barreH(nom, valeur, max, { couleur = "var(--accent)", texte, titre } = {}) {
  const largeur = max ? Math.round((valeur / max) * 100) : 0;
  return `<div class="bh"${titre ? ` title="${esc(titre)}"` : ""}><span class="bh-nom">${nom}</span>
    <div class="bh-piste"><span style="width:${largeur}%;--c:${couleur}"></span></div>
    <span class="bh-val">${texte ?? valeur}</span></div>`;
}

export function progression(taux, couleur = couleurTaux(taux), fine = false) {
  return `<div class="progression${fine ? " fine" : ""}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(taux * 100)}">
    <span style="width:${Math.round(taux * 100)}%;--c:${couleur}"></span></div>`;
}
