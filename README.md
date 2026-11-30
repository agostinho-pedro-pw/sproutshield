# SproutShield 🌱🛡️

> **Grow safe. Stay connected.**

SproutShield is a privacy-first, open-source parental control platform for Android. It helps families set healthy digital boundaries — screen-time limits, app blocking, web filtering, location awareness, and on-device risk alerts — while keeping the child's data as local and transparent as possible.

This project started as a self-hostable, auditable alternative to apps like [Bark](https://www.bark.us). Instead of routing all of your child's messages and browsing history through a third-party cloud, SproutShield enforces rules **on the device** and only sends the minimum necessary data to the parent dashboard or optional self-hosted server.

---

## 🚀 What we're building

- **Child Android app** — native Kotlin + Jetpack Compose that lives on the child's device and enforces rules locally.
- **Parent dashboard** — Next.js web app (and eventually an Android parent app) for managing family devices, viewing alerts, and tracking location.
- **Optional sync server** — lightweight backend for policy sync, pairing, and alert relay. Self-host by default; managed cloud tier optional.

## 📄 Product specification

See [`SPEC.md`](./SPEC.md) for the full product brief, market research, technical architecture, MVP roadmap, and open questions.

## 🛠️ Tech stack

| Layer | Technology |
|---|---|
| Child app | Kotlin, Jetpack Compose, Room, AccessibilityService, VpnService |
| Parent dashboard | Next.js 15, React, TypeScript, Tailwind CSS |
| Backend (MVP) | Next.js API routes or FastAPI + SQLite |
| Real-time | WebSocket / Server-Sent Events |
| ML | TensorFlow Lite / ML Kit (on-device) |
| CI/CD | GitHub Actions |

## 📁 Repo layout

```
sproutshield/
├── SPEC.md                 # Product specification
├── README.md               # You are here
├── apps/
│   ├── child-android/      # Child device app
│   ├── parent-android/     # (Future) native parent app
│   └── web/                # Next.js parent dashboard
├── services/
│   └── server/             # Sync / policy server
├── packages/
│   └── shared-models/      # Shared data contracts
├── docs/                   # Architecture, privacy, policy guides
└── scripts/                # Dev / release helpers
```

## 🏁 Getting started

> This project is in the specification phase. The first code milestones will land in `apps/child-android` and `services/server`.

1. Clone the repo:
   ```bash
   git clone https://github.com/jodendaal/sproutshield.git
   cd sproutshield
   ```
2. Read [`SPEC.md`](./SPEC.md).
3. Pick a milestone from the roadmap and open an issue to discuss it.

## 🤝 Contributing

Contributions are welcome. Please start by reading the spec and opening an issue before large changes.

## 📝 License

[MIT](./LICENSE) — open source, free to use, modify, and self-host.

---

*Built with care in Basingstoke, UK.*
