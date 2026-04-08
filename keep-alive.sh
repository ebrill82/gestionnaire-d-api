#!/bin/bash
# Keep-alive monitor for Next.js dev server

while true; do
  if ! ss -tlnp | grep -q ":3000 "; then
    echo "[$(date)] Server down, restarting..." >> /home/z/my-project/dev.log
    cd /home/z/my-project
    rm -rf .next
    nohup npx next dev --port 3000 </dev/null >> /home/z/my-project/dev.log 2>&1 &
    echo "[$(date)] Started PID: $!" >> /home/z/my-project/dev.log
  fi
  sleep 10
done
