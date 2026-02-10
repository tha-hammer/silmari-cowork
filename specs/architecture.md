# System Architecture Specification

## Overview

Silmari-Coworker follows a client-server architecture where an Electron application running on Windows acts as the client/interface, and Claude Dev running in WSL2 acts as the backend service.

## Architecture Diagram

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

## Components

### Windows Host Layer

#### 1. Electron Application
- **Responsibility**: Application container and entry point
- **Technology**: Electron framework
- **Key Functions**:
  - Window management
  - Application lifecycle control
  - Resource bundling

#### 2. Main Process
- **Responsibility**: Backend logic and orchestration
- **Technology**: Node.js (Electron main process)
- **Key Functions**:
  - WSL2 management coordination
  - IPC message routing
  - State management
  - Configuration handling

#### 3. Renderer Process
- **Responsibility**: User interface presentation
- **Technology**: HTML, CSS, JavaScript (React optional)
- **Key Functions**:
  - UI rendering
  - User input handling
  - Display of Claude Dev output
  - Visual feedback

#### 4. WSL2 Manager Module
- **Responsibility**: WSL2 lifecycle management
- **Technology**: Node.js with child_process
- **Key Functions**:
  - WSL2 detection
  - Distribution installation
  - Environment bootstrapping
  - Process management

### WSL2 Ubuntu Layer

#### 1. Claude Dev Agent
- **Responsibility**: AI-powered development assistant
- **Technology**: Node.js application
- **Key Functions**:
  - Code analysis
  - Command execution
  - File operations
  - Development tasks

#### 2. Linux Filesystem
- **Responsibility**: Secure file storage
- **Technology**: ext4 filesystem with Linux permissions
- **Key Functions**:
  - File permission enforcement
  - Ownership management
  - Access control

#### 3. Node.js Runtime
- **Responsibility**: Execution environment
- **Technology**: Node.js LTS
- **Key Functions**:
  - JavaScript execution
  - Package management
  - System integration

## Communication Flow

### 1. UI Interaction Flow
```
User Input → Renderer Process → IPC → Main Process → WebSocket → Claude Dev → Response
```

### 2. WSL2 Management Flow
```
Main Process → wsl.exe CLI → WSL2 System → Status/Output → Main Process
```

### 3. First-Run Setup Flow
```
App Start → First-Run Check → Setup Wizard → WSL2 Install → User Creation → Bootstrap → Ready
```

## Design Patterns

### 1. Bridge Pattern
- Separates Windows UI from Linux backend
- Allows independent evolution of both layers
- Communication through well-defined interface

### 2. Manager Pattern
- WSL2 Manager encapsulates all WSL2 operations
- Provides abstraction over `wsl.exe` commands
- Centralized lifecycle management

### 3. Observer Pattern
- UI components observe state changes
- Event-driven communication via IPC
- Real-time updates from Claude Dev

### 4. Singleton Pattern
- Configuration store
- WSL2 Manager instance
- Communication bridge

## Security Architecture

### Isolation Layers
1. **Process Isolation**: Electron main/renderer separation
2. **System Isolation**: WSL2 virtualization boundary
3. **Permission Isolation**: Linux file permissions in WSL2

### Trust Boundaries
```
User → Electron UI → Main Process → WSL2 Boundary → Claude Dev → Linux Filesystem
```

## Scalability Considerations

### Current Design
- Single WSL2 instance
- Single Claude Dev session
- Single workspace

### Future Extensibility
- Multi-workspace support possible
- Multiple WSL2 distributions manageable
- Parallel Claude Dev sessions feasible

## Performance Considerations

### Bottlenecks
1. WSL2 startup time (5-10 seconds)
2. WebSocket communication overhead (minimal)
3. File I/O through WSL2 boundary

### Optimizations
1. Keep WSL2 instance running
2. Connection pooling for communication
3. Caching of configuration data
4. Lazy loading of UI components

## Failure Modes

### WSL2 Failures
- **Detection**: Health check pings
- **Recovery**: Automatic restart attempt
- **Fallback**: Manual intervention prompt

### Communication Failures
- **Detection**: Timeout on WebSocket messages
- **Recovery**: Reconnection logic
- **Fallback**: Connection status indicator

### Claude Dev Failures
- **Detection**: Process monitoring
- **Recovery**: Automatic restart
- **Fallback**: Error reporting to user

## Data Flow

### Command Flow
```
User → UI Input → Renderer → IPC Channel → Main Process → WebSocket → WSL2 → Claude Dev
```

### Response Flow
```
Claude Dev → WebSocket → Main Process → IPC Channel → Renderer → UI Display
```

### File Access Flow
```
Claude Dev → Linux Filesystem (WSL2) → Virtual Mount → Windows Access (if needed)
```

## Module Dependencies

```
Main Process
├── WSL2 Manager
├── Claude Bridge
├── Config Store
└── First-Run Manager

Renderer Process
├── Setup Wizard
├── Claude Interface
└── File Browser

Preload Script
└── IPC Bridges
```

## Technology Integration Points

### Electron Integration
- Main/Renderer IPC
- Preload scripts for security
- Native module loading

### WSL2 Integration
- `wsl.exe` command execution
- Distribution management
- Network forwarding (localhost)

### Node.js Integration
- Child process spawning
- WebSocket servers
- File system operations
