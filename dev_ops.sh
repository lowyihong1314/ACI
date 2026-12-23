#!/usr/bin/env bash
set -e

cd "$(dirname "$0")/frontend"
npx vite build
cd ..
sudo systemctl restart ACI.service
