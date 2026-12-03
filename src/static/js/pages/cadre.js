/* Obligations et calendrier : pyramide des risques interactive, frise d'application, matrice des obligations, sanctions. */
import { $, $$, esc, tx, L, etat, icone, refArticle, dateCourte, dureeJours, joursAvant, jour } from "../noyau.js";
import { NIVEAUX, ORDRE_NIVEAUX, GPAI, INTERDITS, OBLIGATIONS, CATEGORIES, DATES, SANCTIONS } from "../reglement.js";
import { systemes, analyser } from "../espace.js";

let choisi = "haut", vueRole = "fournisseur";

const REGIMES = () => [
  { id: "hr_f", nom: tx("Haut risque · fournisseur", "High risk · provider"), couleur: "var(--r-haut)", ids: OBLIGATIONS.filter((o) => o.id.startsWith("f_") && o.id !== "f_derogation") },
  { id: "hr_d", nom: tx("Haut risque · déployeur", "High risk · deployer"), couleur: "var(--r-haut)", ids: OBLIGATIONS.filter((o) => o.id.startsWith("d_")) },
  { id: "tr", nom: tx("Transparence", "Transparency"), couleur: "var(--r-limite)", ids: OBLIGATIONS.filter((o) => o.id.startsWith("t_")) },
  { id: "gpai", nom: "GPAI", couleur: "var(--r-gpai)", ids: OBLIGATIONS.filter((o) => o.id.startsWith("g_")) },
  { id: "sys", nom: tx("GPAI systémique", "Systemic GPAI"), couleur: "var(--r-gpai)", ids: OBLIGATIONS.filter((o) => o.id.startsWith("s_")) },
];

/** Frise des dates d'application (article 113), avec la position d'aujourd'hui. */
export function frise() {
  const n = DATES.length, aujourdhui = jour(new Date());
  const passees = DATES.filter((d) => jour(d.date) <= aujourdhui).length;
  const prochaine = DATES.find((d) => jour(d.date) > aujourdhui);
  let avance = 0;
  if (passees >= n) avance = n - 1;
  else if (passees > 0) {
    const a = jour(DATES[passees - 1].date), b = jour(DATES[passees].date);
    avance = passees - 1 + (aujourdhui - a) / (b - a);
  }
  const position = `calc(12px + ${(avance / n) * 100}%)`;
  return `<div class="frise" style="--n:${n}">
    <span class="frise-avancee" style="left:12px;width:calc(${(avance / n) * 100}%)"></span>
    ${passees ? `<span class="frise-aujourdhui" style="left:${position}">${esc(tx("aujourd'hui", "today"))}</span>` : ""}
    ${DATES.map((d) => {
      const passee = jour(d.date) <= aujourdhui, prochaineEtape = d === prochaine;
      return `<div class="frise-etape ${passee ? "passee" : prochaineEtape ? "prochaine" : ""}">
        <span class="frise-point">${passee ? icone("coche", "s14") : icone("point", "s14")}</span>
        <div class="date">${esc(dateCourte(d.date))}</div>
        <b>${esc(L({ fr: d.fr[0], en: d.en[0] }))}</b>
        <p>${esc(L({ fr: d.fr[1], en: d.en[1] }))}</p>
        ${prochaineEtape ? `<span class="badge badge-accent">${esc(dureeJours(joursAvant(d.date)))}</span>` : passee ? `<span class="badge badge-neutre">${esc(tx("en vigueur", "in force"))}</span>` : ""}
      </div>`;
    }).join("")}</div>`;
}

export default {
  titre: () => tx("Obligations et calendrier", "Obligations & timeline"),
  rendre(el) {
    const parNiveau = { interdit: 0, haut: 0, limite: 0, minimal: 0 };
    let gpai = 0;
    for (const s of systemes()) { const a = analyser(s); parNiveau[a.niveau]++; if (a.gpai) gpai++; }
    const avecSystemes = Object.values(parNiveau).some(Boolean);
    const largeurs = { interdit: 46, haut: 64, limite: 82, minimal: 100 };
    const max = Math.max(...SANCTIONS.map((s) => s.montant));
    const regimes = REGIMES();

    el.innerHTML = `<div class="page">
      <header class="page-tete"><div>
        <p class="sur-titre">${icone("balance", "s14")}${esc(tx("Approche fondée sur les risques", "Risk-based approach"))}</p>
        <h1>${esc(tx("Obligations et calendrier", "Obligations & timeline"))}</h1>
        <p>${esc(tx("L'AI Act module les obligations selon le niveau de risque et le rôle de chacun. Choisissez un niveau pour voir ce qu'il implique ; chaque obligation renvoie à son article.", "The AI Act scales obligations to the risk level and each party's role. Pick a level to see what it entails; every obligation links to its article."))}</p>
      </div></header>

      <div class="grille" style="margin-bottom:16px">
        <section class="carte s-5">
          <div class="carte-tete"><h2>${icone("couches")}${esc(tx("Les quatre niveaux de risque", "The four risk levels"))}</h2></div>
          <div class="carte-corps">
            <div class="pyramide" role="group" aria-label="${esc(tx("Niveaux de risque", "Risk levels"))}">
              ${ORDRE_NIVEAUX.map((k) => `<button type="button" class="pyramide-niveau" data-niveau="${k}" aria-pressed="${choisi === k}" style="--c:${NIVEAUX[k].couleur};--l:${largeurs[k]}%">
                ${icone(NIVEAUX[k].icone, "s14")}<span>${esc(L(NIVEAUX[k].nom))}</span>${avecSystemes ? `<span class="compte" title="${esc(tx("Vos systèmes", "Your systems"))}">${parNiveau[k]}</span>` : ""}</button>`).join("")}
            </div>
            <button type="button" class="pyramide-niveau" data-niveau="gpai" aria-pressed="${choisi === "gpai"}" style="--c:${GPAI.couleur};margin-top:14px;width:100%;border-style:dashed">
              ${icone(GPAI.icone, "s14")}<span>${esc(tx("Modèles d'IA à usage général", "General-purpose AI models"))}</span>${avecSystemes ? `<span class="compte">${gpai}</span>` : ""}</button>
            ${avecSystemes ? `<p class="discret" style="font-size:12px;margin:12px 0 0;text-align:center">${esc(tx("Les nombres indiquent vos systèmes inventoriés à chaque niveau.", "Numbers show your inventoried systems at each level."))}</p>` : ""}
          </div>
        </section>
        <section class="carte s-7" id="niveau-detail" aria-live="polite"></section>
      </div>

      <section class="carte" style="margin-bottom:16px">
        <div class="carte-tete"><h2>${icone("calendrier")}${esc(tx("Calendrier d'application", "Application timeline"))}</h2>${refArticle("article-113")}</div>
        <div class="carte-corps" style="padding-top:8px">${frise()}
          <p class="discret" style="font-size:12px;margin:18px 0 0">${icone("info", "s14")} ${esc(tx("Dates du règlement tel que publié le 12 juillet 2024. Des reports proposés dans le « Digital Omnibus » ne sont pas pris en compte ; vérifiez les textes en vigueur.", "Dates of the regulation as published on 12 July 2024. Postponements proposed in the “Digital Omnibus” are not reflected; check the texts in force."))}</p>
        </div>
      </section>

      <div class="grille">
        <section class="carte s-8">
          <div class="carte-tete"><h2>${icone("liste_ok")}${esc(tx("Obligations par régime", "Obligations by regime"))}</h2><span class="sous">${esc(tx("nombre d'obligations par domaine", "number of obligations per area"))}</span></div>
          <div class="carte-corps plein"><div class="tableau-zone"><table class="tableau matrice">
            <thead><tr><th>${esc(tx("Domaine", "Area"))}</th>${regimes.map((r) => `<th>${esc(r.nom)}</th>`).join("")}</tr></thead>
            <tbody>${Object.entries(CATEGORIES).map(([cat, c]) => `<tr><td>${icone(c.icone, "s14")} ${esc(L(c))}</td>
              ${regimes.map((r) => { const nb = r.ids.filter((o) => o.cat === cat).length; return `<td>${nb ? `<span style="display:inline-flex;align-items:center;gap:6px"><span class="rond" style="--c:${r.couleur}"></span><span class="mono">${nb}</span></span>` : `<span class="discret">—</span>`}</td>`; }).join("")}</tr>`).join("")}
              <tr><td><b>${esc(tx("Total", "Total"))}</b></td>${regimes.map((r) => `<td><b class="mono">${r.ids.length}</b></td>`).join("")}</tr>
            </tbody></table></div></div>
        </section>
        <section class="carte s-4">
          <div class="carte-tete"><h2>${icone("euro")}${esc(tx("Sanctions maximales", "Maximum fines"))}</h2>${refArticle("article-99")}</div>
          <div class="carte-corps"><div class="sanctions">${SANCTIONS.map((s) => `
            <div class="sanction"><b>${esc(L(s))}</b><span class="montant">${esc(etat.langue === "fr" ? `${String(s.montant).replace(".", ",")} M€` : `€${s.montant}M`)}</span>
              <div class="bh-piste"><span style="width:${(s.montant / max) * 100}%;--c:${s.couleur}"></span></div>
              <span class="discret" style="font-size:12px;grid-column:1/-1">${esc(tx(`ou ${s.pct} % du chiffre d'affaires annuel mondial, le montant le plus élevé étant retenu`, `or ${s.pct}% of worldwide annual turnover, whichever is higher`))} ${refArticle(s.article)}</span></div>`).join("")}</div>
            <p class="discret" style="font-size:12px;margin:14px 0 0">${esc(tx("Pour les PME et les jeunes pousses, c'est le montant le plus faible des deux qui s'applique.", "For SMEs and start-ups, the lower of the two amounts applies."))} ${refArticle("article-99-par-6")}</p>
          </div>
        </section>
      </div>
    </div>`;

    $$("[data-niveau]", el).forEach((b) => b.addEventListener("click", () => {
      choisi = b.dataset.niveau;
      $$("[data-niveau]", el).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      rendreDetail();
    }));
    rendreDetail();
  },
};

function ligneObligation(o, extra = "") {
  return `<li style="padding:10px 0;border-top:1px solid var(--ligne);display:flex;gap:10px;align-items:flex-start">
    <span style="color:var(--texte-3);margin-top:2px">${icone(CATEGORIES[o.cat].icone, "s14")}</span>
    <div style="flex:1;min-width:0"><b style="font-weight:500">${esc(L({ fr: o.fr[0], en: o.en[0] }))}</b>${extra}
      <div class="discret" style="font-size:12.5px">${esc(L({ fr: o.fr[1], en: o.en[1] }))}</div></div>${refArticle(o.art)}</li>`;
}

function rendreDetail() {
  const zone = $("#niveau-detail");
  const gpai = choisi === "gpai";
  const n = gpai ? GPAI : NIVEAUX[choisi];
  let liste = "", outils = "";
  if (choisi === "interdit") {
    liste = INTERDITS.map((p, i) => `<li style="padding:10px 0;border-top:1px solid var(--ligne);display:flex;gap:10px">
      <span class="mono discret" style="width:18px">${String.fromCharCode(97 + i)})</span><div><b style="font-weight:500">${esc(L({ fr: p.fr[0], en: p.en[0] }))}</b>
      <div class="discret" style="font-size:12.5px">${esc(L({ fr: p.fr[1], en: p.en[1] }))}</div></div></li>`).join("");
  } else if (choisi === "haut") {
    outils = `<div class="segment" role="group" aria-label="${esc(tx("Rôle", "Role"))}">
      <button type="button" data-role="fournisseur" aria-pressed="${vueRole === "fournisseur"}">${esc(tx("Fournisseur", "Provider"))}</button>
      <button type="button" data-role="deployeur" aria-pressed="${vueRole === "deployeur"}">${esc(tx("Déployeur", "Deployer"))}</button></div>`;
    liste = OBLIGATIONS.filter((o) => (vueRole === "fournisseur" ? o.id.startsWith("f_") && o.id !== "f_derogation" : o.id.startsWith("d_"))).map((o) => ligneObligation(o)).join("");
  } else if (choisi === "limite") {
    liste = OBLIGATIONS.filter((o) => o.id.startsWith("t_")).map((o) => ligneObligation(o, ` <span class="badge badge-neutre" style="height:18px;font-size:11px">${esc(o.roles[0] === "fournisseur" ? tx("fournisseur", "provider") : tx("déployeur", "deployer"))}</span>`)).join("");
  } else if (choisi === "minimal") {
    liste = ligneObligation(OBLIGATIONS.find((o) => o.id === "litteratie")) + `<li style="padding:10px 0;border-top:1px solid var(--ligne);display:flex;gap:10px;align-items:flex-start">
      <span style="color:var(--texte-3);margin-top:2px">${icone("ampoule", "s14")}</span><div style="flex:1"><b style="font-weight:500">${esc(tx("Codes de conduite volontaires", "Voluntary codes of conduct"))}</b>
      <div class="discret" style="font-size:12.5px">${esc(tx("Appliquer volontairement tout ou partie des exigences du haut risque.", "Voluntarily apply some or all of the high-risk requirements."))}</div></div>${refArticle("article-95")}</li>`;
  } else {
    liste = OBLIGATIONS.filter((o) => o.id.startsWith("g_") || o.id.startsWith("s_")).map((o) => ligneObligation(o, o.id.startsWith("s_") ? ` <span class="badge badge-gpai" style="height:18px;font-size:11px">${esc(tx("risque systémique", "systemic risk"))}</span>` : "")).join("");
  }
  zone.innerHTML = `
    <div class="niveau-detail">
      <div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start;flex-wrap:wrap">
        <h3><span class="systeme-icone" style="--c:${n.couleur}">${icone(n.icone)}</span>${esc(gpai ? L(GPAI.nom) : L(n.nom))}</h3>${outils}
      </div>
      <p>${esc(L(n.description))} ${refArticle(n.article)}</p>
      ${n.exemples ? `<div class="exemples-liste">${L(n.exemples).map((x) => `<span class="badge badge-neutre">${esc(x)}</span>`).join("")}</div>` : ""}
      <ul style="list-style:none;margin:0;padding:0">${liste}</ul>
      <div class="page-actions" style="margin-top:16px">
        <a class="btn btn-petit" href="/diagnostic?nouveau=1" data-lien>${icone("diagnostic", "s14")}${esc(tx("Qualifier un système", "Qualify a system"))}</a>
      </div>
    </div>`;
  $$("[data-role]", zone).forEach((b) => b.addEventListener("click", () => { vueRole = b.dataset.role; rendreDetail(); }));
}
