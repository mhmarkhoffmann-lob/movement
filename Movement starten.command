#!/bin/bash
cd "$(dirname "$0")" || exit 1
if ! command -v python3 >/dev/null; then
  echo "Python 3 fehlt. Bitte einmal im Terminal ausführen: xcode-select --install"
  read -r -p "Eingabetaste zum Schließen."
  exit 1
fi
exec caffeinate -d python3 server.py
