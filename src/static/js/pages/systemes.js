/* Systèmes d'IA : inventaire filtrable et fiche détaillée avec la liste des obligations à cocher. */
import { $, $$, esc, tx, L, etat, icone, naviguer, toast, refArticle, relatif, dateCourte, dateLongue, dureeJours, joursAvant, pct, normaliser, telechargerFichier } from "../noyau.js";
import { NIVEAUX, ORDRE_NIVEAUX, GPAI, ROLES, SECTEURS, CATEGORIES, DATE_PAR_ID } from "../reglement.js";
import { systemes, systeme, analyser, basculerObligation, supprimerSysteme, activites, texteActivite, chargerExemples } from "../espace.js";
import { anneau, progression, couleurTaux } from "../graphiques.js";

const filtres = { niveau: "tous", role: "tous", tri: "maj", q: "" };

export const badgeNiveau = (niveau) => `<span class="badge badge-${niveau}"><span class="point"></span>${esc(L(NIVEAUX[niveau].court))}</span>`;
export const badgeGpai = (gpai) => (gpai ? `<span class="badge badge-gpai"><span class="point"></span>${esc(gpai === "systemique" ? tx("GPAI systémique", "Systemic GPAI") : "GPAI")}</span>` : "");
export const iconeSysteme = (niveau, taille = "") => `<span class="systeme-icone" style="--c:${NIVEAUX[niveau].couleur}">${icone(NIVEAUX[niveau].icone, taille)}</span>`;

export default {
  titre: ([id]) => (id ? systeme(id)?.nom || tx("Système introuvable", "System not found") : tx("Systèmes d'IA", "AI systems")),
  fil: ([id]) => [{ nom: tx("Systèmes d'IA", "AI systems"), href: "/systemes" }, ...(id ? [{ nom: systeme(id)?.nom || "—" }] : [])],
  rendre(el, [id]) {
    if (id) return rendreFiche(el, id);
    return rendreListe(el);
  },
};

// ---------------------------------------------------------------- Inventaire
function rendreListe(el) {
  const liste = systemes();
  if (!liste.length) {
    el.innerHTML = `<div class="page">
      <header class="page-tete"><div><h1>${esc(tx("Systèmes d'IA", "AI systems"))}</h1>
        <p>${esc(tx("L'inventaire des systèmes d'IA de votre organisation, avec leur niveau de risque et l'avancement de leurs obligations.", "Your organisation's AI system inventory, with each system's risk level and obligation progress."))}</p></div></header>
      <div class="carte"><div class="vide">
        <div class="vide-icone">${icone("cpu", "s20")}</div>
        <h3>${esc(tx("Aucun système pour l'instant", "No systems yet"))}</h3>
        <p>${esc(tx("Qualifiez votre premier système en cinq questions : son niveau de risque et ses obligations seront calculés à partir du règlement.", "Qualify your first system in five questions: its risk level and obligations are derived from the regulation."))}</p>
        <div class="page-actions"><a class="btn btn-accent" href="/diagnostic?nouveau=1" data-lien>${icone("plus", "s14")}${esc(tx("Nouveau diagnostic", "New assessment"))}</a>
          <button type="button" class="btn" id="charger-exemples">${icone("couches", "s14")}${esc(tx("Charger des exemples", "Load samples"))}</button></div>
      </div></div></div>`;
    $("#charger-exemples").addEventListener("click", () => { chargerExemples(); toast(tx("5 systèmes d'exemple ajoutés", "5 sample systems added")); rendreListe(el); });
    return;
  }
  const analyses = liste.map((s) => ({ s, a: analyser(s) }));
  const compte = (n) => analyses.filter((x) => (n === "gpai" ? x.a.gpai : x.a.niveau === n)).length;
  el.innerHTML = `<div class="page">
    <header class="page-tete">
      <div><h1>${esc(tx("Systèmes d'IA", "AI systems"))}</h1>
        <p>${esc(tx(`${liste.length} système${liste.length > 1 ? "s" : ""} inventorié${liste.length > 1 ? "s" : ""}. Cliquez sur une ligne pour suivre ses obligations.`, `${liste.length} system${liste.length > 1 ? "s" : ""} in the inventory. Click a row to track its obligations.`))}</p></div>
      <div class="page-actions"><a class="btn btn-accent" href="/diagnostic?nouveau=1" data-lien>${icone("plus", "s14")}${esc(tx("Nouveau diagnostic", "New assessment"))}</a></div>
    </header>
    <div class="carte">
      <div class="barre-outils">
        <div class="input-icone">${icone("recherche", "s14")}<input class="input" id="sys-recherche" type="search" value="${esc(filtres.q)}" placeholder="${esc(tx("Rechercher un système", "Search systems"))}" aria-label="${esc(tx("Rechercher un système", "Search systems"))}"></div>
        <div class="filtres" role="group" aria-label="${esc(tx("Filtrer par niveau", "Filter by level"))}">
          <button type="button" class="puce" data-niveau="tous" aria-pressed="${filtres.niveau === "tous"}">${esc(tx("Tous", "All"))} <span class="compte">${liste.length}</span></button>
          ${ORDRE_NIVEAUX.map((n) => `<button type="button" class="puce" data-niveau="${n}" aria-pressed="${filtres.niveau === n}"><span class="badge-${n}" style="width:7px;height:7px;border-radius:50%;background:var(--c)"></span>${esc(L(NIVEAUX[n].court))} <span class="compte">${compte(n)}</span></button>`).join("")}
          ${compte("gpai") ? `<button type="button" class="puce" data-niveau="gpai" aria-pressed="${filtres.niveau === "gpai"}">GPAI <span class="compte">${compte("gpai")}</span></button>` : ""}
        </div>
        <div class="selecteurs">
          <select class="select" id="sys-role" aria-label="${esc(tx("Rôle", "Role"))}"><option value="tous">${esc(tx("Tous les rôles", "All roles"))}</option>
            ${Object.entries(ROLES).map(([k, v]) => `<option value="${k}"${filtres.role === k ? " selected" : ""}>${esc(L(v))}</option>`).join("")}</select>
          <select class="select" id="sys-tri" aria-label="${esc(tx("Trier", "Sort"))}">
            ${[["maj", tx("Modifiés récemment", "Recently updated")], ["risque", tx("Niveau de risque", "Risk level")], ["conformite", tx("Conformité croissante", "Least compliant first")], ["nom", tx("Nom", "Name")]]
              .map(([k, v]) => `<option value="${k}"${filtres.tri === k ? " selected" : ""}>${esc(v)}</option>`).join("")}</select>
        </div>
      </div>
      <div class="tableau-zone"><table class="tableau adaptatif">
        <thead><tr><th>${esc(tx("Système", "System"))}</th><th>${esc(tx("Niveau", "Level"))}</th><th>${esc(tx("Rôle", "Role"))}</th>
          <th>${esc(tx("Conformité", "Compliance"))}</th><th class="num">${esc(tx("À faire", "Open"))}</th><th>${esc(tx("Application", "Applies"))}</th><th>${esc(tx("Modifié", "Updated"))}</th></tr></thead>
        <tbody id="sys-lignes"></tbody></table></div>
    </div></div>`;

  const lignes = () => {
    const q = normaliser(filtres.q.trim());
    let l = analyses.filter(({ s, a }) => (filtres.niveau === "tous" || (filtres.niveau === "gpai" ? a.gpai : a.niveau === filtres.niveau))
      && (filtres.role === "tous" || s.reponses.role === filtres.role)
      && (!q || normaliser(`${s.nom} ${s.description} ${L(SECTEURS[s.secteur] || "")}`).includes(q)));
    const tri = {
      maj: (x, y) => y.s.maj.localeCompare(x.s.maj),
      nom: (x, y) => x.s.nom.localeCompare(y.s.nom),
      risque: (x, y) => ORDRE_NIVEAUX.indexOf(x.a.niveau) - ORDRE_NIVEAUX.indexOf(y.a.niveau) || x.a.taux - y.a.taux,
      conformite: (x, y) => x.a.taux - y.a.taux,
    }[filtres.tri];
    l = l.sort(tri);
    $("#sys-lignes").innerHTML = l.map(({ s, a }) => {
      const j = joursAvant(a.dateApplication);
      return `<tr class="cliquable" data-id="${s.id}">
        <td><div class="systeme-nom">${iconeSysteme(a.niveau)}<div style="min-width:0"><b><a href="/systemes/${s.id}" data-lien style="color:inherit">${esc(s.nom)}</a>${s.exemple ? ` <span class="badge badge-exemple" style="height:18px;font-size:11px">${esc(tx("exemple", "sample"))}</span>` : ""}</b>
          <span>${esc(s.description || L(SECTEURS[s.secteur] || SECTEURS.autre))}</span></div></div></td>
        <td data-label="${esc(tx("Niveau", "Level"))}">${badgeNiveau(a.niveau)} ${badgeGpai(a.gpai)}</td>
        <td data-label="${esc(tx("Rôle", "Role"))}" style="color:var(--texte-2)">${esc(L(ROLES[s.reponses.role]))}</td>
        <td data-label="${esc(tx("Conformité", "Compliance"))}" class="cellule-prog"><div class="progression-ligne">${progression(a.taux, couleurTaux(a.taux), true)}<span class="valeur">${pct(a.taux)}</span></div></td>
        <td data-label="${esc(tx("À faire", "Open"))}" class="num">${a.ouvertes ? `<b>${a.ouvertes}</b><span class="discret">/${a.total}</span>` : `<span style="color:var(--ok)">${icone("coche", "s14")}</span>`}</td>
        <td data-label="${esc(tx("Application", "Applies"))}"><span class="nombre">${esc(dateCourte(a.dateApplication))}</span>${j >= 0 ? `<div class="discret" style="font-size:11.5px">${esc(dureeJours(j))}</div>` : ""}</td>
        <td data-label="${esc(tx("Modifié", "Updated"))}" class="discret">${esc(relatif(s.maj))}</td></tr>`;
    }).join("") || `<tr><td colspan="7"><div class="vide" style="padding:28px">${esc(tx("Aucun système ne correspond à ces filtres.", "No system matches these filters."))}</div></td></tr>`;
  };
  lignes();
  $("#sys-recherche").addEventListener("input", (e) => { filtres.q = e.target.value; lignes(); });
  $("#sys-role").addEventListener("change", (e) => { filtres.role = e.target.value; lignes(); });
  $("#sys-tri").addEventListener("change", (e) => { filtres.tri = e.target.value; lignes(); });
  $$("[data-niveau]", el).forEach((b) => b.addEventListener("click", () => {
    filtres.niveau = b.dataset.niveau;
    $$("[data-niveau]", el).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    lignes();
  }));
  $("#sys-lignes").addEventListener("click", (e) => {
    const tr = e.target.closest("tr[data-id]");
    if (tr && !e.target.closest("a")) naviguer(`/systemes/${tr.dataset.id}`);
  });
}

// ---------------------------------------------------------------- Fiche d'un système
function rendreFiche(el, id) {
  const s = systeme(id);
  if (!s) {
    el.innerHTML = `<div class="page etroite"><div class="vide"><div class="vide-icone">${icone("cpu", "s20")}</div>
      <h3>${esc(tx("Système introuvable", "System not found"))}</h3><p>${esc(tx("Il a peut-être été supprimé, ou il a été créé dans un autre navigateur.", "It may have been deleted, or created in another browser."))}</p>
      <a class="btn" href="/systemes" data-lien>${esc(tx("Retour à l'inventaire", "Back to the inventory"))}</a></div></div>`;
    return;
  }
  const a = analyser(s), n = NIVEAUX[a.niveau];
  const parCat = {};
  for (const o of a.obligations) (parCat[o.cat] ||= []).push(o);
  const question = a.niveau === "haut"
    ? tx(`Quelles sont les obligations d'un ${L(ROLES[s.reponses.role]).toLowerCase()} d'un système d'IA à haut risque ?`, `What are the obligations of a ${L(ROLES[s.reponses.role]).toLowerCase()} of a high-risk AI system?`)
    : a.niveau === "interdit" ? tx("Quelles pratiques d'IA sont interdites ?", "Which AI practices are prohibited?")
    : a.niveau === "limite" ? tx("Quelles sont les obligations de transparence pour les systèmes d'IA ?", "What are the transparency obligations for AI systems?")
    : tx("Qu'est-ce que l'obligation de maîtrise de l'IA ?", "What is the AI literacy obligation?");

  el.innerHTML = `<div class="page">
    <div class="entete-systeme">
      ${iconeSysteme(a.niveau, "s20")}
      <div class="infos">
        <h1>${esc(s.nom)}</h1>
        <div class="badges">${badgeNiveau(a.niveau)} ${badgeGpai(a.gpai)}
          <span class="badge badge-neutre">${icone("personne", "s14")}${esc(L(ROLES[s.reponses.role]))}</span>
          <span class="badge badge-neutre">${icone("batiment", "s14")}${esc(L(SECTEURS[s.secteur] || SECTEURS.autre))}</span>
          ${s.exemple ? `<span class="badge badge-exemple">${esc(tx("Système d'exemple", "Sample system"))}</span>` : ""}</div>
        ${s.description ? `<p>${esc(s.description)}</p>` : ""}
      </div>
      <div class="page-actions">
        <a class="btn btn-petit" href="/?q=${encodeURIComponent(question)}" data-lien>${icone("etincelle", "s14")}${esc(tx("Demander au Copilot", "Ask the Copilot"))}</a>
        <a class="btn btn-petit" href="/diagnostic/${s.id}" data-lien>${icone("recommencer", "s14")}${esc(tx("Réévaluer", "Re-assess"))}</a>
        <button type="button" class="btn btn-petit btn-fantome" id="sys-exporter" aria-label="${esc(tx("Exporter", "Export"))}" title="${esc(tx("Exporter en JSON", "Export as JSON"))}">${icone("telecharger", "s14")}</button>
        <button type="button" class="btn btn-petit btn-fantome btn-danger" id="sys-supprimer" aria-label="${esc(tx("Supprimer", "Delete"))}" title="${esc(tx("Supprimer", "Delete"))}">${icone("corbeille", "s14")}</button>
      </div>
    </div>

    ${a.niveau === "interdit" ? `<div class="alerte erreur" style="margin-bottom:16px">${icone("interdit")}<span><b>${esc(tx("Ce système relève d'une pratique interdite.", "This system falls under a prohibited practice."))}</b> ${esc(tx("Il ne peut être ni mis sur le marché ni utilisé dans l'Union depuis le 2 février 2025. Les sanctions peuvent atteindre 35 M€ ou 7 % du chiffre d'affaires mondial.", "It may not be placed on the market or used in the Union since 2 February 2025. Fines can reach €35M or 7% of worldwide turnover."))} ${refArticle("article-99-par-3")}</span></div>` : ""}

    <div class="kpis" id="sys-kpis" style="--n:4"></div>

    <div class="grille">
      <section class="carte s-8" aria-labelledby="titre-obligations">
        <div class="carte-tete"><h2 id="titre-obligations">${icone("liste_ok")}${esc(tx("Obligations", "Obligations"))} <span class="sous" id="sys-compte"></span></h2>
          <a class="lien-carte" href="/obligations" data-lien>${esc(tx("Comprendre les obligations", "Understand the obligations"))}${icone("chevron_droite", "s14")}</a></div>
        <div class="carte-corps plein carte-separe">
          ${Object.entries(parCat).map(([cat, liste]) => `
            <details class="obligations-cat" open data-cat="${cat}">
              <summary>${icone("chevron_droite", "s14 chevron")}${icone(CATEGORIES[cat].icone, "s14")}<b>${esc(L(CATEGORIES[cat]))}</b>
                <span class="progression-cat"></span><span class="compte"></span></summary>
              ${liste.map((o) => `
                <div class="obligation${o.faite ? " faite" : ""}" data-obligation="${o.id}">
                  <input type="checkbox" class="case" id="o-${o.id}" data-basculer="${o.id}"${o.faite ? " checked" : ""}>
                  <label class="corps" for="o-${o.id}"><b>${esc(L({ fr: o.fr[0], en: o.en[0] }))}</b><p>${esc(L({ fr: o.fr[1], en: o.en[1] }))}</p></label>
                  <div class="meta">${refArticle(o.art)}<span class="discret mono" style="font-size:11px" title="${esc(tx("Date d'application", "Application date"))}">${esc(dateCourte(o.echeance))}</span></div>
                </div>`).join("")}
            </details>`).join("")}
        </div>
      </section>

      <div class="s-4" style="display:grid;gap:16px;align-content:start">
        <section class="carte">
          <div class="carte-tete"><h2>${icone("cible")}${esc(tx("Classification", "Classification"))}</h2>${refArticle(n.article)}</div>
          <div class="carte-corps">
            <div class="jauge" aria-hidden="true">${[...ORDRE_NIVEAUX].reverse().map((k) => `<span class="${k === a.niveau ? "on" : ""}" style="--c:${NIVEAUX[k].couleur}"></span>`).join("")}</div>
            <div class="jauge-legende">${[...ORDRE_NIVEAUX].reverse().map((k) => `<span class="${k === a.niveau ? "on" : ""}">${esc(L(NIVEAUX[k].court))}</span>`).join("")}</div>
            <ul class="motifs" style="margin-top:16px">${a.motifs.map((m) => `<li style="--c:${m.ton === "gpai" ? GPAI.couleur : NIVEAUX[m.ton]?.couleur}">${icone("chevron_droite", "s14")}<span>${esc(L(m))} ${refArticle(m.article)}</span></li>`).join("")}</ul>
          </div>
        </section>
        <section class="carte">
          <div class="carte-tete"><h2>${icone("graphique")}${esc(tx("Avancement par domaine", "Progress by area"))}</h2></div>
          <div class="carte-corps"><div class="barres-h" id="sys-categories"></div></div>
        </section>
        <section class="carte">
          <div class="carte-tete"><h2>${icone("historique")}${esc(tx("Activité", "Activity"))}</h2></div>
          <ul class="activite" id="sys-activite"></ul>
        </section>
      </div>
    </div></div>`;

  majFiche(s.id);
  $$("[data-basculer]", el).forEach((c) => c.addEventListener("change", () => {
    const faite = basculerObligation(s.id, c.dataset.basculer);
    c.closest(".obligation").classList.toggle("faite", faite);
    majFiche(s.id);
  }));
  $("#sys-supprimer").addEventListener("click", () => {
    if (!confirm(tx(`Supprimer « ${s.nom} » de l'inventaire ? Son suivi sera perdu.`, `Delete “${s.nom}” from the inventory? Its progress will be lost.`))) return;
    supprimerSysteme(s.id);
    toast(tx("Système supprimé", "System deleted"));
    naviguer("/systemes");
  });
  $("#sys-exporter").addEventListener("click", () => {
    const nom = s.nom.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    telechargerFichier(`${nom || "systeme"}.json`, JSON.stringify({ ...s, classement: { niveau: a.niveau, gpai: a.gpai, motifs: a.motifs.map((m) => ({ texte: L(m), article: m.article })) },
      obligations: a.obligations.map((o) => ({ id: o.id, titre: L({ fr: o.fr[0], en: o.en[0] }), article: o.art, faite: o.faite, application: o.echeance })) }, null, 2));
  });
}

/** Met à jour les indicateurs de la fiche après qu'une obligation a été cochée. */
function majFiche(id) {
  const s = systeme(id), a = analyser(s);
  const j = joursAvant(a.dateApplication);
  $("#sys-kpis").innerHTML = `
    <div class="kpi" style="display:flex;align-items:center;gap:16px">${anneau(a.taux, { taille: 64, epaisseur: 7, centre: `<b style="font-size:14px">${pct(a.taux)}</b>`, label: tx("Conformité", "Compliance") })}
      <div><div class="kpi-label">${esc(tx("Conformité", "Compliance"))}</div><div class="kpi-sous" style="margin-top:4px">${esc(tx(`${a.faites} sur ${a.total} obligations`, `${a.faites} of ${a.total} obligations`))}</div></div></div>
    <div class="kpi"><div class="kpi-label">${icone("liste_ok", "s14")}${esc(tx("À faire", "Open"))}</div><div class="kpi-valeur">${a.ouvertes}<small>/${a.total}</small></div>
      <div class="kpi-sous">${esc(a.ouvertes ? tx("obligations restantes", "obligations remaining") : tx("tout est fait", "all done"))}</div></div>
    <div class="kpi"><div class="kpi-label">${icone("calendrier", "s14")}${esc(tx("Date d'application", "Application date"))}</div><div class="kpi-valeur" style="font-size:20px">${esc(dateLongue(a.dateApplication))}</div>
      <div class="kpi-sous">${esc(L({ fr: DATE_PAR_ID[a.echeance].fr[0], en: DATE_PAR_ID[a.echeance].en[0] }))} · ${esc(dureeJours(j))}</div></div>
    <div class="kpi"><div class="kpi-label">${icone("fleche_droite", "s14")}${esc(tx("Prochaine action", "Next action"))}</div>
      ${a.prochaine ? `<div style="font-weight:600;margin-top:6px;line-height:1.35">${esc(L({ fr: a.prochaine.fr[0], en: a.prochaine.en[0] }))}</div><div class="kpi-sous">${refArticle(a.prochaine.art)}</div>`
        : `<div style="font-weight:600;margin-top:6px;color:var(--ok)">${esc(tx("Aucune", "None"))}</div><div class="kpi-sous">${esc(tx("Pensez à réévaluer en cas de changement.", "Re-assess if the system changes."))}</div>`}</div>`;
  $("#sys-compte").textContent = `${a.faites}/${a.total}`;
  for (const [cat, v] of Object.entries(a.parCategorie)) {
    const d = $(`details[data-cat="${cat}"]`);
    if (!d) continue;
    $(".compte", d).textContent = `${v.faites}/${v.total}`;
    $(".progression-cat", d).innerHTML = progression(v.faites / v.total, couleurTaux(v.faites / v.total), true);
  }
  $("#sys-categories").innerHTML = Object.entries(a.parCategorie).filter(([, v]) => v.total).map(([cat, v]) => `
    <div class="bh" style="grid-template-columns:minmax(0,1fr) 40px"><span class="bh-nom" style="grid-column:1/-1">${esc(L(CATEGORIES[cat]))}</span>
      <div class="bh-piste"><span style="width:${(v.faites / v.total) * 100}%;--c:${couleurTaux(v.faites / v.total)}"></span></div><span class="bh-val">${v.faites}/${v.total}</span></div>`).join("");
  const act = activites().filter((x) => x.systeme === id).slice(0, 6);
  $("#sys-activite").innerHTML = act.length ? act.map((x) => `<li style="--c:${x.type === "faite" ? "var(--ok)" : x.type === "cree" ? "var(--accent)" : "var(--texte-3)"}">
    <span class="pastille"></span><div>${texteActivite(x)}</div><div class="quand">${esc(relatif(x.date))}</div></li>`).join("")
    : `<li class="discret" style="padding-left:0">${esc(tx("Aucune activité.", "No activity."))}</li>`;
}
