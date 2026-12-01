# AI Act Copilot : API + page de démonstration
# Construction : docker build -t ai-act-copilot .   (data/raw/ai_act_fr.pdf doit exister)
# Lancement    : docker run -p 8000:8000 -e ANTHROPIC_API_KEY ai-act-copilot
FROM python:3.12-slim

WORKDIR /app
ENV PYTHONUNBUFFERED=1 PYTHONIOENCODING=utf-8 HF_HOME=/app/.cache/huggingface

# PyTorch CPU uniquement : image beaucoup plus légère
RUN pip install --no-cache-dir torch --index-url https://download.pytorch.org/whl/cpu
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY src/ src/
COPY data/raw/ai_act_fr.pdf data/raw/ai_act_fr.pdf

# Ingestion + indexation à la construction ; les modèles sont téléchargés une fois ici
RUN python src/ingest.py && python src/index.py \
 && python -c "from sentence_transformers import CrossEncoder; import sys; sys.path.insert(0, 'src'); \
from retrieval import RERANKER; CrossEncoder(RERANKER)"

ENV HF_HUB_OFFLINE=1
EXPOSE 8000
CMD ["uvicorn", "api:app", "--app-dir", "src", "--host", "0.0.0.0", "--port", "8000"]
