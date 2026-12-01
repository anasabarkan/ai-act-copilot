# AI Act Copilot

**A retrieval-augmented assistant for the EU AI Act (Regulation (EU) 2024/1689), working on the official French text.**

> 🚧 **Work in progress.** Ingestion, indexing, semantic search and retrieval evaluation are done. Hybrid search, answer generation with citations and deployment are next (see [Roadmap](#roadmap)).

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
3. Retrieval        src/search.py  
   semantic top-k search
        │
        ▼
4. Evaluation       src/evaluate.py
   question set → Hit Rate@5 and MRR   (answer-quality metrics 🔜)
        │
        ▼
5. Generation       🔜  LLM answer with article-level citations
6. Serving          🔜  FastAPI + Docker + demo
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

### 3. Semantic search (`src/search.py`)

```bash
python src/search.py "Qu'est-ce qu'un déployeur ?"
```

```
1. 0.866  article-3-point-4      Définition : déployeur
2. 0.851  considerant-13         Considérant 13
3. 0.844  article-3-point-7      Définition : distributeur
...
```

---

### 4. Retrieval evaluation (`src/evaluate.py`)

`data/eval/questions.jsonl` holds questions written the way a user would ask them, each with the chunk that should answer it. The script computes **Hit Rate@5** (is the expected chunk in the top 5?) and **MRR** (how high is it ranked?). A paragraph or definition counts as a hit for its parent article.

```bash
python src/evaluate.py
```

---

## Results

**Current retrieval (10 questions): Hit Rate@5 = 0.80, MRR = 0.70.**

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

**Remaining failures.** Articles 50 (transparency for chatbots) and 57 (regulatory sandboxes) are still missed. The questions use everyday words (*chatbot*, *startup*, *tester*) while the articles use legal terms (*système d'IA destiné à interagir*, *bac à sable réglementaire*). For the chatbot question, the top 5 is filled with paragraphs from unrelated articles (54, 65, 92), all scoring 0.852–0.856: the 398 new paragraph chunks also add near-tie noise. This is what hybrid search (exact keywords) and a reranker should address.

**Other observations**
- **Parent-child chunking for definitions works**: the exact definition of *déployeur* ranks first, while the full 19,000-character article 3 does not appear in the top 5.
- **Similarity scores are compressed** (an unrelated sentence about couscous scored 0.744 against a top result of 0.851): absolute scores cannot be used as a relevance threshold; only the ranking is meaningful.
- **10 questions is a small sample**: one question moves Hit Rate by 0.10. The set needs to grow before comparing methods.

---

## Roadmap

- [x] PDF ingestion, cleaning and structure-aware chunking with tests
- [x] Parent-child chunking for the 68 definitions
- [x] Embeddings + Qdrant index + semantic search (baseline)
- [x] Split long articles into paragraph-level child chunks (fixes truncation)
- [x] Evaluation script: Hit Rate@5 and MRR
- [ ] Grow the evaluation set from 10 to 30–50 questions
- [ ] Hybrid search (BM25 + embeddings) and a cross-encoder reranker, measured against the baseline
- [ ] Handle the 2026 *Digital Omnibus on AI* amendments
- [ ] Answer generation with article-level citations
- [ ] Answer quality evaluation (RAGAS / LLM-as-a-judge)
- [ ] FastAPI service, Docker image and a demo interface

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
```

The first run downloads the embedding model (about 470 MB).

---

## Project structure

```
ai-act-copilot/
├── data/
│   ├── eval/           # evaluation questions (questions.jsonl)
│   ├── raw/            # source PDF (not versioned)
│   ├── processed/      # generated chunks (not versioned)
│   └── qdrant/         # local vector index (not versioned)
├── notebooks/
│   ├── 01_exploration.ipynb
│   └── 02_embeddings.ipynb
├── src/
│   ├── ingest.py
│   ├── index.py
│   ├── search.py
│   └── evaluate.py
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
