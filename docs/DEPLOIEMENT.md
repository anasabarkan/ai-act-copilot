# Deploying the demo on Hugging Face Spaces

Hugging Face Spaces hosts Docker apps for free on CPU (2 vCPU, 16 GB RAM), which is enough for this project. The existing `Dockerfile` is used as is.

## 1. Create the Space

1. On https://huggingface.co/new-space, choose a name (e.g. `ai-act-copilot`), the **Docker** SDK and the **Blank** template.
2. Clone it next to this repository:

   ```bash
   git clone https://huggingface.co/spaces/<your-user>/ai-act-copilot hf-space
   ```

## 2. Copy the project into the Space

The Space needs the code, the evaluation data, the Dockerfile and the regulation PDF (the EU allows reuse of its legal texts). Its `README.md` must be the one from `deploy/huggingface/`, because its header tells Hugging Face to use Docker on port 7860.

```bash
cp -r Dockerfile .dockerignore requirements.txt src hf-space/
mkdir -p hf-space/data/raw hf-space/data/eval
cp data/raw/ai_act_fr.pdf hf-space/data/raw/
cp data/eval/*.json* hf-space/data/eval/
cp deploy/huggingface/README.md hf-space/README.md
```

Hugging Face rejects binary files pushed without Git LFS, so track the PDF (2.7 MB) with LFS in the Space before committing: `git lfs install && git lfs track "*.pdf"`.

## 3. Settings

In the Space's **Settings → Variables and secrets**:

| Name | Kind | Value |
|---|---|---|
| `PORT` | variable | `7860` |
| `ANTHROPIC_API_KEY` | **secret** | your key, to enable answers (without it, the demo still searches and browses) |
| `LIMITE_PAR_HEURE` | variable | questions per visitor per hour, e.g. `10` |
| `MODELE_LLM` | variable | optional, e.g. `claude-sonnet-5-5` to halve the cost |

Also set a **monthly spend limit** in the Anthropic Console, so a traffic spike cannot run up the bill.

## 4. Push

```bash
cd hf-space
git add . && git commit -m "Deploy AI Act Copilot" && git push
```

The first build takes about 10 minutes (PyTorch, models, indexing). The app is then at `https://<your-user>-ai-act-copilot.hf.space`.

## Notes

- Free Spaces go to sleep after 48 h without visits; the next visitor waits for the restart (about 1 minute).
- The answer cache and the visitors' feedback (`data/feedback/avis.jsonl`) live in the container and are lost on restart. Download the feedback from the Space's terminal if you want to keep it.
