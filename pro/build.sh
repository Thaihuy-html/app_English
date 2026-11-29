#!/bin/sh
# Ghép bản Pro thành 1 file HTML để publish lên claude.ai (Artifact)
cd "$(dirname "$0")"
{ cat src/head.html; echo "<script>"; cat ../scenarios.js; cat src/app-pro.js; echo "</script>"; } > roleplay-pro.html
echo "built pro/roleplay-pro.html"
