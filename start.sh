#!/bin/bash
# Start SWA CLI with Node.js 20 (required by Azure Functions Core Tools v4)
export PATH="/opt/homebrew/opt/node@20/bin:$PATH"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"
echo "Using Node.js: $(node --version)"
echo "Working directory: $(pwd)"

# Start the API functions host in the background on port 7072
echo "Starting API functions on port 7072..."
(cd api && func start --port 7072) &
FUNC_PID=$!

# Wait for func host to be ready
echo "Waiting for functions host..."
for i in {1..30}; do
    if curl -s http://localhost:7072 > /dev/null 2>&1; then
        echo "Functions host is ready."
        break
    fi
    sleep 1
done

# Start SWA CLI pointing to the already-running functions host
swa start . --api-devserver-url http://localhost:7072 "$@"

# Clean up
kill $FUNC_PID 2>/dev/null
