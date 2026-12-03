/* Texte du règlement : sommaire filtrable et lecture article par article, paragraphes adressables. */
import { $, $$, esc, tx, etat, api, apiCache, icone, naviguer, copier, normaliser } from "../noyau.js";
import { rendreTexteOfficiel, noteLangue } from "../panneau.js";

let actuel = "", donnees = null, filtre = "";

/** « Chapitre II — PRATIQUES INTERDITES EN MATIÈRE D'IA » -> « Chapitre II — Pratiques interdites en matière d'IA » */
export function joliChapitre(titre) {
  const [tete, ...reste] = titre.split(" — ");
  if (!reste.length) return titre;
  let corps = reste.join(" — ");
  if (corps !== corps.toUpperCase()) return titre;
  corps = corps.toLowerCase().replace(/(^|[\s’'(])(ia|ue|ce|pme)(?=[\s’',.)]|$)/g, (_, a, b) => a + b.toUpperCase());
  return `${tete} — ${corps.charAt(0).toUpperCase()}${corps.slice(1)}`;
}

const CLES = [
  ["article-3", { fr: "Définitions", en: "Definitions" }], ["article-5", { fr: "Pratiques interdites", en: "Prohibited practices" }],
  ["article-6", { fr: "Classification à haut risque", en: "High-risk classification" }], ["annexe-III", { fr: "Cas d'usage à haut risque", en: "High-risk use cases" }],
  ["article-26", { fr: "Obligations des déployeurs", en: "Deployer obligations" }], ["article-50", { fr: "Obligations de transparence", en: "Transparency obligations" }],
  ["article-53", { fr: "Modèles à usage général", en: "General-purpose models" }], ["article-99", { fr: "Sanctions", en: "Penalties" }],
  ["article-113", { fr: "Entrée en application", en: "Application dates" }], ["article-4", { fr: "Maîtrise de l'IA", en: "AI literacy" }],
];

export default {
  titre: ([id]) => (id && donnees?.id === id ? `${donnees.libelle} — ${donnees.titre}` : tx("Texte du règlement", "Regulation text")),
  fil: ([id]) => [{ nom: tx("Texte du règlement", "Regulation text"), href: "/parcourir" }, ...(id && donnees?.id === id ? [{ nom: donnees.libelle }] : [])],
  async rendre(el, [id = ""], requete, { langue } = {}) {
    if (!$(".lecteur", el) || langue) {
      el.innerHTML = `
        <div class="lecteur">
          <aside class="sommaire replie" aria-label="${esc(tx("Sommaire du règlement", "Table of contents"))}">
            <div class="sommaire-filtre">
              <div class="input-icone">${icone("recherche", "s14")}
                <input class="input" id="filtre" type="search" autocomplete="off" style="height:32px;font-size:13px" value="${esc(filtre)}"
                  placeholder="${esc(tx("Filtrer : « données », « 50 »…", "Filter: “data”, “50”…"))}" aria-label="${esc(tx("Filtrer le sommaire", "Filter the table of contents"))}">
              </div>
            </div>
            <div class="sommaire-liste" id="sommaire-liste"><div style="padding:8px"><div class="squelette"></div><div class="squelette" style="width:70%"></div></div></div>
          </aside>
          <article class="lecture" id="lecture" tabindex="-1"></article>
        </div>`;
      $("#filtre", el).addEventListener("focus", () => $(".sommaire", el).classList.remove("replie"));
      $("#filtre", el).addEventListener("input", (e) => {
        filtre = e.target.value;
        $(".sommaire", el).classList.remove("replie");
        rendreSommaire();
      });
    }
    actuel = id;
    if (id) $(".sommaire", el).classList.add("replie");
    await Promise.all([rendreSommaire(), rendreLecture(id)]);
  },
};

async function sommaire() {
  const r = await apiCache(`/api/sommaire?langue=${etat.langue}`);
  return r.ok ? r.donnees : null;
}

async function rendreSommaire() {
  const s = await sommaire();
  const liste = $("#sommaire-liste");
  if (!liste) return;
  if (!s) { liste.innerHTML = `<p class="discret" style="padding:8px 10px">${esc(tx("Sommaire indisponible.", "Table of contents unavailable."))}</p>`; return; }
  const f = normaliser(filtre.trim());
  const nombre = f.match(/^(?:art(?:icle)?\.?\s*)?(\d+)$/);
  const garde = (e) => !f || (nombre ? e.id === `article-${nombre[1]}` : normaliser(`${e.libelle} ${e.titre || ""} ${e.apercu || ""}`).includes(f));
  const lien = (e) => `<li><a href="/texte/${e.id}" data-lien${e.id === actuel ? ' aria-current="page"' : ""}><b>${esc(e.libelle)}</b><span>${esc(e.titre || e.apercu)}</span></a></li>`;
  const groupe = (titre, elements, ouvert) => {
    const garder = elements.filter(garde);
    if (!garder.length) return "";
    return `<details${ouvert || f ? " open" : ""}><summary>${icone("chevron_droite", "s14")}<span>${esc(titre)}</span></summary><ul>${garder.map(lien).join("")}</ul></details>`;
  };
  let html = s.chapitres.map((c) => groupe(c.titre === "—" ? tx("Dispositions", "Provisions") : joliChapitre(c.titre), c.articles, c.articles.some((a) => a.id === actuel))).join("");
  html += groupe(tx("Annexes", "Annexes"), s.annexes, s.annexes.some((a) => a.id === actuel));
  html += groupe(tx("Considérants (préambule)", "Recitals (preamble)"), s.considerants, s.considerants.some((a) => a.id === actuel));
  liste.innerHTML = html || `<p class="discret" style="padding:8px 10px">${esc(tx("Aucun résultat.", "No results."))}</p>`;
  const courant = $('[aria-current="page"]', liste);
  if (courant && !f) courant.scrollIntoView({ block: "nearest" });
}

async function rendreLecture(id) {
  const lecture = $("#lecture");
  if (!id) {
    donnees = null;
    const s = await sommaire();
    const nbArticles = s ? s.chapitres.reduce((n, c) => n + c.articles.length, 0) : 113;
    lecture.innerHTML = `
      <div class="lecture-vide">
        <p class="sur-titre">${icone("institution", "s14")}${esc(tx("Journal officiel de l'UE, 12 juillet 2024", "Official Journal of the EU, 12 July 2024"))}</p>
        <h1>${esc(tx("Règlement (UE) 2024/1689 sur l'intelligence artificielle", "Regulation (EU) 2024/1689 on artificial intelligence"))}</h1>
        <p>${esc(tx("Le texte complet, découpé tel que l'assistant le cite : chaque article, paragraphe et définition a sa propre adresse. Choisissez un article dans le sommaire, ou tapez son numéro.", "The full text, split the way the assistant cites it: every article, paragraph and definition has its own address. Pick an article in the table of contents, or type its number."))}</p>
        <div class="chiffres">
          <a href="/texte/article-1" data-lien><b>${nbArticles}</b><span>${esc(tx("articles en 13 chapitres", "articles in 13 chapters"))}</span></a>
          <a href="/texte/annexe-I" data-lien><b>${s ? s.annexes.length : 13}</b><span>${esc(tx("annexes", "annexes"))}</span></a>
          <a href="/texte/considerant-1" data-lien><b>${s ? s.considerants.length : 180}</b><span>${esc(tx("considérants qui éclairent l'interprétation", "recitals that guide interpretation"))}</span></a>
        </div>
        <h2 style="margin:28px 0 12px">${esc(tx("Articles clés", "Key articles"))}</h2>
        <div class="articles-cles">${CLES.map(([cle, nom]) => `<a href="/texte/${cle}" data-lien><b>${esc(cle.startsWith("annexe") ? tx("Annexe III", "Annex III") : `Art. ${cle.split("-")[1]}`)}</b><span>${esc(nom[etat.langue])}</span></a>`).join("")}</div>
      </div>`;
    return;
  }
  lecture.innerHTML = `<div class="squelette" style="width:30%"></div><div class="squelette" style="height:26px;width:70%"></div><div class="squelette"></div><div class="squelette" style="width:85%"></div>`;
  const { ok, donnees: d } = await api(`/api/texte/${encodeURIComponent(id)}?langue=${etat.langue}`);
  if (actuel !== id) return;
  if (!ok) {
    lecture.innerHTML = `<div class="vide"><div class="vide-icone">${icone("fichier", "s20")}</div><h3>${esc(tx("Passage introuvable", "Passage not found"))}</h3>
      <p>${esc(tx("Cet identifiant ne correspond à aucun passage du règlement.", "This id does not match any passage of the regulation."))}</p><a class="btn" href="/parcourir" data-lien>${esc(tx("Retour au sommaire", "Back to contents"))}</a></div>`;
    return;
  }
  if (d.parent_info) {  // un paragraphe ou une définition : on affiche l'article et on surligne
    naviguer(`/texte/${d.parent_info.id}#${d.id}`, { remplacer: true });
    return;
  }
  donnees = d;
  const corps = d.enfants.length
    ? d.enfants.map((e) => `<section class="paragraphe" id="${e.id}"><a class="paragraphe-num" href="#${e.id}">${esc(e.libelle)}</a>${rendreTexteOfficiel(e.texte)}</section>`).join("")
    : rendreTexteOfficiel(d.texte);
  const s = await sommaire();
  const ordre = s ? [...s.chapitres.flatMap((c) => c.articles), ...s.annexes, ...s.considerants] : [];
  const i = ordre.findIndex((x) => x.id === d.id);
  const prec = i > 0 ? ordre[i - 1] : null, suiv = i >= 0 && i < ordre.length - 1 ? ordre[i + 1] : null;
  const question = etat.langue === "fr" ? `Que prévoit ${d.libelle.replace(/^Art\./, "l'article").replace(/^Annexe/, "l'annexe").replace(/^Considérant/, "le considérant")} ?` : `What does ${d.libelle} say?`;
  lecture.innerHTML = `
    ${d.chapitre ? `<p class="lecture-chapitre">${icone("livre", "s14")}${esc(joliChapitre(d.chapitre))}</p>` : ""}
    <h1>${esc(d.libelle)}${d.titre && d.titre !== d.libelle ? ` — ${esc(d.titre)}` : ""}</h1>
    <div class="lecture-outils">
      <a class="btn btn-accent btn-petit" href="/?q=${encodeURIComponent(question)}" data-lien>${icone("etincelle", "s14")}${esc(tx("Demander au Copilot", "Ask the Copilot"))}</a>
      <button type="button" class="btn btn-petit" id="copier-lien">${icone("lien", "s14")}${esc(tx("Copier le lien", "Copy link"))}</button>
      <a class="btn btn-petit btn-fantome" href="${esc(d.lien)}" target="_blank" rel="noopener">EUR-Lex${icone("externe", "s14")}</a>
    </div>
    ${noteLangue()}
    <div class="texte-officiel">${corps}</div>
    <nav class="page-actions" style="justify-content:space-between;margin-top:36px;padding-top:20px;border-top:1px solid var(--ligne)" aria-label="${esc(tx("Articles voisins", "Adjacent articles"))}">
      ${prec ? `<a class="btn btn-petit btn-fantome" href="/texte/${prec.id}" data-lien>${icone("fleche_gauche", "s14")}${esc(prec.libelle)}</a>` : "<span></span>"}
      ${suiv ? `<a class="btn btn-petit btn-fantome" href="/texte/${suiv.id}" data-lien>${esc(suiv.libelle)}${icone("fleche_droite", "s14")}</a>` : ""}
    </nav>`;
  $("#copier-lien").addEventListener("click", () => copier(location.href, tx("Lien copié", "Link copied")));
  $$(".paragraphe-num", lecture).forEach((a) => a.addEventListener("click", (e) => {
    e.preventDefault();
    history.replaceState({}, "", a.getAttribute("href"));
    surligner();
  }));
  // Le titre et le fil d'Ariane dépendent du passage chargé
  document.title = `${d.libelle} — ${d.titre} · AI Act Copilot`;
  surligner();
}

function surligner() {
  $$(".paragraphe.surligne").forEach((p) => p.classList.remove("surligne"));
  const cible = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (cible) { cible.classList.add("surligne"); cible.scrollIntoView({ block: "start" }); }
}
