#!/usr/bin/env bash
# Tests how progress is saved on the phone, without a phone. Needs Java 17. Usage: android/check-saves.sh [number of kills]
set -euo pipefail
cd "$(dirname "$0")"
work=$(mktemp -d); trap 'rm -rf "$work"' EXIT
java=${JAVA_HOME:+$JAVA_HOME/bin/}
"${java}javac" -d "$work/classes" app/src/main/java/com/theraghavraman/wayword/Saves.java check/SavesCheck.java
"${java}java" -cp "$work/classes" com.theraghavraman.wayword.SavesCheck check "$work/save" "${1:-60}"
