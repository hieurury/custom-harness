# OpenCode Integration

This directory contains the OpenCode desktop integration: its runtime payload,
installer engine, development scripts, and tests. For the project overview and
end-user installation instructions, see the [project README](../README.md) and
[installation guide](../docs/installation.md).

## Directory layout

```text
opencode/
├── runtime/       # Replaceable production payload bundled by the installer
├── patcher/       # Cross-platform ASAR patcher and install/restore engine
├── installer/     # Shared Electron installer and release updater
├── scripts/       # Install, uninstall, version sync, and build helpers
└── tests/         # Installer, UI, menu integration, and updater tests
```

## Startup integration

The desktop app's ESM `app.asar` entry point is `./out/main/index.js`. The
patcher adds `out/harness/harness-boot.js` and `out/harness/harness-meta.json`,
then changes only the package `main` field:

1. Electron loads the ESM boot shim.
2. The shim loads `~/.config/opencode-harness/runtime/core/main.js` and
   initializes the CommonJS runtime.
3. The runtime registers the additional session preload, IPC handlers, and
   renderer hooks used for themes and interactive companions.
4. The shim imports the original `out/main/index.js` entry point.

The original entry-point file is not rewritten. Uninstall restores the
original ASAR header from the install backup.

## Runtime and user data

The installed runtime is replaceable during upgrades. User preferences,
provider credentials, backups, and logs remain in a separate per-user data
directory:

- Linux: `~/.config/opencode-harness/` or `$XDG_CONFIG_HOME/opencode-harness/`
- Windows: `%APPDATA%\opencode-harness\`
- macOS: `~/Library/Application Support/opencode-harness/`

The data directory can contain `config.json`, `secrets.json`, installation
metadata, timestamped ASAR backups, and a rotated runtime log. The installer
does not expose provider credentials to its renderer.

## Native themes

Installation exports corresponding native theme files to the OpenCode theme
directory. For example, `och-pixel16` and `och-primeval_forest` can be selected
from the application's native theme picker.

## Development and tests

### Nano Tech / Tek

Open **OpenCode menu → Harness → Giao diện → Nano Tech** (fallback:
**Ctrl+Shift+H**). Nano Tech styles the native layout and is operated by Tek: a
single click sends a wave across the core skin from the hit point, while a double click toggles the native
prompt without clearing drafts. It reacts to prompt input/send,
assistant text/code, and opening/closing surfaces. Choose **Thấp / Vừa / Cao /
Hell** and one of four material signatures in the theme options. Vừa is the
default; Hell is deliberately expensive. System Reduce motion is respected.
The core stays near the screen center and smoothly avoids reading surfaces, rather
than chasing each action. Tek is particle-only: no solid code icon, outer ring,
tooltip or modal HUD. Algorithm particles route continuously; idle forms include
DNA, leafy trees, feathered birds, an anatomical volumetric human and jellyfish.
Large, fast **random demo** content/token/code figures appear only occasionally
while idle, carry `~ / DEMO`, then reclaim after about three seconds; they are not
provider usage. A few more clearly lit material grains leave specific Tek nodes,
remain with built entities, then return to those same moving slots. Assembly and
return flights get short trails and a small glow, without a mass destruction cloud;
cards use the restored slow 1.65-second frontier and its exact reverse on close.
Stream glyphs settle locally and crossfade into native text.
An 8-second accretion-and-UI-reconstruction intro can be skipped with Space
or disabled, with no fake verification screens. A richer nebula/dust backdrop is
optional. Native identity and Harness logos/names are preserved.
Rapid clicks heat the core through amber/orange/red into an optional full-screen
shatter-and-rebuild sequence, scaled from Low to cinematic Hell. **Esc** restores
immediately. This hides/clips visuals only: the original UI, drafts and content
are never deleted or replaced. `overload` disables the sequence without disabling waves.
New visible stream glyphs can synthesize from grains without replacing text nodes;
selection immediately restores native text. Confirmed sends reclaim an empty
prompt without touching drafts. **Animation lắp ghép thẻ** can be
disabled for immediate UI, independently of core animation. Disable **Double click
Tek bật/tắt prompt** to keep the native composer permanently visible.
See [the theme guide](runtime/themes/nano/README.md) for event contracts and limits.

New runtime payloads are picked up on desktop restart. Do not close an active
agent session automatically. Existing font, pet and other theme preferences are
preserved.

From the repository root:

```bash
npm --prefix opencode/installer ci
npm --prefix opencode/installer test
node --test opencode/tests/nano.test.js
npm --prefix opencode/installer run test:ui
npm --prefix opencode/installer run test:nano-ui
npm --prefix opencode/installer run build:linux
```

The UI test needs a display server; CI runs it under Xvfb. A Windows build can
be produced with `npm --prefix opencode/installer run build:win` on a Windows
host. Release builds use the root-level workflows and signing configuration.

For lower-level manual development, the integration engine also supports
detecting, checking, installing, and restoring an application archive:

```bash
node opencode/patcher/install-engine.js detect
node opencode/patcher/install-engine.js status
node opencode/patcher/install-engine.js install
node opencode/patcher/install-engine.js uninstall
```

Do not use manual patch commands against a running application or an
unreviewed installation. Use the installer for routine installation and
restoration.

## Runtime flags

- `OCH_HARNESS_DISABLE=1` disables runtime initialization.
- `OCH_HARNESS_DEV=1` enables development file watching and dynamic reloads.
- `OCH_HARNESS_DEBUG=1` enables optional diagnostic hooks.
- `OCH_HARNESS_DATA_DIR` and `OCH_HARNESS_RUNTIME_DIR` override the default
  user-data and runtime directories.

The shared UI retains a legacy bridge alias for compatibility with the other
integration. Keep the target-specific runtime and user-data paths isolated.
