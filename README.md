# AI Act Copilot

**A retrieval-augmented assistant for the EU AI Act (Regulation (EU) 2024/1689), working on the official French text.**

The full pipeline runs end to end: structure-aware ingestion, hybrid retrieval with reranking, answers from Claude with article-level citations, retrieval and answer evaluation, and a bilingual compliance workspace (Copilot, risk assessment, AI system inventory, dashboard) served by FastAPI, packaged with Docker for Hugging Face Spaces. Open items are listed in the [Roadmap](#roadmap).

![AI Act Copilot: the compliance dashboard, computed from the systems in the inventory](docs/apercu.jpg)

The goal is a RAG system that answers questions about the AI Act and **cites the exact article, paragraph or definition** it relies on, and whose quality is **measured**, not assumed.

---

## Screenshots

The dashboard above and the pages below show the five example systems the app can load on a first visit (CV pre-screening, credit scoring, a customer support assistant, demand forecasting and interview emotion analysis). See [section 6](#6-web-app-srcstatic-and-api-srcapipy) for what each page does.

| | |
|---|---|
| ![Copilot: a streamed answer with citations and its source passages](docs/captures/copilot.jpg) | ![Risk assessment: the high-risk step with the live classification](docs/captures/diagnostic.jpg) |
| **Copilot.** Citations open the official text; source cards show which passages were cited or only consulted, and a citation that matches no passage is struck through. *This capture uses a local test stub in place of Claude, so the answer text is a placeholder.* | **Risk assessment.** Six steps based on Articles 5, 6, 50 and 53 and Annex III; the classification and the number of obligations update with every answer. |
| ![AI system page: obligations by area with a checklist](docs/captures/systeme.jpg) | ![Obligations and timeline: the four risk levels and the obligations of each](docs/captures/obligations.jpg) |
| **AI system page.** Obligations grouped by area, each with its article and application date; ticking them updates the compliance score. | **Obligations & timeline.** The risk pyramid, with the number of inventoried systems at each level, and the obligations of the selected level and role. |
| ![Regulation text: Article 6 with paragraph 3 highlighted](docs/captures/texte.jpg) | ![Measured quality: retrieval metrics per method and per question](docs/captures/evaluation.jpg) |
| **Regulation text.** The official text as it is chunked; every paragraph has its own link (here `/texte/article-6#article-6-par-3`). | **Measured quality.** Retrieval metrics by method, the rank of the right passage, and the result of each evaluation question. |

<table>
  <tr>
    <td width="58%"><img src="docs/captures/sombre.jpg" alt="Dark theme: the credit scoring system page"></td>
    <td width="21%"><img src="docs/captures/mobile.jpg" alt="Dashboard on a phone, light theme"></td>
    <td width="21%"><img src="docs/captures/mobile-sombre.jpg" alt="Dashboard on a phone, dark theme"></td>
  </tr>
  <tr>
    <td><b>Dark theme</b>, following the system setting or the toggle in the header.</td>
    <td colspan="2"><b>On a phone</b>, the layout reorganises rather than shrinks: the sidebar becomes a drawer and tables become cards.</td>
  </tr>
</table>

---

## Pipeline

```
AI Act PDF (French, 144 pages)
        │
        ▼
1. Ingestion        src/ingest.py
   cleaning + structure-aware chunking + automated tests
        │
        ▼
2. Indexing         src/index.py
   multilingual embeddings → Qdrant vector database
        │
        ▼
3. Retrieval        src/retrieval.py, src/search.py
   dense (e5) + BM25 → rank fusion (RRF) → cross-encoder reranker
        │
        ▼
4. Generation       src/generate.py
   Claude answers from the retrieved chunks only, citing their ids
        │
        ▼
5. Evaluation       src/evaluate.py, src/evaluate_answers.py
   retrieval: Hit Rate@5, MRR · answers: citation accuracy, LLM-judged faithfulness
        │
        ▼
6. Serving          src/api.py, Dockerfile
   FastAPI + demo page + Docker image
```

---

## What is implemented

### 1. Structure-aware ingestion (`src/ingest.py`)

Instead of splitting the text every *N* characters, the regulation is split along its **legal structure**, so that every chunk can be cited precisely:

| Chunk type   | Count | Example id            |
|--------------|------:|-----------------------|
| Recital (considérant) | 180 | `considerant-13` |
| Article      | 113   | `article-5`           |
| Annex        | 13    | `annexe-III`          |
| Definition   | 68    | `article-3-point-4`   |
| Paragraph    | 394   | `article-5-par-1`     |
| **Total**    | **768** |                     |

Each chunk carries metadata: type, number, title, chapter, source and, for definitions and paragraphs, its parent article.

**Cleaning challenges solved:**
- Repeated page headers and footers removed. Footers come in two layouts (`44/144 ELI: …` on even pages, `ELI: … 53/144` on odd pages); a test fails if any page marker is left in a chunk. The first version only caught the even-page layout and left footer text in 24 chunks.
- **Footnotes** use the same `(1)`, `(2)` numbering as recitals. They are detected by their content (`JO C`, `Règlement`, `Directive`, `Position`…) so that exactly 180 recitals remain.
- French legal convention handled: article 1 is written *« Article premier »*.
- Lines broken by the PDF layout are re-joined, while keeping list items (`1.`, `a)`, `i)`) on separate lines.

**Parent-child chunking for definitions.** Article 3 (« Définitions ») is 19,000 characters long and defines 68 terms. Embedded as a single vector, it becomes too vague to retrieve. Each definition is therefore stored as its own child chunk, linked to its parent article.

**Parent-child chunking for long articles.** e5-small reads at most 512 tokens, so any article longer than 2,000 characters was mostly truncated. The 58 articles above that threshold that have numbered paragraphs are also split into one child chunk per paragraph (394 in total). Each paragraph starts with a context header (`Article 5 — Pratiques interdites en matière d’IA, paragraphe 1`) so it stays meaningful on its own. The full article is kept as the parent.

**Automated tests.** The script fails if it does not recover the official structure: 180 recitals, 113 articles numbered 1 to 113, 13 annexes and 68 definitions. It also fails if a child chunk points to a parent that does not exist.

### 2. Indexing (`src/index.py`)

- Embedding model: [`intfloat/multilingual-e5-small`](https://huggingface.co/intfloat/multilingual-e5-small) (384 dimensions, runs on CPU), with the `passage:` / `query:` prefixes the e5 family expects.
- Vector store: [Qdrant](https://qdrant.tech/) in local mode, cosine distance, with the chunk metadata stored as payload.

### 3. Retrieval (`src/retrieval.py`)

Four methods, all behind one `Retriever` class used by the CLI, the evaluation and the API:

- **dense**: e5-small embeddings searched in Qdrant.
- **bm25**: lexical BM25, implemented in about 30 lines (lowercase, accents and French stopwords removed, simple plural stripping). It catches exact legal terms the embeddings blur.
- **hybride**: Reciprocal Rank Fusion of the dense and BM25 top 30 (`score = Σ 1 / (60 + rank)`).
- **hybride+rerank** (default): the 30 hybrid candidates are re-scored by a multilingual cross-encoder, which reads the question and the chunk together. The model is set with the `RERANKER` environment variable.

```bash
python src/search.py "Qu'est-ce qu'un déployeur ?"
python src/search.py --methode dense "Qu'est-ce qu'un déployeur ?"
```

### 4. Answer generation (`src/generate.py`)

The top 6 chunks are sent to **Claude Opus 5.5** inside `<source id="…">` tags. The system prompt requires an answer in French, based only on those sources, with the source id in brackets after each claim (`[article-5-par-1]`), and an explicit "the sources don't say" instead of guessing. After generation, every cited id is checked against the chunks actually provided, and invented ids are reported. Server-side refusal fallback is enabled.

```bash
export ANTHROPIC_API_KEY=...        # PowerShell: $env:ANTHROPIC_API_KEY = "..."
python src/generate.py "Quelles pratiques d'IA sont interdites ?"
```

### 5. Evaluation

**Retrieval (`src/evaluate.py`).** `data/eval/questions.jsonl` holds 46 questions written the way a user would ask them, each with the chunk(s) that should answer it (`attendu` is one id, or a list when two chunks both answer, e.g. article 11 and annex IV). The script computes **Hit Rate@5** (is an expected chunk in the top 5?) and **MRR** (how high is it ranked?) for each method. A paragraph or definition counts as a hit for its parent article.

```bash
python src/evaluate.py                     # all methods
python src/evaluate.py dense hybride       # some methods
```

**Answers (`src/evaluate_answers.py`).** Each generated answer is scored on:
- **citation accuracy** (rule-based): does the answer cite the expected article or one of its paragraphs?
- **invented citations** (rule-based): ids cited that were not among the sources;
- **faithfulness** and **relevance** (1–5), judged by Claude Sonnet 5.5 with a structured output that also lists unsupported claims.

```bash
python src/evaluate_answers.py 10          # first 10 questions, 2 Claude calls each
```

### 6. Web app (`src/static/`) and API (`src/api.py`)

```bash
uvicorn api:app --app-dir src --port 8000  # then open http://localhost:8000
```

A compliance workspace in plain HTML, CSS and JavaScript ES modules (no framework, no build step, no dependency), in **French and English**, light and dark, with a sidebar, breadcrumbs, a command palette (`Ctrl/⌘ K`) and layouts that adapt down to phone width:

- **Copilot** (`/`): the answer is **streamed** as Claude writes it, after a progress line (*searching → reading 6 passages → writing*) and can be stopped. Citations appear as readable chips (**Art. 5 §1**, **Recital 28**); clicking one opens the official text in a side panel. A citation that matches no retrieved passage is struck through, and each source card says whether it was cited or only consulted. Conversations are kept in a history; answers can be copied and rated 👍/👎 with a comment (feedback is logged to extend the evaluation set).
- **Risk assessment** (`/diagnostic`): six steps (system and role, Article 5 prohibited practices, Article 6 and Annex III high risk with the 6(3) derogation, Article 50 transparency, general-purpose models) with a live classification. The rules live in `js/reglement.js`; every rule and obligation links to the article it comes from.
- **AI systems** (`/systemes`): the inventory, with search, filters by level and role, and sorting. Each system has a page listing its obligations by area (governance, data, transparency, human oversight…), its application date (Article 113), and a checklist that tracks progress.
- **Dashboard** (`/tableau-de-bord`): compliance score, risk distribution, deadlines, a systems × areas heatmap, recommendations and recent activity, all computed from the inventory, never from sample numbers. On a first visit it explains the three steps and can load five clearly labelled example systems.
- **Obligations & timeline** (`/obligations`): the four risk levels and general-purpose models, the obligations of each regime, the application timeline and the maximum fines.
- **Regulation text** (`/parcourir`, `/texte/{id}`): the whole regulation as it is chunked, with a filterable table of contents and deep links to each paragraph (`/texte/article-6#article-6-par-3`).
- **Measured quality** (`/evaluation`) and **About** (`/a-propos`).

The workspace (systems, checklist, conversations) is stored in the browser's `localStorage`: no account, no database, nothing sent to the server except Copilot questions. It can be exported to JSON, imported or reset from the top-right menu. Search, browsing, the assessment and the dashboard all work without an API key.

Accessibility: keyboard navigation, focus kept inside the side panel, `aria-live` answers, skip link, reduced-motion support.

| Route | Purpose |
|---|---|
| `POST /api/question/flux` | answer as Server-Sent Events: `etape`, `sources`, `texte` (chunks), `fin` (citations), `erreur` |
| `POST /api/question` | the same answer in one JSON response |
| `POST /api/recherche` | retrieval only (works without an API key) |
| `GET /api/sommaire`, `GET /api/texte/{id}` | table of contents and any chunk with its children |
| `GET /api/evaluation` | evaluation results |
| `POST /api/avis` | visitor feedback |
| `GET /api/docs` | interactive API documentation |

**Protecting the API key on a public demo.** Each visitor is limited to `LIMITE_PAR_HEURE` questions per hour (default 10), repeated questions are served from a cache, questions are capped at 500 characters, and the model can be switched with `MODELE_LLM`. Without `ANTHROPIC_API_KEY`, the app still searches and browses.

**Docker and Hugging Face Spaces.** The image runs ingestion and indexing at build time and downloads the models once, so the container starts offline. It runs as a non-root user and listens on `$PORT`. [docs/DEPLOIEMENT.md](docs/DEPLOIEMENT.md) gives the steps to publish it as a free Hugging Face Space.

```bash
docker build -t ai-act-copilot .           # needs data/raw/ai_act_fr.pdf
docker run -p 8000:8000 -e ANTHROPIC_API_KEY ai-act-copilot
```

**Tests.** `python -m pytest tests` runs unit tests (tokenizer, BM25, rank fusion, citation parsing and labels, EUR-Lex links, rate limiter, cache, and the answer step with a fake Claude client) that need no model.

---

## Results

### Retrieval (46 questions, k = 5)

| Method | Hit Rate@5 | MRR |
|---|:---:|:---:|
| dense (e5-small) | 0.76 | **0.64** |
| BM25 | 0.59 | 0.45 |
| hybrid (RRF) | 0.76 | 0.58 |
| hybrid + rerank (mMiniLM-L12) | **0.85** | 0.59 |

Measured on the 768 chunks after the footer clean-up. Before it (772 chunks, with footer text in 24 of them), dense was at 0.74 / 0.64 and hybrid + rerank at 0.85 / 0.57.

A larger reranker, `BAAI/bge-reranker-v2-m3` (568M parameters), was also tried. On the CPU of the development laptop it had not finished the 46 questions after an hour and was stopped, so it needs a GPU to be usable. The default stays the small mMiniLM model (118M), with which a search through the API takes about 7.5 s on the same laptop's CPU.

- **BM25 alone is weak** on questions phrased in everyday words, but it is not redundant. With fusion and reranking, 5 questions that dense search missed are answered: AI literacy (article 4, now 1st), systems already on the market (article 111, now 1st), substantial modification (article 25), CV screening (annex III) and the systemic-risk threshold (article 51). One is lost: the role of the AI Office (article 64, 1st with dense search alone).
- **Reranking raises recall more than ranking**: the small multilingual cross-encoder gets 85 % of expected chunks into the top 5, against 76 % for dense alone, but places them slightly lower (MRR 0.59 vs 0.64). For generation, recall is what matters, since all 6 chunks are given to the model; this is why `hybride+rerank` is the default.
- **Still missed by every method** (6 questions): chatbot transparency (article 50), regulatory sandboxes for startups (article 57), the definitions of *provider* and *deepfake* (article 3), emotion recognition at work (article 5) and where to file a complaint (article 85). Most use words the French text never uses (*chatbot*, *deepfake*, *startup*, against *système destiné à interagir*, *hypertrucage*, *bac à sable réglementaire*). Query rewriting (having the LLM restate the question in the regulation's vocabulary before searching) is the next thing to try.

### First baseline (10 questions, dense only)

Hit Rate@5 = 0.80, MRR = 0.70.

| Question (shortened)                         | Expected            | Rank |
|----------------------------------------------|---------------------|:----:|
| Qu'est-ce qu'un déployeur ?                  | `article-3-point-4` | 1 |
| Quelles pratiques d'IA sont interdites ?     | `article-5`         | 1 |
| Quelles sont les amendes… ?                  | `article-99`        | 2 |
| Un chatbot doit-il dire… qu'il parle à une IA ? | `article-50`     | ❌ |
| Obligations des déployeurs à haut risque ?   | `article-26`        | 1 |
| Entreprise marocaine qui vend son IA en Europe ? | `article-2`     | 1 |
| Conditions sur les données d'entraînement ?  | `article-10`        | 1 |
| Un humain doit-il surveiller mon IA ?        | `article-14`        | 2 |
| Startup qui teste son IA avec les autorités ? | `article-57`       | ❌ |
| Mon IA provoque un accident grave ?          | `article-73`        | 1 |

**What the paragraph split fixed.** In the first baseline, article 5 (12,287 characters) was **not in the top 5** for "Which AI practices are prohibited?": e5-small only saw its first ~16 %. With paragraph-level chunks it now ranks **1st**. Article 99 « Sanctions » moved from 4th to 2nd.

**Failures at that stage.** Articles 50 (transparency for chatbots) and 57 (regulatory sandboxes) were missed. For the chatbot question, the top 5 was filled with paragraphs from unrelated articles (54, 65, 92), all scoring 0.852–0.856: the 398 paragraph chunks also add near-tie noise. For the startup question, the top 5 held articles 60 and 76 on real-world testing, which a reader could fairly accept.

### Answers

`src/evaluate_answers.py` is ready but has not been run yet, because it needs an Anthropic API key. Results will be added here.

**Other observations**
- **Parent-child chunking for definitions works**: the exact definition of *déployeur* ranks first, while the full 19,000-character article 3 does not appear in the top 5.
- **Similarity scores are compressed** (an unrelated sentence about couscous scored 0.744 against a top result of 0.851): absolute scores cannot be used as a relevance threshold; only the ranking is meaningful.
- **Sample size**: with 46 questions, one question moves Hit Rate by about 0.02, so differences below about 0.05 between methods are not meaningful.

---

## Roadmap

- [x] PDF ingestion, cleaning and structure-aware chunking with tests
- [x] Parent-child chunking for the 68 definitions
- [x] Embeddings + Qdrant index + semantic search (baseline)
- [x] Split long articles into paragraph-level child chunks (fixes truncation)
- [x] Evaluation script: Hit Rate@5 and MRR
- [x] Evaluation set grown from 10 to 46 questions
- [x] Hybrid search (BM25 + embeddings, RRF) and a cross-encoder reranker, measured against the baseline
- [x] Answer generation with article-level citations, checked against the sources
- [x] Answer quality evaluation (citation accuracy + LLM-as-a-judge faithfulness)
- [x] FastAPI service, Docker image and a demo interface
- [x] Bilingual web app: streamed answers, clickable citations, browsable regulation, evaluation page
- [ ] Publish the demo on Hugging Face Spaces ([steps](docs/DEPLOIEMENT.md))
- [ ] Run the answer evaluation and publish its results
- [ ] Query rewriting into the regulation's vocabulary (chatbot → *système destiné à interagir*)
- [ ] Handle the 2026 *Digital Omnibus on AI* amendments

---

## Getting started

**1. Install the dependencies** (Python 3.10+):

```bash
pip install -r requirements.txt
```

**2. Download the regulation.** On [EUR-Lex](https://eur-lex.europa.eu/), open Regulation (EU) 2024/1689 in French, download the PDF and save it as:

```
data/raw/ai_act_fr.pdf
```

**3. Run the pipeline:**

```bash
python src/ingest.py      # PDF -> data/processed/chunks.jsonl (with tests)
python src/index.py       # chunks -> local Qdrant index in data/qdrant/
python src/search.py "Quelles pratiques d'IA sont interdites ?"
python src/evaluate.py    # Hit Rate@5 and MRR on data/eval/questions.jsonl
uvicorn api:app --app-dir src --port 8000
```

The first run downloads the embedding model and the reranker (about 470 MB each). Answer generation needs an `ANTHROPIC_API_KEY`.

---

## Project structure

```
ai-act-copilot/
├── data/
│   ├── eval/           # evaluation questions and saved results
│   ├── raw/            # source PDF (not versioned)
│   ├── processed/      # generated chunks (not versioned)
│   └── qdrant/         # local vector index (not versioned)
├── notebooks/
│   ├── 01_exploration.ipynb
│   └── 02_embeddings.ipynb
├── src/
│   ├── ingest.py            # PDF -> chunks
│   ├── index.py             # chunks -> Qdrant
│   ├── retrieval.py         # dense, BM25, hybrid, rerank
│   ├── search.py            # retrieval CLI
│   ├── generate.py          # cited answers with Claude
│   ├── evaluate.py          # retrieval metrics
│   ├── evaluate_answers.py  # answer metrics
│   ├── api.py               # FastAPI service
│   └── static/              # web app: index.html, app.css, app.js (shell and router)
│       └── js/              # core, icons, regulation rules, workspace, charts, pages/
├── tests/
├── deploy/huggingface/      # Space configuration
├── docs/                    # deployment guide, apercu.jpg, captures/ (README screenshots)
├── Dockerfile
├── requirements.txt
└── README.md
```

---

## Author

**Anass Abarkane** — State Engineer in Computer Science, MSc in Artificial Intelligence student at ECE Paris.
Looking for a 6-month end-of-studies internship in Generative AI / LLM engineering from April 2027.

[GitHub](https://github.com/anasabarkan) · [LinkedIn](https://www.linkedin.com/in/anass-abarkane)

## License

MIT
