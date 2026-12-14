#!/usr/bin/env bash

set -euox pipefail
cd "$(dirname "$0")"

corepack enable

yarn
yarn lint
yarn typecheck
yarn build-storybook
yarn test
yarn audit
node ../scripts/check-versions.mjs
