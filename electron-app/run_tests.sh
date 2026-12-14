#!/usr/bin/env bash

set -euox pipefail
cd "$(dirname "$0")"

# Node tests
corepack enable
yarn
yarn lint
yarn typecheck
yarn test
yarn audit
node ../scripts/check-versions.mjs
