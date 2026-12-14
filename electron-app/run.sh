#!/usr/bin/env bash

set -euo pipefail

cd "$(dirname "$0")"

if [ ! -d out ]; then
  echo "No packaged build found in electron-app/out. Run ./build.sh first." >&2
  exit 1
fi

case "$(uname -s)" in
  Darwin)
    app="$(find out -maxdepth 3 -name '*.app' -type d | head -n 1)"
    if [ -z "$app" ]; then
      echo "No .app bundle found in electron-app/out." >&2
      exit 1
    fi
    open "$app"
    ;;
  Linux)
    exe="$(find out -maxdepth 3 -type f -name GRAPEVNE | head -n 1)"
    if [ -z "$exe" ]; then
      echo "No GRAPEVNE executable found in electron-app/out." >&2
      exit 1
    fi
    exec "$exe" --no-sandbox "$@"
    ;;
  MINGW*|MSYS*|CYGWIN*)
    exe="$(find out -maxdepth 3 -type f -name 'GRAPEVNE.exe' | head -n 1)"
    if [ -z "$exe" ]; then
      echo "No GRAPEVNE.exe found in electron-app/out." >&2
      exit 1
    fi
    exec "$exe" "$@"
    ;;
  *)
    echo "Unsupported operating system: $(uname -s)" >&2
    exit 1
    ;;
esac
