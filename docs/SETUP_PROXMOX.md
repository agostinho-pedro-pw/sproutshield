# SproutShield on Proxmox LXC

This guide walks through running SproutShield in a privileged Proxmox LXC container with Docker, host networking, and Nginx as a reverse proxy.

## Why privileged LXC + host networking?

Recent Docker/runc versions fail inside an unprivileged Proxmox LXC when creating container network namespaces, producing errors like:

```
open sysctl net.ipv4.ip_unprivileged_port_start file: reopen fd 8: permission denied
```

A privileged LXC with `nesting=1` and Docker host networking avoids this.

## 1. Create the LXC container

Run this on the Proxmox host. Adjust resources and storage as needed.

```bash
pveam download local debian-12-standard_12.12-1_amd64.tar.zst

pct create 141 local:vztmpl/debian-12-standard_12.12-1_amd64.tar.zst \
  --hostname sproutshield \
  --rootfs NVME:32 \
  --cores 2 \
  --memory 4096 \
  --swap 0 \
  --net0 name=eth0,bridge=vmbr0,ip=dhcp \
  --features nesting=1,keyctl=1 \
  --unprivileged 0 \
  --onboot 1 \
  --start 1
```

## 2. Bootstrap inside the container

Use the provided script, or run the steps manually.

```bash
pct push 141 sproutshield-lxc-setup.sh /root/sproutshield-lxc-setup.sh
pct exec 141 -- bash /root/sproutshield-lxc-setup.sh
```

The script will:

- Install Docker
- Clone SproutShield to `/opt/sproutshield`
- Generate a JWT secret
- Start the stack with the proxy profile
- Install and configure Nginx

## 3. Access the dashboard

Open `http://<lxc-ip>/register` in your browser and create a parent account.

The API is proxied through `/api/` on the same origin, so CORS and cross-port issues are avoided.

## 4. Updating

```bash
pct exec 141 -- bash -c "cd /opt/sproutshield && git pull && docker compose -f docker-compose.yml -f docker-compose.proxy.yml up -d --build"
```

## Notes

- The container is privileged. This is required for Docker-in-LXC on current Proxmox/runc versions.
- Use the direct `:3000` and `:8000` ports only for debugging; always use the Nginx proxy (`:80`) in normal use.
- To expose outside your LAN, put a Cloudflare Tunnel, Tailscale, or another reverse proxy in front of Nginx.
