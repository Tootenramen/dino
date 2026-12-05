#!/bin/sh
# One-off helper to regenerate the PNG app icons from the SVG.
# Not used at runtime and not a dependency of the app. Needs rsvg-convert (librsvg).
set -e
cd "$(dirname "$0")/.."
rsvg-convert -w 192 -h 192 assets/icons/icon.svg -o assets/icons/icon-192.png
rsvg-convert -w 512 -h 512 assets/icons/icon.svg -o assets/icons/icon-512.png
echo "icons written"
