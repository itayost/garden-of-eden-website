#!/bin/bash
# Setup script for the Claude Code cloud environment used by this project's threads.
# Paste it into the environment's "Setup script" field (claude.ai/code, environment settings).
# Project threads do not run the hooks in .claude/settings.json, so this is where
# dependencies get installed. It runs as root before Claude starts, does not see the
# environment's variables, and is cached when it finishes within about 5 minutes.
# No secrets here: nothing reaches the production database, Vercel or the payment provider.

export ONNXRUNTIME_NODE_INSTALL_CUDA=skip HUSKY=0

pkg="$(find / -maxdepth 5 -type f -path '*/garden-of-eden-website/package.json' -not -path '*/node_modules/*' 2>/dev/null | head -n 1)"
if [ -n "$pkg" ]; then
  (cd "$(dirname "$pkg")" && npm ci --no-audit --no-fund) || echo "npm ci failed; the thread will install dependencies itself"
else
  echo "Repository not found yet; the thread will run npm ci itself"
fi
exit 0
