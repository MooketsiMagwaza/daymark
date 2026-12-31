# Releasing

## Preview warnings

The Windows preview is unsigned. Windows may show an unknown publisher or SmartScreen warning. An unsigned or unnotarized macOS build can trigger a Gatekeeper warning. Stop if the source or publisher is unexpected. Compare the downloaded file with a trusted digest before testing. Keep platform protections enabled. Use signed Windows packages and a signed, notarized macOS build for wider distribution. Android previews use a debug key and need release signing before distribution.

## By hand

1. Set the version in `package.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml` and the README build label. Refresh the lockfile. The Astro home page, downloads and Settings use the package version. `npm test` checks that the labels and desktop versions agree.
2. Run every suite in [Testing](TESTING.md).
3. Move the entries under "Unreleased" in the [changelog](../../CHANGELOG.md) to the new version.
4. Build the installers, one after the other. Both need podman.

```sh
scripts/release/build.sh linux      # .deb, .rpm, AppImage
scripts/release/build.sh windows    # setup.exe
```

They end up in `src-tauri/target/box/`. The Linux packages are built on Ubuntu 22.04 so that they also run on older systems. The Mac version can only be built on a Mac, with `npm run desktop:build`.

5. Install each one on a clean system, open it, choose a folder, make a project, close it, and open it again.

## On GitHub

Pushing a tag such as `v0.6.0` builds the installers for all three systems and attaches them to a draft release, and puts the team server's container in the repository's packages. The draft is public only when someone publishes it.

The v0.7.0 tag is reserved for Solo on the web and the corresponding source. It is excluded from the installer and container workflow.

## The website

The public [Daymark site](https://mooketsimagwaza.github.io/daymark/) uses GitHub Pages. To publish a verified main commit, run **Publish Solo** from Actions on `main`. The workflow tests the site on its project path before uploading only the Astro output. A merge alone does not start a deployment.

For a different host, set the origin and path when building.

```sh
SITE_URL=https://example.com BASE_PATH=/daymark npm run build
```

Upload `dist/`. Leave out `BASE_PATH` at the top of a domain. These docs are part of the build, and ask search engines not to list them.

## Not done yet

The installers are not signed, so Windows and macOS warn people. There is no macOS build. See [work orders](../WORK_ORDERS.md).
