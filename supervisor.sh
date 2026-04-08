#!/bin/bash
cd /home/z/my-project
trap '' SIGTERM SIGINT SIGHUP

while true; do
  rm -rf .next
  echo "[$(date)] Starting server..." > /home/z/my-project/dev.log
  npx next dev --port 3000 >> /home/z/my-project/dev.log 2>&1
  echo "[$(date)] Server died, restarting in 5s..." >> /home/z/my-project/dev.log
  sleep 5
done
