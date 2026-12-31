#!/usr/bin/env bash
# Package an already-built Astro snapshot without changing dist or including prior installers.
set -euo pipefail
cd "$(dirname "$0")/../.."
site=${1:-dist}
test -s "$site/dashboard/index.html" || { echo "Run npm run build first." >&2; exit 1; }
grep -q 'data-base="/"' "$site/dashboard/index.html" || { echo "Build with an empty BASE_PATH." >&2; exit 1; }
version=$(node -p "require('./package.json').version")
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
mkdir -p "$work"/{dist,src-tauri,target,node_modules}
tar --exclude='./downloads' --exclude='./assets/film' -C "$site" -cf - . | tar -C "$work/dist" -xf -
tar --exclude='./target' --exclude='./gen' -C src-tauri -cf - . | tar -C "$work/src-tauri" -xf -
cp package.json package-lock.json "$work"
# Reuse the normal cross-build cache when available, without modifying it.
if [[ -d src-tauri/target/box/windows ]]; then
  cp -a --reflink=auto src-tauri/target/box/windows/. "$work/target"
fi
touch "$work/src-tauri/build.rs"
podman build -q --target windows -t daymark-release-windows scripts/release
podman run --rm -v "$work:/w" -v "$PWD/node_modules:/w/node_modules:ro" \
  -v daymark-cargo:/opt/cargo/registry -v daymark-tools:/root/.cache/tauri \
  -e CARGO_TARGET_DIR=/w/target -e CARGO_BUILD_JOBS="${CARGO_BUILD_JOBS:-4}" \
  daymark-release-windows ./node_modules/.bin/tauri build --target x86_64-pc-windows-gnu --bundles nsis \
    --config '{"build":{"beforeBuildCommand":""}}'
installer="$work/target/x86_64-pc-windows-gnu/release/bundle/nsis/Daymark_${version}_x64-setup.exe"
file "$work/target/x86_64-pc-windows-gnu/release/daymark.exe" | grep 'x86-64'
file "$installer" | grep 'Nullsoft'
mkdir -p public/downloads
install -m 0644 "$installer" "public/downloads/Daymark-$version-x64-setup.exe"
sha256sum "public/downloads/Daymark-$version-x64-setup.exe"
