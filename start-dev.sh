#!/bin/bash
cd /home/z/my-project

while true; do
  echo "[$(date '+%H:%M:%S')] Starting dev server..."
  NODE_OPTIONS="--max-old-space-size=512" npx next dev --port 3000 2>&1
  EXIT_CODE=$?
  echo "[$(date '+%H:%M:%S')] Server exited (code: $EXIT_CODE), restarting in 3s..."
  sleep 3
  rm -rf .next
done
