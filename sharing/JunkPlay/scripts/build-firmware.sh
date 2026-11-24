#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p public/firmware
build=$(mktemp -d); trap 'rm -rf "$build"' EXIT
arduino-cli compile -b arduino:avr:uno --output-dir "$build/uno" firmware/JunkPlay
cp "$build/uno/JunkPlay.ino.hex" public/firmware/uno.hex
arduino-cli compile -b esp32:esp32:esp32 --output-dir "$build/esp" firmware/JunkPlay
cp "$build/esp/JunkPlay.ino.merged.bin" public/firmware/esp32.bin
