# On-device ML options for SproutShield

SproutShield can run risk detection directly on the child's device so messages and screen content never leave the phone. This document lists practical, privacy-safe options.

## TL;DR recommendation

Use **Lighthouse Keeper** as the primary on-device text classifier. It is:
- Open source (Apache 2.0)
- Only **~8.5 MB**
- Trained specifically for **child-safety risks**
- Runs on-device with ONNX Runtime
- No need to collect or store child data yourself

## Lighthouse Keeper (recommended)

Lighthouse Keeper is a text-safety model built by Prosperity Technologies for their Lighthouse child-safety app. It scores text across 13 categories:

- bullying
- eating disorders
- gambling
- graphic content
- grooming
- hate speech
- privacy threats
- scams
- self harm
- sextortion
- sexual content
- substance use
- violence

For each category it returns a level: **none**, **low**, **review**, or **high**.

### Links

- Model: https://huggingface.co/Prosperitytech/lighthouse-keeper
- Demo: https://huggingface.co/spaces/Prosperitytech/lighthouse-keeper-demo
- App repo: https://github.com/prosperitytechoss/lighthouse
- License: Apache 2.0

### Size and speed

- `keeper.onnx`: ~8.5 MB
- Inference: under 1 ms on modern phones
- Vocabulary: 20k SentencePiece tokens
- Max sequence length: 256 tokens

### How to use it on Android

The model is an ONNX file. You can run it with ONNX Runtime Mobile:

```kotlin
// Add dependency in app/build.gradle.kts
implementation("com.microsoft.onnxruntime:onnxruntime-android:1.19.0")

// Load model from assets
val session = OrtEnvironment.getEnvironment().createSession(
    context.assets.open("keeper.onnx").readBytes(),
    OrtSession.SessionOptions()
)

// Run inference (simplified)
val inputs = mapOf("input" to OnnxTensor.createTensor(...))
val results = session.run(inputs)
```

Prosperity's Lighthouse repo also shows a full Kotlin integration.

### Note on languages

Keeper is trained primarily on English, Nigerian Pidgin, Yoruba, Hausa, and Igbo. For British English and slang it should still work well, but you may want to validate it with your own test phrases.

## Other pre-trained models

| Model | Size | Pros | Cons |
|---|---|---|---|
| **Lighthouse Keeper** | 8.5 MB | Child-safety specific, tiny, Apache 2.0 | Primarily Nigerian/English data |
| **zlm-v1-moderation-edge** | ~185 MB int8 | OpenAI moderation taxonomy | Large for a child device |
| **Sony grooming-risk-classifier** | ~300 MB | Grooming-specific, high recall | Very large, cloud/server sized |
| **TensorFlow Lite SST-2 models** | varies | Pre-trained, easy TFLite deployment | Only sentiment, not safety |

## What about TensorFlow Lite / ML Kit?

- **ML Kit** does not ship a pre-trained content-moderation model. It offers language identification, smart reply, and text recognition (OCR), but not risk classification.
- **TensorFlow Lite** has pre-trained text-classification models (e.g., Average Word Vector, MobileBERT) trained on movie-review sentiment (SST-2). They can tell you if text is positive or negative, but not whether it is grooming, sextortion, or self-harm.
- You can fine-tune a TFLite model with TensorFlow Lite Model Maker, but that requires labelled data.

## Do we need to train our own model?

**No, not for the MVP.** Lighthouse Keeper removes the need to collect or store sensitive child conversations on your machine.

If you ever want a custom model later, do it without real child data:

1. **Synthetic data**: use an LLM to generate realistic but fictional risky/harmless conversations.
2. **Public datasets**:
   - Jigsaw Toxic Comment Classification Challenge
   - HateXplain
   - SaFeRDialogues
   - Various cyberbullying datasets
3. **Federated learning**: train improvements across devices without centralizing raw messages.

## Suggested architecture

```
Child device
├── Lighthouse Keeper (on-device, always)
│   └── scores text as none/low/review/high
├── Keyword/slang list (on-device, always)
│   └── fast fallback for known grooming slang and 764 terminology
└── Optional LiteLLM proxy (server-side)
    └── deeper analysis for ambiguous review cases
```

The on-device path handles the vast majority of cases privately. The server-side LLM is only used when:
- the device score is `review` and the parent has opted in, or
- the device model is unavailable.

## Implementation in SproutShield

### Android

- `TextRiskAnalyzer` in `com.sproutshield.child.ml` — loads `keeper.onnx` and `keeper.spm` from assets and runs inference with ONNX Runtime Mobile.
- `KeeperTokenizer` — a pure-Kotlin SentencePiece tokenizer (adapted from the Lighthouse project).
- `ScreenTextAnalyzer` — reads on-screen text via the AccessibilityService and runs Lighthouse Keeper against it automatically.
- A manual "Analyse message" test UI on the home screen.
- Auto-alert to the parent dashboard when a `high` or `review` severity risk is detected.
- Offline alert queue — threats detected without connectivity are stored locally and flushed when the network returns.

### Windows

- `TextRiskAnalyzer` in `SproutShield.ChildWindows.Core.ML` — loads `keeper.onnx` and `keeper.spm` from the application directory and runs inference with ONNX Runtime.
- `KeeperTokenizer` — a C# port of the SentencePiece tokenizer.
- `UiAutomationTextSource` / `ScreenTextAnalyzer` — captures foreground window text via UI Automation and runs Lighthouse Keeper automatically.
- Manual "Analyse" test UI in the WPF tray app.
- SQLite offline alert queue for retrying failed alerts.

### Download the model

Android:

```bash
./scripts/fetch-keeper.sh
```

Windows:

```powershell
.\scripts\fetch-keeper.ps1
```

This downloads the model files into `apps/child-android/app/src/main/assets/` and a shared `keeper/` directory for Windows. The files are gitignored to keep the repository small.

### Run tests

Unit tests (tokenizer only):

```bash
cd apps/child-android
gradle testDebugUnitTest
```

Instrumentation tests (full classifier, requires device/emulator):

```bash
cd apps/child-android
gradle connectedAndroidTest
```

## Privacy promise

Never collect real child conversations to train models. Use public models, synthetic data, or federated learning. The child's raw text should stay on the device unless the parent explicitly chooses otherwise.
