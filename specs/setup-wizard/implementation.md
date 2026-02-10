# Setup Wizard Implementation

## Overview

First-run setup wizard UI and main-process integration per [user-interface.md](../user-interface.md) and [application-lifecycle.md](../application-lifecycle.md).

## Contracts and Interfaces

### Main → Renderer (IPC)

- **show-setup-wizard**: Main sends when `config.isFirstRun()` is true after window load. Renderer shows the 5-screen wizard.
- **show-main-interface**: Main sends when first run is false, or after setup-complete. Renderer shows main app (or placeholder until item 11).

### Renderer → Main (IPC)

- **setup-complete**: Renderer sends via `systemAPI.completeSetup()` when user clicks Launch on Setup Complete. Main runs once: `config.markSetupComplete()`, then sends `show-main-interface`.

### Preload APIs Used by Wizard

- **appAPI.on(channel, callback)**: Subscribe to `show-setup-wizard` or `show-main-interface`. Channels are allowlisted in preload.
- **systemAPI.checkSystem()**: Returns `{ wslInstalled, wsl2Enabled }`.
- **systemAPI.installWSL2()**: Installs WSL2; progress via setup-progress (stage: wsl2).
- **systemAPI.installUbuntu()**: Installs Ubuntu distro.
- **systemAPI.createUser(username, password)**: Creates WSL user; config updated in main.
- **systemAPI.bootstrap()**: Runs bootstrap script in WSL; progress via setup-progress (stage: bootstrap).
- **systemAPI.onSetupProgress(callback)**: Subscribe to setup-progress; callback(data) with data.step, data.progress, data.message/data.output.
- **systemAPI.completeSetup()**: Sends setup-complete to main (no return).

## Screens (Order)

1. **WelcomeScreen** – logo, message, Get Started.
2. **SystemCheckScreen** – checkSystem → installWSL2 → installUbuntu; progress list and bar; on success calls onNext.
3. **UserCreationScreen** – username/password/confirm; validation per user-management; createUser then onNext.
4. **InstallationProgressScreen** – bootstrap(); onSetupProgress for live output; on complete onNext.
5. **SetupCompleteScreen** – success message; Launch calls completeSetup() and onLaunch.

## File Layout

- `src/renderer/app.js`: Entry; appAPI.on for show-setup-wizard / show-main-interface; mounts wizard or main placeholder.
- `src/renderer/components/setup-wizard/*.js`: WelcomeScreen, SystemCheckScreen, UserCreationScreen, InstallationProgressScreen, SetupCompleteScreen.
- `src/renderer/components/common/*.js`: Button, Input, ProgressBar, Modal.
- `src/renderer/styles/main.css`, `setup-wizard.css`: Variables and wizard styles per user-interface.
- `src/preload/api/app-api.js`: appAPI with on(channel, callback) for allowlisted channels.

## Why Tests / Importance

- **Main index test**: Asserts setup-complete listener calls `markSetupComplete` and sends show-main-interface so first-run flow is closed correctly.
- **IPC/preload**: installUbuntu and SETUP_COMPLETE channel ensure full system-check and completion path are wired; events test asserts channel names.
- **Renderer**: Vanilla ES modules; no Node in renderer; contextBridge-only APIs so security and UX are preserved.
