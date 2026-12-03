/* Tableau de bord de conformité : chaque indicateur est calculé à partir des systèmes évalués dans l'espace. */
import { $, esc, tx, L, icone, naviguer, toast, refArticle, relatif, dateCourte, moisCourt, dureeJours, joursAvant, jour, pct, nombre } from "../noyau.js";
import { NIVEAUX, ORDRE_NIVEAUX, CATEGORIES, DATES } from "../reglement.js";
import { synthese, activites, texteActivite, chargerExemples } from "../espace.js";
import { donut, anneau, progression, couleurTaux, fondCellule } from "../graphiques.js";
import { frise } from "./cadre.js";
import { badgeNiveau, iconeSysteme } from "./systemes.js";

export default {
  titre: () => tx("Tableau de bord", "Dashboard"),
  rendre(el) {
    const s = synthese();
    if (!s.liste.length) return rendreAccueil(el);
    const aujourdhui = jour(new Date());
    const applicablesOuvertes = s.liste.reduce((n, { a }) => n + a.obligations.filter((o) => !o.faite && jour(o.echeance) <= aujourdhui).length, 0);
    const derniere = s.liste.reduce((m, { s: x }) => (x.maj > m ? x.maj : m), "");
    const prioritaires = s.liste.filter(({ a }) => a.niveau === "interdit" || a.niveau === "haut")
      .sort((x, y) => ORDRE_NIVEAUX.indexOf(x.a.niveau) - ORDRE_NIVEAUX.indexOf(y.a.niveau) || x.a.taux - y.a.taux);

    el.innerHTML = `<div class="page">
      <header class="page-tete">
        <div><h1>${esc(tx("Vue d'ensemble de la conformité", "Compliance overview"))}</h1>
          <p>${esc(tx(`${s.liste.length} système${s.liste.length > 1 ? "s" : ""} d'IA suivi${s.liste.length > 1 ? "s" : ""} · mis à jour ${relatif(derniere)}`, `${s.liste.length} AI system${s.liste.length > 1 ? "s" : ""} tracked · updated ${relatif(derniere)}`))}</p></div>
        <div class="page-actions">
          <a class="btn" href="/?nouvelle=1" data-lien>${icone("etincelle", "s14")}${esc(tx("Demander au Copilot", "Ask the Copilot"))}</a>
          <a class="btn btn-accent" href="/diagnostic?nouveau=1" data-lien>${icone("plus", "s14")}${esc(tx("Nouveau diagnostic", "New assessment"))}</a>
        </div>
      </header>

      <div class="kpis" style="--n:4">
        <div class="kpi"><div class="kpi-label">${icone("cpu", "s14")}${esc(tx("Systèmes inventoriés", "Systems in inventory"))}</div>
          <div class="kpi-valeur">${s.liste.length}</div>
          <div class="niveau-pile" style="margin-top:12px" aria-hidden="true">${ORDRE_NIVEAUX.filter((k) => s.parNiveau[k]).map((k) => `<span style="flex:${s.parNiveau[k]};--c:${NIVEAUX[k].couleur}" title="${esc(L(NIVEAUX[k].nom))} : ${s.parNiveau[k]}"></span>`).join("")}</div></div>
        <div class="kpi"><div class="kpi-label">${icone("rond_ok", "s14")}${esc(tx("Conformité globale", "Overall compliance"))}</div>
          <div class="kpi-valeur">${Math.round(s.taux * 100)}<small>%</small></div>
          ${progression(s.taux, couleurTaux(s.taux), true)}</div>
        <div class="kpi"><div class="kpi-label">${icone("alerte", "s14")}${esc(tx("Haut risque et interdits", "High-risk & prohibited"))}</div>
          <div class="kpi-valeur" style="color:${s.parNiveau.interdit ? "var(--r-interdit)" : "inherit"}">${s.parNiveau.haut + s.parNiveau.interdit}</div>
          <div class="kpi-sous">${esc(tx(`${s.parNiveau.haut} à haut risque · ${s.parNiveau.interdit} interdit${s.parNiveau.interdit > 1 ? "s" : ""}`, `${s.parNiveau.haut} high-risk · ${s.parNiveau.interdit} prohibited`))}</div></div>
        <div class="kpi"><div class="kpi-label">${icone("liste_ok", "s14")}${esc(tx("Obligations ouvertes", "Open obligations"))}</div>
          <div class="kpi-valeur">${s.ouvertes}<small>/${s.total}</small></div>
          <div class="kpi-sous" style="${applicablesOuvertes ? "color:var(--r-haut)" : ""}">${applicablesOuvertes ? icone("horloge", "s14") : ""}${esc(applicablesOuvertes
            ? tx(`${applicablesOuvertes} déjà applicable${applicablesOuvertes > 1 ? "s" : ""}`, `${applicablesOuvertes} already applicable`)
            : tx("aucune en retard", "none overdue"))}</div></div>
      </div>

      <div class="grille" style="margin-bottom:16px">
        <section class="carte s-4">
          <div class="carte-tete"><h2>${icone("cible")}${esc(tx("Score de conformité", "Compliance score"))}</h2><span class="sous">${esc(tx("obligations terminées", "obligations completed"))}</span></div>
          <div class="carte-corps" style="display:grid;justify-items:center;gap:16px">
            ${anneau(s.taux, { taille: 150, epaisseur: 12, label: tx("Conformité globale", "Overall compliance"), centre: `<b>${Math.round(s.taux * 100)}%</b><span>${esc(tx(`${s.faites} sur ${s.total}`, `${s.faites} of ${s.total}`))}</span>` })}
            <div style="display:grid;grid-template-columns:repeat(3,1fr);width:100%;text-align:center;border-top:1px solid var(--ligne);padding-top:14px">
              ${[[s.faites, tx("terminées", "done"), "var(--ok)"], [s.ouvertes - applicablesOuvertes, tx("à venir", "upcoming"), "var(--accent)"], [applicablesOuvertes, tx("applicables", "applicable now"), "var(--r-haut)"]]
                .map(([v, l, c]) => `<div><div style="font-size:18px;font-weight:600;font-variant-numeric:tabular-nums">${v}</div><div class="discret" style="font-size:11.5px;display:flex;align-items:center;justify-content:center;gap:5px"><span style="width:6px;height:6px;border-radius:50%;background:${c}"></span>${esc(l)}</div></div>`).join("")}
            </div>
          </div>
        </section>

        <section class="carte s-4">
          <div class="carte-tete"><h2>${icone("couches")}${esc(tx("Répartition des risques", "Risk distribution"))}</h2><a class="lien-carte" href="/obligations" data-lien>${esc(tx("Niveaux", "Levels"))}${icone("chevron_droite", "s14")}</a></div>
          <div class="carte-corps"><div class="donut-zone">
            ${donut(ORDRE_NIVEAUX.map((k) => ({ valeur: s.parNiveau[k], couleur: NIVEAUX[k].couleur, nom: L(NIVEAUX[k].nom) })), { taille: 128, epaisseur: 16, label: tx("Répartition par niveau de risque", "Distribution by risk level"), centre: `<b>${s.liste.length}</b><span>${esc(tx("systèmes", "systems"))}</span>` })}
            <ul class="legende">${ORDRE_NIVEAUX.map((k) => `<li style="--c:${NIVEAUX[k].couleur}"><span class="carre"></span><span class="nom">${esc(L(NIVEAUX[k].court))}</span><span class="val">${s.parNiveau[k]}</span><span class="pct">${pct(s.parNiveau[k] / s.liste.length)}</span></li>`).join("")}
              ${s.gpai ? `<li style="--c:var(--r-gpai)"><span class="carre" style="border-radius:50%"></span><span class="nom">${esc(tx("dont GPAI", "of which GPAI"))}</span><span class="val">${s.gpai}</span><span class="pct"></span></li>` : ""}</ul>
          </div></div>
        </section>

        <section class="carte s-4">
          <div class="carte-tete"><h2>${icone("calendrier")}${esc(tx("Échéances", "Deadlines"))}</h2><a class="lien-carte" href="/obligations" data-lien>${esc(tx("Calendrier", "Timeline"))}${icone("chevron_droite", "s14")}</a></div>
          <ul class="liste">${echeances(s)}</ul>
        </section>
      </div>

      <div class="grille" style="margin-bottom:16px">
        <section class="carte s-8">
          <div class="carte-tete"><h2>${icone("tableau")}${esc(tx("Carte de chaleur de la conformité", "Compliance heatmap"))}</h2>
            <div class="echelle"><span>0 %</span><span class="degrade"></span><span>100 %</span></div></div>
          <div class="carte-corps" style="overflow-x:auto">${heatmap(s)}</div>
        </section>
        <section class="carte s-4">
          <div class="carte-tete"><h2>${icone("ampoule")}${esc(tx("Recommandations", "Recommendations"))}</h2></div>
          <div>${recommandations(s)}</div>
        </section>
      </div>

      <div class="grille">
        <section class="carte s-8">
          <div class="carte-tete"><h2>${icone("alerte")}${esc(tx("Systèmes prioritaires", "Priority systems"))}</h2><a class="lien-carte" href="/systemes" data-lien>${esc(tx("Inventaire", "Inventory"))}${icone("chevron_droite", "s14")}</a></div>
          ${prioritaires.length ? `<ul class="liste">${prioritaires.slice(0, 6).map(({ s: x, a }) => `
            <li style="align-items:center">${iconeSysteme(a.niveau)}
              <div style="flex:1;min-width:0"><a class="titre" href="/systemes/${x.id}" data-lien style="color:var(--texte)">${esc(x.nom)}</a>
                <div class="detail">${a.prochaine ? `${esc(tx("Prochaine étape : ", "Next step: "))}${esc(L({ fr: a.prochaine.fr[0], en: a.prochaine.en[0] }))}` : esc(tx("Toutes les obligations sont remplies", "All obligations met"))}</div></div>
              <div style="width:150px;flex:none" class="progression-ligne">${progression(a.taux, couleurTaux(a.taux), true)}<span class="valeur">${pct(a.taux)}</span></div>
              <div class="droite" style="width:96px">${badgeNiveau(a.niveau)}</div></li>`).join("")}</ul>`
            : `<div class="vide" style="padding:28px">${icone("bouclier_ok", "s20")}<p style="margin:8px auto 0">${esc(tx("Aucun système à haut risque ni interdit dans l'inventaire.", "No high-risk or prohibited system in the inventory."))}</p></div>`}
          <div class="carte-separe carte-corps" style="padding-top:16px">
            <div class="kpi-label" style="margin-bottom:12px">${esc(tx("Avancement par domaine, tous systèmes confondus", "Progress by area, across all systems"))}</div>
            <div class="barres-h">${Object.entries(s.parCategorie).filter(([, v]) => v.total).map(([cat, v]) => `
              <div class="bh"><span class="bh-nom">${icone(CATEGORIES[cat].icone, "s14")} ${esc(L(CATEGORIES[cat]))}</span>
                <div class="bh-piste"><span style="width:${(v.faites / v.total) * 100}%;--c:${couleurTaux(v.faites / v.total)}"></span></div>
                <span class="bh-val">${v.faites}<small>/${v.total}</small></span></div>`).join("")}</div>
          </div>
        </section>
        <section class="carte s-4">
          <div class="carte-tete"><h2>${icone("historique")}${esc(tx("Activité récente", "Recent activity"))}</h2></div>
          ${activite()}
        </section>
      </div>
    </div>`;
  },
};

function echeances(s) {
  const aujourdhui = jour(new Date());
  const liste = DATES.slice(1);  // les quatre étapes d'application (l'entrée en vigueur n'impose rien)
  return liste.map((d, i) => {
    const passee = jour(d.date) < aujourdhui, prochaine = !passee && (i === 0 || jour(liste[i - 1].date) < aujourdhui);
    const concernes = s.liste.filter(({ a }) => a.obligations.some((o) => o.echeance === d.date && !o.faite)).length;
    return `<li>
      <div class="date-bloc ${passee ? "passee" : prochaine ? "prochaine" : ""}"><span class="mois">${esc(moisCourt(d.date))}</span><span class="jour">${new Date(d.date).getDate()}</span></div>
      <div style="min-width:0;flex:1"><div class="titre">${esc(L({ fr: d.fr[0], en: d.en[0] }))}</div>
        <div class="detail">${esc(new Date(d.date).getFullYear())} · ${esc(dureeJours(joursAvant(d.date)))}</div></div>
      <div class="droite">${concernes ? `<span class="badge ${passee ? "badge-ko" : "badge-neutre"}" title="${esc(tx("Systèmes avec des obligations ouvertes à cette date", "Systems with open obligations at this date"))}">${concernes} ${esc(tx("syst.", "sys."))}</span>` : `<span class="discret">${icone("coche", "s14")}</span>`}</div>
    </li>`;
  }).join("");
}

function heatmap(s) {
  const cats = Object.keys(CATEGORIES).filter((c) => s.parCategorie[c].total);
  const lignes = [...s.liste].sort((x, y) => ORDRE_NIVEAUX.indexOf(x.a.niveau) - ORDRE_NIVEAUX.indexOf(y.a.niveau) || x.a.taux - y.a.taux).slice(0, 10);
  return `<table class="heatmap" style="min-width:${180 + cats.length * 74}px">
    <thead><tr><th class="ligne-nom"></th>${cats.map((c) => `<th title="${esc(L(CATEGORIES[c]))}">${esc(L(CATEGORIES[c].court))}</th>`).join("")}<th>${esc(tx("Total", "Total"))}</th></tr></thead>
    <tbody>${lignes.map(({ s: x, a }) => `<tr>
      <th class="ligne-nom" scope="row"><a href="/systemes/${x.id}" data-lien title="${esc(x.nom)}"><span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:${NIVEAUX[a.niveau].couleur};margin-right:7px"></span>${esc(x.nom)}</a></th>
      ${cats.map((c) => {
        const v = a.parCategorie[c];
        return v.total ? `<td style="--fond-cellule:${fondCellule(v.faites / v.total)}" title="${esc(`${x.nom} · ${L(CATEGORIES[c])} : ${v.faites}/${v.total}`)}">${v.faites}/${v.total}</td>`
          : `<td class="na" title="${esc(tx("Non applicable", "Not applicable"))}">·</td>`;
      }).join("")}
      <td style="--fond-cellule:${fondCellule(a.taux)};font-weight:600">${Math.round(a.taux * 100)}%</td></tr>`).join("")}</tbody></table>
    ${s.liste.length > 10 ? `<p class="discret" style="font-size:12px;margin:10px 0 0">${esc(tx(`Les 10 systèmes les plus exposés sur ${s.liste.length}.`, `The 10 most exposed systems out of ${s.liste.length}.`))}</p>` : ""}`;
}

function recommandations(s) {
  const recos = [];
  for (const { s: x, a } of s.liste.filter(({ a }) => a.niveau === "interdit")) {
    recos.push({ c: "var(--r-interdit)", ic: "interdit", titre: tx(`Arrêter « ${x.nom} »`, `Stop “${x.nom}”`),
      texte: tx("Pratique interdite dans l'Union depuis le 2 février 2025.", "Prohibited practice in the Union since 2 February 2025."), ref: "article-5", lien: `/systemes/${x.id}` });
  }
  const sansLitteratie = s.liste.filter(({ a }) => a.niveau !== "interdit" && a.obligations.some((o) => o.id === "litteratie" && !o.faite)).length;
  if (sansLitteratie) recos.push({ c: "var(--r-limite)", ic: "utilisateurs", titre: tx("Former les équipes à l'IA", "Train teams on AI"),
    texte: tx(`Maîtrise de l'IA applicable depuis le 2 février 2025 : encore ouverte pour ${sansLitteratie} système${sansLitteratie > 1 ? "s" : ""}.`, `AI literacy applies since 2 February 2025: still open for ${sansLitteratie} system${sansLitteratie > 1 ? "s" : ""}.`), ref: "article-4" });
  const ouverts = s.liste.filter(({ a }) => a.niveau !== "interdit" && a.obligations.some((o) => !o.faite && o.id !== "litteratie"))
    .sort((x, y) => ORDRE_NIVEAUX.indexOf(x.a.niveau) - ORDRE_NIVEAUX.indexOf(y.a.niveau) || x.a.taux - y.a.taux);
  for (const { s: x, a } of ouverts.slice(0, 3)) {
    const o = a.obligations.find((y) => !y.faite && y.id !== "litteratie");
    recos.push({ c: NIVEAUX[a.niveau].couleur, ic: "fleche_droite", titre: `${x.nom}${tx(" : ", ": ")}${L({ fr: o.fr[0], en: o.en[0] })}`,
      texte: `${tx(`${a.ouvertes} obligation${a.ouvertes > 1 ? "s" : ""} ouverte${a.ouvertes > 1 ? "s" : ""}`, `${a.ouvertes} open obligation${a.ouvertes > 1 ? "s" : ""}`)} · ${joursAvant(o.echeance) < 0
      ? tx(`applicable depuis le ${dateCourte(o.echeance)}`, `applies since ${dateCourte(o.echeance)}`) : tx(`applicable ${dureeJours(joursAvant(o.echeance))}`, `applies ${dureeJours(joursAvant(o.echeance))}`)}`, ref: o.art, lien: `/systemes/${x.id}` });
  }
  if (!recos.length) recos.push({ c: "var(--ok)", ic: "bouclier_ok", titre: tx("Toutes les obligations sont remplies", "All obligations are met"),
    texte: tx("Réévaluez vos systèmes quand leur finalité ou leurs données changent.", "Re-assess your systems when their purpose or data change.") });
  return recos.slice(0, 5).map((r) => `<div class="reco" style="--c:${r.c}"><span class="reco-icone">${icone(r.ic, "s14")}</span>
    <div style="min-width:0;flex:1"><b>${r.lien ? `<a href="${r.lien}" data-lien style="color:var(--texte)">${esc(r.titre)}</a>` : esc(r.titre)}</b><p>${esc(r.texte)} ${r.ref ? refArticle(r.ref) : ""}</p></div></div>`).join("");
}

function activite() {
  const liste = activites().slice(0, 7);
  if (!liste.length) return `<p class="discret" style="padding:0 18px 18px">${esc(tx("Aucune activité pour l'instant.", "No activity yet."))}</p>`;
  const couleurs = { cree: "var(--accent)", reevalue: "var(--r-gpai)", faite: "var(--ok)", rouverte: "var(--r-limite)", supprime: "var(--r-interdit)" };
  return `<ul class="activite">${liste.map((x) => `<li style="--c:${couleurs[x.type] || "var(--texte-3)"}"><span class="pastille"></span>
    <div>${texteActivite(x)}</div><div class="quand">${esc(relatif(x.date))}</div></li>`).join("")}</ul>`;
}

// ---------------------------------------------------------------- Espace vide : prise en main
function rendreAccueil(el) {
  el.innerHTML = `<div class="page">
    <header class="page-tete"><div><h1>${esc(tx("Tableau de bord", "Dashboard"))}</h1>
      <p>${esc(tx("Votre centre de pilotage de la conformité à l'AI Act.", "Your AI Act compliance command centre."))}</p></div></header>

    <section class="carte accueil-espace" style="margin-bottom:16px">
      <div class="gauche">
        <p class="sur-titre">${icone("etincelle", "s14")}${esc(tx("Commencer", "Get started"))}</p>
        <h2>${esc(tx("Construisez votre cartographie de conformité", "Build your compliance map"))}</h2>
        <p>${esc(tx("Ce tableau de bord se remplit à partir de vos propres systèmes : aucun chiffre n'est inventé. Qualifiez un premier système pour voir apparaître son niveau de risque, ses obligations et ses échéances.", "This dashboard fills up from your own systems: no number is made up. Qualify a first system to see its risk level, obligations and deadlines."))}</p>
        <ol class="etapes-num">
          <li><div><b>${esc(tx("Inventorier", "Inventory"))}</b><span>${esc(tx("Cinq questions par système, fondées sur les articles 5, 6, 50 et 53.", "Five questions per system, based on Articles 5, 6, 50 and 53."))}</span></div></li>
          <li><div><b>${esc(tx("Suivre les obligations", "Track obligations"))}</b><span>${esc(tx("Une liste d'actions par système, chacune reliée à son article.", "An action list per system, each linked to its article."))}</span></div></li>
          <li><div><b>${esc(tx("Anticiper les échéances", "Anticipate deadlines"))}</b><span>${esc(tx("Les dates d'application de l'article 113, appliquées à vos systèmes.", "The Article 113 application dates, applied to your systems."))}</span></div></li>
        </ol>
        <div class="page-actions">
          <a class="btn btn-accent" href="/diagnostic?nouveau=1" data-lien>${icone("plus", "s14")}${esc(tx("Premier diagnostic", "First assessment"))}</a>
          <button type="button" class="btn" id="charger-exemples">${icone("couches", "s14")}${esc(tx("Explorer avec 5 exemples", "Explore with 5 samples"))}</button>
        </div>
      </div>
      <div class="droite">
        <div class="kpi-label" style="margin-bottom:14px">${esc(tx("Les niveaux de risque de l'AI Act", "The AI Act's risk levels"))}</div>
        <div class="pyramide">${ORDRE_NIVEAUX.map((k, i) => `<a class="pyramide-niveau" href="/obligations" data-lien style="--c:${NIVEAUX[k].couleur};--l:${46 + i * 18}%;text-decoration:none">${icone(NIVEAUX[k].icone, "s14")}${esc(L(NIVEAUX[k].nom))}</a>`).join("")}</div>
        <p class="discret" style="font-size:12.5px;margin:14px 0 0;text-align:center">${esc(tx("Plus le risque est élevé, plus les obligations sont lourdes.", "The higher the risk, the heavier the obligations."))} ${refArticle("article-6")}</p>
      </div>
    </section>

    <section class="carte" style="margin-bottom:16px">
      <div class="carte-tete"><h2>${icone("calendrier")}${esc(tx("Calendrier d'application", "Application timeline"))}</h2>${refArticle("article-113")}</div>
      <div class="carte-corps" style="padding-top:8px">${frise()}</div>
    </section>

    <div class="grille">
      ${[["/", "etincelle", tx("Poser une question", "Ask a question"), tx("Des réponses qui citent l'article exact du règlement.", "Answers that cite the exact article of the regulation.")],
         ["/obligations", "balance", tx("Comprendre les obligations", "Understand the obligations"), tx("Ce que chaque niveau de risque implique, par rôle.", "What each risk level entails, by role.")],
         ["/parcourir", "livre", tx("Lire le règlement", "Read the regulation"), tx(`${nombre(113)} articles, 13 annexes et 180 considérants.`, `${nombre(113)} articles, 13 annexes and 180 recitals.`)]]
        .map(([href, ic, titre, texte]) => `<a class="carte s-4" href="${href}" data-lien style="padding:18px;color:var(--texte);text-decoration:none;display:flex;gap:14px;align-items:flex-start">
          <span class="reco-icone" style="--c:var(--accent);width:34px;height:34px">${icone(ic)}</span><span><b style="display:block;font-weight:600">${esc(titre)}</b><span class="discret" style="font-size:13px">${esc(texte)}</span></span></a>`).join("")}
    </div>
  </div>`;
  $("#charger-exemples").addEventListener("click", () => {
    chargerExemples();
    toast(tx("5 systèmes d'exemple ajoutés", "5 sample systems added"));
    naviguer("/tableau-de-bord", { remplacer: true });
  });
}

