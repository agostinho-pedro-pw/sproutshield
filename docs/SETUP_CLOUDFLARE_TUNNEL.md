# Set up SproutShield behind Cloudflare Tunnel

This guide lets you run SproutShield on a computer at home and access it securely from anywhere — without opening ports on your router or needing a static IP.

## What you need

* A domain name you control (e.g. from Namecheap, Cloudflare Registrar, or your current registrar). Costs roughly £8–£12/year.
* A free Cloudflare account at https://dash.cloudflare.com.
* Your SproutShield server running locally (see [`SETUP.md`](SETUP.md)).
* A few minutes.

## Overview

```
Parent phone / child device
        │
        ▼
  https://sproutshield.yourdomain.com  (Cloudflare edge, SSL, DDoS protection)
        │
        ▼
  Cloudflare Tunnel  (outbound-only, encrypted)
        │
        ▼
  Your home server running Docker Compose on port 8000/3000
```

Because the tunnel is **outbound-only**, your home network does not need port forwarding, and your home IP is not exposed.

---

## Step 1: Add your domain to Cloudflare

1. Log in to https://dash.cloudflare.com.
2. Click **Add a site**.
3. Enter your domain and choose the **Free** plan.
4. Cloudflare will show you two nameservers (e.g. `alex.ns.cloudflare.com`, `lara.ns.cloudflare.com`).
5. At your domain registrar, replace the nameservers with Cloudflare’s nameservers.
6. Return to Cloudflare and click **Done, check nameservers**. This can take a few minutes to a few hours.

---

## Step 2: Install cloudflared on your server

### Ubuntu / Debian

```bash
# Download and install the official Cloudflare repository
sudo mkdir -p --mode=0755 /usr/share/keyrings
curl -fsSL https://pkg.cloudflare.com/cloudflare-main.gpg | sudo tee /usr/share/keyrings/cloudflare-main.gpg >/dev/null
echo 'deb [signed-by=/usr/share/keyrings/cloudflare-main.gpg] https://pkg.cloudflare.com/cloudflared jammy main' | sudo tee /etc/apt/sources.list.d/cloudflared.list
sudo apt-get update
sudo apt-get install -y cloudflared
```

### macOS

```bash
brew install cloudflared
```

### Windows

Download the installer from https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/

---

## Step 3: Log in and create a tunnel

1. Authenticate `cloudflared` with your Cloudflare account:

   ```bash
   cloudflared tunnel login
   ```

   This opens a browser. Select the domain you added and authorise it. A certificate file is saved to `~/.cloudflared/cert.pem`.

2. Create a named tunnel:

   ```bash
   cloudflared tunnel create sproutshield
   ```

   Note the tunnel UUID printed at the end — you will need it.

3. Create a configuration file at `~/.cloudflared/sproutshield.yml`:

   ```yaml
   tunnel: <your-tunnel-uuid>
   credentials-file: /home/YOUR_USERNAME/.cloudflared/<your-tunnel-uuid>.json

   ingress:
     # SproutShield API backend
     - hostname: api.sproutshield.yourdomain.com
       service: http://localhost:8000

     # SproutShield web dashboard
     - hostname: app.sproutshield.yourdomain.com
       service: http://localhost:3000

     # Catch-all: reject anything else
     - service: http_status:404
   ```

   Replace `<your-tunnel-uuid>`, `YOUR_USERNAME`, and `yourdomain.com` with your real values.

4. Add DNS records in Cloudflare for your two hostnames, pointing to the tunnel:

   ```bash
   cloudflared tunnel route dns sproutshield api.sproutshield.yourdomain.com
   cloudflared tunnel route dns sproutshield app.sproutshield.yourdomain.com
   ```

---

## Step 4: Run cloudflared as a system service

### Linux (systemd)

```bash
sudo cloudflared service install
sudo systemctl enable --now cloudflared
```

If the service file points to the default config, tell it to use your specific config:

```bash
sudo systemctl edit --full cloudflared
```

Set the command to:

```
ExecStart=/usr/bin/cloudflared tunnel --config /home/YOUR_USERNAME/.cloudflared/sproutshield.yml run <your-tunnel-uuid>
```

Then:

```bash
sudo systemctl daemon-reload
sudo systemctl restart cloudflared
```

### Windows

Use `cloudflared.exe service install` from an Administrator command prompt, then configure the service to point to your config file.

---

## Step 5: Update SproutShield environment

Tell the child apps and dashboard the public URLs:

```bash
# docker-compose.override.yml
services:
  server:
    environment:
      - PUBLIC_API_URL=https://api.sproutshield.yourdomain.com
      - CORS_ORIGINS=["https://app.sproutshield.yourdomain.com"]

  web:
    environment:
      - NEXT_PUBLIC_API_URL=https://api.sproutshield.yourdomain.com
```

Restart Docker Compose:

```bash
cd /path/to/sproutshield
docker compose down
docker compose up -d
```

---

## Step 6: Add a login screen (optional but recommended)

Cloudflare Access lets you put an extra login page in front of the parent dashboard for free.

1. Go to https://one.dash.cloudflare.com.
2. Navigate to **Access** → **Applications** → **Add an application** → **Self-hosted**.
3. Enter `app.sproutshield.yourdomain.com`.
4. Add an identity provider (Google, GitHub, email one-time code, etc.).
5. Save.

The child app should **not** be behind Access — it needs to send data automatically. Only the parent dashboard needs extra protection.

---

## Step 7: Verify

1. Open `https://app.sproutshield.yourdomain.com` in your phone’s browser (disconnect from Wi-Fi to test remote access).
2. Check that the dashboard loads.
3. Pair a child device and confirm it can reach `https://api.sproutshield.yourdomain.com`.

---

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| `404` from Cloudflare | No tunnel route matches | Check ingress hostnames in `sproutshield.yml` and DNS records |
| `Bad gateway` / `502` | Local service not running on the expected port | Check Docker Compose logs: `docker compose logs -f server web` |
| Tunnel does not start | Wrong tunnel UUID in config | Re-run `cloudflared tunnel list` and copy the UUID |
| Dashboard works but API does not | CORS origins missing | Add `CORS_ORIGINS` env var with the dashboard origin |

---

## Next steps

* Back up your `~/.cloudflared/<uuid>.json` credential file. If you lose it you will need to recreate the tunnel.
* Consider automating certificate renewal — Cloudflare handles TLS at the edge, so no manual certificate is needed.
* For extra resilience, run `cloudflared` on a small dedicated device (e.g. a Raspberry Pi) separate from the main SproutShield server.
