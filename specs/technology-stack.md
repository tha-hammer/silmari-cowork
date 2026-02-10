# Technology Stack Specification

## Overview

This document defines the complete technology stack for Silmari-Coworker, including core frameworks, libraries, tools, and their specific versions and purposes.

## Core Technologies

### Frontend Framework

#### Electron
- **Version**: ^28.0.0
- **Purpose**: Desktop application framework
- **Why Chosen**:
  - Cross-platform capabilities (future expansion)
  - Native Windows integration
  - Mature ecosystem
  - Built-in IPC mechanisms
  - Security features (context isolation, preload scripts)

#### React (Optional)
- **Version**: ^18.2.0
- **Purpose**: UI component library
- **Why Chosen**:
  - Reactive UI updates
  - Component reusability
  - Large ecosystem
  - Optional dependency (can use vanilla JS)
- **Alternative**: Vanilla JavaScript with modern DOM APIs

### Backend Runtime

#### Node.js
- **Version**: LTS (20.x)
- **Purpose**: JavaScript runtime for Electron main process and WSL2
- **Why Chosen**:
  - Same language on Windows and Linux
  - Excellent async I/O
  - Large package ecosystem
  - Native addon support

## Key Dependencies

### Production Dependencies

```json
{
  "electron": "^28.0.0",
  "electron-store": "^8.1.0",
  "ws": "^8.16.0",
  "react": "^18.2.0",
  "react-dom": "^18.2.0"
}
```

#### electron-store
- **Version**: ^8.1.0
- **Purpose**: Configuration persistence
- **Features Used**:
  - JSON schema validation
  - Encryption support
  - Atomic writes
  - Migration support

#### ws
- **Version**: ^8.16.0
- **Purpose**: WebSocket communication
- **Features Used**:
  - Binary data support
  - Automatic reconnection
  - Event-driven API
  - Low overhead

### Development Dependencies

```json
{
  "electron-builder": "^24.9.0",
  "@electron/rebuild": "^3.5.0",
  "eslint": "^8.56.0",
  "prettier": "^3.2.0"
}
```

#### electron-builder
- **Version**: ^24.9.0
- **Purpose**: Application packaging and installer creation
- **Features Used**:
  - NSIS installer generation
  - Code signing support
  - Auto-update infrastructure
  - Asset optimization

#### @electron/rebuild
- **Version**: ^3.5.0
- **Purpose**: Native module rebuilding
- **Features Used**:
  - Automatic native addon compilation
  - Electron ABI compatibility

## WSL2 Technologies

### Operating System
- **Distribution**: Ubuntu 22.04 LTS
- **Why Chosen**:
  - Long-term support
  - Wide package availability
  - Familiar to developers
  - Well-documented

### Package Management
- **System**: APT (Advanced Package Tool)
- **Node Packages**: npm (bundled with Node.js)

### Shell Environment
- **Shell**: Bash 5.x
- **Purpose**: Script execution and environment setup

## Communication Protocols

### Inter-Process Communication (IPC)

#### Electron IPC
- **Purpose**: Main ↔ Renderer communication
- **Protocol**: Custom Electron protocol
- **Data Format**: JSON serialization
- **Features**:
  - Synchronous and asynchronous messaging
  - Type-safe channels
  - Security via preload scripts

### Network Communication

#### WebSocket
- **Purpose**: Windows ↔ WSL2 communication
- **Protocol**: WebSocket (RFC 6455)
- **Transport**: TCP over localhost
- **Port**: Configurable (default 8765)
- **Data Format**: JSON

## Build Tools

### Bundling
- **Tool**: Webpack (optional, for React)
- **Alternative**: Direct file bundling with Electron

### Linting
- **Tool**: ESLint
- **Configuration**: Standard or Airbnb style guide
- **Purpose**: Code quality and consistency

### Formatting
- **Tool**: Prettier
- **Integration**: ESLint + Prettier
- **Purpose**: Automatic code formatting

## Testing Tools (Future)

### Unit Testing
- **Framework**: Jest
- **Purpose**: Component and module testing

### Integration Testing
- **Framework**: Spectron or Playwright
- **Purpose**: Electron app testing

### E2E Testing
- **Framework**: Playwright
- **Purpose**: Full workflow testing

## Development Tools

### Version Control
- **System**: Git
- **Platform**: GitHub (assumed)

### Code Editor
- **Recommended**: Visual Studio Code
- **Extensions**:
  - ESLint
  - Prettier
  - Electron Debug

### Debugging
- **Main Process**: Chrome DevTools (via Electron)
- **Renderer**: Chrome DevTools
- **WSL2**: Node.js inspector

## System Integration Tools

### Windows APIs
- **Access Method**: Node.js native modules
- **Purpose**: 
  - Registry access
  - Service management
  - Process elevation

### WSL2 Management
- **Primary Tool**: `wsl.exe`
- **Access Method**: Node.js `child_process`
- **Commands Used**:
  - `wsl --install`
  - `wsl --status`
  - `wsl --distribution`
  - `wsl --terminate`

## Optional Enhancements

### UI Framework Options
- **Tailwind CSS**: Utility-first styling
- **Material-UI**: Component library (if using React)
- **Electron Forge**: Alternative to electron-builder

### Monitoring
- **Sentry**: Error tracking (future)
- **Application Insights**: Telemetry (future)

## Version Management

### Node.js Version Management
- **Tool**: nvm (Node Version Manager)
- **Purpose**: Consistent Node.js versions across environments

### Package Version Locking
- **File**: package-lock.json
- **Purpose**: Reproducible builds

## Security Tools

### Code Signing
- **Windows**: signtool.exe
- **Certificate**: Code signing certificate (required for production)

### Dependency Auditing
- **Tool**: npm audit
- **Frequency**: Before each release

### Credential Storage
- **Method**: electron-store with encryption
- **Algorithm**: AES-256 (via electron-store)

## Compatibility Requirements

### Windows Versions
- **Minimum**: Windows 10 version 21H2 (19044)
- **Recommended**: Windows 11
- **Architecture**: x64

### WSL2 Requirements
- **Kernel Version**: 5.10.16.3+
- **WSL Version**: WSL 2
- **Virtualization**: Hyper-V or Virtual Machine Platform

## Build Output

### Installer Format
- **Type**: NSIS (Nullsoft Scriptable Install System)
- **File Extension**: .exe
- **Architecture**: x64

### Application Package
- **Format**: ASAR archive
- **Compression**: Enabled
- **Source Maps**: Development only

## Environment Variables

### Required
- `NODE_ENV`: production | development
- `WSL_DISTRIBUTION`: Ubuntu

### Optional
- `WSL_BRIDGE_PORT`: WebSocket port override
- `ELECTRON_DEBUG`: Enable debugging features

## Technology Decision Rationale

### Why Electron?
1. Single codebase for UI
2. Web technologies (HTML/CSS/JS)
3. Native system access
4. Mature and stable

### Why WSL2?
1. Native Linux environment
2. Better file permissions than Windows
3. No dual-boot required
4. Integrated with Windows

### Why WebSocket?
1. Bidirectional communication
2. Low latency
3. Event-driven model
4. Standard protocol

### Why electron-store?
1. Simple API
2. Built-in encryption
3. Schema validation
4. Electron-optimized
