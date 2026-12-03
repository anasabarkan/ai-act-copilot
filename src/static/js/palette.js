/* Palette de commandes (Ctrl/⌘ K) : aller à une page, ouvrir un article, un système, une conversation, ou poser une question. */
import { $, $$, esc, tx, L, icone, apiCache, etat, naviguer, normaliser } from "./noyau.js";
import { systemes, conversations, analyser } from "./espace.js";
import { NIVEAUX } from "./reglement.js";
import { PAGES_NAV } from "./navigation.js";

let ouverte = false, elements = [], selection = 0, focusAvant = null, sommaire = null;

export function initPalette() {
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); ouverte ? fermer() : ouvrir(); }
  });
}

export async function ouvrir() {
  if (ouverte) return;
  ouverte = true;
  focusAvant = document.activeElement;
  $("#palette-zone").innerHTML = `
    <div class="palette-voile" id="palette-voile">
      <div class="palette" role="dialog" aria-modal="true" aria-label="${esc(tx("Recherche", "Search"))}">
        <div class="palette-champ">${icone("recherche", "s18")}
          <input id="palette-champ" type="text" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="true" aria-controls="palette-liste"
            placeholder="${esc(tx("Rechercher un article, un système, une page… ou poser une question", "Search articles, systems, pages… or ask a question"))}">
          <span class="kbd">Esc</span></div>
        <div class="palette-liste" id="palette-liste" role="listbox"></div>
        <div class="palette-pied"><span><span class="kbd">↑</span><span class="kbd">↓</span>${esc(tx("naviguer", "navigate"))}</span>
          <span><span class="kbd">↵</span>${esc(tx("ouvrir", "open"))}</span><span><span class="kbd">Esc</span>${esc(tx("fermer", "close"))}</span></div>
      </div>
    </div>`;
  const champ = $("#palette-champ");
  champ.addEventListener("input", () => { selection = 0; rendre(champ.value); });
  champ.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); selection = Math.min(selection + 1, elements.length - 1); marquer(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); selection = Math.max(selection - 1, 0); marquer(); }
    else if (e.key === "Enter") { e.preventDefault(); executer(elements[selection]); }
    else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); fermer(); }
    else if (e.key === "Tab") e.preventDefault();
  });
  $("#palette-voile").addEventListener("mousedown", (e) => { if (e.target.id === "palette-voile") fermer(); });
  $("#palette-liste").addEventListener("click", (e) => {
    const el = e.target.closest("[data-i]");
    if (el) executer(elements[+el.dataset.i]);
  });
  $("#palette-liste").addEventListener("mousemove", (e) => {
    const el = e.target.closest("[data-i]");
    if (el && +el.dataset.i !== selection) { selection = +el.dataset.i; marquer(false); }
  });
  champ.focus();
  rendre("");
  if (!sommaire) {
    const r = await apiCache(`/api/sommaire?langue=${etat.langue}`);
    if (r.ok) { sommaire = { langue: etat.langue, ...r.donnees }; if (ouverte) rendre(champ.value); }
  }
}

export function fermer() {
  if (!ouverte) return;
  ouverte = false;
  $("#palette-zone").innerHTML = "";
  if (focusAvant && document.contains(focusAvant)) focusAvant.focus();
}

function articles() {
  if (!sommaire) return [];
  return [...sommaire.chapitres.flatMap((c) => c.articles), ...sommaire.annexes];
}

function rendre(requete) {
  const q = normaliser(requete.trim());
  const garde = (texte) => !q || normaliser(texte).includes(q);
  const groupes = [];

  if (q.length >= 3) {
    groupes.push([tx("Copilot", "Copilot"), [{ icone: "etincelle", texte: tx(`Demander : « ${requete.trim()} »`, `Ask: “${requete.trim()}”`), action: () => naviguer(`/?nouvelle=1&envoyer=1&q=${encodeURIComponent(requete.trim())}`) }]]);
  }
  const num = q.match(/^(?:art(?:icle)?\.?\s*)?(\d{1,3})$/);
  const arts = articles().filter((a) => (num ? a.id === `article-${num[1]}` : q && garde(`${a.libelle} ${a.titre}`))).slice(0, 7)
    .map((a) => ({ icone: "fichier", lib: a.libelle, texte: a.titre, action: () => naviguer(`/texte/${a.id}`) }));
  if (arts.length) groupes.push([tx("Règlement", "Regulation"), arts]);

  const sys = systemes().filter((s) => garde(`${s.nom} ${s.description}`)).slice(0, 5).map((s) => {
    const n = NIVEAUX[analyser(s).niveau];
    return { icone: n.icone, texte: s.nom, fin: L(n.court), action: () => naviguer(`/systemes/${s.id}`) };
  });
  if (sys.length) groupes.push([tx("Systèmes d'IA", "AI systems"), sys]);

  const pages = PAGES_NAV().filter((p) => garde(p.nom)).map((p) => ({ icone: p.icone, texte: p.nom, action: () => naviguer(p.href) }));
  const actions = [
    { icone: "diagnostic", texte: tx("Nouveau diagnostic de risque", "New risk assessment"), action: () => naviguer("/diagnostic") },
    { icone: "nouveau", texte: tx("Nouvelle conversation", "New conversation"), action: () => naviguer("/?nouvelle=1") },
    { icone: "lune", texte: tx("Changer de thème", "Toggle theme"), action: () => document.dispatchEvent(new CustomEvent("basculer-theme")) },
    { icone: "globe", texte: etat.langue === "fr" ? "Switch to English" : "Passer en français", action: () => document.dispatchEvent(new CustomEvent("basculer-langue")) },
  ].filter((a) => garde(a.texte));
  if (pages.length || actions.length) groupes.push([tx("Navigation et actions", "Navigation & actions"), [...pages, ...actions]]);

  const convs = conversations().filter((c) => q && garde(c.titre)).slice(0, 5)
    .map((c) => ({ icone: "message", texte: c.titre, action: () => naviguer(`/conversation/${c.id}`) }));
  if (convs.length) groupes.push([tx("Conversations", "Conversations"), convs]);

  elements = groupes.flatMap(([, items]) => items);
  let i = 0;
  $("#palette-liste").innerHTML = groupes.length ? groupes.map(([titre, items]) => `
    <div class="palette-groupe">${esc(titre)}</div>
    ${items.map((it) => `<div class="palette-item" role="option" id="palette-${i}" data-i="${i++}">${icone(it.icone)}
      ${it.lib ? `<span class="lib">${esc(it.lib)}</span>` : ""}<span class="txt">${esc(it.texte)}</span>
      ${it.fin ? `<span class="fin">${esc(it.fin)}</span>` : ""}</div>`).join("")}`).join("")
    : `<div class="vide" style="padding:28px">${esc(tx("Aucun résultat.", "No results."))}</div>`;
  marquer(false);
}

function marquer(defiler = true) {
  $$(".palette-item").forEach((el) => el.setAttribute("aria-selected", String(+el.dataset.i === selection)));
  const el = $(`#palette-${selection}`);
  $("#palette-champ")?.setAttribute("aria-activedescendant", el ? el.id : "");
  if (el && defiler) el.scrollIntoView({ block: "nearest" });
}

function executer(item) {
  if (!item) return;
  fermer();
  item.action();
}

/** À appeler quand la langue change : le sommaire doit être rechargé. */
export function oublierSommaire() { sommaire = null; }
