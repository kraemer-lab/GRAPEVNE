#!/usr/bin/env bash

set -euo pipefail
cd "$(dirname "$0")"

if ! command -v yarn >/dev/null 2>&1; then
  corepack enable
fi

yarn install --immutable
yarn build
yarn typecheck
yarn test
yarn audit
node ../scripts/check-versions.mjs
