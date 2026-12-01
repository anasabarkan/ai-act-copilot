# AI Act Copilot

**A retrieval-augmented assistant for the EU AI Act (Regulation (EU) 2024/1689), working on the official French text.**

The full pipeline runs end to end: structure-aware ingestion, hybrid retrieval with reranking, answers from Claude with article-level citations, retrieval and answer evaluation, and a FastAPI service with a demo page and a Docker image. Open items are listed in the [Roadmap](#roadmap).

The goal is a RAG system that answers questions about the AI Act and **cites the exact article, paragraph or definition** it relies on, and whose quality is **measured**, not assumed.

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
| Paragraph    | 398   | `article-5-par-1`     |
| **Total**    | **772** |                     |

Each chunk carries metadata: type, number, title, chapter, source and, for definitions and paragraphs, its parent article.

**Cleaning challenges solved:**
- Repeated page headers and footers (`FR JO L du 12.7.2024`, `44/144 ELI: …`) removed.
- **Footnotes** use the same `(1)`, `(2)` numbering as recitals. They are detected by their content (`JO C`, `Règlement`, `Directive`, `Position`…) so that exactly 180 recitals remain.
- French legal convention handled: article 1 is written *« Article premier »*.
- Lines broken by the PDF layout are re-joined, while keeping list items (`1.`, `a)`, `i)`) on separate lines.

**Parent-child chunking for definitions.** Article 3 (« Définitions ») is 19,000 characters long and defines 68 terms. Embedded as a single vector, it becomes too vague to retrieve. Each definition is therefore stored as its own child chunk, linked to its parent article.

**Parent-child chunking for long articles.** e5-small reads at most 512 tokens, so any article longer than 2,000 characters was mostly truncated. The 59 articles above that threshold are also split into one child chunk per numbered paragraph (398 in total). Each paragraph starts with a context header (`Article 5 — Pratiques interdites en matière d’IA, paragraphe 1`) so it stays meaningful on its own. The full article is kept as the parent.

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

### 6. API and demo (`src/api.py`)

```bash
uvicorn api:app --app-dir src --port 8000  # then open http://localhost:8000
```

| Route | Purpose |
|---|---|
| `GET /` | demo page: ask a question, read the cited answer and the sources |
| `POST /question` | `{"question": "..."}` → answer, valid and invalid citations, sources |
| `POST /recherche` | retrieval only (works without an API key) |
| `GET /sante` | health check |

Without `ANTHROPIC_API_KEY`, the page falls back to showing the retrieved passages.

**Docker.** The image runs ingestion and indexing at build time and downloads the models once, so the container starts offline:

```bash
docker build -t ai-act-copilot .           # needs data/raw/ai_act_fr.pdf
docker run -p 8000:8000 -e ANTHROPIC_API_KEY ai-act-copilot
```

**Tests.** `python -m pytest tests` runs unit tests (tokenizer, BM25, rank fusion, citation parsing) that need no model.

---

## Results

### Retrieval (46 questions, k = 5)

| Method | Hit Rate@5 | MRR |
|---|:---:|:---:|
| dense (e5-small) | 0.74 | **0.64** |
| BM25 | 0.59 | 0.45 |
| hybrid (RRF) | 0.76 | 0.59 |
| hybrid + rerank (mMiniLM-L12) | **0.85** | 0.57 |

A larger reranker, `BAAI/bge-reranker-v2-m3` (568M parameters), was also tried. On the CPU of the development laptop it had not finished the 46 questions after an hour and was stopped, so it needs a GPU to be usable. The default stays the small mMiniLM model (118M), with which a search through the API takes about 7.5 s on the same laptop's CPU.

- **BM25 alone is weak** on questions phrased in everyday words, but it is not redundant. With fusion and reranking, 6 questions that dense search missed are answered: AI literacy (article 4, now 1st), CV screening (annex III), the systemic-risk threshold (article 51), substantial modification (article 25), systems already on the market (article 111) and the definition of an AI system. One is lost: the role of the AI Office (article 64, 1st with dense search alone).
- **Reranking raises recall but not the ranking**: the small multilingual cross-encoder gets 85 % of expected chunks into the top 5, against 74 % for dense alone, but places them lower (MRR 0.57 vs 0.64). For generation, recall is what matters, since all 6 chunks are given to the model; this is why `hybride+rerank` is the default.
- **Still missed by every method**: the chatbot transparency question (article 50), the deepfake definition (article 3, point 60) and emotion recognition at work (article 5). The questions use words (*chatbot*, *deepfake*) that the French text never uses (*hypertrucage*, *système destiné à interagir*). Query rewriting (having the LLM restate the question in the regulation's vocabulary before searching) is the next thing to try.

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
│   └── static/index.html    # demo page
├── tests/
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
