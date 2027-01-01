#!/bin/bash
set -e

# Both halves of Valence run in one container: one GPU device
# mapping, one log stream, one restart policy. They are siblings started by
# this shell, not a parent and a child — neither can find the other by walking
# the process tree, which is why what Valence costs is read from the cgroup and
# not from a process walk. If either dies, the whole container dies so the
# orchestrator restarts both together rather than leaving an API that cannot
# play anything.
#
# Except where the transcoder runs somewhere else: natively on a Mac or a
# Windows PC, which is the only way it reaches the hardware there (VAL-338).
# Then this container is the server alone, and TRANSCODER_URL says where the
# other half is.

if [ "${VALENCE_EXTERNAL_TRANSCODER:-}" = "1" ]; then
  exec node apps/server/dist/Main.js
fi

valence-transcoder serve &
TRANSCODER_PID=$!

# The server goes first, and is waited for: it gives back the jobs it is running,
# and those jobs would fail if the transcoder went away under them.
terminate() {
  if [ -n "${SERVER_PID:-}" ]; then
    kill "$SERVER_PID" 2>/dev/null || true
    wait "$SERVER_PID" 2>/dev/null || true
  fi
  kill "$TRANSCODER_PID" 2>/dev/null || true
  exit 0
}

trap terminate TERM INT

node apps/server/dist/Main.js &
SERVER_PID=$!

# Exit as soon as either half stops. `wait -n` is a bash builtin and this is
# bash for that reason alone: /bin/sh here is dash, which rejects the option
# outright and takes the container down with it.
wait -n "$TRANSCODER_PID" "$SERVER_PID"
EXIT_CODE=$?

kill "$TRANSCODER_PID" "$SERVER_PID" 2>/dev/null || true

exit "$EXIT_CODE"
