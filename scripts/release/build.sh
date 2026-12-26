#!/usr/bin/env bash
# Usage: scripts/release/build.sh linux|windows
# Needs podman. The result is in src-tauri/target/box/linux or windows.
set -euo pipefail
cd "$(dirname "$0")/../.."
system="${1:-linux}"
case "$system" in
  linux) bundle='npx tauri build --bundles deb,rpm,appimage' ;;
  windows) bundle='npx tauri build --target x86_64-pc-windows-gnu --bundles nsis' ;;
  *) echo 'Choose linux or windows' >&2; exit 2 ;;
esac
podman build -q --target "$system" -t "daymark-release-$system" scripts/release
# The AppImage tools are AppImages themselves, and a container has no FUSE to open them with.
podman run --rm -v "$PWD:/w" -v daymark-cargo:/opt/cargo/registry -v daymark-tools:/root/.cache/tauri \
  -e CARGO_TARGET_DIR=/w/src-tauri/target/box/$system -e APPIMAGE_EXTRACT_AND_RUN=1 -e NO_STRIP=true "daymark-release-$system" sh -c "$bundle"
