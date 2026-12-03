/* Diagnostic de risque : questionnaire en étapes, classement en direct, résultat avec obligations et prochaines actions. */
import { $, $$, esc, tx, L, etat, icone, naviguer, toast, refArticle, dateLongue, dureeJours, joursAvant } from "../noyau.js";
import { NIVEAUX, ORDRE_NIVEAUX, GPAI, ROLES, SECTEURS, INTERDITS, ANNEXE3, DEROGATIONS, TRANSPARENCE, CATEGORIES, OBLIGATION_PAR_ID, DATE_PAR_ID, REPONSES_VIDES, classer, obligationsApplicables } from "../reglement.js";
import { systeme, enregistrerSysteme } from "../espace.js";

const ETAPES = () => [
  { id: "systeme", nom: tx("Système", "System"), icone: "cpu" },
  { id: "interdits", nom: tx("Pratiques interdites", "Prohibited practices"), icone: "interdit" },
  { id: "haut", nom: tx("Haut risque", "High risk"), icone: "alerte" },
  { id: "transparence", nom: tx("Transparence", "Transparency"), icone: "oeil" },
  { id: "gpai", nom: tx("Usage général", "General purpose"), icone: "couches" },
  { id: "resultat", nom: tx("Résultat", "Result"), icone: "rond_ok" },
];

let brouillon = null, etape = 0, visitee = 0, racine = null;

const COCHE = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>`;
const option = ({ type, nom, valeur, coche, titre, detail, ref, danger }) => `
  <label class="option${danger ? " danger" : ""}">
    <input type="${type}" name="${nom}" value="${esc(valeur)}"${coche ? " checked" : ""}><span class="marqueur">${COCHE}</span>
    <span class="option-texte"><b>${esc(titre)}</b>${detail ? `<span>${esc(detail)}</span>` : ""}</span>${ref || ""}
  </label>`;
const ouiNon = (nom, valeur) => `<div class="options deux">
  ${option({ type: "radio", nom, valeur: "oui", coche: valeur === true, titre: tx("Oui", "Yes") })}
  ${option({ type: "radio", nom, valeur: "non", coche: valeur === false, titre: tx("Non", "No") })}</div>`;

export default {
  titre: ([id]) => (id ? tx("Réévaluer un système", "Re-assess a system") : tx("Diagnostic de risque", "Risk assessment")),
  fil: ([id]) => {
    const s = id && systeme(id);
    return s ? [{ nom: tx("Systèmes d'IA", "AI systems"), href: "/systemes" }, { nom: s.nom, href: `/systemes/${s.id}` }, { nom: tx("Réévaluation", "Re-assessment") }]
      : [{ nom: tx("Diagnostic de risque", "Risk assessment") }];
  },
  rendre(el, [id], requete) {
    racine = el;
    const cible = id || null;
    if (!brouillon || brouillon.cible !== cible || requete.get("nouveau")) {
      const s = cible && systeme(cible);
      brouillon = s
        ? { cible, nom: s.nom, description: s.description, secteur: s.secteur, reponses: { ...REPONSES_VIDES(), ...structuredClone(s.reponses) } }
        : { cible: null, nom: "", description: "", secteur: "autre", reponses: REPONSES_VIDES() };
      etape = 0;
      visitee = s ? 5 : 0;
      if (requete.get("nouveau")) history.replaceState({}, "", location.pathname);
    }
    rendrePage();
  },
};

function rendrePage() {
  const s = brouillon.cible && systeme(brouillon.cible);
  racine.innerHTML = `
    <div class="page">
      <header class="page-tete"><div>
        <p class="sur-titre">${icone("diagnostic", "s14")}${esc(tx("Règlement (UE) 2024/1689 — articles 5, 6, 50, 53", "Regulation (EU) 2024/1689 — Articles 5, 6, 50, 53"))}</p>
        <h1>${esc(s ? tx(`Réévaluer « ${s.nom} »`, `Re-assess “${s.nom}”`) : tx("Diagnostic de risque", "Risk assessment"))}</h1>
        <p>${esc(tx("Cinq questions pour qualifier un système d'IA selon l'AI Act. Chaque critère renvoie à l'article qui le fonde ; le classement se met à jour à chaque réponse.", "Five questions to qualify an AI system under the AI Act. Each criterion links to the article it comes from; the classification updates with every answer."))}</p>
      </div></header>
      <ol class="etapes-assistant" id="etapes-assistant"></ol>
      <div class="assistant">
        <form class="carte" id="etape-form" novalidate></form>
        <aside class="apercu-live" id="apercu" aria-live="polite"></aside>
      </div>
    </div>`;
  const form = $("#etape-form");
  form.addEventListener("change", () => { lireFormulaire(); majConditionnels(); rendreApercu(); });
  form.addEventListener("input", (e) => { if (e.target.name === "nom" || e.target.name === "description") { lireFormulaire(); rendreApercu(); } });
  form.addEventListener("submit", (e) => { e.preventDefault(); suivant(); });
  rendreEtape();
}

function rendreStepper() {
  $("#etapes-assistant").innerHTML = ETAPES().map((e, i) => `
    <li class="${i < etape ? "fait" : i === etape ? "actif" : ""}">
      <button type="button" data-aller="${i}"${i > visitee || i === etape ? " disabled" : ""}${i === etape ? ' aria-current="step"' : ""}>
        <span class="trait"></span><span class="num">${String(i + 1).padStart(2, "0")}</span><span class="libelle-etape">${esc(e.nom)}</span>
      </button></li>`).join("");
  $$("[data-aller]", racine).forEach((b) => b.addEventListener("click", () => { lireFormulaire(); aller(+b.dataset.aller); }));
}

function aller(i) {
  etape = i;
  visitee = Math.max(visitee, i);
  rendreEtape();
  $("#etapes-assistant").scrollIntoView({ block: "nearest", behavior: "smooth" });
  $("#etape-form").querySelector("input, select, textarea, button")?.focus({ preventScroll: true });
}

function suivant() {
  lireFormulaire();
  if (etape === 0 && brouillon.nom.trim().length < 2) {
    const champ = $("#nom");
    champ.setAttribute("aria-invalid", "true");
    $("#nom-erreur").hidden = false;
    champ.focus();
    return;
  }
  if (etape < 5) aller(etape + 1);
  else enregistrer();
}

function lireFormulaire() {
  const form = $("#etape-form");
  if (!form) return;
  const r = brouillon.reponses;
  const valeur = (n) => form.querySelector(`[name="${n}"]:checked`)?.value;
  const valeurs = (n) => $$(`[name="${n}"]:checked`, form).map((x) => x.value);
  const ici = (n) => form.querySelector(`[name="${n}"]`);
  if (ici("nom")) brouillon.nom = ici("nom").value;
  if (ici("description")) brouillon.description = ici("description").value;
  if (ici("secteur")) brouillon.secteur = ici("secteur").value;
  if (ici("role")) r.role = valeur("role") || r.role;
  if (ici("public")) r.public = ici("public").checked;
  if (ici("interdits")) r.interdits = valeurs("interdits");
  if (ici("annexe1")) r.annexe1 = valeur("annexe1") === "oui";
  if (ici("annexe3")) r.annexe3 = valeurs("annexe3");
  if (ici("derogation")) r.derogation = valeur("derogation") === "oui";
  if (ici("profilage")) r.profilage = valeur("profilage") === "oui";
  if (ici("transparence")) r.transparence = valeurs("transparence");
  if (ici("gpai")) r.gpai = valeur("gpai") || "non";
}

function majConditionnels() {
  const bloc = $("#bloc-derogation");
  if (bloc) bloc.hidden = !brouillon.reponses.annexe3.length;
  const alerte = $("#alerte-interdit");
  if (alerte) alerte.hidden = !brouillon.reponses.interdits.length;
}

// ---------------------------------------------------------------- Étapes
function rendreEtape() {
  rendreStepper();
  const r = brouillon.reponses, e = ETAPES()[etape];
  const alerteInterdit = `<div class="alerte erreur" id="alerte-interdit" style="margin-bottom:18px"${r.interdits.length ? "" : " hidden"}>${icone("interdit")}
    <span><b>${esc(tx("Pratique interdite identifiée.", "Prohibited practice identified."))}</b> ${esc(tx("Le système ne peut être ni mis sur le marché ni utilisé dans l'UE, quelles que soient les réponses suivantes.", "The system may not be placed on the market or used in the EU, whatever the following answers."))}
    ${etape > 1 && etape < 5 ? `<button type="button" class="btn btn-petit" style="margin-top:8px" data-aller-resultat>${esc(tx("Voir le résultat", "See the result"))}${icone("fleche_droite", "s14")}</button>` : ""}</span></div>`;
  let corps = "";

  if (e.id === "systeme") {
    corps = `
      <h2>${esc(tx("Décrivez le système", "Describe the system"))}</h2>
      <p class="intro-etape">${esc(tx("Le rôle de votre organisation détermine quelles obligations s'appliquent : le fournisseur conçoit le système, le déployeur l'utilise.", "Your organisation's role decides which obligations apply: the provider builds the system, the deployer uses it."))}</p>
      <div class="etape-section grille" style="gap:14px">
        <div class="champ s-7"><label for="nom">${esc(tx("Nom du système", "System name"))}</label>
          <input class="input" id="nom" name="nom" maxlength="80" autocomplete="off" value="${esc(brouillon.nom)}" placeholder="${esc(tx("Ex. : Présélection des candidatures", "e.g. Job application screening"))}" aria-describedby="nom-erreur">
          <p class="aide" id="nom-erreur" style="color:var(--ko)" hidden>${esc(tx("Donnez un nom au système pour continuer.", "Give the system a name to continue."))}</p></div>
        <div class="champ s-5"><label for="secteur">${esc(tx("Secteur", "Sector"))}</label>
          <select class="select" id="secteur" name="secteur">${Object.entries(SECTEURS).map(([k, v]) => `<option value="${k}"${k === brouillon.secteur ? " selected" : ""}>${esc(L(v))}</option>`).join("")}</select></div>
        <div class="champ s-12"><label for="description">${esc(tx("Finalité", "Intended purpose"))} <span class="discret" style="font-weight:400">${esc(tx("(facultatif)", "(optional)"))}</span></label>
          <textarea class="textarea" id="description" name="description" maxlength="400" rows="2" placeholder="${esc(tx("Ce que fait le système, pour qui, avec quelles données.", "What the system does, for whom, with which data."))}">${esc(brouillon.description)}</textarea></div>
      </div>
      <div class="etape-section">
        <div class="champ-label">${esc(tx("Rôle de votre organisation", "Your organisation's role"))} ${refArticle("article-3", tx("Art. 3 — définitions", "Art. 3 — definitions"))}</div>
        <div class="options">${Object.entries(ROLES).map(([k, v]) => option({ type: "radio", nom: "role", valeur: k, coche: r.role === k, titre: L(v), detail: L(v.detail) })).join("")}</div>
      </div>
      <div class="etape-section">
        ${option({ type: "checkbox", nom: "public", valeur: "1", coche: r.public, titre: tx("Organisme public ou prestataire d'un service public", "Public body or provider of a public service"), detail: tx("Déclenche l'analyse d'impact sur les droits fondamentaux pour les systèmes à haut risque.", "Triggers the fundamental rights impact assessment for high-risk systems."), ref: refArticle("article-27") })}
      </div>`;
  } else if (e.id === "interdits") {
    corps = `
      <h2>${esc(tx("Le système relève-t-il d'une pratique interdite ?", "Does the system fall under a prohibited practice?"))}</h2>
      <p class="intro-etape">${esc(tx("Ces huit pratiques sont interdites dans l'Union depuis le 2 février 2025. Cochez celles qui décrivent le système ; laissez tout décoché sinon.", "These eight practices are banned in the EU since 2 February 2025. Tick those that describe the system; leave all unticked otherwise."))} ${refArticle("article-5-par-1")}</p>
      ${alerteInterdit}
      <div class="options deux">${INTERDITS.map((p, i) => option({ type: "checkbox", nom: "interdits", valeur: p.id, coche: r.interdits.includes(p.id), titre: `${String.fromCharCode(97 + i)}) ${L({ fr: p.fr[0], en: p.en[0] })}`, detail: L({ fr: p.fr[1], en: p.en[1] }), danger: true })).join("")}</div>
      <p class="discret" style="font-size:12.5px;margin:14px 0 0">${icone("info", "s14")} ${esc(tx("Des exceptions strictes existent, par exemple pour la recherche de victimes ou la prévention d'une menace terroriste (article 5, paragraphe 1, point h).", "Strict exceptions exist, for example to search for victims or prevent a terrorist threat (Article 5(1)(h))."))}</p>`;
  } else if (e.id === "haut") {
    corps = `
      <h2>${esc(tx("Le système est-il à haut risque ?", "Is the system high-risk?"))}</h2>
      <p class="intro-etape">${esc(tx("Deux voies mènent au haut risque : être un composant de sécurité d'un produit réglementé, ou être utilisé dans l'un des huit domaines de l'annexe III.", "Two paths lead to high risk: being a safety component of a regulated product, or being used in one of the eight Annex III areas."))} ${refArticle("article-6")}</p>
      ${alerteInterdit}
      <div class="etape-section">
        <div class="champ-label">${esc(tx("1. Composant de sécurité d'un produit couvert par l'annexe I", "1. Safety component of a product covered by Annex I"))} ${refArticle("article-6-par-1")} ${refArticle("annexe-I")}</div>
        <p class="aide" style="margin:-2px 0 10px;font-size:12.5px;color:var(--texte-3)">${esc(tx("Machines, jouets, dispositifs médicaux, ascenseurs, véhicules… lorsque le produit doit passer une évaluation de conformité par un tiers.", "Machinery, toys, medical devices, lifts, vehicles… when the product needs a third-party conformity assessment."))}</p>
        ${ouiNon("annexe1", r.annexe1)}
      </div>
      <div class="etape-section">
        <div class="champ-label">${esc(tx("2. Domaines d'utilisation de l'annexe III", "2. Annex III areas of use"))} ${refArticle("annexe-III")}</div>
        <div class="options deux">${ANNEXE3.map((d) => option({ type: "checkbox", nom: "annexe3", valeur: d.id, coche: r.annexe3.includes(d.id), titre: `${d.n}. ${L({ fr: d.fr[0], en: d.en[0] })}`, detail: L({ fr: d.fr[1], en: d.en[1] }) })).join("")}</div>
      </div>
      <div class="etape-section" id="bloc-derogation"${r.annexe3.length ? "" : " hidden"}>
        <div class="champ-label">${esc(tx("3. Dérogation : le système se limite-t-il à l'une de ces tâches ?", "3. Derogation: is the system limited to one of these tasks?"))} ${refArticle("article-6-par-3")}</div>
        <ul class="motifs" style="margin:0 0 12px">${DEROGATIONS[etat.langue].map((d) => `<li>${icone("point", "s14")}${esc(d)}</li>`).join("")}</ul>
        ${ouiNon("derogation", r.derogation)}
        <div class="champ-label" style="margin-top:16px">${esc(tx("Effectue-t-il un profilage de personnes physiques ?", "Does it profile natural persons?"))}</div>
        <p class="aide" style="margin:-2px 0 10px;font-size:12.5px;color:var(--texte-3)">${esc(tx("Un système de l'annexe III qui profile des personnes est toujours à haut risque.", "An Annex III system that profiles people is always high-risk."))}</p>
        ${ouiNon("profilage", r.profilage)}
      </div>`;
  } else if (e.id === "transparence") {
    corps = `
      <h2>${esc(tx("Obligations de transparence", "Transparency obligations"))}</h2>
      <p class="intro-etape">${esc(tx("Elles s'ajoutent aux autres obligations : un système à haut risque peut aussi devoir signaler qu'il est une IA.", "They add up with other obligations: a high-risk system may also have to disclose that it is AI."))} ${refArticle("article-50")}</p>
      ${alerteInterdit}
      <div class="options">${TRANSPARENCE.map((tr) => option({ type: "checkbox", nom: "transparence", valeur: tr.id, coche: r.transparence.includes(tr.id), titre: L({ fr: tr.fr[0], en: tr.en[0] }), detail: L({ fr: tr.fr[1], en: tr.en[1] }), ref: refArticle(tr.article) })).join("")}</div>`;
  } else if (e.id === "gpai") {
    corps = `
      <h2>${esc(tx("Modèle d'IA à usage général", "General-purpose AI model"))}</h2>
      <p class="intro-etape">${esc(tx("Concerne les organisations qui fournissent elles-mêmes un modèle capable d'exécuter un large éventail de tâches, comme un grand modèle de langage. Utiliser le modèle d'un tiers ne compte pas.", "Applies to organisations that themselves provide a model able to perform a wide range of tasks, such as a large language model. Using a third party's model does not count."))} ${refArticle("article-3-point-63")}</p>
      ${alerteInterdit}
      <div class="options">
        ${option({ type: "radio", nom: "gpai", valeur: "non", coche: r.gpai === "non", titre: tx("Non", "No"), detail: tx("Nous ne fournissons pas de modèle à usage général.", "We do not provide a general-purpose model.") })}
        ${option({ type: "radio", nom: "gpai", valeur: "modele", coche: r.gpai === "modele", titre: tx("Oui, un modèle à usage général", "Yes, a general-purpose model"), detail: tx("Documentation, information des fournisseurs en aval, droit d'auteur, résumé des données d'entraînement.", "Documentation, information for downstream providers, copyright, training data summary."), ref: refArticle("article-53") })}
        ${option({ type: "radio", nom: "gpai", valeur: "systemique", coche: r.gpai === "systemique", titre: tx("Oui, avec un risque systémique", "Yes, with systemic risk"), detail: tx("Capacités à fort impact, présumées au-delà de 10²⁵ opérations en virgule flottante pour l'entraînement.", "High-impact capabilities, presumed above 10²⁵ floating-point operations of training compute."), ref: refArticle("article-51") })}
      </div>`;
  } else {
    corps = htmlResultat();
  }

  const dernier = etape === 5;
  $("#etape-form").innerHTML = `<div class="etape-carte">${corps}</div>
    <div class="etape-nav">
      ${etape > 0 ? `<button type="button" class="btn" id="precedent">${icone("fleche_gauche", "s14")}${esc(tx("Précédent", "Back"))}</button>` : `<a class="btn btn-fantome" href="${brouillon.cible ? `/systemes/${brouillon.cible}` : "/systemes"}" data-lien>${esc(tx("Annuler", "Cancel"))}</a>`}
      <button type="submit" class="btn ${dernier ? "btn-accent" : "btn-primaire"}">${dernier
        ? `${icone("coche", "s14")}${esc(brouillon.cible ? tx("Enregistrer la réévaluation", "Save re-assessment") : tx("Ajouter à l'inventaire", "Add to inventory"))}`
        : `${esc(etape === 4 ? tx("Voir le résultat", "See the result") : tx("Continuer", "Continue"))}${icone("fleche_droite", "s14")}`}</button>
    </div>`;
  $("#precedent")?.addEventListener("click", () => { lireFormulaire(); aller(etape - 1); });
  $("[data-aller-resultat]", racine)?.addEventListener("click", () => { lireFormulaire(); aller(5); });
  $("#nom")?.addEventListener("input", (ev) => { ev.target.removeAttribute("aria-invalid"); $("#nom-erreur").hidden = true; });
  rendreApercu();
}

// ---------------------------------------------------------------- Aperçu en direct et résultat
function rendreApercu() {
  const ap = $("#apercu");
  $(".assistant", racine).classList.toggle("plein", etape === 5);
  if (etape === 5) { ap.hidden = true; return; }
  ap.hidden = false;
  const c = classer(brouillon.reponses), n = NIVEAUX[c.niveau];
  const obligations = obligationsApplicables(brouillon.reponses, c);
  const date = DATE_PAR_ID[c.echeance].date;
  ap.innerHTML = `<div class="carte">
    <div class="carte-tete"><h2>${icone("activite")}${esc(tx("Classement en direct", "Live classification"))}</h2></div>
    <div class="carte-corps">
      <div class="niveau-actuel"><span class="systeme-icone" style="--c:${n.couleur}">${icone(n.icone, "s20")}</span>
        <div><b>${esc(L(n.nom))}</b><span>${esc(brouillon.nom.trim() || tx("Système sans nom", "Unnamed system"))}</span></div></div>
      <div class="jauge" aria-hidden="true">${[...ORDRE_NIVEAUX].reverse().map((k) => `<span class="${k === c.niveau ? "on" : ""}" style="--c:${NIVEAUX[k].couleur}"></span>`).join("")}</div>
      <div class="jauge-legende">${[...ORDRE_NIVEAUX].reverse().map((k) => `<span class="${k === c.niveau ? "on" : ""}">${esc(L(NIVEAUX[k].court))}</span>`).join("")}</div>
      ${c.gpai ? `<div style="margin-top:12px"><span class="badge badge-gpai"><span class="point"></span>${esc(c.gpai === "systemique" ? tx("GPAI · risque systémique", "GPAI · systemic risk") : "GPAI")}</span></div>` : ""}
      <div class="apercu-stats">
        <div><b>${obligations.length}</b><span>${esc(tx("obligations", "obligations"))}</span></div>
        <div><b>${esc(new Date(date).toLocaleDateString(etat.langue === "fr" ? "fr-FR" : "en-GB", { month: "short", year: "numeric" }))}</b><span>${esc(joursAvant(date) < 0 ? tx("applicable depuis", "applies since") : tx("applicable à partir de", "applies from"))}</span></div>
      </div>
    </div>
    <div class="carte-corps detail carte-separe" style="padding-top:14px">
      <ul class="motifs">${c.motifs.slice(0, 4).map((m) => `<li style="--c:${m.ton === "gpai" ? GPAI.couleur : NIVEAUX[m.ton]?.couleur}">${icone("chevron_droite", "s14")}<span>${esc(L(m))}</span></li>`).join("")}</ul>
    </div>
  </div>`;
}

function htmlResultat() {
  const r = brouillon.reponses, c = classer(r), n = NIVEAUX[c.niveau];
  const obligations = obligationsApplicables(r, c).map((id) => OBLIGATION_PAR_ID[id]);
  const parCat = {};
  for (const o of obligations) (parCat[o.cat] ||= []).push(o);
  const date = DATE_PAR_ID[c.echeance];
  const j = joursAvant(date.date);
  const prochaines = obligations.slice(0, 3);
  return `
    <div style="margin:-24px -24px 0">
      <div class="resultat-tete" style="--c:${n.couleur}">
        <span class="systeme-icone" style="--c:${n.couleur}">${icone(n.icone)}</span>
        <div>
          <p class="sur-titre" style="color:var(--texte-3);margin-bottom:4px">${esc(brouillon.nom || tx("Système sans nom", "Unnamed system"))} · ${esc(L(ROLES[r.role]))}</p>
          <h2>${esc(L(n.nom))}${c.gpai ? ` <span class="badge badge-gpai" style="vertical-align:4px"><span class="point"></span>${esc(c.gpai === "systemique" ? tx("GPAI · risque systémique", "GPAI · systemic risk") : "GPAI")}</span>` : ""}</h2>
          <p>${esc(L(n.description))}</p>
        </div>
      </div>
    </div>
    <div class="grille" style="margin-top:22px;gap:22px">
      <div class="s-7">
        <h3 style="margin-bottom:12px">${esc(tx("Pourquoi ce classement", "Why this classification"))}</h3>
        <ul class="motifs">${c.motifs.map((m) => `<li style="--c:${m.ton === "gpai" ? GPAI.couleur : NIVEAUX[m.ton]?.couleur}">${icone("chevron_droite", "s14")}<span>${esc(L(m))} ${refArticle(m.article)}</span></li>`).join("")}</ul>
        <h3 style="margin:24px 0 12px">${esc(tx("Par où commencer", "Where to start"))}</h3>
        <ol class="etapes-num" style="margin:0">${prochaines.map((o) => `<li><div><b>${esc(L({ fr: o.fr[0], en: o.en[0] }))}</b> ${refArticle(o.art)}<span style="display:block">${esc(L({ fr: o.fr[1], en: o.en[1] }))}</span></div></li>`).join("")}</ol>
      </div>
      <div class="s-5">
        <div class="carte" style="box-shadow:none">
          <div class="carte-tete"><h2>${icone("liste_ok")}${esc(tx(`${obligations.length} obligations`, `${obligations.length} obligations`))}</h2></div>
          <div class="carte-corps"><div class="barres-h">${Object.entries(parCat).map(([cat, l]) => `
            <div class="bh" style="grid-template-columns:minmax(0,1fr) 28px"><span class="bh-nom">${esc(L(CATEGORIES[cat]))}</span><span class="bh-val">${l.length}</span></div>`).join("")}</div></div>
          <div class="carte-corps carte-separe" style="padding-top:14px">
            <div class="kpi-label">${icone("calendrier", "s14")}${esc(tx("Date d'application", "Application date"))}</div>
            <div style="font-weight:600;font-size:15px;margin-top:4px">${esc(dateLongue(date.date))}</div>
            <div class="discret" style="font-size:12.5px">${esc(L({ fr: date.fr[0], en: date.en[0] }))} · ${esc(dureeJours(j))}</div>
          </div>
        </div>
        <div class="page-actions" style="margin-top:12px">
          <a class="btn btn-petit" href="/?q=${encodeURIComponent(questionCopilot(r, c))}" data-lien>${icone("etincelle", "s14")}${esc(tx("Approfondir avec le Copilot", "Dig deeper with the Copilot"))}</a>
        </div>
      </div>
    </div>`;
}

function questionCopilot(r, c) {
  const role = L(ROLES[r.role]).toLowerCase();
  if (c.niveau === "interdit") return tx("Quelles pratiques d'IA sont interdites et quelles sont les exceptions ?", "Which AI practices are prohibited and what are the exceptions?");
  if (c.niveau === "haut") return tx(`Quelles sont les obligations d'un ${role} d'un système d'IA à haut risque ?`, `What are the obligations of a ${role} of a high-risk AI system?`);
  if (c.niveau === "limite") return tx("Quelles sont les obligations de transparence pour les systèmes d'IA ?", "What are the transparency obligations for AI systems?");
  if (c.gpai) return tx("Quelles sont les obligations des fournisseurs de modèles d'IA à usage général ?", "What are the obligations of providers of general-purpose AI models?");
  return tx("Qu'est-ce que l'obligation de maîtrise de l'IA ?", "What is the AI literacy obligation?");
}

function enregistrer() {
  const s = enregistrerSysteme({
    id: brouillon.cible || undefined, nom: brouillon.nom, description: brouillon.description,
    secteur: brouillon.secteur, reponses: structuredClone(brouillon.reponses),
  });
  const nouveau = !brouillon.cible;
  brouillon = null;
  toast(nouveau ? tx("Système ajouté à l'inventaire", "System added to the inventory") : tx("Réévaluation enregistrée", "Re-assessment saved"));
  naviguer(`/systemes/${s.id}`);
}
