"""LiteLLM / OpenAI-compatible LLM client for risk analysis."""

import json
import re

import httpx

from app.core.config import settings


class LLMError(Exception):
    pass


class LLMNotConfiguredError(LLMError):
    pass


async def analyze_risk(text: str) -> dict:
    """Analyze a message/alert for online-safety risk.

    Returns a dict with:
        risk_level: "LOW" | "MEDIUM" | "HIGH"
        reasoning: str
        raw_response: str
    """
    if not settings.llm_enabled:
        raise LLMNotConfiguredError("LLM is not enabled in settings")

    system_prompt = (
        "You are an online child-safety risk classifier. "
        "Classify the following message as LOW, MEDIUM, or HIGH risk. "
        "HIGH = grooming, sexual exploitation, sextortion, self-harm, violence, extremist recruitment. "
        "MEDIUM = concerning but ambiguous. LOW = harmless. "
        "Reply in JSON: {\"risk_level\": \"LOW|MEDIUM|HIGH\", \"reasoning\": \"...\"}"
    )

    async with httpx.AsyncClient(timeout=20.0) as client:
        headers = {"Content-Type": "application/json"}
        if settings.llm_api_key:
            headers["Authorization"] = f"Bearer {settings.llm_api_key}"

        payload = {
            "model": settings.llm_model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": text},
            ],
            "temperature": 0.1,
        }

        try:
            response = await client.post(
                f"{settings.llm_base_url}/v1/chat/completions",
                headers=headers,
                json=payload,
            )
            response.raise_for_status()
        except httpx.HTTPStatusError as exc:
            raise LLMError(f"LLM request failed ({exc.response.status_code}): {exc.response.text}") from exc
        except httpx.RequestError as exc:
            raise LLMError(f"LLM request error: {exc}") from exc

    data = response.json()
    content = data["choices"][0]["message"]["content"]

    # Try to parse JSON from the content
    parsed = _parse_json_response(content)
    risk_level = parsed.get("risk_level", "LOW").upper()
    reasoning = parsed.get("reasoning", content.strip())

    # Validate risk level
    if risk_level not in {"LOW", "MEDIUM", "HIGH"}:
        # Fallback: look for the word in the response
        for level in ("HIGH", "MEDIUM", "LOW"):
            if re.search(rf"\b{level}\b", content.upper()):
                risk_level = level
                break
        else:
            risk_level = "LOW"

    return {
        "risk_level": risk_level,
        "reasoning": reasoning,
        "raw_response": content,
        "model": settings.llm_model,
    }


def _parse_json_response(content: str) -> dict:
    """Best-effort JSON extraction from an LLM response."""
    # Try the whole string first
    try:
        return json.loads(content)
    except json.JSONDecodeError:
        pass

    # Try to find a JSON object in the text
    match = re.search(r"\{.*\}", content, re.DOTALL)
    if match:
        try:
            return json.loads(match.group(0))
        except json.JSONDecodeError:
            pass

    return {}
