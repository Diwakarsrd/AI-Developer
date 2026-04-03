#!/bin/bash
# Generates all required icon formats from assets/icon.svg
# Requires: Inkscape or rsvg-convert for SVG→PNG, then:
#   - ImageMagick for .ico (Windows)
#   - iconutil for .icns (macOS, macOS only)
#   - png2icns or electron-icon-builder as alternatives
#
# Quick install on macOS:
#   brew install librsvg imagemagick
#
# Quick install on Linux:
#   apt install librsvg2-bin imagemagick

set -e
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ASSETS="$SCRIPT_DIR/../assets"
SVG="$ASSETS/icon.svg"

echo "Generating icons from $SVG..."

# Check tools
if ! command -v rsvg-convert &>/dev/null && ! command -v inkscape &>/dev/null; then
  echo "Install rsvg-convert (brew install librsvg) or inkscape to generate icons."
  exit 1
fi

rsvg() {
  if command -v rsvg-convert &>/dev/null; then
    rsvg-convert -w "$1" -h "$1" -o "$2" "$SVG"
  else
    inkscape --export-type=png --export-width="$1" --export-filename="$2" "$SVG"
  fi
}

# Generate PNGs
echo "Generating PNGs..."
rsvg 16   "$ASSETS/icons/16x16.png"
rsvg 32   "$ASSETS/icons/32x32.png"
rsvg 48   "$ASSETS/icons/48x48.png"
rsvg 64   "$ASSETS/icons/64x64.png"
rsvg 128  "$ASSETS/icons/128x128.png"
rsvg 256  "$ASSETS/icons/256x256.png"
rsvg 512  "$ASSETS/icons/512x512.png"
rsvg 1024 "$ASSETS/icons/1024x1024.png"

cp "$ASSETS/icons/512x512.png" "$ASSETS/icon.png"
cp "$ASSETS/icons/256x256.png" "$ASSETS/tray-icon.png"

# Windows .ico (needs ImageMagick)
if command -v convert &>/dev/null; then
  echo "Generating icon.ico (Windows)..."
  convert \
    "$ASSETS/icons/16x16.png" \
    "$ASSETS/icons/32x32.png" \
    "$ASSETS/icons/48x48.png" \
    "$ASSETS/icons/256x256.png" \
    "$ASSETS/icon.ico"
  echo "icon.ico created"
else
  echo "Skipping .ico — install ImageMagick: brew install imagemagick"
fi

# macOS .icns (macOS only)
if [[ "$OSTYPE" == "darwin"* ]]; then
  echo "Generating icon.icns (macOS)..."
  mkdir -p "$ASSETS/icon.iconset"
  cp "$ASSETS/icons/16x16.png"   "$ASSETS/icon.iconset/icon_16x16.png"
  cp "$ASSETS/icons/32x32.png"   "$ASSETS/icon.iconset/icon_16x16@2x.png"
  cp "$ASSETS/icons/32x32.png"   "$ASSETS/icon.iconset/icon_32x32.png"
  cp "$ASSETS/icons/64x64.png"   "$ASSETS/icon.iconset/icon_32x32@2x.png"
  cp "$ASSETS/icons/128x128.png" "$ASSETS/icon.iconset/icon_128x128.png"
  cp "$ASSETS/icons/256x256.png" "$ASSETS/icon.iconset/icon_128x128@2x.png"
  cp "$ASSETS/icons/256x256.png" "$ASSETS/icon.iconset/icon_256x256.png"
  cp "$ASSETS/icons/512x512.png" "$ASSETS/icon.iconset/icon_256x256@2x.png"
  cp "$ASSETS/icons/512x512.png" "$ASSETS/icon.iconset/icon_512x512.png"
  cp "$ASSETS/icons/1024x1024.png" "$ASSETS/icon.iconset/icon_512x512@2x.png"
  iconutil -c icns "$ASSETS/icon.iconset" -o "$ASSETS/icon.icns"
  rm -rf "$ASSETS/icon.iconset"
  echo "icon.icns created"
fi

echo ""
echo "Done. Icons saved to assets/"
