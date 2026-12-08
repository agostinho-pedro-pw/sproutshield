# SproutShield 🌱🛡️

[![Android CI](https://github.com/jodendaal/sproutshield/actions/workflows/android.yml/badge.svg)](https://github.com/jodendaal/sproutshield/actions/workflows/android.yml)
[![Windows CI](https://github.com/jodendaal/sproutshield/actions/workflows/windows.yml/badge.svg)](https://github.com/jodendaal/sproutshield/actions/workflows/windows.yml)
[![Web / Server CI](https://github.com/jodendaal/sproutshield/actions/workflows/web.yml/badge.svg)](https://github.com/jodendaal/sproutshield/actions/workflows/web.yml)
[![GitHub Pages](https://img.shields.io/badge/Website-sproutshield.github.io%2Fsproutshield-10b981)](https://jodendaal.github.io/sproutshield/)

> **Grow safe. Stay connected.**

SproutShield is a **free, open-source parental control platform** for Android and Windows. It helps families set healthy digital boundaries — screen-time limits, app blocking, web filtering, location awareness, and on-device risk alerts — while keeping the child's data as local and transparent as possible.

This project started as a self-hostable, auditable alternative to apps like [Bark](https://www.bark.us). Instead of routing all of your child's messages and browsing history through a third-party cloud, SproutShield enforces rules **on the device** and only sends the minimum necessary data to the parent dashboard or optional self-hosted server.

**Core belief:** Parental safety software should be free. Every family deserves protection online, regardless of income.

---

## 🚀 What we're building

- **Child Android app** — native Kotlin + Jetpack Compose that lives on the child's device and enforces rules locally.
- **Child Windows agent** — C# / .NET 8 Windows Service + WPF tray app with UI Automation text analysis and web/app blocking.
- **Parent dashboard** — Next.js web app for managing family devices, viewing alerts, and tracking location.
- **Optional sync server + LLM stack** — FastAPI backend with Docker Compose profiles for local Ollama or LiteLLM-powered risk analysis.

## 🐳 Quick start

```bash
git clone https://github.com/jodendaal/sproutshield.git
cd sproutshield
./scripts/setup.sh minimal
```

Then open http://localhost:3000 for the dashboard.

Other profiles:
- `./scripts/setup.sh full` — includes local Ollama LLM
- `./scripts/setup.sh litellm` — uses LiteLLM proxy for external providers

See [docs/SETUP.md](./docs/SETUP.md) for details.

## 📱 Test on a real Android device

See [docs/REAL_DEVICE_TEST.md](./docs/REAL_DEVICE_TEST.md) for a step-by-step guide to register, pair, block apps, and view alerts end-to-end.

## 📦 Download prebuilt apps

Every successful build on `main` is published as a rolling **latest** release:

- **Android debug APK** — install directly on a phone/tablet for testing.
- **Windows agent** — run on a child's Windows PC.

Get them from the [Releases](https://github.com/jodendaal/sproutshield/releases) page. Tagged releases (`v*.*.*`) are marked stable; `latest` is a prerelease snapshot.

## 🌐 Hosting options

SproutShield is designed to be easy to self-host, but not every parent has a home server.

- **Self-host at home** — Docker Compose on a PC, NAS, or Raspberry Pi.
- **Self-host + Cloudflare Tunnel** — expose your home server securely without opening router ports or needing a static IP.
- **Free cloud** — Oracle Cloud Always Free tier.
- **Cheap cloud** — Fly.io or a Hetzner VPS from ~£4/month.
- **Future managed service** — a donation/pay-what-you-can hosted option for non-technical parents.

See [docs/HOSTING_OPTIONS.md](./docs/HOSTING_OPTIONS.md) for a full comparison and [docs/SETUP_CLOUDFLARE_TUNNEL.md](./docs/SETUP_CLOUDFLARE_TUNNEL.md) for a copy-paste remote-access guide.

## 📄 Documentation

- [Product specification](./SPEC.md)
- [Setup guide](./docs/SETUP.md)
- [Architecture](./docs/ARCHITECTURE.md)
- [LLM integration](./docs/LLM_INTEGRATION.md)
- [On-device ML](./docs/ON_DEVICE_ML.md)
- [Hosting options](./docs/HOSTING_OPTIONS.md)
- [Oracle Cloud deployment](./docs/SETUP_ORACLE_CLOUD.md)
- [Cloudflare Tunnel setup](./docs/SETUP_CLOUDFLARE_TUNNEL.md)

## 🛠️ Tech stack

| Layer | Technology |
|---|---|
| Child app | Kotlin, Jetpack Compose, Room, AccessibilityService, VpnService |
| Parent dashboard | Next.js 15, React, TypeScript, Tailwind CSS |
| Backend | FastAPI, SQLite |
| Real-time | WebSocket / Server-Sent Events |
| On-device ML | TensorFlow Lite / ML Kit |
| Local LLM | Ollama (Docker) |
| External LLM gateway | LiteLLM (optional Docker) |
| CI/CD | GitHub Actions |

## 🤝 Contributing

We'd love your help. See [CONTRIBUTING.md](./CONTRIBUTING.md) for how to get started.

Good first issues will be tagged `good first issue`.

## 📝 License

[MIT](./LICENSE) — open source, free to use, modify, and self-host.

---

*Built with care.*
