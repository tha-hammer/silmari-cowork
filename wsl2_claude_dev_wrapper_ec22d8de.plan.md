---
name: WSL2 Claude Dev Wrapper
overview: Build an Electron desktop application for Windows that automatically provisions a WSL2 Ubuntu environment on first run and provides a GUI wrapper for Claude Dev running inside WSL2, leveraging Linux file permissions for better security.
todos:
  - id: setup-electron-project
    content: Initialize Electron project with package.json, main/renderer structure, and build configuration
    status: pending
  - id: implement-wsl-manager
    content: Build WSL2 manager module to detect, install, and configure Ubuntu distribution
    status: pending
  - id: create-setup-wizard
    content: Design and implement first-run setup wizard UI for user creation
    status: pending
  - id: build-wsl-bootstrap
    content: Create bash script to set up Node.js and Claude Dev in WSL2 environment
    status: pending
  - id: implement-bridge
    content: Build communication bridge between Electron and WSL2 using WebSocket/IPC
    status: pending
  - id: create-main-ui
    content: Design and implement main wrapper UI with terminal interface and controls
    status: pending
  - id: add-config-management
    content: Implement configuration storage for app state and user preferences
    status: pending
  - id: integrate-lifecycle
    content: Wire up application lifecycle (startup, WSL2 launch, shutdown)
    status: pending
  - id: build-installer
    content: Configure electron-builder and create Windows installer package
    status: pending
  - id: test-deployment
    content: Test full installation flow on clean Windows system
    status: pending
isProject: false
---

# WSL2 Claude Dev Wrapper Application

## Architecture Overview

```mermaid
flowchart TB
    subgraph windows [Windows Host]
        electronApp[Electron App]
        mainProcess[Main Process]
        renderer[Renderer Process UI]
        wslManager[WSL2 Manager Module]
    end
    
    subgraph wsl2 [WSL2 Ubuntu]
        claudeDev[Claude Dev Agent]
        linuxFS[Linux Filesystem with Permissions]
        nodeRuntime[Node.js Runtime]
    end
    
    electronApp --> mainProcess
    electronApp --> renderer
    mainProcess --> wslManager
    wslManager -->|wsl.exe commands| wsl2
    mainProcess <-->|IPC/WebSocket| claudeDev
    renderer <-->|Electron IPC| mainProcess
    claudeDev --> linuxFS
```



## Technology Stack

- **Frontend**: Electron with React (or vanilla HTML/CSS)
- **Backend**: Node.js (Electron main process)
- **WSL2 Interaction**: `wsl.exe` CLI via Node.js `child_process`
- **Communication**: Electron IPC + WebSocket/stdio for WSL2 communication
- **Package Manager**: npm or yarn
- **Build Tool**: electron-builder for creating Windows installer

## Project Structure

```
claude-wsl-wrapper/
├── package.json
├── electron.config.js
├── src/
│   ├── main/
│   │   ├── index.js                 # Electron main process entry
│   │   ├── wsl-manager.js           # WSL2 installation & management
│   │   ├── claude-bridge.js         # Communication with Claude Dev in WSL2
│   │   ├── config-store.js          # App configuration storage
│   │   └── first-run.js             # First-run setup logic
│   ├── renderer/
│   │   ├── index.html
│   │   ├── app.js                   # UI logic
│   │   ├── styles.css
│   │   └── components/
│   │       ├── setup-wizard.js      # First-run setup UI
│   │       └── claude-interface.js  # Main wrapper UI
│   └── preload/
│       └── preload.js               # Electron preload script
├── scripts/
│   └── setup-wsl-environment.sh     # Script to run in WSL2 for Claude Dev setup
└── assets/
    └── icons/
```

## Implementation Steps

### 1. First-Run WSL2 Setup

**WSL Manager Module** (`wsl-manager.js`):

- Check if WSL2 is enabled: `wsl --status`
- If not enabled: Run `wsl --install --no-distribution` (requires admin)
- Install Ubuntu: `wsl --install -d Ubuntu`
- Handle reboot requirement detection
- Automate initial Ubuntu user creation via expect-like pattern or stdin piping

**User Creation Flow**:

```javascript
// Pseudo-code approach
const { spawn } = require('child_process');

async function createWSLUser(username, password) {
  const wsl = spawn('wsl', ['-d', 'Ubuntu', '--', 'bash']);
  
  // Stream setup commands
  wsl.stdin.write(`useradd -m -s /bin/bash ${username}\n`);
  wsl.stdin.write(`echo "${username}:${password}" | chpasswd\n`);
  wsl.stdin.write(`usermod -aG sudo ${username}\n`);
  wsl.stdin.end();
  
  // Wait for completion
  return new Promise((resolve) => wsl.on('close', resolve));
}
```

**Setup Wizard UI**:

- Welcome screen explaining the app
- Username/password input form
- Progress indicator during WSL2 installation
- Success screen with "Launch" button

### 2. WSL2 Environment Configuration

**Bootstrap Script** (`setup-wsl-environment.sh`):

```bash
#!/bin/bash
# Install Node.js in WSL2
curl -fsSL https://deb.nodesource.com/setup_lts.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install Claude Dev (adjust based on actual installation method)
# This could be npm install, git clone, or other method
npm install -g @anthropic/claude-dev  # hypothetical package

# Set up communication server
# Install any additional dependencies
```

### 3. Communication Bridge

**Claude Bridge Module** (`claude-bridge.js`):

- Launch a WebSocket or HTTP server inside WSL2
- Electron main process connects to this server
- Relay messages between UI and Claude Dev
- Handle stdio streaming for real-time output

**Communication Pattern**:

```javascript
// In WSL2 (started by Electron)
const WebSocket = require('ws');
const wss = new WebSocket.Server({ port: 8765 });

wss.on('connection', (ws) => {
  // Forward commands to Claude Dev
  ws.on('message', (message) => {
    const command = JSON.parse(message);
    executeClaude(command).then(result => {
      ws.send(JSON.stringify(result));
    });
  });
});

// In Electron Main Process
const WebSocket = require('ws');
const ws = new WebSocket('ws://127.0.0.1:8765');

ipcMain.on('claude-command', (event, command) => {
  ws.send(JSON.stringify(command));
});
```

### 4. Main Application UI

**Components**:

- **Terminal-like interface**: Display Claude Dev output
- **Input area**: Send commands/prompts to Claude Dev
- **File browser**: Show WSL2 filesystem (read-only view)
- **Status indicator**: Connection status, WSL2 running state
- **Settings**: Configure Claude Dev parameters, WSL2 settings

**UI Framework**: Use React or Vue for reactive UI, or vanilla JavaScript for simplicity

### 5. Configuration Management

**Config Store** (`config-store.js`):

```javascript
const Store = require('electron-store');

const schema = {
  isFirstRun: { type: 'boolean', default: true },
  wslDistro: { type: 'string', default: 'Ubuntu' },
  wslUsername: { type: 'string' },
  claudeDevPath: { type: 'string' },
  communicationPort: { type: 'number', default: 8765 }
};

const config = new Store({ schema });
```

### 6. Application Lifecycle

**Main Process Flow**:

1. App starts → Check `config.isFirstRun`
2. If first run → Show setup wizard → Install WSL2 → Create user → Bootstrap environment
3. If not first run → Connect to WSL2 → Launch Claude Dev → Show main UI
4. Handle app close → Gracefully stop Claude Dev in WSL2

**Security Considerations**:

- Store WSL credentials securely using `electron-store` with encryption
- Run WSL2 processes under the created user (not root)
- Leverage Linux chmod/chown for file permissions
- No direct Windows filesystem access from Claude Dev (unless explicitly mounted)

## Key Dependencies

```json
{
  "dependencies": {
    "electron": "^28.0.0",
    "electron-store": "^8.1.0",
    "ws": "^8.16.0",
    "react": "^18.2.0",
    "react-dom": "^18.2.0"
  },
  "devDependencies": {
    "electron-builder": "^24.9.0",
    "@electron/rebuild": "^3.5.0"
  }
}
```

## Build and Distribution

- Use `electron-builder` to create Windows installer (.exe)
- Bundle the WSL2 setup script in app resources
- Include pre-flight checks (Windows version, virtualization enabled)
- Create NSIS installer with admin elevation for WSL2 install

## Testing Strategy

- Test on Windows 10 (21H2+) and Windows 11
- Test with/without WSL2 pre-installed
- Test user creation with various username/password combinations
- Test communication bridge reliability
- Test graceful handling of WSL2 termination

## Future Enhancements

- Multi-distro support (Ubuntu, Debian, Alpine)
- Claude Dev updates/version management
- Export/import WSL2 environment
- Performance monitoring
- Multiple workspace support

