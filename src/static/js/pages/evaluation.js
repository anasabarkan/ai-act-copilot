/* Qualité mesurée : résultats réels de l'évaluation de la recherche (data/eval), servis par /api/evaluation. */
import { $, $$, esc, tx, etat, apiCache, icone, pct, libelleLocal, normaliser } from "../noyau.js";
import { anneau } from "../graphiques.js";

const NOMS = {
  fr: { dense: "Dense (e5-small)", bm25: "BM25 (mots-clés)", hybride: "Hybride (fusion RRF)", "hybride+rerank": "Hybride + reranking" },
  en: { dense: "Dense (e5-small)", bm25: "BM25 (keywords)", hybride: "Hybrid (RRF fusion)", "hybride+rerank": "Hybrid + reranking" },
};
let filtre = "toutes", recherche = "";

export default {
  titre: () => tx("Qualité mesurée", "Measured quality"),
  async rendre(el) {
    el.innerHTML = `<div class="page"><div class="squelette" style="width:30%;height:22px"></div><div class="squelette" style="height:90px"></div></div>`;
    const [ev, sante] = await Promise.all([apiCache("/api/evaluation"), apiCache("/api/sante")]);
    if (!ev.ok) {
      el.innerHTML = `<div class="page"><div class="vide"><div class="vide-icone">${icone("graphique", "s20")}</div><h3>${esc(tx("Évaluation indisponible", "Evaluation unavailable"))}</h3></div></div>`;
      return;
    }
    const e = ev.donnees, defaut = e.methodes.find((m) => m.defaut) || e.methodes.at(-1);
    const trouvees = e.par_question.filter((q) => q.rang).length;
    const rangs = [1, 2, 3, 4, 5].map((r) => e.par_question.filter((q) => q.rang === r).length);
    const maxRang = Math.max(...rangs, e.par_question.length - trouvees, 1);
    const r = e.reponses;

    el.innerHTML = `
      <div class="page">
        <header class="page-tete"><div>
          <p class="sur-titre">${icone("graphique", "s14")}${esc(tx("Évaluation reproductible", "Reproducible evaluation"))}</p>
          <h1>${esc(tx("Une qualité mesurée, pas supposée", "Quality that is measured, not assumed"))}</h1>
          <p>${esc(tx(`Avant de répondre, l'assistant doit retrouver le bon passage. Cette étape est mesurée sur ${e.questions} questions écrites comme un utilisateur les poserait, chacune associée à l'article qui y répond.`, `Before answering, the assistant must find the right passage. This step is measured on ${e.questions} questions written the way a user would ask them, each paired with the article that answers it.`))}</p>
        </div></header>

        <div class="kpis" style="--n:4">
          <div class="kpi"><div class="kpi-label">${icone("cible", "s14")}Hit Rate@5</div><div class="kpi-valeur">${pct(defaut.hit_rate)}</div><div class="kpi-sous">${esc(tx("bon passage dans les 5 premiers", "right passage within the top 5"))}</div></div>
          <div class="kpi"><div class="kpi-label">${icone("activite", "s14")}MRR</div><div class="kpi-valeur">${defaut.mrr.toFixed(2)}</div><div class="kpi-sous">${esc(tx("rang moyen inversé", "mean reciprocal rank"))}</div></div>
          <div class="kpi"><div class="kpi-label">${icone("message", "s14")}${esc(tx("Questions", "Questions"))}</div><div class="kpi-valeur">${e.questions}</div><div class="kpi-sous">${esc(tx(`${trouvees} trouvées · ${e.questions - trouvees} manquées`, `${trouvees} found · ${e.questions - trouvees} missed`))}</div></div>
          <div class="kpi"><div class="kpi-label">${icone("base", "s14")}${esc(tx("Passages indexés", "Indexed passages"))}</div><div class="kpi-valeur">${sante.ok ? sante.donnees.chunks : "—"}</div><div class="kpi-sous">${esc(tx("articles, paragraphes, annexes…", "articles, paragraphs, annexes…"))}</div></div>
        </div>

        <div class="grille">
          <section class="carte s-8">
            <div class="carte-tete"><h2>${icone("graphique")}${esc(tx("Méthodes de recherche comparées", "Retrieval methods compared"))}</h2>
              <div class="eval-legende"><span style="--c:var(--accent)"><i></i>Hit Rate@5</span><span style="--c:var(--r-gpai)"><i></i>MRR</span></div></div>
            <div class="carte-corps">${e.methodes.map((m) => `
              <div class="methode">
                <div class="nom">${esc(NOMS[etat.langue][m.id] || m.nom)}${m.defaut ? `<span class="badge badge-accent">${esc(tx("par défaut", "default"))}</span>` : ""}</div>
                <div class="pistes">
                  <div class="bh"><div class="bh-piste"><span style="width:${m.hit_rate * 100}%;--c:var(--accent)"></span></div><span class="bh-val">${m.hit_rate.toFixed(2)}</span></div>
                  <div class="bh"><div class="bh-piste"><span style="width:${m.mrr * 100}%;--c:var(--r-gpai)"></span></div><span class="bh-val">${m.mrr.toFixed(2)}</span></div>
                </div>
              </div>`).join("")}
              <p class="discret" style="font-size:12.5px;margin:14px 0 0">${tx("<b>Hit Rate@5</b> : part des questions dont un passage attendu figure parmi les 5 premiers résultats. <b>MRR</b> : moyenne de 1/rang de la première bonne réponse. L'assistant lit 6 passages pour répondre : c'est donc le Hit Rate qui compte le plus.", "<b>Hit Rate@5</b>: share of questions where an expected passage is in the top 5 results. <b>MRR</b>: average of 1/rank of the first right answer. The assistant reads 6 passages to answer, so Hit Rate matters most.")}</p>
            </div>
          </section>

          <section class="carte s-4">
            <div class="carte-tete"><h2>${icone("cible")}${esc(tx("Rang du bon passage", "Rank of the right passage"))}</h2></div>
            <div class="carte-corps">
              <div class="histo">${rangs.map((n, i) => `<div class="histo-col"><span class="v">${n}</span><span class="b" style="height:${(n / maxRang) * 100}%;--c:${i === 0 ? "var(--accent)" : "color-mix(in srgb, var(--accent) 55%, var(--surface))"}"></span><span class="l">#${i + 1}</span></div>`).join("")}
                <div class="histo-col"><span class="v">${e.questions - trouvees}</span><span class="b" style="height:${((e.questions - trouvees) / maxRang) * 100}%;--c:color-mix(in srgb, var(--ko) 60%, var(--surface))"></span><span class="l">${esc(tx("absent", "missed"))}</span></div>
              </div>
              <p class="discret" style="font-size:12.5px;margin:14px 0 0">${esc(tx("Méthode par défaut, sur l'ensemble des questions.", "Default method, across all questions."))}</p>
            </div>
          </section>

          <section class="carte s-12">
            <div class="carte-tete"><h2>${icone("rond_ok")}${esc(tx("Qualité des réponses", "Answer quality"))}</h2></div>
            <div class="carte-corps">${r ? `
              <div class="donut-zone" style="gap:32px;flex-wrap:wrap">
                ${[[r.citation_correcte, tx("citent l'article attendu", "cite the expected article")], [r.fidelite_moyenne / 5, tx(`fidélité moyenne (${r.fidelite_moyenne.toFixed(1)}/5)`, `average faithfulness (${r.fidelite_moyenne.toFixed(1)}/5)`)], [1 - r.reponses_avec_citation_inventee, tx("sans citation inventée", "without invented citation")]]
                  .map(([v, l]) => `<div style="display:flex;align-items:center;gap:14px">${anneau(v, { taille: 84, epaisseur: 8, centre: `<b style="font-size:17px">${pct(v)}</b>` })}<span class="discret" style="max-width:160px">${esc(l)}</span></div>`).join("")}
              </div>` : `<div class="alerte">${icone("info")}<span>${esc(tx("L'évaluation des réponses (citation correcte, fidélité jugée par un LLM) est prête mais pas encore publiée : elle nécessite une clé API pour générer les réponses.", "The answer evaluation (citation accuracy, LLM-judged faithfulness) is ready but not published yet: it needs an API key to generate the answers."))}</span></div>`}
            </div>
          </section>

          <section class="carte s-12">
            <div class="carte-tete" style="flex-wrap:wrap"><h2>${icone("liste_ok")}${esc(tx("Question par question", "Question by question"))} <span class="sous">${esc(tx("méthode par défaut", "default method"))}</span></h2>
              <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
                <div class="input-icone">${icone("recherche", "s14")}<input class="input" id="eval-recherche" type="search" style="height:30px;width:200px;font-size:13px" placeholder="${esc(tx("Rechercher", "Search"))}" value="${esc(recherche)}" aria-label="${esc(tx("Rechercher une question", "Search questions"))}"></div>
                <div class="segment" role="group">${[["toutes", tx("Toutes", "All"), e.questions], ["trouvees", tx("Trouvées", "Found"), trouvees], ["manquees", tx("Manquées", "Missed"), e.questions - trouvees]]
                  .map(([f, nom, n]) => `<button type="button" data-filtre="${f}" aria-pressed="${f === filtre}">${esc(nom)} <span class="mono" style="opacity:.6">${n}</span></button>`).join("")}</div>
              </div></div>
            <div class="carte-corps plein"><div class="tableau-zone"><table class="tableau">
              <thead><tr><th>${esc(tx("Question", "Question"))}</th><th>${esc(tx("Passage attendu", "Expected passage"))}</th><th class="num">${esc(tx("Rang", "Rank"))}</th></tr></thead>
              <tbody id="eval-lignes"></tbody></table></div></div>
          </section>
        </div>
      </div>`;

    const lignes = () => {
      const q = normaliser(recherche.trim());
      const liste = e.par_question.filter((x) => (filtre === "toutes" || (filtre === "trouvees") === Boolean(x.rang)) && (!q || normaliser(x.question).includes(q)));
      $("#eval-lignes").innerHTML = liste.map((x) => `<tr>
        <td>${esc(x.question)}</td>
        <td>${x.attendu.map((a) => `<a class="ref-article" href="/texte/${a}" data-lien>${esc(libelleLocal(a))}</a>`).join(" ")}</td>
        <td class="num"><span class="rang ${x.rang ? "ok" : "ko"}">${x.rang ?? "✕"}</span></td></tr>`).join("")
        || `<tr><td colspan="3" class="discret" style="text-align:center;padding:24px">${esc(tx("Aucun résultat.", "No results."))}</td></tr>`;
    };
    lignes();
    $$("[data-filtre]", el).forEach((b) => b.addEventListener("click", () => {
      filtre = b.dataset.filtre;
      $$("[data-filtre]", el).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      lignes();
    }));
    $("#eval-recherche").addEventListener("input", (ev) => { recherche = ev.target.value; lignes(); });
  },
};
