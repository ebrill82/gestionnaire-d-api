#!/bin/bash
# Keepalive script for Next.js dev server
cd /home/z/my-project

while true; do
    # Check if port 3000 is in use
    if ss -tlnp | grep -q ":3000 "; then
        # Check if it responds
        HTTP_CODE=$(curl -s -m 10 -o /dev/null -w "%{http_code}" http://localhost:3000 2>/dev/null)
        if [ "$HTTP_CODE" = "200" ] || [ "$HTTP_CODE" = "302" ] || [ "$HTTP_CODE" = "304" ]; then
            sleep 15
            continue
        fi
    fi
    
    # Server down or not responding - restart
    echo "[$(date)] Server not responding, restarting..." >> /home/z/my-project/dev.log
    
    # Kill any stale processes
    fuser -k 3000/tcp 2>/dev/null
    pkill -9 -f "next-server" 2>/dev/null
    sleep 2
    
    # Clean corrupted cache only if exists
    if [ -d ".next" ] && [ ! -f ".next/dev/routes-manifest.json" ]; then
        echo "[$(date)] Cleaning corrupted .next cache..." >> /home/z/my-project/dev.log
        rm -rf .next
    fi
    
    # Start server
    echo "[$(date)] Starting Next.js dev server..." >> /home/z/my-project/dev.log
    npx next dev --port 3000 >> /home/z/my-project/dev.log 2>&1 &
    
    # Wait for server to be ready
    for i in $(seq 1 20); do
        if ss -tlnp | grep -q ":3000 "; then
            sleep 3
            HTTP_CODE=$(curl -s -m 15 -o /dev/null -w "%{http_code}" http://localhost:3000 2>/dev/null)
            if [ "$HTTP_CODE" = "200" ] || [ "$HTTP_CODE" = "302" ]; then
                echo "[$(date)] Server ready (HTTP $HTTP_CODE)" >> /home/z/my-project/dev.log
                break
            fi
        fi
        sleep 1
    done
    
    sleep 15
done
