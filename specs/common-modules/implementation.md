# Common Modules Implementation

## Overview

The common modules under `src/common/` provide shared code used across the Electron main process, bridge server, and renderer. They centralize constants, error types, message protocols, event names, and validation logic to ensure consistency, avoid duplication, and enforce type safety.

## Implementation Details

### Location

- **Source**: `src/common/`
- **Tests**: `src/common/__tests__/`
- **Coverage**: 140 tests across 5 modules (full suite: 164 tests passing)

### Modules

| Module | Purpose |
|--------|---------|
| `constants.js` | Application-wide constants (ports, timeouts, validation rules) |
| `errors.js` | Error class hierarchy and factory functions |
| `protocols.js` | WebSocket message protocol (builders, validation, type checkers) |
| `events.js` | Event names for bridge, WSL, setup, IPC channels |
| `validators.js` | User input validation (username, password, forms, security) |

---

## 1. constants.js

### Purpose and Responsibility

Centralizes all application constants so that main process, bridge server, config store, and UI use identical values. Ensures consistency for ports, timeouts, validation rules, and configuration defaults.

### Key Exports

| Export | Description |
|--------|-------------|
| `BRIDGE` | Default port (8765), host (127.0.0.1), test port |
| `TIMEOUTS` | Command (30s), ping (5s), reconnect, health check, etc. |
| `RECONNECT` | Max attempts (5), retry attempts (3), backoff delay |
| `PORT` | Port range (1024–65535) |
| `WINDOW` | Default dimensions, minimum size |
| `WSL` | Default distro, config paths |
| `PATHS` | Config storage, bootstrap script, workspace |
| `PREFERENCES` | Font size, history size (min/max/default) |
| `THEME` | Theme values (light, dark, system) |
| `MESSAGE_TYPE` | WebSocket message types (command, response, event, etc.) |
| `RESPONSE_STATUS` | success, error |
| `CONNECTION_STATUS` | connected, disconnected, connecting |
| `USER_VALIDATION` | Username/password rules, regex, reserved names |
| `FILE_PERMISSIONS` | Unix octal modes (workspace, config, sudoers) |
| `ERROR_CODE` | Error codes (ECONNREFUSED, VALIDATION_ERROR, etc.) |

### Usage Examples

```javascript
const { BRIDGE, TIMEOUTS, USER_VALIDATION } = require('./constants');

// Bridge connection
const ws = new WebSocket(`ws://${BRIDGE.DEFAULT_HOST}:${BRIDGE.DEFAULT_PORT}`);

// Command timeout
const result = await Promise.race([
  sendCommand(cmd),
  sleep(TIMEOUTS.COMMAND)
]);

// Validation rules
if (username.length < USER_VALIDATION.USERNAME_MIN_LENGTH) {
  throw new ValidationError('Username too short');
}
```

---

## 2. errors.js

### Purpose and Responsibility

Defines a typed error hierarchy for domain-specific errors (WSL, bridge, config, validation, security, setup). Provides factory functions and utilities for consistent error handling and recovery logic.

### Key Exports

**Error Classes**:
- `SilmariError` – Base class with `code`, `recoverable`, `cause`
- `WSL2Error` – WSL2 management
- `BridgeError` – Communication bridge
- `ConfigError` – Configuration
- `ValidationError` – User input validation
- `SecurityError` – Security violations
- `SetupError` – Setup lifecycle

**Error Codes** (`ERROR_CODES`): Domain-organized codes (WSL_COMMAND_NOT_FOUND, BRIDGE_TIMEOUT, etc.)

**Factory Functions**: `createWSL2Error`, `createBridgeError`, `createConfigError`, etc.

**Utilities**: `isRecoverable(error)`, `sanitizeError(error)`

### Usage Examples

```javascript
const {
  createWSL2Error,
  createBridgeError,
  ValidationError,
  isRecoverable,
  sanitizeError
} = require('./errors');

// Create domain-specific error
throw createWSL2Error('COMMAND_NOT_FOUND', 'WSL not installed');

// Recovery check
if (isRecoverable(err)) {
  await retryConnection();
}

// Safe logging (no stack in production)
logger.error(sanitizeError(err));
```

### Example: SilmariError with options

```javascript
const error = new SilmariError('Connection failed', {
  code: 'ECONNREFUSED',
  recoverable: true,
  cause: originalError
});
console.log(error.toJSON()); // { name, message, code, recoverable, stack }
```

---

## 3. protocols.js

### Purpose and Responsibility

Implements the WebSocket message protocol per [specs/communication-bridge.md](../communication-bridge.md). Provides message builders (command, response, event, ping/pong), validation, and type-checking helpers.

### Key Exports

**Message Builders**:
- `buildCommand(id, command, args)` – Client → Server
- `buildPing()` – Client → Server
- `buildReady(status)` – Server → Client
- `buildSuccessResponse(id, result)` – Server → Client
- `buildErrorResponse(id, error)` – Server → Client
- `buildEvent(event, data)` – Server → Client
- `buildError(error)` – Server → Client
- `buildPong()` – Server → Client
- `buildBatch(messages)` – Batch multiple messages

**Validation**: `validateMessage(message)` – Throws if invalid

**Type Checkers**: `isCommand`, `isResponse`, `isEvent`, `isSuccessResponse`, `isErrorResponse`

### Usage Examples

```javascript
const {
  buildCommand,
  buildSuccessResponse,
  validateMessage,
  isCommand,
  isSuccessResponse
} = require('./protocols');

// Client sends command
const msg = buildCommand(1, 'execute', { task: 'chat' });
// { type: 'command', payload: { id: 1, command: 'execute', args: { task: 'chat' } } }

// Server validates and responds
validateMessage(incomingMsg);
if (isCommand(incomingMsg)) {
  const result = await execute(incomingMsg.payload.command, incomingMsg.payload.args);
  return buildSuccessResponse(incomingMsg.payload.id, result);
}

// Client handles response
if (isSuccessResponse(msg)) {
  resolve(msg.payload.result);
}
```

---

## 4. events.js

### Purpose and Responsibility

Centralizes event names used across the application: bridge events, WSL events, setup events, config events, IPC channels. Ensures consistent event naming between main, renderer, and bridge.

### Key Exports

| Export | Description |
|--------|-------------|
| `BRIDGE_EVENTS` | progress_update, typing_start/stop, connected, disconnected, status_change |
| `WSL_EVENTS` | install-progress, bootstrap-progress, distro-installed, recovery-* |
| `SETUP_EVENTS` | setup-started, setup-step-complete, setup-complete, setup-cancelled |
| `CONFIG_EVENTS` | config:preferenceChanged, config:reset, config:saved |
| `APP_EVENTS` | ready, before-quit, will-quit, fatal-error |
| `USER_EVENTS` | user-created, user-deleted, credentials-set |
| `IPC_CHANNELS` | setup:checkSystem, claude:execute, config:get, etc. |
| `EVENT_PAYLOADS` | Documentation of payload shapes |

### Usage Examples

```javascript
const { WSL_EVENTS, IPC_CHANNELS } = require('./events');

// WSL manager emits
wslManager.on(WSL_EVENTS.BOOTSTRAP_PROGRESS, (payload) => {
  mainWindow.webContents.send(WSL_EVENTS.BOOTSTRAP_PROGRESS, payload);
});

// IPC handler registration
ipcMain.handle(IPC_CHANNELS.SETUP_CREATE_USER, async (event, { username, password }) => {
  return wslManager.createUser(username, password);
});
```

---

## 5. validators.js

### Purpose and Responsibility

Provides shared validation for user input per [specs/user-management.md](../user-management.md). Validates usernames, passwords, user forms, and includes security checks (dangerous characters, path traversal).

### Key Exports

| Export | Description |
|--------|-------------|
| `validateUsername(username)` | Throws ValidationError if invalid |
| `validatePassword(password, options)` | Length, optional complexity warning |
| `validateUserForm(formData)` | Returns `{ isValid, errors }` |
| `containsDangerousCharacters(input)` | Shell metacharacter check |
| `containsPathTraversal(path)` | Path traversal check |
| `sanitizeInput(input)` | Removes null bytes, control chars |
| `validatePort(port, options)` | Port range validation |

### Usage Examples

```javascript
const {
  validateUsername,
  validatePassword,
  validateUserForm,
  containsDangerousCharacters,
  validatePort
} = require('./validators');

// Single field validation (throws)
validateUsername('testuser');  // OK
validateUsername('ab');        // throws ValidationError

// Form validation (returns result)
const result = validateUserForm({
  username: 'testuser',
  password: 'Password123',
  confirmPassword: 'Password123'
});
if (!result.isValid) {
  return showErrors(result.errors);
}

// Security checks before command execution
if (containsDangerousCharacters(userInput)) {
  throw new SecurityError('Invalid characters in input');
}

// Config validation
validatePort(config.get('bridgePort'));
```

---

## Integration Points

### Main Process

```javascript
// src/main/index.js, wsl-manager.js, claude-bridge.js, ipc-handlers.js
const { BRIDGE, TIMEOUTS } = require('../common/constants');
const { createWSL2Error, createBridgeError } = require('../common/errors');
const { buildCommand, buildSuccessResponse, isCommand } = require('../common/protocols');
const { WSL_EVENTS, IPC_CHANNELS } = require('../common/events');
const { validateUsername, validatePassword } = require('../common/validators');
```

### Bridge Server (WSL2)

```javascript
// src/bridge-server/index.js
const { MESSAGE_TYPE } = require('../common/constants');
const { buildPong, buildSuccessResponse, validateMessage, isCommand } = require('../common/protocols');
const { BRIDGE_EVENTS } = require('../common/events');
```

### Config Store

```javascript
// src/main/config-store.js
const { PORT, WINDOW, PREFERENCES, THEME } = require('../common/constants');
const { validatePort } = require('../common/validators');
```

### Setup Wizard (Renderer via IPC)

The renderer does not directly require common modules (context isolation). Validation happens in main process before WSL/user operations; IPC handlers use validators and return errors to the UI.

---

## Test Coverage Summary

### Test Suite Results

```
PASS src/common/__tests__/constants.test.js
PASS src/common/__tests__/errors.test.js
PASS src/common/__tests__/events.test.js
PASS src/common/__tests__/protocols.test.js
PASS src/common/__tests__/validators.test.js

Test Suites: 7 passed, 7 total
Tests:       164 passed, 164 total
```

### Per-Module Breakdown

| Module | Tests | Coverage |
|--------|-------|----------|
| constants.js | 9 | All exports and values |
| errors.js | 26 | Classes, factories, utilities |
| events.js | 9 | All event/channel exports |
| protocols.js | 45 | Builders, validation, type checkers |
| validators.js | 51 | Username, password, form, security, port |
| **Common total** | **140** | |
| **Full suite** | **164** | Includes config-store, index |

### Test Categories

- **Constants**: Export presence, value correctness
- **Errors**: Inheritance, options, factories, isRecoverable, sanitizeError
- **Events**: Event and channel name consistency
- **Protocols**: Message structure, validation rules, type predicates
- **Validators**: Valid/invalid inputs, edge cases, reserved names, security helpers

---

## Why These Modules Matter

### Avoiding Duplication

Without common modules, each component would define its own port numbers, timeout values, message formats, and validation rules. Changes would require updates across main, bridge, config, and UI. Centralization ensures a single source of truth.

### Type Safety and Consistency

- **Constants**: Same numeric/string values everywhere (e.g., `BRIDGE.DEFAULT_PORT` vs. hardcoded `8765`)
- **Errors**: `instanceof ValidationError` and `error.code` enable targeted handling
- **Protocols**: `validateMessage()` guarantees WebSocket messages match the spec before processing
- **Events**: Typo prevention (e.g., `'bootstrap-progress'` vs. `'bootstrap_progress'`)

### Consistency Across Processes

Main process, bridge server, and (indirectly) renderer share the same validation rules, event names, and message shapes. This reduces integration bugs and simplifies debugging.

### Specification Alignment

- **communication-bridge.md**: Message types, command/response/event structure, ping/pong
- **user-management.md**: Username format, password length, reserved names
- **security.md**: Dangerous character checks, path traversal, input sanitization

---

## Related Specifications

- [specs/communication-bridge.md](../communication-bridge.md): WebSocket protocol and message format
- [specs/user-management.md](../user-management.md): Username and password validation
- [specs/security.md](../security.md): Input sanitization and security checks
- [specs/project-structure.md](../project-structure.md): Common module layout
