# AI Act Copilot : API + application web
# Construction : docker build -t ai-act-copilot .   (data/raw/ai_act_fr.pdf doit exister)
# Lancement    : docker run -p 8000:8000 -e ANTHROPIC_API_KEY ai-act-copilot
# Hugging Face Spaces : voir docs/DEPLOIEMENT.md (port 7860, clé dans les secrets du Space)
FROM python:3.12-slim

# Utilisateur non root (exigé par Hugging Face Spaces) ; Qdrant et les avis écrivent dans /app/data
RUN useradd -m -u 1000 user
WORKDIR /app
ENV PYTHONUNBUFFERED=1 PYTHONIOENCODING=utf-8 HF_HOME=/app/.cache/huggingface PORT=8000

# PyTorch CPU uniquement : image beaucoup plus légère
RUN pip install --no-cache-dir torch --index-url https://download.pytorch.org/whl/cpu
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY --chown=user src/ src/
COPY --chown=user data/raw/ai_act_fr.pdf data/raw/ai_act_fr.pdf
COPY --chown=user data/eval/ data/eval/
RUN chown user /app
USER user

# Ingestion + indexation à la construction ; les modèles sont téléchargés une fois ici
RUN python src/ingest.py && python src/index.py \
 && python -c "import sys; sys.path.insert(0, 'src'); \
from sentence_transformers import CrossEncoder; from retrieval import RERANKER; CrossEncoder(RERANKER)"

ENV HF_HUB_OFFLINE=1
EXPOSE 8000
CMD uvicorn api:app --app-dir src --host 0.0.0.0 --port ${PORT}
