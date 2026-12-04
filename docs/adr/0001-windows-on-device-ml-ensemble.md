# ADR 0001: Windows On-Device ML Ensemble (Lighthouse Keeper + Specialist ONNX Model)

- **Status:** Accepted & Implemented
- **Date:** 2026-12-03 (Implemented 2026-12-04)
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

## Decision & Benchmark Results

Implemented **Option 2** using a 3-layer local pipeline (`CompositeTextRiskAnalyzer`) in `SproutShield.ChildWindows.Core.ML`:
1. **`ScreenTextSanitizer`** — strips URLs, timestamps, and benign browser/auth/cookie UI chrome before classification.
2. **`TextRiskAnalyzer` (Lighthouse Keeper, 8.5 MB, Apache 2.0)** — primary 13-category child-safety screener.
3. **`ToxicityRiskAnalyzer` (`minuva/MiniLMv2-toxic-jigsaw-onnx`, 21.8 MB INT8, Apache 2.0, `Microsoft.ML.Tokenizers.BertTokenizer`)** — secondary English multi-label harassment/insult/threat/hate classifier.
4. **`SafetyPatternAnalyzer`** — fast compiled regex layer for multi-signal grooming, sextortion, self-harm, and card/password phishing patterns.

### Measured 71-case synthetic benchmark (35 benign traps, 36 risk cases on Windows CPU)

| Analyzer | TP | FP | TN | FN | Precision | Recall | F1 | FPR | Avg Latency |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Lighthouse Keeper only (baseline) | 18 | 2 | 33 | 18 | 90.0% | 50.0% | 64.3% | 5.7% | 0.2 ms |
| MiniLMv2-toxic-jigsaw only | 11 | 0 | 35 | 25 | 100.0% | 30.6% | 46.8% | 0.0% | 0.1 ms |
| SafetyPatternAnalyzer only | 18 | 0 | 35 | 18 | 100.0% | 50.0% | 66.7% | 0.0% | 0.0 ms |
| **Ensemble (Sanitizer + All 3)** | **33** | **0** | **35** | **3** | **100.0%** | **91.7%** | **95.7%** | **0.0%** | **0.3 ms** |

## Implementation Checklist

- [x] Introduce `ITextRiskAnalyzer` in `SproutShield.ChildWindows.Core.ML` and adapt `TextRiskAnalyzer` (Lighthouse Keeper) to implement it.
- [x] Add `Microsoft.ML.Tokenizers` (`2.0.1`) to `SproutShield.ChildWindows.Core` for BERT WordPiece tokenization.
- [x] Implement `ToxicityRiskAnalyzer` (`minuva/MiniLMv2-toxic-jigsaw-onnx`), `ScreenTextSanitizer`, and `SafetyPatternAnalyzer`.
- [x] Add `CompositeTextRiskAnalyzer` (ensemble) wired into Windows Tray and Service with graceful fallback if optional ONNX files are absent.
- [x] Update `scripts/fetch-keeper.sh` and `scripts/fetch-keeper.ps1` to download `toxic.onnx` and `toxic-vocab.txt` into `keeper/` for Windows builds.
- [x] Add unit tests covering sanitizer noise removal, pattern detector precision, missing secondary model fallback, and ensemble priority merging.
