/* AI Act Copilot — application web (sans framework, sans étape de build) */
"use strict";

const DEPOT = "https://github.com/anasabarkan/ai-act-copilot";

// ---------------------------------------------------------------- Textes FR / EN
const T = {
  fr: {
    saut: "Aller au contenu", nav_demander: "Demander", nav_parcourir: "Parcourir", nav_evaluation: "Évaluation",
    nav_apropos: "À propos", theme: "Changer de thème", sur_titre: "Règlement (UE) 2024/1689",
    titre: "Posez vos questions sur l'AI Act",
    intro: "Chaque réponse cite l'article, le paragraphe ou la définition exacte du texte officiel. Cliquez sur une citation pour lire le passage.",
    label_question: "Votre question", placeholder: "Ex. : Mon IA qui trie des CV est-elle à haut risque ?",
    envoyer: "Envoyer", mention: "Outil d'information, pas un conseil juridique. Vérifiez toujours le texte officiel.",
    sommaire: "Sommaire du règlement", filtrer: "Filtrer", filtrer_ph: "Filtrer : « données », « article 50 »…",
    chargement: "Chargement…", parcourir_titre: "Parcourir le règlement",
    parcourir_intro: "113 articles, 13 annexes et 180 considérants, découpés tels que l'assistant les cite. Choisissez un article dans le sommaire.",
    eval_titre: "Une qualité mesurée, pas supposée",
    eval_intro: "Avant de répondre, l'assistant doit retrouver le bon passage. Cette étape est mesurée sur des questions écrites comme un utilisateur les poserait, chacune avec l'article qui y répond.",
    fermer: "Fermer", lire_article: "Lire l'article complet", eurlex: "EUR-Lex ↗",
    th_interdits: "Pratiques interdites", th_risque: "Haut risque", th_gpai: "IA à usage général", th_droits: "Sanctions et droits",
    et_recherche: "Recherche dans le règlement", et_lecture: "Lecture de {n} passages", et_redaction: "Rédaction de la réponse",
    sources: "Passages utilisés", copier: "Copier", copie: "Réponse copiée", utile: "Utile", pas_utile: "Pas utile",
    merci: "Merci pour votre avis !", avis_ph: "Qu'est-ce qui manque ou est faux ? (facultatif)", avis_envoyer: "Envoyer",
    en_cache: "réponse en cache", cite_invalide: "Identifiant cité absent des passages fournis",
    mode_recherche: "La génération de réponses n'est pas activée sur ce serveur. Voici les passages du règlement les plus pertinents pour votre question :",
    limite: "Vous avez atteint la limite de {n} questions par heure. Réessayez dans {m} min.",
    erreur: "Une erreur est survenue. Réessayez dans un instant.", erreur_reseau: "Impossible de joindre le serveur.",
    note_langue: "", poser_article: "Poser une question sur cet article", question_article: "Que prévoit l'{libelle} ?",
    copier_lien: "Copier le lien", lien_copie: "Lien copié", parcourir: "Parcourir", chapitre_sans: "Dispositions",
    annexes: "Annexes", considerants: "Considérants (préambule)", aucun_resultat: "Aucun résultat.",
    introuvable: "Ce passage est introuvable.",
    t_hit: "des bonnes réponses dans les 5 premiers passages", t_mrr: "MRR (rang moyen inversé)",
    t_questions: "questions d'évaluation", t_passages: "passages indexés",
    comparaison: "Comparaison des méthodes de recherche", l_hr: "Hit Rate@5", l_mrr: "MRR",
    par_defaut: "par défaut", detail_q: "Résultat question par question (méthode par défaut)",
    toutes: "Toutes", trouvees: "Trouvées", manquees: "Manquées",
    c_question: "Question", c_attendu: "Passage attendu", c_rang: "Rang",
    m_explication: "<b>Hit Rate@5</b> : part des questions dont un passage attendu figure parmi les 5 premiers résultats. <b>MRR</b> : moyenne de 1/rang de la première bonne réponse (1 = toujours en tête). L'assistant lit 6 passages pour répondre : c'est donc le Hit Rate qui compte le plus.",
    reponses_titre: "Qualité des réponses", reponses_absentes: "L'évaluation des réponses (citation correcte, fidélité jugée par un LLM) est prête mais pas encore publiée.",
    r_citation: "citent l'article attendu", r_fidelite: "fidélité moyenne (sur 5)", r_inventees: "réponses avec une citation inventée",
  },
  en: {
    saut: "Skip to content", nav_demander: "Ask", nav_parcourir: "Browse", nav_evaluation: "Evaluation",
    nav_apropos: "About", theme: "Toggle theme", sur_titre: "Regulation (EU) 2024/1689",
    titre: "Ask anything about the EU AI Act",
    intro: "Every answer cites the exact article, paragraph or definition of the official text. Click a citation to read the passage.",
    label_question: "Your question", placeholder: "e.g. Is my CV-screening AI high-risk?",
    envoyer: "Send", mention: "Information tool, not legal advice. Always check the official text.",
    sommaire: "Table of contents", filtrer: "Filter", filtrer_ph: "Filter: “data”, “article 50”…",
    chargement: "Loading…", parcourir_titre: "Browse the regulation",
    parcourir_intro: "113 articles, 13 annexes and 180 recitals, split the way the assistant cites them. Pick an article in the table of contents. The text is the official French version.",
    eval_titre: "Quality that is measured, not assumed",
    eval_intro: "Before answering, the assistant must find the right passage. This step is measured on questions written the way a user would ask them, each paired with the article that answers it.",
    fermer: "Close", lire_article: "Read the full article", eurlex: "EUR-Lex ↗",
    th_interdits: "Prohibited practices", th_risque: "High-risk", th_gpai: "General-purpose AI", th_droits: "Penalties & rights",
    et_recherche: "Searching the regulation", et_lecture: "Reading {n} passages", et_redaction: "Writing the answer",
    sources: "Passages used", copier: "Copy", copie: "Answer copied", utile: "Helpful", pas_utile: "Not helpful",
    merci: "Thanks for your feedback!", avis_ph: "What is missing or wrong? (optional)", avis_envoyer: "Send",
    en_cache: "cached answer", cite_invalide: "Cited id is not among the passages provided",
    mode_recherche: "Answer generation is not enabled on this server. Here are the most relevant passages of the regulation:",
    limite: "You reached the limit of {n} questions per hour. Try again in {m} min.",
    erreur: "Something went wrong. Please try again.", erreur_reseau: "Can't reach the server.",
    note_langue: "Official text in French.", poser_article: "Ask about this article", question_article: "What does {libelle} say?",
    copier_lien: "Copy link", lien_copie: "Link copied", parcourir: "Browse", chapitre_sans: "Provisions",
    annexes: "Annexes", considerants: "Recitals (preamble)", aucun_resultat: "No results.",
    introuvable: "This passage could not be found.",
    t_hit: "of right answers within the top 5 passages", t_mrr: "MRR (mean reciprocal rank)",
    t_questions: "evaluation questions", t_passages: "indexed passages",
    comparaison: "Retrieval methods compared", l_hr: "Hit Rate@5", l_mrr: "MRR",
    par_defaut: "default", detail_q: "Question by question (default method)",
    toutes: "All", trouvees: "Found", manquees: "Missed",
    c_question: "Question", c_attendu: "Expected passage", c_rang: "Rank",
    m_explication: "<b>Hit Rate@5</b>: share of questions where an expected passage is in the top 5 results. <b>MRR</b>: average of 1/rank of the first right answer (1 = always first). The assistant reads 6 passages to answer, so Hit Rate matters most.",
    reponses_titre: "Answer quality", reponses_absentes: "The answer evaluation (citation accuracy, LLM-judged faithfulness) is ready but not published yet.",
    r_citation: "cite the expected article", r_fidelite: "average faithfulness (out of 5)", r_inventees: "answers with an invented citation",
  },
};

// Exemples de la page d'accueil, vérifiés un par un : chacun retrouve l'article qui y répond
const EXEMPLES = {
  fr: [
    ["th_interdits", "⛔", ["Quelles pratiques d'IA sont interdites ?", "La notation sociale par une IA est-elle interdite ?", "La police peut-elle utiliser la reconnaissance faciale en temps réel ?"]],
    ["th_risque", "⚠️", ["Un logiciel d'IA qui trie les CV des candidats est-il à haut risque ?", "Quelles sont les obligations des déployeurs d'IA à haut risque ?", "Un humain doit-il pouvoir arrêter mon IA ?"]],
    ["th_gpai", "🧠", ["Qu'est-ce qu'un modèle d'IA à usage général ?", "Quand un modèle présente-t-il un risque systémique ?", "Dois-je signaler qu'une image a été générée par IA ?"]],
    ["th_droits", "⚖️", ["Quelles sont les amendes en cas de non-respect ?", "Ai-je droit à une explication d'une décision prise par une IA ?", "À partir de quand le règlement s'applique-t-il ?"]],
  ],
  en: [
    ["th_interdits", "⛔", ["Which AI practices are prohibited?", "Is social scoring by AI prohibited?", "Can the police use real-time facial recognition in public spaces?"]],
    ["th_risque", "⚠️", ["Which AI systems are considered high-risk?", "What must deployers of high-risk AI systems do?", "Must a human be able to stop my AI?"]],
    ["th_gpai", "🧠", ["What is a general-purpose AI model?", "When is a general-purpose AI model classified as having systemic risk?", "Must I disclose that an image was AI-generated?"]],
    ["th_droits", "⚖️", ["What are the fines for non-compliance?", "Do I have a right to an explanation of an AI decision?", "When does the regulation apply?"]],
  ],
};

// ---------------------------------------------------------------- Utilitaires
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const stocke = {
  lire(k, d) { try { return localStorage.getItem(k) ?? d; } catch { return d; } },
  ecrire(k, v) { try { localStorage.setItem(k, v); } catch { /* navigation privée */ } },
};

const etat = {
  langue: stocke.lire("langue", (navigator.language || "fr").startsWith("fr") ? "fr" : "en"),
  sante: null, sommaire: {}, evaluation: null, enCours: false,
};

function t(cle, vars = {}) {
  const s = T[etat.langue][cle] ?? T.fr[cle] ?? cle;
  return s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
}

function toast(message) {
  const el = $("#toast");
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toast.minuterie);
  toast.minuterie = setTimeout(() => (el.hidden = true), 2200);
}

async function api(chemin, options = {}) {
  const r = await fetch(chemin, { headers: { "Content-Type": "application/json" }, ...options });
  let donnees = null;
  try { donnees = await r.json(); } catch { /* corps vide */ }
  return { ok: r.ok, statut: r.status, donnees };
}

// ---------------------------------------------------------------- Langue et thème
function appliquerLangue() {
  document.documentElement.lang = etat.langue;
  $$("[data-t]").forEach((el) => (el.textContent = t(el.dataset.t)));
  $$("[data-t-ph]").forEach((el) => (el.placeholder = t(el.dataset.tPh)));
  $$("[data-t-aria]").forEach((el) => el.setAttribute("aria-label", t(el.dataset.tAria)));
  $$("[data-langue]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.langue === etat.langue)));
  rendreExemples();
}

$$("[data-langue]").forEach((b) => b.addEventListener("click", () => {
  if (etat.langue === b.dataset.langue) return;
  etat.langue = b.dataset.langue;
  stocke.ecrire("langue", etat.langue);
  appliquerLangue();
  router(false);
}));

function appliquerTheme(theme) {
  if (theme) document.documentElement.dataset.theme = theme;
}
appliquerTheme(stocke.lire("theme", ""));
$("#theme").addEventListener("click", () => {
  const sombre = document.documentElement.dataset.theme
    ? document.documentElement.dataset.theme === "dark"
    : matchMedia("(prefers-color-scheme: dark)").matches;
  const nouveau = sombre ? "light" : "dark";
  appliquerTheme(nouveau);
  stocke.ecrire("theme", nouveau);
});

// ---------------------------------------------------------------- Routeur
const VUES = ["demander", "parcourir", "evaluation", "a-propos"];

function naviguer(url) {
  history.pushState({}, "", url);
  router();
}

document.addEventListener("click", (e) => {
  const a = e.target.closest("a[data-lien]");
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey || a.target === "_blank") return;
  e.preventDefault();
  fermerPanneau(false);
  naviguer(a.getAttribute("href"));
});
addEventListener("popstate", () => router());

function router(defiler = true) {
  const chemin = location.pathname;
  let vue = "demander";
  if (chemin.startsWith("/parcourir") || chemin.startsWith("/texte/")) vue = "parcourir";
  else if (chemin.startsWith("/evaluation")) vue = "evaluation";
  else if (chemin.startsWith("/a-propos")) vue = "a-propos";

  VUES.forEach((v) => ($(`#vue-${v}`).hidden = v !== vue));
  $$(".nav a").forEach((a) => {
    if (a.dataset.vue === vue) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  const titres = { demander: "", parcourir: t("nav_parcourir"), evaluation: t("nav_evaluation"), "a-propos": t("nav_apropos") };
  document.title = (titres[vue] ? titres[vue] + " · " : "") + "AI Act Copilot";

  if (vue === "parcourir") vueParcourir(decodeURIComponent(chemin.replace(/^\/texte\/?/, "").replace(/^\/parcourir\/?/, "")));
  if (vue === "evaluation") vueEvaluation();
  if (vue === "a-propos") vueAPropos();
  if (vue === "demander") setTimeout(() => $("#question").focus({ preventScroll: true }), 0);
  if (defiler && !location.hash) scrollTo(0, 0);
}

// ---------------------------------------------------------------- Rendu de texte
const RE_CITATION = /\[([a-zA-Z0-9\-]+)\]/g;

function libelleLocal(id) {
  let m = id.match(/^article-(\d+)(?:-par-(\d+)|-point-(\d+))?$/);
  if (m) return m[2] ? `Art. ${m[1]} §${m[2]}` : m[3] ? (etat.langue === "fr" ? `Art. ${m[1]}, ${m[3]})` : `Art. ${m[1]}(${m[3]})`) : `Art. ${m[1]}`;
  if ((m = id.match(/^considerant-(\d+)$/))) return `${etat.langue === "fr" ? "Considérant" : "Recital"} ${m[1]}`;
  if ((m = id.match(/^annexe-([IVXLC]+)$/))) return `${etat.langue === "fr" ? "Annexe" : "Annex"} ${m[1]}`;
  return id;
}

/** Markdown minimal (paragraphes, listes, gras) + citations cliquables. Le texte est échappé d'abord. */
function rendreReponse(texte, sourcesParId, final) {
  const lignes = esc(texte).split("\n");
  let html = "", liste = null;
  const fermerListe = () => { if (liste) { html += `</${liste}>`; liste = null; } };
  for (const brute of lignes) {
    const ligne = brute.trim();
    const puce = ligne.match(/^[-*•]\s+(.*)/), num = ligne.match(/^\d+[.)]\s+(.*)/);
    if (puce || num) {
      const type = puce ? "ul" : "ol";
      if (liste !== type) { fermerListe(); html += `<${type}>`; liste = type; }
      html += `<li>${(puce || num)[1]}</li>`;
    } else if (!ligne) {
      fermerListe();
    } else {
      fermerListe();
      html += `<p>${ligne.replace(/^#+\s*/, "")}</p>`;
    }
  }
  fermerListe();
  html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  return html.replace(RE_CITATION, (tout, id) => {
    if (sourcesParId[id]) {
      return `<button type="button" class="cite" data-source="${id}" title="${esc(sourcesParId[id].titre)}">${esc(sourcesParId[id].libelle)}</button>`;
    }
    if (!final) return `<span class="cite">${esc(libelleLocal(id))}</span>`;
    return `<span class="cite invalide" title="${esc(t("cite_invalide"))}">${esc(libelleLocal(id))}</span>`;
  });
}

/** Texte officiel : en-tête retiré, alinéas a), i) indentés. */
function rendreTexteOfficiel(texte, sansEntete = true) {
  let lignes = texte.split("\n");
  if (sansEntete && /^(Article|Annexe)\s|^Considérant/.test(lignes[0])) lignes = lignes.slice(1);
  return lignes.filter((l) => l.trim()).map((l) => {
    const classe = /^[ivx]+\)\s/.test(l) ? "alinea2" : /^([a-z]\)|—|–)\s/.test(l) ? "alinea" : "";
    return `<p${classe ? ` class="${classe}"` : ""}>${esc(l)}</p>`;
  }).join("");
}

// ---------------------------------------------------------------- Demander
function rendreExemples() {
  $("#exemples").innerHTML = EXEMPLES[etat.langue].map(([cle, emoji, questions]) => `
    <section class="theme-carte">
      <h2><span aria-hidden="true">${emoji}</span>${esc(t(cle))}</h2>
      ${questions.map((q) => `<button type="button" data-exemple="${esc(q)}">${esc(q)}</button>`).join("")}
    </section>`).join("");
}
$("#exemples").addEventListener("click", (e) => {
  const b = e.target.closest("[data-exemple]");
  if (b) poser(b.dataset.exemple);
});

const zone = $("#question");
function ajusterHauteur() { zone.style.height = "auto"; zone.style.height = Math.min(zone.scrollHeight, 180) + "px"; }
zone.addEventListener("input", ajusterHauteur);
zone.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); $("#composeur").requestSubmit(); }
});
$("#composeur").addEventListener("submit", (e) => { e.preventDefault(); poser(zone.value); });

function etapesHTML() {
  return `<ol class="etapes" aria-label="Progression">
    <li data-etape="recherche" class="encours">${esc(t("et_recherche"))}</li>
    <li data-etape="lecture">${esc(t("et_lecture", { n: 6 }))}</li>
    <li data-etape="redaction">${esc(t("et_redaction"))}</li></ol>`;
}
function marquerEtape(carte, etape, nb) {
  const ordre = ["recherche", "lecture", "redaction"], i = ordre.indexOf(etape);
  $$(".etapes li", carte).forEach((li, j) => {
    li.classList.toggle("fait", j < i);
    li.classList.toggle("encours", j === i);
  });
  if (nb) $('[data-etape="lecture"]', carte).textContent = t("et_lecture", { n: nb });
}

async function poser(question) {
  question = question.trim();
  if (question.length < 3 || etat.enCours) return;
  etat.enCours = true;
  $("#envoyer").disabled = true;
  zone.value = "";
  ajusterHauteur();
  $("#vue-demander").classList.add("a-commence");

  const fil = $("#fil");
  fil.insertAdjacentHTML("beforeend", `<div class="tour-question">${esc(question)}</div>`);
  const carte = document.createElement("article");
  carte.className = "carte tour-reponse";
  carte.innerHTML = `${etapesHTML()}<div class="reponse"><div class="squelette" style="width:92%"></div><div class="squelette" style="width:76%"></div><div class="squelette" style="width:58%"></div></div>`;
  fil.appendChild(carte);
  carte.scrollIntoView({ behavior: "smooth", block: "start" });

  try {
    await repondreEnFlux(question, carte);
  } catch {
    carte.innerHTML = `<div class="alerte erreur">${esc(t("erreur_reseau"))}</div>`;
  }
  etat.enCours = false;
  $("#envoyer").disabled = false;
  zone.focus({ preventScroll: true });
}

async function repondreEnFlux(question, carte) {
  const corps = JSON.stringify({ question, langue: etat.langue });
  const r = await fetch("/api/question/flux", { method: "POST", headers: { "Content-Type": "application/json" }, body: corps });

  if (!r.ok) {
    const d = await r.json().catch(() => ({}));
    if (d.code === "generation_indisponible") return modeRecherche(question, carte);
    const message = d.code === "limite_atteinte"
      ? t("limite", { n: d.par_heure, m: Math.ceil(d.attente_s / 60) }) : t("erreur");
    carte.innerHTML = `<div class="alerte erreur">${esc(message)}</div>`;
    return;
  }

  const lecteur = r.body.getReader(), decodeur = new TextDecoder();
  let tampon = "", texte = "", sources = [], parId = {};
  const zoneReponse = $(".reponse", carte);

  const traiter = (nom, d) => {
    if (nom === "etape") marquerEtape(carte, d.etape === "recherche" ? "recherche" : "redaction", sources.length || null);
    else if (nom === "sources") {
      sources = d.sources;
      parId = Object.fromEntries(sources.map((s) => [s.id, s]));
      marquerEtape(carte, "lecture", sources.length);
    } else if (nom === "texte") {
      if (!texte) { marquerEtape(carte, "redaction", sources.length); zoneReponse.classList.add("curseur"); }
      texte += d.t;
      zoneReponse.innerHTML = rendreReponse(texte, parId, false);
    } else if (nom === "fin") {
      finaliser(carte, d, parId);
    } else if (nom === "erreur") {
      carte.innerHTML = `<div class="alerte erreur">${esc(t("erreur"))}</div>`;
    }
  };

  for (;;) {
    const { value, done } = await lecteur.read();
    if (done) break;
    tampon += decodeur.decode(value, { stream: true });
    let i;
    while ((i = tampon.indexOf("\n\n")) >= 0) {
      const bloc = tampon.slice(0, i);
      tampon = tampon.slice(i + 2);
      const nom = (bloc.match(/^event: (.*)$/m) || [])[1];
      const donnees = (bloc.match(/^data: (.*)$/m) || [])[1];
      if (nom && donnees) traiter(nom, JSON.parse(donnees));
    }
  }
}

/** Titre affichable : les considérants n'ont pas de titre, on montre le début du texte. */
function titreSource(s) {
  if (s.titre !== s.libelle && !/^Considérant \d+$/.test(s.titre)) return s.titre;
  const lignes = s.texte.split("\n");
  if (/^(Article|Annexe)\s/.test(lignes[0])) lignes.shift();
  const corps = lignes.join(" ").replace(/^\(\d+\)\s*/, "");
  return corps.slice(0, 90) + (corps.length > 90 ? "…" : "");
}

function finaliser(carte, r, parId) {
  const cites = new Set(r.citations.map((c) => c.id));
  const triees = [...r.sources].sort((a, b) => cites.has(b.id) - cites.has(a.id));
  carte.innerHTML = `
    <div class="reponse">${rendreReponse(r.reponse, parId, true)}</div>
    <div class="sources">
      <h3>${esc(t("sources"))}</h3>
      <div class="puces">${triees.map((s) => `
        <button type="button" class="puce-source${cites.has(s.id) ? " citee" : ""}" data-source="${s.id}">
          <b>${esc(s.libelle)}</b><span>${esc(titreSource(s))}</span></button>`).join("")}</div>
    </div>
    <div class="actions">
      <button type="button" class="action" data-action="copier">⧉ ${esc(t("copier"))}</button>
      <button type="button" class="action" data-action="utile" aria-pressed="false">👍 <span class="visuellement-cache">${esc(t("utile"))}</span></button>
      <button type="button" class="action" data-action="pas-utile" aria-pressed="false">👎 <span class="visuellement-cache">${esc(t("pas_utile"))}</span></button>
      ${r.cache ? `<span class="badge">${esc(t("en_cache"))}</span>` : ""}
    </div>`;
  carte._resultat = r;
  carte._sources = parId;
}

async function modeRecherche(question, carte) {
  const { donnees } = await api("/api/recherche", { method: "POST", body: JSON.stringify({ question, langue: etat.langue }) });
  const parId = Object.fromEntries(donnees.resultats.map((s) => [s.id, s]));
  carte._sources = parId;
  carte.innerHTML = `<div class="alerte info">${esc(t("mode_recherche"))}</div>
    ${donnees.resultats.map((s) => `<div class="passage">
      <button type="button" class="cite" data-source="${s.id}">${esc(s.libelle)}</button>
      <b>${/^Considérant \d+$/.test(s.titre) ? "" : esc(s.titre)}</b>
      <p>${esc(s.texte.replace(/^(Article|Annexe)\s[^\n]*\n/, "").replace(/\n/g, " "))}</p></div>`).join("")}`;
}

// Clics dans le fil : citations, sources, copier, avis
$("#fil").addEventListener("click", async (e) => {
  const carte = e.target.closest(".tour-reponse");
  const src = e.target.closest("[data-source]");
  if (src && carte) return ouvrirPanneau(carte._sources?.[src.dataset.source] || src.dataset.source, src);

  const action = e.target.closest("[data-action]");
  if (!action || !carte?._resultat) return;
  const r = carte._resultat;
  if (action.dataset.action === "copier") {
    const texte = r.reponse.replace(RE_CITATION, (_, id) => `[${carte._sources[id]?.libelle || id}]`)
      + "\n\n" + r.citations.map((c) => `${c.libelle} — ${c.titre} : ${c.lien}`).join("\n");
    try { await navigator.clipboard.writeText(texte); toast(t("copie")); } catch { /* refusé */ }
  } else {
    const utile = action.dataset.action === "utile";
    $$('[data-action="utile"],[data-action="pas-utile"]', carte).forEach((b) => b.setAttribute("aria-pressed", String(b === action)));
    if (utile) return envoyerAvis(r, true, "");
    if (!$(".avis-zone", carte)) {
      $(".actions", carte).insertAdjacentHTML("afterend", `<form class="avis-zone">
        <input type="text" maxlength="1000" placeholder="${esc(t("avis_ph"))}" aria-label="${esc(t("avis_ph"))}">
        <button class="bouton secondaire">${esc(t("avis_envoyer"))}</button></form>`);
      const form = $(".avis-zone", carte);
      $("input", form).focus();
      form.addEventListener("submit", (ev) => { ev.preventDefault(); envoyerAvis(r, false, $("input", form).value); form.remove(); });
    }
  }
});

async function envoyerAvis(r, utile, commentaire) {
  await api("/api/avis", { method: "POST", body: JSON.stringify({ question: r.question, reponse: r.reponse, utile, commentaire, langue: etat.langue }) });
  toast(t("merci"));
}

// ---------------------------------------------------------------- Panneau de lecture
let focusAvantPanneau = null;

async function ouvrirPanneau(source, declencheur) {
  if (typeof source === "string") {
    const { ok, donnees } = await api(`/api/texte/${encodeURIComponent(source)}?langue=${etat.langue}`);
    if (!ok) return toast(t("introuvable"));
    source = donnees;
  }
  focusAvantPanneau = declencheur || document.activeElement;
  $("#panneau-libelle").textContent = source.libelle;
  $("#panneau-titre").textContent = source.titre === source.libelle ? "" : source.titre;
  $("#panneau-texte").innerHTML = (t("note_langue") ? `<p class="note-langue">${esc(t("note_langue"))}</p>` : "")
    + rendreTexteOfficiel(source.texte);
  const article = source.parent || source.id;
  $("#panneau-article").href = `/texte/${article}${source.parent ? "#" + source.id : ""}`;
  $("#panneau-eurlex").href = source.lien;
  $("#panneau").hidden = $("#voile").hidden = false;
  $("#panneau-texte").scrollTop = 0;
  $("#panneau-fermer").focus();
}

function fermerPanneau(rendreFocus = true) {
  if ($("#panneau").hidden) return;
  $("#panneau").hidden = $("#voile").hidden = true;
  if (rendreFocus && focusAvantPanneau) focusAvantPanneau.focus();
}
$("#panneau-fermer").addEventListener("click", () => fermerPanneau());
$("#voile").addEventListener("click", () => fermerPanneau());
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") fermerPanneau();
  if (e.key === "Tab" && !$("#panneau").hidden) {  // garder le focus dans le panneau
    const f = $$("#panneau button, #panneau a[href]");
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); }
    else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); }
  }
});

// ---------------------------------------------------------------- Parcourir
async function chargerSommaire() {
  if (!etat.sommaire[etat.langue]) {
    etat.sommaire[etat.langue] = (await api(`/api/sommaire?langue=${etat.langue}`)).donnees;
  }
  return etat.sommaire[etat.langue];
}

/** « Chapitre II — PRATIQUES INTERDITES EN MATIÈRE D'IA » -> « Chapitre II — Pratiques interdites en matière d'IA » */
function joliChapitre(titre) {
  const [tete, ...reste] = titre.split(" — ");
  if (!reste.length) return titre;
  let corps = reste.join(" — ");
  if (corps !== corps.toUpperCase()) return titre;
  corps = corps.toLowerCase().replace(/(^|[\s’'(])(ia|ue|ce|pme)(?=[\s’',.)]|$)/g, (_, a, b) => a + b.toUpperCase());
  return `${tete} — ${corps.charAt(0).toUpperCase()}${corps.slice(1)}`;
}

function normaliser(s) {
  return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

async function rendreSommaire(actuel) {
  const s = await chargerSommaire();
  const filtre = normaliser($("#filtre").value.trim());
  const nombre = filtre.match(/^(?:art(?:icle)?\.?\s*)?(\d+)$/);
  const garde = (e) => !filtre || (nombre ? e.id === `article-${nombre[1]}`
    : normaliser(`${e.libelle} ${e.titre || ""} ${e.apercu || ""}`).includes(filtre));
  const lien = (e) => `<li><a href="/texte/${e.id}" data-lien${e.id === actuel ? ' aria-current="page"' : ""}>
    <b>${esc(e.libelle)}</b><span>${esc(e.titre || e.apercu)}</span></a></li>`;
  const groupe = (titre, elements, ouvert) => {
    const garder = elements.filter(garde);
    if (!garder.length) return "";
    return `<details${ouvert || filtre ? " open" : ""}><summary>${esc(titre)}</summary><ul>${garder.map(lien).join("")}</ul></details>`;
  };
  let html = s.chapitres.map((c) => groupe(c.titre === "—" ? t("chapitre_sans") : joliChapitre(c.titre), c.articles,
    c.articles.some((a) => a.id === actuel))).join("");
  html += groupe(t("annexes"), s.annexes, s.annexes.some((a) => a.id === actuel));
  html += groupe(t("considerants"), s.considerants, s.considerants.some((a) => a.id === actuel));
  $("#sommaire-liste").innerHTML = html || `<p class="discret" style="padding:8px 10px">${esc(t("aucun_resultat"))}</p>`;
  const courant = $('#sommaire-liste [aria-current="page"]');
  if (courant && !filtre) courant.scrollIntoView({ block: "nearest" });
}
$("#filtre").addEventListener("input", () => rendreSommaire(etat.texteActuel));

async function vueParcourir(id) {
  etat.texteActuel = id;
  rendreSommaire(id);
  const lecture = $("#lecture");
  if (!id) {
    lecture.innerHTML = `<div class="lecture-vide"><h1>${esc(t("parcourir_titre"))}</h1><p>${esc(t("parcourir_intro"))}</p></div>`;
    return;
  }
  lecture.innerHTML = `<div class="squelette" style="width:40%"></div><div class="squelette"></div><div class="squelette" style="width:80%"></div>`;
  const { ok, donnees: d } = await api(`/api/texte/${encodeURIComponent(id)}?langue=${etat.langue}`);
  if (!ok) { lecture.innerHTML = `<p>${esc(t("introuvable"))}</p>`; return; }
  if (d.parent_info) {  // un paragraphe ou une définition : on affiche l'article et on surligne
    history.replaceState({}, "", `/texte/${d.parent_info.id}#${d.id}`);
    return vueParcourir(d.parent_info.id);
  }
  const corps = d.enfants.length
    ? d.enfants.map((e) => `<section class="paragraphe" id="${e.id}">
        <a class="paragraphe-num" href="#${e.id}">${esc(e.libelle)}</a>
        ${rendreTexteOfficiel(e.texte)}</section>`).join("")
    : rendreTexteOfficiel(d.texte);
  const question = t("question_article", { libelle: etat.langue === "fr" ? d.libelle.replace(/^Art\./, "article") : d.libelle });
  lecture.innerHTML = `
    <nav class="fil-ariane"><a href="/parcourir" data-lien>${esc(t("parcourir"))}</a>${d.chapitre ? " › " + esc(joliChapitre(d.chapitre)) : ""}</nav>
    <h1>${esc(d.libelle)} — ${esc(d.titre)}</h1>
    <div class="lecture-outils">
      <button type="button" class="bouton principal" id="demander-article">${esc(t("poser_article"))}</button>
      <a class="bouton secondaire" href="${esc(d.lien)}" target="_blank" rel="noopener">${esc(t("eurlex"))}</a>
      <button type="button" class="bouton secondaire" id="copier-lien">${esc(t("copier_lien"))}</button>
    </div>
    ${t("note_langue") ? `<p class="note-langue">${esc(t("note_langue"))}</p>` : ""}
    <div class="texte-officiel">${corps}</div>`;
  $("#demander-article").addEventListener("click", () => {
    naviguer("/");
    zone.value = question;
    ajusterHauteur();
    zone.focus();
  });
  $("#copier-lien").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(location.href); toast(t("lien_copie")); } catch { /* refusé */ }
  });
  const cible = location.hash && document.getElementById(location.hash.slice(1));
  if (cible) { cible.classList.add("surligne"); cible.scrollIntoView({ block: "start" }); }
  else if (matchMedia("(max-width: 860px)").matches) lecture.scrollIntoView();
}

// ---------------------------------------------------------------- Évaluation
const NOMS_METHODES = {
  fr: { dense: "Dense (e5-small)", bm25: "BM25 (mots-clés)", hybride: "Hybride (fusion RRF)", "hybride+rerank": "Hybride + reranking" },
  en: { dense: "Dense (e5-small)", bm25: "BM25 (keywords)", hybride: "Hybrid (RRF fusion)", "hybride+rerank": "Hybrid + reranking" },
};

async function vueEvaluation() {
  if (!etat.evaluation) etat.evaluation = (await api("/api/evaluation")).donnees;
  if (!etat.sante) etat.sante = (await api("/api/sante")).donnees;
  const e = etat.evaluation, defaut = e.methodes.find((m) => m.defaut);
  const pct = (x) => Math.round(x * 100) + " %";
  const filtreActuel = etat.filtreEval || "toutes";
  const lignes = e.par_question.filter((q) => filtreActuel === "toutes" || (filtreActuel === "trouvees") === Boolean(q.rang));
  const r = e.reponses;

  $("#eval-contenu").innerHTML = `
    <div class="tuiles">
      <div class="tuile"><div class="valeur">${pct(defaut.hit_rate)}</div><div class="etiquette">${esc(t("t_hit"))}</div></div>
      <div class="tuile"><div class="valeur">${defaut.mrr.toFixed(2)}</div><div class="etiquette">${esc(t("t_mrr"))}</div></div>
      <div class="tuile"><div class="valeur">${e.questions}</div><div class="etiquette">${esc(t("t_questions"))}</div></div>
      <div class="tuile"><div class="valeur">${etat.sante?.chunks ?? "—"}</div><div class="etiquette">${esc(t("t_passages"))}</div></div>
    </div>

    <section class="bloc">
      <h2>${esc(t("comparaison"))}</h2>
      <div class="legende"><span class="l-hr">${esc(t("l_hr"))}</span><span>${esc(t("l_mrr"))}</span></div>
      <div class="barres">${e.methodes.map((m) => `
        <div class="barre-ligne${m.defaut ? " defaut" : ""}">
          <div>${esc(NOMS_METHODES[etat.langue][m.id] || m.nom)}${m.defaut ? ` <span class="badge">${esc(t("par_defaut"))}</span>` : ""}</div>
          <div class="barre-pistes">
            <div class="piste hr"><span class="rempli" style="width:${m.hit_rate * 85}%"></span>${m.hit_rate.toFixed(2)}</div>
            <div class="piste"><span class="rempli" style="width:${m.mrr * 85}%"></span>${m.mrr.toFixed(2)}</div>
          </div>
        </div>`).join("")}</div>
      <p class="discret" style="font-size:.88rem;margin-top:16px">${t("m_explication")}</p>
    </section>

    <section class="bloc">
      <h2>${esc(t("reponses_titre"))}</h2>
      ${r ? `<div class="tuiles" style="margin:12px 0 0">
          <div class="tuile"><div class="valeur">${pct(r.citation_correcte)}</div><div class="etiquette">${esc(t("r_citation"))}</div></div>
          <div class="tuile"><div class="valeur">${r.fidelite_moyenne.toFixed(1)}</div><div class="etiquette">${esc(t("r_fidelite"))}</div></div>
          <div class="tuile"><div class="valeur">${pct(r.reponses_avec_citation_inventee)}</div><div class="etiquette">${esc(t("r_inventees"))}</div></div>
        </div>` : `<p class="discret">${esc(t("reponses_absentes"))}</p>`}
    </section>

    <section class="bloc">
      <h2>${esc(t("detail_q"))}</h2>
      <div class="onglets" role="group">${["toutes", "trouvees", "manquees"].map((f) =>
        `<button type="button" data-filtre-eval="${f}" aria-pressed="${f === filtreActuel}">${esc(t(f))}</button>`).join("")}</div>
      <div class="tableau-zone"><table>
        <thead><tr><th>${esc(t("c_question"))}</th><th>${esc(t("c_attendu"))}</th><th>${esc(t("c_rang"))}</th></tr></thead>
        <tbody>${lignes.map((q) => `<tr>
          <td>${esc(q.question)}</td>
          <td>${q.attendu.map((a) => `<a href="/texte/${a}" data-lien>${esc(libelleLocal(a))}</a>`).join(", ")}</td>
          <td class="rang ${q.rang ? "r-ok" : "r-ko"}">${q.rang ?? "✕"}</td></tr>`).join("")}</tbody>
      </table></div>
    </section>`;
  $$("[data-filtre-eval]").forEach((b) => b.addEventListener("click", () => { etat.filtreEval = b.dataset.filtreEval; vueEvaluation(); }));
}

// ---------------------------------------------------------------- À propos
const APROPOS = {
  fr: `<h1>Comment ça marche</h1>
    <p class="intro">AI Act Copilot est un système RAG (génération augmentée par la recherche) construit sur le texte officiel français du règlement européen sur l'IA. Il ne répond qu'à partir des passages qu'il retrouve, et cite chacun d'eux.</p>
    <ol class="etapes-pipeline">
      <li><div><b>Découpage selon la structure juridique</b><span>Le PDF de 144 pages est découpé en 768 passages : considérants, articles, paragraphes, définitions et annexes, chacun avec un identifiant citable. Des tests vérifient que les 113 articles et 180 considérants sont bien retrouvés.</span></div></li>
      <li><div><b>Indexation</b><span>Chaque passage est transformé en vecteur par un modèle multilingue (e5-small) et stocké dans Qdrant.</span></div></li>
      <li><div><b>Recherche hybride</b><span>La question est cherchée à la fois par sens (vecteurs) et par mots-clés (BM25). Les deux classements sont fusionnés, puis un modèle de reranking relit les 30 meilleurs candidats.</span></div></li>
      <li><div><b>Réponse citée</b><span>Claude rédige la réponse à partir des 6 meilleurs passages uniquement, en citant l'identifiant de chacun. Toute citation qui ne correspond à aucun passage fourni est signalée.</span></div></li>
      <li><div><b>Évaluation</b><span>La recherche est mesurée sur 46 questions (Hit Rate@5, MRR) ; les réponses sur la justesse des citations et leur fidélité aux sources.</span></div></li>
    </ol>
    <section class="bloc"><h2>Limites</h2>
      <p>Ce n'est pas un conseil juridique. Le texte utilisé est le règlement tel que publié au Journal officiel du 12 juillet 2024 : les modifications ultérieures (comme le « Digital Omnibus ») ne sont pas encore intégrées. Les questions formulées avec des mots absents du texte (« chatbot », « deepfake ») sont plus difficiles à retrouver.</p></section>
    <section class="bloc"><h2>Auteur</h2>
      <p><b>Anass Abarkane</b> — ingénieur d'État en informatique, étudiant en MSc Intelligence Artificielle à l'ECE Paris.</p>
      <p><a href="${DEPOT}" target="_blank" rel="noopener">Code source sur GitHub ↗</a> · <a href="https://www.linkedin.com/in/anass-abarkane" target="_blank" rel="noopener">LinkedIn ↗</a> · <a href="/api/docs" target="_blank">Documentation de l'API ↗</a></p></section>`,
  en: `<h1>How it works</h1>
    <p class="intro">AI Act Copilot is a RAG (retrieval-augmented generation) system built on the official French text of the EU AI Act. It answers only from the passages it retrieves, and cites each of them.</p>
    <ol class="etapes-pipeline">
      <li><div><b>Splitting along the legal structure</b><span>The 144-page PDF is split into 768 passages: recitals, articles, paragraphs, definitions and annexes, each with a citable id. Tests check that all 113 articles and 180 recitals are recovered.</span></div></li>
      <li><div><b>Indexing</b><span>Each passage is embedded by a multilingual model (e5-small) and stored in Qdrant.</span></div></li>
      <li><div><b>Hybrid search</b><span>The question is searched both by meaning (vectors) and by keywords (BM25). Both rankings are fused, then a reranking model re-reads the top 30 candidates.</span></div></li>
      <li><div><b>Cited answer</b><span>Claude writes the answer from the top 6 passages only, citing the id of each. Any citation that matches no provided passage is flagged.</span></div></li>
      <li><div><b>Evaluation</b><span>Retrieval is measured on 46 questions (Hit Rate@5, MRR); answers on citation accuracy and faithfulness to the sources.</span></div></li>
    </ol>
    <section class="bloc"><h2>Limits</h2>
      <p>This is not legal advice. The text used is the regulation as published in the Official Journal on 12 July 2024: later amendments (such as the “Digital Omnibus”) are not included yet. Questions using words absent from the text (“chatbot”, “deepfake”) are harder to retrieve. The official text is in French; answers can be in English.</p></section>
    <section class="bloc"><h2>Author</h2>
      <p><b>Anass Abarkane</b> — State Engineer in Computer Science, MSc in Artificial Intelligence student at ECE Paris.</p>
      <p><a href="${DEPOT}" target="_blank" rel="noopener">Source code on GitHub ↗</a> · <a href="https://www.linkedin.com/in/anass-abarkane" target="_blank" rel="noopener">LinkedIn ↗</a> · <a href="/api/docs" target="_blank">API documentation ↗</a></p></section>`,
};
function vueAPropos() { $("#apropos-contenu").innerHTML = APROPOS[etat.langue]; }

// ---------------------------------------------------------------- Démarrage
appliquerLangue();
router(false);
api("/api/sante").then(({ donnees }) => (etat.sante = donnees));
