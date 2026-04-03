#!/bin/bash
# AI Developer — Development Mode
# Starts backend, Vite dev server, and Electron with hot reload.

set -e
BLUE='\033[0;34m'; GREEN='\033[0;32m'; GRAY='\033[0;37m'; NC='\033[0m'

echo -e "${BLUE}AI Developer — Dev Mode${NC}"
echo -e "${GRAY}Backend:  http://localhost:3001${NC}"
echo -e "${GRAY}Frontend: http://localhost:5173${NC}"
echo -e "${GRAY}Press Ctrl+C to stop all.${NC}\n"

# Check deps
if [ ! -d "node_modules" ]; then
  echo "Installing root deps..."
  npm install --silent
fi
if [ ! -d "frontend/node_modules" ]; then
  echo "Installing frontend deps..."
  cd frontend && npm install --silent && cd ..
fi

export NODE_ENV=development

# Trap Ctrl+C — kill all background jobs
cleanup() { kill $(jobs -p) 2>/dev/null; echo -e "\n${GRAY}Stopped.${NC}"; exit 0; }
trap cleanup SIGINT SIGTERM

# Start backend
(cd backend && node server.js) &
BACKEND_PID=$!
echo -e "${GREEN}✓${NC} Backend started (PID $BACKEND_PID)"

# Wait for backend
echo -n "Waiting for backend..."
for i in $(seq 1 30); do
  if curl -sf http://localhost:3001/health > /dev/null 2>&1; then
    echo -e " ${GREEN}ready${NC}"
    break
  fi
  sleep 0.5
  echo -n "."
done

# Start Vite dev server
(cd frontend && npx vite --port 5173) &
VITE_PID=$!
echo -e "${GREEN}✓${NC} Vite started (PID $VITE_PID)"

# Wait for Vite
echo -n "Waiting for Vite..."
for i in $(seq 1 30); do
  if curl -sf http://localhost:5173 > /dev/null 2>&1; then
    echo -e " ${GREEN}ready${NC}"
    break
  fi
  sleep 0.5
  echo -n "."
done

# Start Electron
echo -e "${GREEN}✓${NC} Starting Electron window..."
npx electron . &
ELECTRON_PID=$!

wait $ELECTRON_PID
cleanup
