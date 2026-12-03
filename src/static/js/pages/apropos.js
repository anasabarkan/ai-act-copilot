/* À propos : fonctionnement du système, limites, auteur. */
import { esc, tx, etat, icone, DEPOT } from "../noyau.js";

const ETAPES = {
  fr: [
    ["ciseaux", "Découpage juridique", "Le PDF de 144 pages devient 768 passages citables : considérants, articles, paragraphes, définitions et annexes. Des tests vérifient que les 113 articles et 180 considérants sont retrouvés."],
    ["base", "Indexation", "Chaque passage est transformé en vecteur par un modèle multilingue (e5-small) et stocké dans Qdrant."],
    ["recherche", "Recherche hybride", "Recherche par sens (vecteurs) et par mots-clés (BM25), fusion des classements, puis un modèle de reranking relit les 30 meilleurs candidats."],
    ["etincelle", "Réponse citée", "Claude rédige la réponse à partir des 6 meilleurs passages uniquement et cite l'identifiant de chacun. Toute citation qui ne correspond à aucun passage est signalée."],
    ["graphique", "Évaluation", "La recherche est mesurée sur 46 questions (Hit Rate@5, MRR) ; les réponses sur la justesse des citations et leur fidélité aux sources."],
  ],
  en: [
    ["ciseaux", "Legal-structure chunking", "The 144-page PDF becomes 768 citable passages: recitals, articles, paragraphs, definitions and annexes. Tests check that all 113 articles and 180 recitals are recovered."],
    ["base", "Indexing", "Each passage is embedded by a multilingual model (e5-small) and stored in Qdrant."],
    ["recherche", "Hybrid search", "Search by meaning (vectors) and by keywords (BM25), fused rankings, then a reranking model re-reads the top 30 candidates."],
    ["etincelle", "Cited answer", "Claude writes the answer from the top 6 passages only and cites the id of each. Any citation that matches no passage is flagged."],
    ["graphique", "Evaluation", "Retrieval is measured on 46 questions (Hit Rate@5, MRR); answers on citation accuracy and faithfulness to the sources."],
  ],
};
const PILE = ["Python", "FastAPI", "Qdrant", "multilingual-e5-small", "BM25", "mMiniLM cross-encoder", "Claude (Anthropic API)", "Server-Sent Events", "Docker", "Vanilla JS"];

export default {
  titre: () => tx("À propos", "About"),
  rendre(el) {
    const en = etat.langue === "en";
    el.innerHTML = `
      <div class="page">
        <header class="page-tete"><div>
          <p class="sur-titre">${icone("info", "s14")}${esc(tx("Comment ça marche", "How it works"))}</p>
          <h1>${esc(tx("Un assistant qui ne répond qu'avec le texte de loi", "An assistant that answers only from the law"))}</h1>
          <p>${esc(tx("AI Act Copilot est un système RAG (génération augmentée par la recherche) construit sur le texte officiel français du règlement européen sur l'IA. Il ne répond qu'à partir des passages qu'il retrouve, et cite chacun d'eux.", "AI Act Copilot is a RAG (retrieval-augmented generation) system built on the official French text of the EU AI Act. It answers only from the passages it retrieves, and cites each of them."))}</p>
        </div></header>

        <section class="carte" style="margin-bottom:16px">
          <ol class="pipeline" style="margin:0;padding:0">${ETAPES[etat.langue].map(([ic, titre, texte]) => `
            <li><div class="ic-zone">${icone(ic, "s18")}</div><b>${esc(titre)}</b><span>${esc(texte)}</span></li>`).join("")}</ol>
        </section>

        <div class="grille">
          <section class="carte s-6">
            <div class="carte-tete"><h2>${icone("cpu")}${esc(tx("Espace de conformité", "Compliance workspace"))}</h2></div>
            <div class="carte-corps prose">
              <p>${esc(tx("Le diagnostic applique les règles du règlement (article 5, article 6 et annexe III, article 50, articles 53 et 55) aux réponses que vous donnez. Chaque règle renvoie à l'article exact, lisible en un clic.", "The assessment applies the regulation's rules (Article 5, Article 6 and Annex III, Article 50, Articles 53 and 55) to your answers. Every rule links to the exact article, readable in one click."))}</p>
              <p>${esc(tx("Vos systèmes, votre suivi et vos conversations restent dans votre navigateur : rien n'est envoyé au serveur, sauf les questions posées au Copilot. Vous pouvez exporter ou réinitialiser l'espace depuis le menu en haut à droite.", "Your systems, progress and conversations stay in your browser: nothing is sent to the server, except questions asked to the Copilot. You can export or reset the workspace from the menu at the top right."))}</p>
            </div>
          </section>
          <section class="carte s-6">
            <div class="carte-tete"><h2>${icone("alerte")}${esc(tx("Limites", "Limits"))}</h2></div>
            <div class="carte-corps prose">
              <p>${esc(tx("Ce n'est pas un conseil juridique. Le texte utilisé est le règlement tel que publié au Journal officiel du 12 juillet 2024 : les modifications ultérieures (comme le « Digital Omnibus ») ne sont pas intégrées.", "This is not legal advice. The text used is the regulation as published in the Official Journal on 12 July 2024: later amendments (such as the “Digital Omnibus”) are not included."))}</p>
              <p>${esc(tx("Le diagnostic est une première qualification : les cas limites (exceptions de l'article 5, conditions de l'article 6, paragraphe 3) demandent une analyse au cas par cas. Les questions formulées avec des mots absents du texte (« chatbot », « deepfake ») sont plus difficiles à retrouver.", "The assessment is a first qualification: edge cases (Article 5 exceptions, Article 6(3) conditions) need case-by-case analysis. Questions using words absent from the text (“chatbot”, “deepfake”) are harder to retrieve."))}${en ? " The official text is in French; answers can be in English." : ""}</p>
            </div>
          </section>
          <section class="carte s-6">
            <div class="carte-tete"><h2>${icone("code")}${esc(tx("Technologies", "Stack"))}</h2></div>
            <div class="carte-corps"><div class="pile-techno">${PILE.map((p) => `<span class="badge badge-neutre">${esc(p)}</span>`).join("")}</div></div>
          </section>
          <section class="carte s-6">
            <div class="carte-tete"><h2>${icone("personne")}${esc(tx("Auteur", "Author"))}</h2></div>
            <div class="carte-corps prose">
              <p><b style="color:var(--texte)">Anass Abarkane</b> — ${esc(tx("ingénieur d'État en informatique, étudiant en MSc Intelligence Artificielle à l'ECE Paris.", "State Engineer in Computer Science, MSc in Artificial Intelligence student at ECE Paris."))}</p>
              <div class="page-actions">
                <a class="btn btn-petit" href="${DEPOT}" target="_blank" rel="noopener">${icone("code", "s14")}GitHub</a>
                <a class="btn btn-petit" href="https://www.linkedin.com/in/anass-abarkane" target="_blank" rel="noopener">${icone("personne", "s14")}LinkedIn</a>
                <a class="btn btn-petit btn-fantome" href="/api/docs" target="_blank" rel="noopener">${esc(tx("Documentation de l'API", "API documentation"))}${icone("externe", "s14")}</a>
              </div>
            </div>
          </section>
        </div>
      </div>`;
  },
};
