# Project Structure Specification

## Overview

This document defines the complete file and directory structure of the Silmari-Coworker project, including organization principles and file naming conventions.

## Root Directory Structure

```
silmari-coworker/
├── .github/                    # GitHub specific files
│   └── workflows/              # GitHub Actions CI/CD
│       └── build.yml
├── .husky/                     # Git hooks
│   └── pre-commit
├── .vscode/                    # VS Code configuration
│   ├── extensions.json
│   ├── launch.json
│   └── settings.json
├── assets/                     # Static assets
│   ├── icons/
│   │   ├── icon.ico            # Windows icon
│   │   ├── icon.png            # PNG icon
│   │   └── tray-icon.png       # System tray icon
│   └── images/
│       └── logo.png
├── build/                      # Build resources
│   ├── icon.ico
│   ├── icon.png
│   └── installer.nsh           # NSIS installer script
├── coverage/                   # Test coverage reports (generated)
├── dist/                       # Distribution files (generated)
├── docs/                       # Documentation
│   ├── API.md
│   ├── BUILDING.md
│   ├── CONTRIBUTING.md
│   └── TROUBLESHOOTING.md
├── e2e/                        # End-to-end tests
│   ├── main-app.spec.js
│   ├── setup.spec.js
│   └── playwright.config.js
├── node_modules/               # Dependencies (generated)
├── scripts/                    # Utility scripts
│   ├── setup-wsl-environment.sh
│   ├── update-version.js
│   └── prebuild.js
├── specs/                      # Specifications
│   ├── SPECS.md
│   ├── architecture.md
│   └── ... (all spec files)
├── src/                        # Source code
│   ├── main/                   # Main process
│   ├── renderer/               # Renderer process
│   ├── preload/                # Preload scripts
│   ├── bridge-server/          # WSL2 bridge server
│   └── common/                 # Shared code
├── tests/                      # Integration tests
│   ├── fixtures/
│   ├── mocks/
│   └── integration/
├── .cursorignore               # Cursor AI ignore file
├── .eslintrc.js                # ESLint configuration
├── .gitignore                  # Git ignore file
├── .prettierrc                 # Prettier configuration
├── CHANGELOG.md                # Version history
├── electron-builder.json       # Electron builder config
├── jest.config.js              # Jest configuration
├── LICENSE                     # License file
├── package.json                # NPM package configuration
├── package-lock.json           # NPM lock file
└── README.md                   # Project readme
```

## Source Code Structure (`src/`)

### Main Process (`src/main/`)

```
src/main/
├── __tests__/                  # Unit tests for main process
│   ├── wsl-manager.test.js
│   ├── config-store.test.js
│   ├── claude-bridge.test.js
│   └── first-run.test.js
├── index.js                    # Main entry point
├── wsl-manager.js              # WSL2 management
├── claude-bridge.js            # Bridge client
├── config-store.js             # Configuration management
├── first-run.js                # First-run setup logic
├── ipc-handlers.js             # IPC handler registration
├── window-manager.js           # Window state management
├── tray-manager.js             # System tray management
└── utils.js                    # Utility functions
```

#### Key Files Detail

**`index.js`** - Main Entry Point
- Application initialization
- Window creation
- Lifecycle management
- Event handler setup

**`wsl-manager.js`** - WSL2 Manager
- WSL2 detection and installation
- Distribution management
- User creation and configuration
- Command execution

**`claude-bridge.js`** - Bridge Client
- WebSocket client
- Message protocol handling
- Connection management
- Command/response handling

**`config-store.js`** - Configuration Store
- electron-store wrapper
- Configuration schema
- Migration support
- Convenience methods

**`first-run.js`** - First-Run Logic
- Setup wizard coordination
- Progressive installation steps
- Event emission for UI updates

**`ipc-handlers.js`** - IPC Handlers
- Centralized IPC handler registration
- Type-safe channel definitions
- Error handling wrappers

### Renderer Process (`src/renderer/`)

```
src/renderer/
├── __tests__/                  # Unit tests for renderer
│   └── components/
├── index.html                  # Main HTML file
├── app.js                      # Main application logic
├── styles/                     # Stylesheets
│   ├── main.css
│   ├── setup-wizard.css
│   ├── claude-interface.css
│   └── components.css
├── components/                 # UI components
│   ├── setup-wizard/
│   │   ├── WelcomeScreen.js
│   │   ├── SystemCheckScreen.js
│   │   ├── UserCreationScreen.js
│   │   ├── InstallationProgressScreen.js
│   │   └── SetupCompleteScreen.js
│   ├── main-app/
│   │   ├── Header.js
│   │   ├── ClaudeInterface.js
│   │   ├── StatusBar.js
│   │   └── SettingsPanel.js
│   └── common/
│       ├── Button.js
│       ├── Input.js
│       ├── ProgressBar.js
│       └── Modal.js
└── utils/                      # Renderer utilities
    ├── formatting.js
    ├── validation.js
    └── event-bus.js
```

#### Key Files Detail

**`index.html`** - Main HTML
```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Silmari-Coworker</title>
  <link rel="stylesheet" href="styles/main.css">
</head>
<body>
  <div id="app"></div>
  <script src="app.js"></script>
</body>
</html>
```

**`app.js`** - Main Application Logic
- Component initialization
- Event handling
- State management
- IPC communication

### Preload Scripts (`src/preload/`)

```
src/preload/
├── preload.js                  # Main preload script
├── api/                        # API definitions
│   ├── claude-api.js
│   ├── config-api.js
│   ├── system-api.js
│   └── window-api.js
└── types.js                    # Type definitions
```

#### Key Files Detail

**`preload.js`** - Main Preload
```javascript
const { contextBridge } = require('electron');
const claudeAPI = require('./api/claude-api');
const configAPI = require('./api/config-api');
const systemAPI = require('./api/system-api');

contextBridge.exposeInMainWorld('claudeAPI', claudeAPI);
contextBridge.exposeInMainWorld('configAPI', configAPI);
contextBridge.exposeInMainWorld('systemAPI', systemAPI);
```

### Bridge Server (`src/bridge-server/`)

```
src/bridge-server/
├── __tests__/                  # Unit tests for bridge server
│   └── server.test.js
├── index.js                    # Server entry point
├── server.js                   # WebSocket server
├── claude-interface.js         # Claude Dev interface
├── command-handler.js          # Command processing
└── message-validator.js        # Message validation
```

#### Key Files Detail

**`index.js`** - Server Entry Point
```javascript
const ClaudeBridgeServer = require('./server');

const server = new ClaudeBridgeServer({
  port: process.env.PORT || 8765
});

server.start();

// Graceful shutdown
process.on('SIGTERM', () => server.stop());
process.on('SIGINT', () => server.stop());
```

**`server.js`** - WebSocket Server
- Server initialization
- Connection handling
- Message routing
- Client management

**`claude-interface.js`** - Claude Dev Interface
- Claude Dev integration
- Command execution
- Result formatting

### Common/Shared Code (`src/common/`)

```
src/common/
├── constants.js                # Application constants
├── errors.js                   # Error definitions
├── events.js                   # Event names/types
├── protocols.js                # Message protocols
└── validators.js               # Shared validation
```

## Test Structure

### Unit Tests (`src/**/__tests__/`)

Co-located with source files for easy maintenance.

### Integration Tests (`tests/integration/`)

```
tests/integration/
├── first-run.test.js
├── bridge.test.js
├── config.test.js
└── wsl-management.test.js
```

### E2E Tests (`e2e/`)

```
e2e/
├── setup.spec.js
├── main-app.spec.js
├── settings.spec.js
└── helpers/
    └── test-utils.js
```

### Test Fixtures (`tests/fixtures/`)

```
tests/fixtures/
├── config-fixture.json
├── wsl-output.txt
└── sample-messages.json
```

### Test Mocks (`tests/mocks/`)

```
tests/mocks/
├── wsl-manager-mock.js
├── config-store-mock.js
└── bridge-mock.js
```

## Configuration Files

### Package Configuration (`package.json`)

```json
{
  "name": "silmari-coworker",
  "version": "0.1.0",
  "description": "AI-powered development assistant running in WSL2",
  "main": "src/main/index.js",
  "author": "Your Name",
  "license": "MIT",
  "scripts": { },
  "dependencies": { },
  "devDependencies": { }
}
```

### Electron Builder (`electron-builder.json`)

Build configuration for packaging and distribution.

### ESLint (`.eslintrc.js`)

```javascript
module.exports = {
  env: {
    browser: true,
    es2021: true,
    node: true
  },
  extends: [
    'eslint:recommended'
  ],
  parserOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module'
  },
  rules: {
    'no-unused-vars': 'warn',
    'no-console': 'off'
  }
};
```

### Prettier (`.prettierrc`)

```json
{
  "semi": true,
  "trailingComma": "es5",
  "singleQuote": true,
  "printWidth": 100,
  "tabWidth": 2
}
```

### Jest (`jest.config.js`)

Test framework configuration.

## File Naming Conventions

### JavaScript Files

- **PascalCase**: Component files (e.g., `WelcomeScreen.js`)
- **kebab-case**: Module files (e.g., `wsl-manager.js`)
- **camelCase**: Utility files (e.g., `validateUsername.js`)

### Test Files

- **Pattern**: `*.test.js` for unit tests
- **Pattern**: `*.spec.js` for E2E tests
- **Location**: Co-located with source or in dedicated test directories

### CSS Files

- **kebab-case**: All CSS files (e.g., `setup-wizard.css`)

### Asset Files

- **kebab-case**: Asset files (e.g., `app-icon.png`)
- **Descriptive names**: Clear purpose indication

## Module Organization

### Module Exports

**ES6 Modules** (Renderer):
```javascript
// Export
export function myFunction() { }
export const myConstant = 42;

// Import
import { myFunction, myConstant } from './module';
```

**CommonJS** (Main Process):
```javascript
// Export
module.exports = MyClass;
// or
module.exports = { myFunction, myConstant };

// Import
const MyClass = require('./MyClass');
const { myFunction } = require('./utils');
```

### Dependency Management

**Categories**:
1. **dependencies**: Runtime requirements
2. **devDependencies**: Development tools
3. **optionalDependencies**: Optional features

## Build Artifacts

### Generated Directories

**Do not commit**:
- `node_modules/`
- `dist/`
- `coverage/`
- `.cache/`

### Build Output (`dist/`)

```
dist/
├── win-unpacked/               # Unpacked application
│   └── Silmari-Coworker.exe
├── Silmari-Coworker-Setup-0.1.0.exe
├── Silmari-Coworker-Setup-0.1.0.exe.blockmap
└── latest.yml                  # Update metadata
```

## Documentation Structure

### Main Documentation (`docs/`)

```
docs/
├── API.md                      # API reference
├── BUILDING.md                 # Build instructions
├── CONTRIBUTING.md             # Contribution guidelines
├── TROUBLESHOOTING.md          # Common issues
└── images/                     # Documentation images
    └── screenshots/
```

### Specifications (`specs/`)

Detailed specifications for each domain (current directory).

## Scripts Directory (`scripts/`)

### Utility Scripts

- **`setup-wsl-environment.sh`**: WSL2 bootstrap script
- **`update-version.js`**: Version management
- **`prebuild.js`**: Pre-build tasks
- **`generate-icons.js`**: Icon generation

## Git Configuration

### `.gitignore`

```
# Dependencies
node_modules/

# Build output
dist/
build/
*.asar

# Coverage
coverage/

# Logs
*.log
npm-debug.log*

# OS
.DS_Store
Thumbs.db

# IDE
.vscode/
.idea/
*.swp

# Environment
.env
.env.local

# Test
*.test.js.snap
```

### `.cursorignore`

Similar to `.gitignore`, for Cursor AI.

## Best Practices

### File Organization

1. **Group by feature**: Related files in same directory
2. **Separate concerns**: Main/Renderer/Preload separation
3. **Test proximity**: Tests near source code
4. **Flat when possible**: Avoid deep nesting

### Module Size

- **Recommended**: 200-400 lines per file
- **Maximum**: 600 lines per file
- **Split large files**: Extract into separate modules

### Import Order

```javascript
// 1. Node.js built-ins
const fs = require('fs');
const path = require('path');

// 2. External dependencies
const { app } = require('electron');
const Store = require('electron-store');

// 3. Internal modules
const WSLManager = require('./wsl-manager');
const { validateUsername } = require('./utils');

// 4. Constants
const { DEFAULT_PORT } = require('./constants');
```

### Code Organization

1. **Imports** at top
2. **Constants** after imports
3. **Class definition** or **functions**
4. **Exports** at bottom

## Platform-Specific Files

### Windows-Specific

- `build/installer.nsh` - NSIS installer script
- `build/icon.ico` - Windows icon format

### Future Platform Support

Structure allows for platform-specific directories:
- `src/main/win/` - Windows-specific code
- `src/main/mac/` - macOS-specific code (future)
- `src/main/linux/` - Linux-specific code (future)
