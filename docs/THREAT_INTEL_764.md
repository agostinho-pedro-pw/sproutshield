# Threat Intelligence Brief: 764 Network

> **Content warning:** This document discusses child sexual exploitation, sextortion, self-harm, and violence. It is written for defensive purposes — to help SproutShield detect and disrupt these harms.

## Executive Summary

**764** is a transnational network of online cells that sexually extort minors and coerce them into self-harm, violence, and the production of child sexual abuse material (CSAM). It is not a single group; it is part of a broader ecosystem sometimes called **"The Com"**, with offshoots such as **676, CVLT/CVLTIST, Court/Courtbox, Kaskar, Harm Nation, Leak Society, and H3ll**.

Public reporting from the **FBI, DHS, NCMEC, ISD, ADL, CTC West Point, and CNA** shows that 764 activity is increasing, that victims and perpetrators are getting younger, and that the abuse often moves from mainstream gaming and social apps into private encrypted channels.

SproutShield's mission is to give families free, privacy-first tools to detect the early stages of this grooming pipeline and intervene before a child is coerced into irreversible harm.

---

## How 764 Operates

### Three-stage pipeline

1. **Initial contact on mainstream platforms**
   - Roblox, Minecraft, Fortnite, Snapchat, Instagram, TikTok, Reddit, X (Twitter), YouTube, Twitch, Discord public servers.
   - Offenders pose as peers, romantic interests, or friendly gamers.
   - They offer in-game currency (Robux), gifts, attention, or "acceptance".

2. **Move to private / encrypted channels**
   - Discord direct messages, voice calls, invite-only servers.
   - Telegram, Kik, Wire, Snapchat.
   - In private spaces, offenders use love-bombing, desensitization to graphic content, and coercive control.

3. **Sextortion, escalation, and distribution**
   - Victims are pressured to share intimate images or videos.
   - Offenders threaten to distribute the material to friends, family, or school unless the victim produces more, self-harms, harms animals, or harms others.
   - Material is shared in group chats and "vaults" for status and clout.
   - Victims are sometimes coerced into recruiting new victims, creating a self-perpetuating cycle.

### Key tactics

- **Sextortion** (financial, traditional, and sadistic).
- **Social engineering** and **catfishing**.
- **Love-bombing** and rapid trust-building.
- **Doxing, swatting, and false police reports** to silence victims.
- **Instruction manuals** circulated within chats, including the *Sextortion Handbook*, *Suicide Guide*, and *Dox Guide*.
- **Cut signs / fan signs / blood signs** — carving the abuser's moniker or symbols into the victim's skin.

---

## Platforms Used

| Stage | Common Platforms |
|-------|------------------|
| Initial contact | Roblox, Minecraft, Fortnite, Snapchat, Instagram, TikTok, Reddit, X, YouTube, Twitch |
| Grooming & coercion | Discord DMs / servers, Telegram, Snapchat, Kik, Wire |
| Distribution & escalation | Telegram channels/vaults, Discord servers, Snapchat |

**Implication for SproutShield:** We must monitor activity across the apps a child uses, with special attention to the transition from public platforms to private invite-only spaces.

---

## Warning Signs for Parents

### Online behaviors

- Sudden increase in time spent online, especially at night.
- New "friends" or groups that consume a lot of attention.
- Secrecy around devices, rapid screen switching, hiding screens.
- Receiving anonymous gifts, money, or in-game currency.
- Interest in mass shootings, mass shooters, gore, or extreme violence content.
- Use of concerning slang or acronyms:
  - **LMIRL / MIRL** — "let's meet in real life"
  - **S2R** — "send to receive"
  - **WTTP** — "want to trade pictures?"
  - **GNOC** — "get naked on cam"
  - **NP4NP** — "naked pic for naked pic"
  - **POS** — "parent over shoulder"
  - **PIR** — "parent in room"
  - **P911 / P9** — "parent alert"

### Offline / physical behaviors

- Sudden changes in mood, appearance, eating, or sleeping.
- Social withdrawal from family and friends.
- Fresh cuts, scratches, bruises, burns, or wounds, especially in patterns or forming words/symbols.
- Wearing long sleeves or pants in hot weather.
- Changes in behavior or health of family pets.
- Law enforcement called to the home under false pretenses (swatting).

---

## Detection Requirements for SproutShield

The following capabilities should be built into the SproutShield child app and parent dashboard so families can detect early-stage grooming and coercion.

### 1. Cross-platform message monitoring

Where technically possible and legally permissible (with parental consent on the child's device), monitor messages and chats on:

- Discord
- Telegram
- Snapchat
- Instagram
- TikTok
- Reddit
- Roblox
- Minecraft / Fortnite in-game chat
- Kik
- Wire
- X / Twitter
- Standard SMS / MMS

**Note:** End-to-end encrypted content cannot be decrypted, but on-device monitoring with accessibility services or local agents can observe content as it is displayed or typed.

### 2. Grooming and coercion detection

Flag high-risk conversational patterns, including:

- Requests to move from a public app to a private one (e.g., "add me on Discord/Telegram").
- Requests for intimate images or videos.
- Threats to share images or information.
- Pressure to keep secrets from parents.
- Encouragement of self-harm, suicide, violence, or animal abuse.
- Love-bombing and rapid intimacy with strangers.
- Offers of money, Robux, gifts, or digital currency in exchange for photos or acts.
- Mentions of sextortion manuals or guides.

### 3. Network and group indicators

Detect references to known networks, cells, and symbols:

- **764, 676, CVLT, CVLTIST, Court, Courtbox, Kaskar, Harm Nation, Leak Society, H3ll**
- **Order of Nine Angles / O9A / ONA**
- **The Com**
- **Sextortion Handbook, Suicide Guide, Dox Guide**
- Cut signs, fan signs, blood signs, and other branding language

### 4. Image and video analysis

Use on-device ML to scan locally stored photos and videos for:

- Self-harm imagery and fresh wounds.
- Cut signs / fan signs carved into skin.
- Sexual or nude imagery involving minors (with extreme care for privacy and false positives).
- Screenshots of disturbing or violent content.

**Privacy requirement:** Sensitive image analysis should run on-device where possible. Only high-confidence alerts with cropped, non-explicit indicators should be shared with parents.

### 5. Behavioral anomaly detection

- New apps installed, especially Discord, Telegram, Kik, Wire, or VPNs.
- Late-night usage spikes.
- Frequent switching between apps or hiding screens when parents approach.
- Unknown contacts messaging repeatedly.
- Receipt of digital gifts or currency.
- Geolocation anomalies or check-ins from unusual places.

### 6. Parent alerts and guidance

When high-risk indicators are detected, SproutShield should:

- Send an immediate, high-severity alert to the parent dashboard.
- Include context (message snippets, app name, contact name, timestamp) without distributing CSAM.
- Provide clear next-step guidance:
  - Do not blame the child.
  - Preserve evidence (screenshots) without confronting the offender.
  - Report to NCMEC CyberTipline, local law enforcement, or FBI IC3.
  - Contact crisis resources (e.g., 988 Suicide & Crisis Lifeline in the U.S.).
- Allow parents to block offending apps/contacts and tighten policies.

---

## Reporting Resources

| Resource | Contact |
|----------|---------|
| **NCMEC CyberTipline** | https://www.missingkids.org/gethelpnow/cybertipline |
| **FBI IC3** | https://www.ic3.gov |
| **988 Suicide & Crisis Lifeline (U.S.)** | Call or text 988 |
| **Crisis Text Line** | Text HOME to 741741 |

---

## Sources

- Institute for Strategic Dialogue (ISD) — "764 Explainer" and "Networks of Harm"
- FBI public safety announcements on 764
- DHS "Tips2Protect Against Violent Extortion and Gore Networks"
- National Center for Missing & Exploited Children (NCMEC)
- Anti-Defamation League (ADL) — 764 Backgrounder
- CNA — "764 and The Com: Misconceptions and Guidance"
- Combating Terrorism Center at West Point — "Remotely Coerced Violence"
- PERIL / American University — "Platforms of Harm"
- Internet Matters — "What is the 764 network?"

---

## Note on Ethics and Privacy

SproutShield is designed to protect children, not to surveil them. Monitoring should only be enabled by parents or guardians on devices they own or manage for minor children. Sensitive detections must be handled with privacy-preserving techniques, clear parent communication, and pathways to trusted professionals and law enforcement.
