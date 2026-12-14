#!/usr/bin/env bash

set -eoux

# Build the TypeScript core package used by the Electron main process
pushd ../core
corepack enable || true
yarn install --immutable
yarn build
popd

# Fetch the bundled workflow runtime
node scripts/fetch-micromamba.mjs

# Ensure nodemapper has the most up-to-date electron api file
cp src/api.ts ../nodemapper/src
cp src/types.ts ../nodemapper/src

# Prepare corepack / yarn
corepack prepare yarn@4.19.0 --activate
export COREPACK_ENABLE_NETWORK=true

# Build nodemapper (front-end)
pushd ../nodemapper
rm -rf dist
yarn install
yarn
yarn build
popd
