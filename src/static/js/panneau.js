/* Panneau latéral qui affiche un passage officiel du règlement (citation, source, article d'une règle). */
import { $, $$, esc, tx, api, etat, icone, naviguer, toast } from "./noyau.js";

let focusAvant = null, sourceActuelle = null;

/** Texte officiel : ligne d'en-tête retirée, alinéas a), i) indentés. */
export function rendreTexteOfficiel(texte, sansEntete = true) {
  let lignes = texte.split("\n");
  if (sansEntete && /^(Article|Annexe)\s|^Considérant/.test(lignes[0])) lignes = lignes.slice(1);
  return lignes.filter((l) => l.trim()).map((l) => {
    const classe = /^[ivx]+\)\s/.test(l) ? "alinea2" : /^([a-z]\)|—|–)\s/.test(l) ? "alinea" : "";
    return `<p${classe ? ` class="${classe}"` : ""}>${esc(l)}</p>`;
  }).join("");
}

/** Titre affichable d'une source : les considérants n'ont pas de titre, on montre le début du texte. */
export function titreSource(s) {
  if (s.titre && s.titre !== s.libelle && !/^(Considérant|Recital) \d+$/.test(s.titre)) return s.titre;
  const lignes = s.texte.split("\n");
  if (/^(Article|Annexe)\s/.test(lignes[0])) lignes.shift();
  const corps = lignes.join(" ").replace(/^\(\d+\)\s*/, "");
  return corps.slice(0, 110) + (corps.length > 110 ? "…" : "");
}

export const noteLangue = () => etat.langue === "en"
  ? `<p class="note-langue">${icone("globe", "s14")}Official text in French — the version indexed by the assistant.</p>` : "";

export async function ouvrirPanneau(source, declencheur) {
  if (typeof source === "string") {
    const { ok, donnees } = await api(`/api/texte/${encodeURIComponent(source)}?langue=${etat.langue}`);
    if (!ok) return toast(tx("Ce passage est introuvable.", "This passage could not be found."), "alerte");
    source = donnees;
  }
  sourceActuelle = source;
  focusAvant = declencheur || document.activeElement;
  $("#panneau-libelle").textContent = source.libelle;
  $("#panneau-titre").textContent = source.titre === source.libelle ? "" : source.titre;
  $("#panneau-texte").innerHTML = noteLangue() + rendreTexteOfficiel(source.texte);
  const article = source.parent || source.id;
  $("#panneau-article").href = `/texte/${article}${source.parent ? "#" + source.id : ""}`;
  $("#panneau-eurlex").href = source.lien;
  libellesPanneau();
  $("#panneau").hidden = $("#voile").hidden = false;
  $("#panneau-texte").scrollTop = 0;
  $("#panneau-fermer").focus();
}

export function libellesPanneau() {
  $("#panneau-fermer").innerHTML = icone("fermer", "s18");
  $("#panneau-fermer").setAttribute("aria-label", tx("Fermer", "Close"));
  $("#panneau-article").innerHTML = `${icone("livre", "s14")}${esc(tx("Lire dans le règlement", "Open in the regulation"))}`;
  $("#panneau-demander").innerHTML = `${icone("message", "s14")}${esc(tx("Demander au Copilot", "Ask the Copilot"))}`;
  $("#panneau-eurlex").innerHTML = `EUR-Lex${icone("externe", "s14")}`;
}

export function fermerPanneau(rendreFocus = true) {
  if ($("#panneau").hidden) return false;
  $("#panneau").hidden = $("#voile").hidden = true;
  if (rendreFocus && focusAvant && document.contains(focusAvant)) focusAvant.focus();
  return true;
}

export function initPanneau() {
  libellesPanneau();
  $("#panneau-fermer").addEventListener("click", () => fermerPanneau());
  $("#voile").addEventListener("click", () => fermerPanneau());
  $("#panneau-demander").addEventListener("click", () => {
    const s = sourceActuelle;
    fermerPanneau(false);
    if (!s) return;
    const lib = etat.langue === "fr" ? s.libelle.replace(/^Art\./, "l'article") : s.libelle;
    naviguer(`/?q=${encodeURIComponent(tx(`Que prévoit ${lib} ?`, `What does ${lib} say?`))}`);
  });
  document.addEventListener("keydown", (e) => {
    if ($("#panneau").hidden) return;
    if (e.key === "Escape") { e.stopPropagation(); fermerPanneau(); }
    if (e.key === "Tab") {  // garder le focus dans le panneau
      const f = $$("#panneau button, #panneau a[href]");
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); }
      else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); }
    }
  });
  // N'importe quel élément [data-article] de l'application ouvre le passage correspondant
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-article]");
    if (!el) return;
    e.preventDefault();
    e.stopPropagation();
    ouvrirPanneau(el.dataset.article, el);
  });
}
