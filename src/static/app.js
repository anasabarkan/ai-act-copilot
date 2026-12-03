/* AI Act Copilot — point d'entrée : coque de l'application (barre latérale, en-tête, menus) et routeur.
   Application sans framework ni étape de build : modules ES chargés à la demande. */
import { $, $$, esc, tx, etat, stocke, api, icone, DEPOT, naviguer, surNavigation, toast, joursAvant, dateCourte, telechargerFichier } from "./js/noyau.js";
import { GROUPES_NAV } from "./js/navigation.js";
import { initPanneau, fermerPanneau, libellesPanneau } from "./js/panneau.js";
import { initPalette, ouvrir as ouvrirPalette, oublierSommaire } from "./js/palette.js";
import { systemes, surChangement, exporter, importer, reinitialiser, chargerExemples, supprimerExemples, aDesExemples } from "./js/espace.js";
import { DATES } from "./js/reglement.js";

const ROUTES = [
  [/^\/$/, "copilot"], [/^\/conversation\/([\w-]+)\/?$/, "copilot"],
  [/^\/tableau-de-bord\/?$/, "tableau"],
  [/^\/systemes\/?$/, "systemes"], [/^\/systemes\/([\w-]+)\/?$/, "systeme"],
  [/^\/diagnostic(?:\/([\w-]+))?\/?$/, "diagnostic"],
  [/^\/obligations\/?$/, "cadre"],
  [/^\/parcourir\/?$/, "texte"], [/^\/texte\/(.+?)\/?$/, "texte"],
  [/^\/evaluation\/?$/, "evaluation"], [/^\/a-propos\/?$/, "apropos"],
];
const MODULES = {
  copilot: () => import("./js/pages/copilot.js"), tableau: () => import("./js/pages/tableau.js"),
  systemes: () => import("./js/pages/systemes.js"), systeme: () => import("./js/pages/systemes.js"),
  diagnostic: () => import("./js/pages/diagnostic.js"), cadre: () => import("./js/pages/cadre.js"),
  texte: () => import("./js/pages/texte.js"), evaluation: () => import("./js/pages/evaluation.js"),
  apropos: () => import("./js/pages/apropos.js"), introuvable: () => import("./js/pages/introuvable.js"),
};
const NAV_ACTIVE = { systeme: "systemes" };

let pageActuelle = null, premierRendu = true, jeton = 0, courant = null;

// ---------------------------------------------------------------- Barre latérale
function prochaineEcheance() {
  return DATES.find((d) => joursAvant(d.date) >= 0) || null;
}

function rendreLaterale() {
  const nb = systemes().length;
  const actif = NAV_ACTIVE[pageActuelle] || pageActuelle;
  const p = prochaineEcheance();
  const s = etat.sante;
  $("#laterale").innerHTML = `
    <div class="laterale-tete">
      <a class="marque" href="/tableau-de-bord" data-lien>
        <span class="logo" aria-hidden="true">§</span>
        <span>AI Act Copilot<small>${esc(tx("Règlement (UE) 2024/1689", "Regulation (EU) 2024/1689"))}</small></span>
      </a>
    </div>
    <nav class="laterale-nav" aria-label="${esc(tx("Navigation principale", "Main navigation"))}">
      ${GROUPES_NAV().map((g) => `
        <div class="nav-titre">${esc(g.titre)}</div>
        ${g.pages.map((pg) => `<a class="nav-lien" href="${pg.href}" data-lien${pg.id === actif ? ' aria-current="page"' : ""}>
          ${icone(pg.icone)}<span>${esc(pg.nom)}</span>${pg.compteur && nb ? `<span class="nav-compteur">${nb}</span>` : ""}</a>`).join("")}`).join("")}
    </nav>
    <div class="laterale-pied">
      ${p ? `<a class="echeance-mini" href="/obligations" data-lien>
        <span class="etiquette">${icone("calendrier", "s14")}${esc(tx("Prochaine échéance", "Next milestone"))}</span>
        <b>${esc(p[etat.langue][0])}</b>
        <span class="jours">${esc(dateCourte(p.date))} · ${esc(tx(`J−${joursAvant(p.date)}`, `${joursAvant(p.date)} days left`))}</span></a>` : ""}
      <div class="statut-gen ${s ? (s.generation ? "ok" : "off") : ""}" title="${esc(s ? `${s.chunks} ${tx("passages indexés", "indexed passages")}` : "")}">
        <span class="point"></span>${esc(!s ? tx("Connexion…", "Connecting…") : s.generation ? tx("Génération active", "Generation online") : tx("Mode recherche seule", "Search-only mode"))}
      </div>
    </div>`;
}

function ouvrirLaterale(ouvrir) {
  $("#laterale").classList.toggle("ouverte", ouvrir);
  $("#voile-lateral").hidden = !ouvrir;
  if (ouvrir) $("#laterale .nav-lien")?.focus();
}

// ---------------------------------------------------------------- En-tête
function rendreEntete(fil = []) {
  const sombre = estSombre();
  $("#entete").innerHTML = `
    <button type="button" class="btn-icone menu-mobile" id="ouvrir-menu" aria-label="${esc(tx("Ouvrir la navigation", "Open navigation"))}">${icone("menu", "s18")}</button>
    <nav class="fil-ariane" aria-label="${esc(tx("Fil d'Ariane", "Breadcrumb"))}">
      ${fil.map((f, i) => i === fil.length - 1
        ? `<span aria-current="page">${esc(f.nom)}</span>`
        : `<a href="${f.href}" data-lien>${esc(f.nom)}</a><span class="sep">/</span>`).join("")}
    </nav>
    <div class="entete-outils">
      <button type="button" class="recherche-globale" id="ouvrir-palette" aria-label="${esc(tx("Rechercher", "Search"))}">
        ${icone("recherche", "s14")}<span>${esc(tx("Rechercher…", "Search…"))}</span><span class="kbd">${/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl"} K</span>
      </button>
      <div class="segment" role="group" aria-label="Langue / Language">
        <button type="button" data-langue="fr" aria-pressed="${etat.langue === "fr"}">FR</button>
        <button type="button" data-langue="en" aria-pressed="${etat.langue === "en"}">EN</button>
      </div>
      <button type="button" class="btn-icone" id="theme" aria-label="${esc(sombre ? tx("Passer en thème clair", "Switch to light theme") : tx("Passer en thème sombre", "Switch to dark theme"))}">${icone(sombre ? "soleil" : "lune", "s18")}</button>
      <div class="menu-zone">
        <button type="button" class="avatar" id="ouvrir-espace" aria-haspopup="menu" aria-expanded="false" aria-label="${esc(tx("Espace de travail", "Workspace"))}">${icone("personne", "s14")}</button>
        <div class="menu" id="menu-espace" role="menu" hidden></div>
      </div>
    </div>`;
  $("#ouvrir-menu").addEventListener("click", () => ouvrirLaterale(true));
  $("#ouvrir-palette").addEventListener("click", () => ouvrirPalette());
  $$("[data-langue]", $("#entete")).forEach((b) => b.addEventListener("click", () => changerLangue(b.dataset.langue)));
  $("#theme").addEventListener("click", basculerTheme);
  $("#ouvrir-espace").addEventListener("click", (e) => { e.stopPropagation(); basculerMenuEspace(); });
}

function basculerMenuEspace(ouvrir) {
  const menu = $("#menu-espace"), bouton = $("#ouvrir-espace");
  ouvrir = ouvrir ?? menu.hidden;
  bouton.setAttribute("aria-expanded", String(ouvrir));
  if (!ouvrir) { menu.hidden = true; return; }
  const nb = systemes().length, exemples = aDesExemples();
  menu.innerHTML = `
    <div class="menu-entete"><b>${esc(tx("Espace de travail local", "Local workspace"))}</b>
      <span>${esc(tx(`${nb} système${nb > 1 ? "s" : ""} · enregistré dans ce navigateur`, `${nb} system${nb === 1 ? "" : "s"} · stored in this browser`))}</span></div>
    <button class="menu-item" role="menuitem" data-m="exporter">${icone("telecharger")}${esc(tx("Exporter l'espace (JSON)", "Export workspace (JSON)"))}</button>
    <button class="menu-item" role="menuitem" data-m="importer">${icone("importer")}${esc(tx("Importer un espace", "Import a workspace"))}</button>
    <button class="menu-item" role="menuitem" data-m="exemples">${icone(exemples ? "corbeille" : "couches")}${esc(exemples ? tx("Retirer les systèmes d'exemple", "Remove sample systems") : tx("Charger des systèmes d'exemple", "Load sample systems"))}</button>
    <div class="menu-sep"></div>
    <a class="menu-item" role="menuitem" href="/api/docs" target="_blank" rel="noopener">${icone("code")}${esc(tx("Documentation de l'API", "API documentation"))}</a>
    <a class="menu-item" role="menuitem" href="${DEPOT}" target="_blank" rel="noopener">${icone("externe")}${esc(tx("Code source", "Source code"))}</a>
    <div class="menu-sep"></div>
    <button class="menu-item danger" role="menuitem" data-m="reinitialiser">${icone("corbeille")}${esc(tx("Réinitialiser l'espace", "Reset workspace"))}</button>
    <input type="file" accept="application/json,.json" id="fichier-import" hidden>`;
  menu.hidden = false;
  $(".menu-item", menu).focus();
  menu.onclick = (e) => {
    const b = e.target.closest("[data-m]");
    if (!b) return;
    const action = b.dataset.m;
    if (action === "importer") return $("#fichier-import").click();
    basculerMenuEspace(false);
    if (action === "exporter") {
      telechargerFichier(`ai-act-copilot-${new Date().toISOString().slice(0, 10)}.json`, exporter());
      toast(tx("Espace exporté", "Workspace exported"));
    } else if (action === "exemples") {
      if (exemples) { supprimerExemples(); toast(tx("Systèmes d'exemple retirés", "Sample systems removed")); }
      else { chargerExemples(); toast(tx("5 systèmes d'exemple ajoutés", "5 sample systems added")); naviguer("/tableau-de-bord"); return; }
      router();
    } else if (action === "reinitialiser") {
      if (confirm(tx("Supprimer tous les systèmes, l'activité et les conversations de cet espace ? Cette action est définitive.", "Delete all systems, activity and conversations in this workspace? This cannot be undone."))) {
        reinitialiser();
        toast(tx("Espace réinitialisé", "Workspace reset"));
        router();
      }
    }
  };
  $("#fichier-import").onchange = async (e) => {
    const f = e.target.files[0];
    basculerMenuEspace(false);
    if (!f) return;
    try {
      const n = importer(await f.text());
      toast(tx(`${n} système(s) importé(s)`, `${n} system(s) imported`));
      router();
    } catch {
      toast(tx("Fichier non reconnu", "Unrecognised file"), "alerte");
    }
  };
}

// ---------------------------------------------------------------- Thème et langue
function estSombre() {
  const t = document.documentElement.dataset.theme;
  return t ? t === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
}
function basculerTheme() {
  const nouveau = estSombre() ? "light" : "dark";
  document.documentElement.dataset.theme = nouveau;
  stocke.ecrire("theme", nouveau);
  rendreEntete(dernierFil);
}
function changerLangue(langue) {
  if (langue === etat.langue) return;
  etat.langue = langue;
  stocke.ecrire("langue", langue);
  document.documentElement.lang = langue;
  oublierSommaire();
  libellesPanneau();
  router({ defiler: false, langue: true });
}
document.addEventListener("basculer-theme", basculerTheme);
// Une page peut demander de recalculer le fil d'Ariane (ex. : une conversation vient de commencer)
document.addEventListener("rafraichir-entete", () => {
  if (!courant) return;
  dernierFil = courant.module.fil ? courant.module.fil(courant.params) : [{ nom: courant.module.titre(courant.params) }];
  rendreEntete(dernierFil);
});
document.addEventListener("basculer-langue", () => changerLangue(etat.langue === "fr" ? "en" : "fr"));

// ---------------------------------------------------------------- Routeur
let dernierFil = [];
function trouverRoute(chemin) {
  for (const [re, page] of ROUTES) {
    const m = chemin.match(re);
    if (m) return { page, params: m.slice(1).map((x) => (x ? decodeURIComponent(x) : x)) };
  }
  return { page: "introuvable", params: [] };
}

async function router({ defiler = true, langue = false } = {}) {
  const n = ++jeton;
  const { page, params } = trouverRoute(location.pathname);
  const requete = new URLSearchParams(location.search);
  const module = (await MODULES[page]()).default;
  if (n !== jeton) return;  // une navigation plus récente a eu lieu entre-temps
  const changement = page !== pageActuelle;
  pageActuelle = page;

  const contenu = $("#contenu");
  let zoneCopilot = $("#page-copilot"), zone = $("#page-courante");
  if (!zoneCopilot) {
    contenu.innerHTML = `<div id="page-copilot" hidden></div><div id="page-courante"></div>`;
    zoneCopilot = $("#page-copilot"); zone = $("#page-courante");
  }
  const copilot = page === "copilot";
  zoneCopilot.hidden = !copilot;
  zone.hidden = copilot;
  if (copilot) {
    zone.innerHTML = "";
    await module.afficher(zoneCopilot, params, requete, { langue });
  } else {
    await module.rendre(zone, params, requete, { langue });
  }
  if (n !== jeton) return;

  courant = { module, params };
  dernierFil = module.fil ? module.fil(params) : [{ nom: module.titre(params) }];
  document.title = `${module.titre(params)} · AI Act Copilot`;
  document.documentElement.lang = etat.langue;
  $("#saut").textContent = tx("Aller au contenu", "Skip to content");
  rendreEntete(dernierFil);
  rendreLaterale();
  if (defiler && !location.hash) scrollTo(0, 0);
  if (changement && !premierRendu && !copilot) contenu.focus({ preventScroll: true });
  premierRendu = false;
}

// Liens internes : navigation sans rechargement
document.addEventListener("click", (e) => {
  const a = e.target.closest("a[data-lien]");
  if (!a || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || a.target === "_blank") return;
  e.preventDefault();
  fermerPanneau(false);
  ouvrirLaterale(false);
  const href = a.getAttribute("href");
  if (href === location.pathname + location.search + location.hash) return;
  naviguer(href);
});
document.addEventListener("click", (e) => {
  if (!e.target.closest(".menu-zone")) $("#menu-espace") && !$("#menu-espace").hidden && basculerMenuEspace(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if ($("#menu-espace") && !$("#menu-espace").hidden) { basculerMenuEspace(false); $("#ouvrir-espace").focus(); }
  if ($("#laterale").classList.contains("ouverte")) ouvrirLaterale(false);
});
$("#voile-lateral").addEventListener("click", () => ouvrirLaterale(false));
addEventListener("popstate", () => router({ defiler: false }));
surNavigation(() => router());
surChangement(() => rendreLaterale());

// ---------------------------------------------------------------- Démarrage
initPanneau();
initPalette();
router({ defiler: false });
api("/api/sante").then(({ ok, donnees }) => {
  etat.sante = ok ? donnees : { generation: false, chunks: 0, hors_ligne: true };
  rendreLaterale();
  document.dispatchEvent(new CustomEvent("sante"));
});
