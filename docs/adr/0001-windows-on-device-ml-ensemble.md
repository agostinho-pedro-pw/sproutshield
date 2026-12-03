# ADR 0001: Windows On-Device ML Ensemble (Lighthouse Keeper + Specialist ONNX Model)

- **Status:** Proposed (Future TODO)
- **Date:** 2026-12-03
- **Scope:** `apps/child-windows` (Windows Tray / Core ML pipeline)
- **Related docs:** [ON_DEVICE_ML.md](../ON_DEVICE_ML.md), [LLM_INTEGRATION.md](../LLM_INTEGRATION.md)

## Context

SproutShield currently uses `Prosperitytech/lighthouse-keeper` (`keeper.onnx`, ~8.5 MB quantized ONNX) as its primary on-device child-safety classifier across 13 categories (`bullying`, `grooming`, `sextortion`, `self-harm`, `hate-speech`, etc.).

Because Lighthouse Keeper is compressed to ~8.5 MB for mobile budgets and trained primarily on English and Nigerian languages, it can miss nuanced English teen slang, obfuscated insults, indirect harassment, and multi-turn conversational grooming patterns.

On Windows, screen-text capture and ONNX inference run in the interactive tray app (`SproutShield.ChildWindows.Tray`), not the Session 0 Windows Service. Compared to Android phones, Windows PCs have significantly more disk, RAM, and CPU headroom, making a 100–300 MB INT8 ONNX specialist model viable on-device.

### Completed prerequisite (capture & context)

Before changing models, the Windows input pipeline was upgraded to:
- Capture visible foreground window text via `UiAutomationTextSource` (using `AutomationElement.FromHandle` + `ContentViewWalker`, `TextPattern`/`ValuePattern`/`Name`, skipping UI chrome, offscreen elements, and password fields) rather than only `FocusedElement`.
- Maintain a per-source `RollingTextWindow` of recent unique lines so multi-turn chat context is scored together without duplicating overlapping visible lines.
- Honor `MlSettings` opt-outs (`ScreenTextAnalysisEnabled`, `ScanMode`/`ScanPackages`, `MaxTextLength`, `PauseWhenScreenOff`, `PauseOnLowBattery`) in `TrayScreenTextWorker`.

## Options Considered

### 1. Replace Lighthouse Keeper with a generic ONNX toxicity classifier
Examples: `desert-ant-labs/toxic`, `onnx-community/roberta_toxicity_classifier-ONNX` (~125 MB INT8), `ordicio/toxicity-classifier`.

- **Pros:** Stronger recall on English insults, obfuscated text, and harassment.
- **Cons:**
  - **Not a drop-in replacement** in the current C# codebase: `KeeperTokenizer` is a custom SentencePiece parser for Keeper, and `TextRiskAnalyzer` expects a single `input_ids` tensor with `[1, 13, 4]` output. RoBERTa/BERT models require BPE/WordPiece tokenization and typically `attention_mask` + different output shapes.
  - **Taxonomy loss:** Generic toxicity models do not cover child-safety categories like `grooming`, `sextortion`, `self-harm`, `eating-disorders`, `scams`, or `privacy-threats`.

### 2. Keep Lighthouse Keeper + add a second local ONNX specialist model (Recommended)
Run `lighthouse-keeper` as the fast (~1 ms) always-on 13-category screener, and run a second Windows-only INT8 ONNX classifier alongside it:
- **English harassment / subtle bullying:** e.g., `onnx-community/roberta_toxicity_classifier-ONNX` (INT8) or `desert-ant-labs/toxic`.
- **Chat grooming specialist:** e.g., `sonyinteractive/grooming-risk-classifier` (~300M params exported to INT8 ONNX) for predatory conversational escalation.

- **Pros:** Preserves all 13 Lighthouse Keeper categories while closing English slang/harassment or grooming recall gaps; keeps 100% of raw screen text on-device.
- **Note on gating:** Do **not** hard-gate the second model on `keeper > 0.15`—if Keeper misses subtle English bullying or coded grooming, it may score near `0.0`. Because `TrayScreenTextWorker` runs off the UI thread on a ~5 s interval with rolling-window deduplication, a ~125 MB INT8 model can run directly on each changed window.

### 3. Upload screenshots to a backend VLM for verification (Rejected)
- **Rejected** because uploading screenshots conflicts with SproutShield's core privacy promise (raw screen content stays on-device). If optional server-side verification is ever used, it should remain strictly opt-in and text-only via the existing `LLM_ENABLED=true` (`/api/v1/llm/analyze`) path.

## Decision

When we are ready to improve on-device recall beyond the capture/rolling-window upgrades on Windows, we will implement **Option 2 (two-model local ONNX ensemble)** while keeping all inference on-device.

## Future Implementation TODOs

- [ ] Introduce an `ITextRiskAnalyzer` interface in `SproutShield.ChildWindows.Core.ML` and adapt `TextRiskAnalyzer` (Lighthouse Keeper) to implement it.
- [ ] Add `Microsoft.ML.Tokenizers` to `SproutShield.ChildWindows.Core` to support BPE / WordPiece tokenizers for RoBERTa/BERT ONNX models without maintaining custom tokenizer parsers.
- [ ] Implement a secondary ONNX analyzer (starting with either an INT8 English toxicity model or INT8 `sonyinteractive/grooming-risk-classifier`, based on observed false negatives).
- [ ] Add a `CompositeTextRiskAnalyzer` (ensemble) that runs enabled local analyzers on the `RollingTextWindow` output and merges/prioritizes `RiskResult` findings (e.g., preserving Keeper's `TieBreakOrder` for high-severity child-safety categories).
- [ ] Update model fetch scripts (`scripts/fetch-keeper.ps1` or a dedicated Windows model fetch script) and installer packaging so the secondary model is optional and gracefully skipped if not downloaded.
- [ ] Add unit tests covering ensemble score merging, missing secondary model fallback, and tokenizer input truncation.
