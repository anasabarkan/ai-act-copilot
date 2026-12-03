/* Copilot : questions sur le règlement, réponses en flux avec citations cliquables, historique des conversations. */
import { $, $$, esc, tx, etat, api, icone, copier, toast, identifiant, libelleLocal, naviguer } from "../noyau.js";
import { conversations, conversation, enregistrerConversation, supprimerConversation } from "../espace.js";
import { ouvrirPanneau, titreSource } from "../panneau.js";

const RE_CITATION = /\[([a-zA-Z0-9\-]+)\]/g;
const MAX = 500;

// Exemples de la page d'accueil, vérifiés un par un : chacun retrouve l'article qui y répond
const EXEMPLES = {
  fr: [
    ["Pratiques interdites", "interdit", "var(--r-interdit)", ["Quelles pratiques d'IA sont interdites ?", "La notation sociale par une IA est-elle interdite ?", "La police peut-elle utiliser la reconnaissance faciale en temps réel ?"]],
    ["Haut risque", "alerte", "var(--r-haut)", ["Un logiciel d'IA qui trie les CV des candidats est-il à haut risque ?", "Quelles sont les obligations des déployeurs d'IA à haut risque ?", "Un humain doit-il pouvoir arrêter mon IA ?"]],
    ["IA à usage général", "couches", "var(--r-gpai)", ["Qu'est-ce qu'un modèle d'IA à usage général ?", "Quand un modèle présente-t-il un risque systémique ?", "Dois-je signaler qu'une image a été générée par IA ?"]],
    ["Sanctions et droits", "balance", "var(--accent)", ["Quelles sont les amendes en cas de non-respect ?", "Ai-je droit à une explication d'une décision prise par une IA ?", "À partir de quand le règlement s'applique-t-il ?"]],
  ],
  en: [
    ["Prohibited practices", "interdit", "var(--r-interdit)", ["Which AI practices are prohibited?", "Is social scoring by AI prohibited?", "Can the police use real-time facial recognition in public spaces?"]],
    ["High risk", "alerte", "var(--r-haut)", ["Which AI systems are considered high-risk?", "What must deployers of high-risk AI systems do?", "Must a human be able to stop my AI?"]],
    ["General-purpose AI", "couches", "var(--r-gpai)", ["What is a general-purpose AI model?", "When is a general-purpose AI model classified as having systemic risk?", "Must I disclose that an image was AI-generated?"]],
    ["Penalties & rights", "balance", "var(--accent)", ["What are the fines for non-compliance?", "Do I have a right to an explanation of an AI decision?", "When does the regulation apply?"]],
  ],
};

let racine = null, courante = null, enCours = null, filtreHistorique = "";

export default {
  titre: () => (courante ? courante.titre : "Copilot"),
  fil: () => [{ nom: "Copilot", href: "/?nouvelle=1" }, ...(courante ? [{ nom: courante.titre }] : [{ nom: tx("Nouvelle conversation", "New conversation") }])],
  async afficher(el, [idConversation], requete, { langue } = {}) {
    if (!racine) monter(el);
    if (requete.get("nouvelle")) { if (!enCours) courante = null; history.replaceState({}, "", "/"); }
    else if (idConversation && (!courante || courante.id !== idConversation)) {
      if (!enCours) courante = conversation(idConversation);
      if (!courante) history.replaceState({}, "", "/");
    }
    if (!enCours || langue) rendreCadre();
    rendreHistorique();
    if (!enCours) rendreFil();
    const q = requete.get("q");
    if (q) {
      history.replaceState({}, "", courante ? `/conversation/${courante.id}` : "/");
      if (requete.get("envoyer")) poser(q);
      else { $("#question").value = q.slice(0, MAX); ajuster(); }
    }
    if (!matchMedia("(max-width: 920px)").matches || q) setTimeout(() => $("#question")?.focus({ preventScroll: true }), 0);
  },
};

function monter(el) {
  racine = el;
  racine.innerHTML = `
    <div class="copilot">
      <aside class="historique" id="historique" aria-label="${esc(tx("Historique des conversations", "Conversation history"))}"></aside>
      <section class="discussion">
        <div class="barre-discussion" id="barre-discussion"></div>
        <div class="discussion-fil" id="fil" aria-live="polite"></div>
        <div class="composeur-zone" id="composeur-zone"></div>
      </section>
    </div>`;
  document.addEventListener("sante", () => { if (!courante && !enCours) rendreFil(); });
  // Clics dans le fil : suggestions, citations, sources, actions
  racine.addEventListener("click", (e) => {
    const ex = e.target.closest("[data-exemple]");
    if (ex) return poser(ex.dataset.exemple);
    const src = e.target.closest("[data-source]");
    if (src) {
      const msg = trouverMessage(src);
      const s = msg?.sources?.find((x) => x.id === src.dataset.source);
      return ouvrirPanneau(s || src.dataset.source, src);
    }
    const action = e.target.closest("[data-action]");
    if (action) return agir(action);
  });
}

function rendreCadre() {
  $("#barre-discussion").innerHTML = `
    <button type="button" class="btn btn-petit btn-fantome" id="voir-historique">${icone("historique", "s14")}${esc(tx("Historique", "History"))}</button>
    <a class="btn btn-petit" href="/?nouvelle=1" data-lien>${icone("nouveau", "s14")}${esc(tx("Nouvelle", "New"))}</a>`;
  $("#composeur-zone").innerHTML = `
    <form class="composeur" id="composeur">
      <label for="question" class="visuellement-cache">${esc(tx("Votre question", "Your question"))}</label>
      <textarea id="question" rows="1" maxlength="${MAX}" placeholder="${esc(tx("Posez une question sur l'AI Act…", "Ask anything about the AI Act…"))}"></textarea>
      <div class="composeur-bas">
        <span class="aide">${icone("livre", "s14")}${esc(tx("Répond uniquement à partir du texte officiel, avec citations", "Answers only from the official text, with citations"))}</span>
        <span class="compteur" id="compteur">0/${MAX}</span>
        <button type="submit" class="envoyer" id="envoyer" aria-label="${esc(tx("Envoyer", "Send"))}" disabled>${icone("fleche_haut", "s18")}</button>
      </div>
    </form>
    <p class="mention">${esc(tx("Outil d'information, pas un conseil juridique. Vérifiez toujours le texte officiel.", "Information tool, not legal advice. Always check the official text."))}</p>`;
  const zone = $("#question");
  zone.addEventListener("input", ajuster);
  zone.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); $("#composeur").requestSubmit(); }
  });
  $("#composeur").addEventListener("submit", (e) => {
    e.preventDefault();
    if (enCours) return enCours.abandon.abort();
    poser(zone.value);
  });
  $("#voir-historique").addEventListener("click", () => basculerHistorique(true));
  majBoutonEnvoyer();
}

function ajuster() {
  const zone = $("#question");
  zone.style.height = "auto";
  zone.style.height = Math.min(zone.scrollHeight, 200) + "px";
  $("#compteur").textContent = `${zone.value.length}/${MAX}`;
  majBoutonEnvoyer();
}

function majBoutonEnvoyer() {
  const b = $("#envoyer");
  if (!b) return;
  if (enCours) {
    b.disabled = false;
    b.innerHTML = `<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor"/></svg>`;
    b.setAttribute("aria-label", tx("Arrêter", "Stop"));
  } else {
    b.disabled = $("#question").value.trim().length < 3;
    b.innerHTML = icone("fleche_haut", "s18");
    b.setAttribute("aria-label", tx("Envoyer", "Send"));
  }
}

// ---------------------------------------------------------------- Historique
function basculerHistorique(ouvrir) {
  const h = $("#historique");
  h.classList.toggle("ouverte", ouvrir);
  let voile = $("#voile-historique");
  if (ouvrir && !voile) {
    voile = Object.assign(document.createElement("div"), { id: "voile-historique", className: "voile-lateral" });
    voile.addEventListener("click", () => basculerHistorique(false));
    document.body.appendChild(voile);
  } else if (!ouvrir && voile) voile.remove();
}

function rendreHistorique() {
  const toutes = conversations();
  const q = filtreHistorique.toLowerCase();
  const liste = toutes.filter((c) => !q || c.titre.toLowerCase().includes(q));
  const maintenant = new Date(), debutJour = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate());
  const groupes = [[tx("Aujourd'hui", "Today"), []], [tx("7 derniers jours", "Previous 7 days"), []], [tx("Plus ancien", "Older"), []]];
  for (const c of liste) {
    const d = new Date(c.maj);
    groupes[d >= debutJour ? 0 : d >= debutJour - 6 * 86400000 ? 1 : 2][1].push(c);
  }
  $("#historique").innerHTML = `
    <div class="historique-tete">
      <a class="btn" href="/?nouvelle=1" data-lien>${icone("nouveau", "s14")}${esc(tx("Nouvelle conversation", "New conversation"))}</a>
      ${toutes.length > 4 ? `<div class="input-icone">${icone("recherche", "s14")}<input class="input" id="filtre-historique" type="search" style="height:32px;font-size:13px"
        placeholder="${esc(tx("Rechercher", "Search"))}" value="${esc(filtreHistorique)}" aria-label="${esc(tx("Rechercher dans l'historique", "Search history"))}"></div>` : ""}
    </div>
    <div class="historique-liste">
      ${toutes.length ? groupes.filter(([, l]) => l.length).map(([titre, l]) => `
        <div class="historique-groupe">${esc(titre)}</div>
        ${l.map((c) => `<div class="conv"${courante?.id === c.id ? ' aria-current="true"' : ""}>
          <a href="/conversation/${c.id}" data-lien title="${esc(c.titre)}">${esc(c.titre)}</a>
          <button type="button" class="btn-icone" data-supprimer="${c.id}" aria-label="${esc(tx("Supprimer la conversation", "Delete conversation"))}">${icone("corbeille", "s14")}</button>
        </div>`).join("")}`).join("") || `<p class="historique-vide">${esc(tx("Aucun résultat.", "No results."))}</p>`
      : `<p class="historique-vide">${icone("historique", "s14")} ${esc(tx("Vos conversations apparaîtront ici. Elles restent dans ce navigateur.", "Your conversations will appear here. They stay in this browser."))}</p>`}
    </div>`;
  const f = $("#filtre-historique");
  if (f) f.addEventListener("input", () => { filtreHistorique = f.value; rendreHistorique(); $("#filtre-historique").focus(); const v = $("#filtre-historique"); v.setSelectionRange(v.value.length, v.value.length); });
  $$("[data-supprimer]", $("#historique")).forEach((b) => b.addEventListener("click", () => {
    const id = b.dataset.supprimer;
    supprimerConversation(id);
    if (courante?.id === id && !enCours) { courante = null; naviguer("/", { remplacer: true }); }
    else rendreHistorique();
    toast(tx("Conversation supprimée", "Conversation deleted"));
  }));
  $$(".conv a", $("#historique")).forEach((a) => a.addEventListener("click", () => basculerHistorique(false)));
}

// ---------------------------------------------------------------- Fil de discussion
function rendreFil() {
  const fil = $("#fil");
  if (!courante || !courante.messages.length) {
    const s = etat.sante;
    fil.innerHTML = `
      <div class="accueil-copilot">
        <div class="sigle" aria-hidden="true">§</div>
        <h1>${esc(tx("Que voulez-vous savoir sur l'AI Act ?", "What do you want to know about the AI Act?"))}</h1>
        <p>${esc(tx("Chaque réponse s'appuie sur le texte officiel du règlement et cite l'article, le paragraphe ou la définition exacte. Cliquez sur une citation pour lire le passage.", "Every answer is grounded in the official text and cites the exact article, paragraph or definition. Click a citation to read the passage."))}</p>
        ${s && !s.generation ? `<div class="alerte info" style="max-width:560px;margin:18px auto 0;text-align:left">${icone("info")}<span>${esc(s.hors_ligne
          ? tx("Le serveur ne répond pas pour le moment.", "The server is not responding right now.")
          : tx("La génération de réponses n'est pas activée sur ce serveur : vous obtiendrez les passages du règlement les plus pertinents.", "Answer generation is not enabled on this server: you will get the most relevant passages of the regulation."))}</span></div>` : ""}
        <div class="suggestions">${EXEMPLES[etat.langue].map(([titre, ic, couleur, questions]) => `
          <section class="suggestion-groupe" style="--c:${couleur}">
            <h2>${icone(ic, "s14")}${esc(titre)}</h2>
            ${questions.map((q) => `<button type="button" class="suggestion" data-exemple="${esc(q)}"><span>${esc(q)}</span>${icone("fleche_droite", "s14")}</button>`).join("")}
          </section>`).join("")}
        </div>
      </div>`;
    return;
  }
  fil.innerHTML = courante.messages.map((m, i) => (m.role === "user" ? htmlUser(m) : htmlIA(m, i))).join("");
}

const htmlUser = (m) => `<div class="msg msg-user"><div class="bulle">${esc(m.texte)}</div></div>`;

function enteteIA(m) {
  const meta = m.resultat?.modele ? `<span class="meta">${esc(m.resultat.modele)}</span>` : "";
  return `<div class="msg-ia-tete">Copilot ${meta}</div>`;
}

function htmlIA(m, i) {
  let corps = "";
  if (m.etat === "reponse") corps = htmlReponseFinale(m);
  else if (m.etat === "recherche") corps = htmlPassages(m);
  else if (m.etat === "interrompu") corps = `<div class="reponse">${rendreReponse(m.texte || "", parId(m.sources), false)}</div>
    <p class="discret" style="font-size:12.5px">${icone("info", "s14")} ${esc(tx("Réponse interrompue.", "Response stopped."))}</p>`;
  else corps = `<div class="alerte erreur">${icone("alerte")}<span>${esc(m.message || tx("Une erreur est survenue.", "Something went wrong."))}</span></div>`;
  return `<article class="msg msg-ia" data-i="${i}"><span class="logo" aria-hidden="true">§</span><div>${enteteIA(m)}${corps}</div></article>`;
}

const parId = (sources = []) => Object.fromEntries(sources.map((s) => [s.id, s]));

function htmlReponseFinale(m) {
  const r = m.resultat, cites = new Set(r.citations.map((c) => c.id));
  const sources = [...r.sources].sort((a, b) => cites.has(b.id) - cites.has(a.id));
  return `
    <div class="reponse">${rendreReponse(r.reponse, parId(r.sources), true)}</div>
    <div class="sources-tete">${icone("livre", "s14")}${esc(tx(`${sources.length} passages consultés`, `${sources.length} passages consulted`))} · ${esc(tx(`${cites.size} cités`, `${cites.size} cited`))}<span class="ligne"></span></div>
    <div class="sources-grille">${sources.map((s) => `
      <button type="button" class="source-carte${cites.has(s.id) ? " citee" : ""}" data-source="${esc(s.id)}">
        <span class="haut"><span class="lib">${esc(s.libelle)}</span><span class="etat">${esc(cites.has(s.id) ? tx("Cité", "Cited") : tx("Consulté", "Consulted"))}</span></span>
        <span class="apercu">${esc(titreSource(s))}</span>
      </button>`).join("")}</div>
    <div class="actions-msg">
      <button type="button" class="btn-icone" data-action="copier" aria-label="${esc(tx("Copier la réponse", "Copy answer"))}" title="${esc(tx("Copier", "Copy"))}">${icone("copier")}</button>
      <button type="button" class="btn-icone" data-action="utile" aria-pressed="${m.avis === true}" aria-label="${esc(tx("Réponse utile", "Helpful"))}" title="${esc(tx("Utile", "Helpful"))}">${icone("pouce_haut")}</button>
      <button type="button" class="btn-icone" data-action="pas-utile" aria-pressed="${m.avis === false}" aria-label="${esc(tx("Réponse pas utile", "Not helpful"))}" title="${esc(tx("Pas utile", "Not helpful"))}">${icone("pouce_bas")}</button>
      ${r.cache ? `<span class="badge badge-neutre" title="${esc(tx("Cette question a déjà été posée : la réponse vient du cache du serveur.", "This question was asked before: the answer comes from the server cache."))}">${icone("horloge", "s14")}${esc(tx("en cache", "cached"))}</span>` : ""}
      ${r.citations_invalides?.length ? `<span class="badge badge-ko">${icone("alerte", "s14")}${esc(tx(`${r.citations_invalides.length} citation non vérifiée`, `${r.citations_invalides.length} unverified citation`))}</span>` : ""}
    </div>`;
}

function htmlPassages(m) {
  return `<div class="alerte info">${icone("info")}<span>${esc(tx("La génération de réponses n'est pas activée sur ce serveur. Voici les passages du règlement les plus pertinents pour votre question :", "Answer generation is not enabled on this server. Here are the most relevant passages of the regulation:"))}</span></div>
    <div class="passages">${m.sources.map((s) => `
      <div class="passage"><div class="haut"><button type="button" class="cite" data-source="${esc(s.id)}">${esc(s.libelle)}</button><b>${esc(/^(Considérant|Recital) \d+$/.test(s.titre) ? "" : s.titre)}</b></div>
      <p>${esc(s.texte.replace(/^(Article|Annexe)\s[^\n]*\n/, "").replace(/\n/g, " "))}</p></div>`).join("")}</div>`;
}

/** Markdown minimal (paragraphes, listes, gras, code) + citations cliquables. Le texte est échappé d'abord. */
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
    } else if (!ligne) fermerListe();
    else { fermerListe(); html += /^#+\s/.test(ligne) ? `<p><strong>${ligne.replace(/^#+\s*/, "")}</strong></p>` : `<p>${ligne}</p>`; }
  }
  fermerListe();
  html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/`([^`]+)`/g, "<code>$1</code>");
  return html.replace(RE_CITATION, (tout, id) => {
    const s = sourcesParId[id];
    if (s) return `<button type="button" class="cite" data-source="${id}" title="${esc(s.titre)}">${esc(s.libelle)}</button>`;
    if (!final) return `<span class="cite">${esc(libelleLocal(id))}</span>`;
    return `<span class="cite invalide" title="${esc(tx("Identifiant cité absent des passages fournis", "Cited id is not among the passages provided"))}">${esc(libelleLocal(id))}</span>`;
  });
}

function trouverMessage(el) {
  const art = el.closest(".msg-ia");
  if (art && courante) return courante.messages[+art.dataset.i];
  return enCours?.message || null;
}

// ---------------------------------------------------------------- Poser une question
async function poser(question) {
  question = question.trim().slice(0, MAX);
  if (question.length < 3 || enCours) return;
  if (!courante) {
    courante = { id: identifiant(), titre: question.length > 64 ? question.slice(0, 62) + "…" : question, messages: [], cree: new Date().toISOString() };
    history.replaceState({}, "", `/conversation/${courante.id}`);
    $("#fil").innerHTML = "";
    document.dispatchEvent(new CustomEvent("rafraichir-entete"));
  }
  courante.messages.push({ role: "user", texte: question });
  const message = { role: "assistant", etat: "en_cours", sources: [], texte: "" };
  enCours = { message, abandon: new AbortController() };
  $("#question").value = "";
  ajuster();
  majBoutonEnvoyer();
  document.title = `${courante.titre} · AI Act Copilot`;

  const fil = $("#fil");
  fil.insertAdjacentHTML("beforeend", htmlUser({ texte: question }));
  const carte = document.createElement("article");
  carte.className = "msg msg-ia";
  carte.innerHTML = `<span class="logo" aria-hidden="true">§</span><div>${enteteIA(message)}
    <ol class="etapes" aria-label="${esc(tx("Progression", "Progress"))}">
      <li data-etape="recherche" class="encours">${esc(tx("Recherche dans le règlement", "Searching the regulation"))}</li>
      <li data-etape="lecture">${esc(tx("Lecture des passages", "Reading passages"))}</li>
      <li data-etape="redaction">${esc(tx("Rédaction de la réponse", "Writing the answer"))}</li></ol>
    <div class="reponse"><div class="squelette" style="width:92%"></div><div class="squelette" style="width:78%"></div><div class="squelette" style="width:56%"></div></div></div>`;
  fil.appendChild(carte);
  carte.previousElementSibling.scrollIntoView({ behavior: "smooth", block: "start" });

  try {
    await repondreEnFlux(question, carte, message);
  } catch (e) {
    if (e.name === "AbortError") message.etat = "interrompu";
    else Object.assign(message, { etat: "erreur", message: tx("Impossible de joindre le serveur.", "Can't reach the server.") });
  }
  if (message.etat === "en_cours") Object.assign(message, { etat: "erreur", message: tx("La réponse a été interrompue.", "The response was cut off.") });
  courante.messages.push(message);
  enregistrerConversation(courante);
  enCours = null;
  carte.outerHTML = htmlIA(message, courante.messages.length - 1);
  majBoutonEnvoyer();
  rendreHistorique();
  if (!matchMedia("(max-width: 920px)").matches) $("#question").focus({ preventScroll: true });
}

function marquerEtape(carte, etape, nb) {
  const ordre = ["recherche", "lecture", "redaction"], i = ordre.indexOf(etape);
  $$(".etapes li", carte).forEach((li, j) => { li.classList.toggle("fait", j < i); li.classList.toggle("encours", j === i); });
  if (nb) $('[data-etape="lecture"]', carte).textContent = tx(`Lecture de ${nb} passages`, `Reading ${nb} passages`);
}

async function repondreEnFlux(question, carte, message) {
  const r = await fetch("/api/question/flux", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, langue: etat.langue }), signal: enCours.abandon.signal,
  });
  if (!r.ok) {
    const d = await r.json().catch(() => ({}));
    if (d.code === "generation_indisponible") {
      const { ok, donnees } = await api("/api/recherche", { method: "POST", body: JSON.stringify({ question, langue: etat.langue }) });
      if (!ok) throw new Error("recherche");
      return Object.assign(message, { etat: "recherche", sources: donnees.resultats });
    }
    return Object.assign(message, {
      etat: "erreur",
      message: d.code === "limite_atteinte"
        ? tx(`Vous avez atteint la limite de ${d.par_heure} questions par heure. Réessayez dans ${Math.ceil(d.attente_s / 60)} min.`, `You reached the limit of ${d.par_heure} questions per hour. Try again in ${Math.ceil(d.attente_s / 60)} min.`)
        : tx("Une erreur est survenue. Réessayez dans un instant.", "Something went wrong. Please try again."),
    });
  }

  const lecteur = r.body.getReader(), decodeur = new TextDecoder();
  let tampon = "";
  const zone = $(".reponse", carte);
  const traiter = (nom, d) => {
    if (nom === "etape") marquerEtape(carte, d.etape === "recherche" ? "recherche" : "redaction", message.sources.length || null);
    else if (nom === "sources") { message.sources = d.sources; marquerEtape(carte, "lecture", d.sources.length); }
    else if (nom === "texte") {
      if (!message.texte) { marquerEtape(carte, "redaction", message.sources.length); zone.classList.add("curseur"); }
      message.texte += d.t;
      zone.innerHTML = rendreReponse(message.texte, parId(message.sources), false);
    } else if (nom === "fin") Object.assign(message, { etat: "reponse", resultat: d, sources: d.sources });
    else if (nom === "erreur") Object.assign(message, { etat: "erreur", message: tx("Une erreur est survenue pendant la rédaction. Réessayez dans un instant.", "Something went wrong while writing the answer. Please try again.") });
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

// ---------------------------------------------------------------- Actions sur une réponse
async function agir(bouton) {
  const art = bouton.closest(".msg-ia");
  const m = courante?.messages[+art?.dataset.i];
  if (!m?.resultat) return;
  const r = m.resultat, sources = parId(r.sources);
  const action = bouton.dataset.action;
  if (action === "copier") {
    const texte = r.reponse.replace(RE_CITATION, (_, id) => `[${sources[id]?.libelle || id}]`)
      + "\n\n" + r.citations.map((c) => `${c.libelle} — ${c.titre} : ${c.lien}`).join("\n");
    return copier(texte, tx("Réponse copiée", "Answer copied"));
  }
  const utile = action === "utile";
  m.avis = utile;
  enregistrerConversation(courante);
  $$('[data-action="utile"],[data-action="pas-utile"]', art).forEach((b) => b.setAttribute("aria-pressed", String(b === bouton)));
  if (utile) return envoyerAvis(r, true, "");
  if ($(".avis-zone", art)) return;
  $(".actions-msg", art).insertAdjacentHTML("afterend", `<form class="avis-zone">
    <input class="input" type="text" maxlength="1000" placeholder="${esc(tx("Qu'est-ce qui manque ou est faux ? (facultatif)", "What is missing or wrong? (optional)"))}" aria-label="${esc(tx("Commentaire", "Comment"))}">
    <button class="btn btn-petit">${esc(tx("Envoyer", "Send"))}</button></form>`);
  const form = $(".avis-zone", art);
  $("input", form).focus();
  form.addEventListener("submit", (ev) => { ev.preventDefault(); envoyerAvis(r, false, $("input", form).value); form.remove(); });
}

async function envoyerAvis(r, utile, commentaire) {
  await api("/api/avis", { method: "POST", body: JSON.stringify({ question: r.question, reponse: r.reponse, utile, commentaire, langue: etat.langue }) });
  toast(tx("Merci pour votre avis !", "Thanks for your feedback!"));
}

