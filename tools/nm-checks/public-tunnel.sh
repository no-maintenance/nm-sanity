#!/bin/sh
# Public link to a local dev server (Cloudflare quick tunnel, no account).
# Usage: tools/nm-checks/public-tunnel.sh [port]   -> prints https://….trycloudflare.com
# If Vite blocks the host, restart dev with: __VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS=<host> npm run dev -- --port <port> --host
PORT=${1:-4010}; export PATH="$HOME/.local/bin:$PATH"
nohup cloudflared tunnel --url "http://localhost:$PORT" > /tmp/nm-tunnel.log 2>&1 &
for i in $(seq 1 30); do U=$(grep -oE 'https://[a-z0-9-]+\.trycloudflare\.com' /tmp/nm-tunnel.log | head -1); [ -n "$U" ] && { echo "$U"; exit 0; }; sleep 1; done
echo "no tunnel url"; exit 1
