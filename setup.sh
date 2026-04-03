#!/bin/bash
# AI Developer Platform — Setup Script
# Run this once after cloning to install everything and build the app.

set -e

BLUE='\033[0;34m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'
RED='\033[0;31m'; GRAY='\033[0;37m'; BOLD='\033[1m'; NC='\033[0m'

step()  { echo -e "\n${BLUE}${BOLD}==>${NC} ${BOLD}$1${NC}"; }
ok()    { echo -e "${GREEN}✓${NC} $1"; }
warn()  { echo -e "${YELLOW}⚠${NC}  $1"; }
error() { echo -e "${RED}✗${NC} $1"; exit 1; }

echo ""
echo -e "${BOLD}AI Developer Platform — Setup${NC}"
echo -e "${GRAY}────────────────────────────────────────${NC}"

# ── Check Node.js ────────────────────────────────────────────────────────────
step "Checking Node.js"
if ! command -v node &>/dev/null; then
  error "Node.js not found. Install from https://nodejs.org (LTS version)"
fi
NODE_VER=$(node --version | sed 's/v//' | cut -d. -f1)
if [ "$NODE_VER" -lt 18 ]; then
  error "Node.js 18+ required. Current: $(node --version). Install from https://nodejs.org"
fi
ok "Node.js $(node --version)"

# ── Check npm ────────────────────────────────────────────────────────────────
if ! command -v npm &>/dev/null; then
  error "npm not found. It should come with Node.js."
fi
ok "npm $(npm --version)"

# ── Install root deps ────────────────────────────────────────────────────────
step "Installing root dependencies (Electron + electron-builder)"
npm install --silent
ok "Root dependencies installed"

# ── Install frontend deps ────────────────────────────────────────────────────
step "Installing frontend dependencies (React + Monaco Editor)"
cd frontend && npm install --silent && cd ..
ok "Frontend dependencies installed"

# ── Build frontend ───────────────────────────────────────────────────────────
step "Building frontend (React → dist/)"
cd frontend && npm run build && cd ..
ok "Frontend built to frontend/dist/"

# ── Platform-specific build ──────────────────────────────────────────────────
step "Building desktop installer"
OS=$(uname -s)
case "$OS" in
  Darwin)
    echo -e "${GRAY}Building for macOS...${NC}"
    npm run dist:mac
    ok "macOS installer built"
    echo -e "${GRAY}Output: dist-electron/*.dmg${NC}"
    ;;
  Linux)
    echo -e "${GRAY}Building for Linux...${NC}"
    npm run dist:linux
    ok "Linux installer built"
    echo -e "${GRAY}Output: dist-electron/*.AppImage${NC}"
    ;;
  CYGWIN*|MINGW*|MSYS*)
    echo -e "${GRAY}Building for Windows...${NC}"
    npm run dist:win
    ok "Windows installer built"
    echo -e "${GRAY}Output: dist-electron/*.exe${NC}"
    ;;
  *)
    warn "Unknown OS: $OS. Run npm run dist:mac / dist:win / dist:linux manually."
    ;;
esac

echo ""
echo -e "${GREEN}${BOLD}Setup complete!${NC}"
echo ""
echo -e "${BOLD}To run in dev mode:${NC}"
echo -e "  ${GRAY}npm run dev${NC}"
echo ""
echo -e "${BOLD}To install the desktop app:${NC}"
if [ "$OS" = "Darwin" ]; then
  echo -e "  ${GRAY}open dist-electron/   # drag .dmg to Applications${NC}"
elif [ "$OS" = "Linux" ]; then
  echo -e "  ${GRAY}chmod +x dist-electron/*.AppImage && ./dist-electron/*.AppImage${NC}"
fi
echo ""
