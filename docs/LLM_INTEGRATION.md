# LLM Integration in SproutShield

SproutShield uses LLMs **only for risk analysis**, never for storing or reading full message histories. LLMs are entirely optional — the app works without them using on-device keyword/slang detection.

## Why use an LLM?

On-device detection is fast and private but can miss nuance. A lightweight LLM can:

- Better classify context (e.g., distinguishing a joke from genuine grooming).
- Reduce false positives.
- Provide a short explanation for the parent.

## Privacy-first options

### Option 1: Local Ollama (recommended)

Run a small open-source model on your own hardware. No API keys, no data leaves your network.

```bash
./scripts/setup.sh full
```

Default model: `ollama/llama3.2` (~2 GB, runs on CPU).

### Option 2: LiteLLM + external provider

Use one proxy to switch between OpenAI, Anthropic, Groq, or another Ollama host.

```bash
cp docker-compose.override.yml.example docker-compose.override.yml
# Add your provider key(s)
./scripts/setup.sh litellm
```

Supported models are configured in `services/litellm/config.yaml`.

### Option 3: No LLM

Run the minimal stack. Risk detection uses keyword/slang matching on the device and server.

```bash
./scripts/setup.sh minimal
```

## What gets sent to the LLM?

Only a **short snippet** plus a system prompt. Example request to `POST /api/v1/llm/analyze`:

```json
{
  "text": "A stranger asked a 13-year-old to send photos and keep it secret."
}
```

Response:

```json
{
  "risk_level": "HIGH",
  "reasoning": "A stranger soliciting photos from a minor...",
  "raw_response": "...",
  "model": "ollama/llama3.2"
}
```

Full chat logs, contact names, and browsing history are never sent.

## API endpoints

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/v1/llm/analyze` | Analyze arbitrary text (parent auth) |
| `POST` | `/api/v1/llm/alerts/{alert_id}/analyze` | Analyze an existing alert (parent auth) |

## Testing locally with an existing LiteLLM proxy

If you already have a LiteLLM proxy running (e.g., `http://192.168.1.224:4000`):

```bash
cd services/server
source .venv/bin/activate
LLM_ENABLED=true \
  LLM_BASE_URL=http://192.168.1.224:4000 \
  LLM_MODEL=Kimi-K2.6 \
  LLM_API_KEY=$LITELLM_MASTER_KEY \
  uvicorn app.main:app --reload
```

Then test:

```bash
curl -X POST http://localhost:8000/api/v1/llm/analyze \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"text":"A stranger asked a 13-year-old to send photos and keep it secret."}'
```

## Cost awareness

- **Ollama**: free after model download.
- **Groq**: very cheap, fast inference.
- **OpenAI/Anthropic**: moderate cost; set rate limits in LiteLLM.

We recommend starting with Ollama or Groq to keep costs low.

## Fallback behaviour

If the LLM is unavailable or slow:

1. The endpoint returns `503 Service Unavailable` or `502 Bad Gateway`.
2. The dashboard can still show the raw alert.
3. Future work: queue alerts for retry and surface a warning to parents.

## Configuration reference

| Env var | Default | Meaning |
|---|---|---|
| `LLM_ENABLED` | `false` | Enable LLM analysis |
| `LLM_BASE_URL` | `http://localhost:4000` | LiteLLM/Ollama endpoint |
| `LLM_MODEL` | `ollama/llama3.2` | Model identifier |
| `LLM_API_KEY` | (empty) | API key for LiteLLM proxy |
