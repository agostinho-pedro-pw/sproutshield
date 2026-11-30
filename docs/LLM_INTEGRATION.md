# LLM Integration in SproutShield

SproutShield uses LLMs **only for risk analysis**, never for storing or reading full message histories. LLMs are entirely optional — the app works without them using on-device ML.

## Why use an LLM?

On-device models are small and fast but can miss nuance. A lightweight LLM can:

- Better classify context (e.g., distinguishing a joke from genuine bullying).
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

Run the minimal stack. Risk detection uses TensorFlow Lite / ML Kit on the device.

```bash
./scripts/setup.sh minimal
```

## What gets sent to the LLM?

Only a **short, anonymized snippet** plus category context. Example:

```json
{
  "category": "cyberbullying",
  "snippet": "A classmate said: 'everyone hates you, just disappear'",
  "language": "en"
}
```

Full chat logs, contact names, and browsing history are never sent.

## Prompt template

The backend uses a structured prompt similar to:

```
You are a child-safety classifier. Analyze the following anonymized message snippet.
Return JSON only: {"risk": true/false, "severity": "low|medium|high", "reason": "..."}

Snippet: {snippet}
Category of concern: {category}
```

## Cost awareness

- **Ollama**: free after model download.
- **Groq**: very cheap, fast inference.
- **OpenAI/Anthropic**: moderate cost; set rate limits in LiteLLM.

We recommend starting with Ollama or Groq to keep costs low.

## Fallback behaviour

If the LLM is unavailable or slow:

1. Use the on-device model’s score.
2. Queue the alert for retry.
3. Notify the parent anyway if the on-device score is high.

## Configuration reference

| Env var | Default | Meaning |
|---|---|---|
| `LLM_ENABLED` | `false` | Enable LLM analysis |
| `LLM_BASE_URL` | `http://localhost:4000` | LiteLLM/Ollama endpoint |
| `LLM_MODEL` | `ollama/llama3.2` | Model identifier |
| `LLM_API_KEY` | `sk-sproutshield-local` | API key for LiteLLM proxy |
