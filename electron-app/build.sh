#!/usr/bin/env bash

# Builds the Electron app in production mode.
# Application logic lives in the TypeScript core; Python is only required
# externally for Snakemake/conda workflow execution.

set -eoux

# clean distributables
# rm -rf dist out

# Prepare corepack / yarn
# corepack enable
corepack prepare yarn@4.19.0 --activate
export COREPACK_ENABLE_NETWORK=true

# compile build dependencies
./build_deps.sh

# compile GRAPEVNE
export DEBUG=*
yarn install
yarn
yarn build
yarn package
