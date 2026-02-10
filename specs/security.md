# Security Specification

## Overview

This document outlines the security architecture, threat model, security controls, and best practices for Silmari-Coworker.

## Security Objectives

1. **Isolation**: Separate Windows and Linux environments
2. **Permission Control**: Leverage Linux file permissions for access control
3. **Credential Protection**: Secure storage and handling of sensitive data
4. **Least Privilege**: Run processes with minimum required permissions
5. **Data Protection**: Encrypt sensitive configuration data

## Threat Model

### Assets

1. User credentials (WSL2 username/password)
2. Application configuration data
3. Files in WSL2 workspace
4. Claude Dev session data
5. Communication channels

### Threat Actors

1. **Malicious Local User**: Another user on the same Windows machine
2. **Malicious Process**: Malware running on Windows
3. **Network Attacker**: Attacker on same network (localhost exposure)
4. **Physical Attacker**: Someone with physical access to the machine

### Threats

| Threat | Asset | Mitigation |
|--------|-------|------------|
| Credential theft | WSL2 credentials | No plain-text storage, encryption at rest |
| Unauthorized file access | WSL2 files | Linux permissions, non-root user |
| IPC interception | Communication data | Localhost-only communication, encrypted if needed |
| Configuration tampering | App settings | File permissions, integrity checks |
| Session hijacking | Claude Dev session | Authentication, session tokens |
| Privilege escalation | System access | Principle of least privilege |

## Security Architecture

### Trust Boundaries

```
┌─────────────────────────────────────────────┐
│            Windows Host (Low Trust)         │
│  ┌────────────────────────────────────┐    │
│  │      Electron UI (Sandboxed)       │    │
│  └────────────────────────────────────┘    │
│                    ▲                         │
│                    │ IPC (Isolated)          │
│                    ▼                         │
│  ┌────────────────────────────────────┐    │
│  │     Main Process (Privileged)      │    │
│  │  - WSL2 Management                 │    │
│  │  - Configuration Storage           │    │
│  └────────────────────────────────────┘    │
│                    ▲                         │
│                    │ WSL Boundary            │
└────────────────────┼─────────────────────────┘
                     │
┌────────────────────┼─────────────────────────┐
│                    ▼                         │
│         WSL2 Ubuntu (High Trust)            │
│  ┌────────────────────────────────────┐    │
│  │      Claude Dev (User Process)     │    │
│  │  - Runs as non-root user           │    │
│  │  - Linux file permissions          │    │
│  └────────────────────────────────────┘    │
└─────────────────────────────────────────────┘
```

## Security Controls

### 1. Electron Security

#### Context Isolation

```javascript
// main/index.js
const mainWindow = new BrowserWindow({
  width: 1200,
  height: 800,
  webPreferences: {
    contextIsolation: true,      // REQUIRED
    nodeIntegration: false,       // REQUIRED
    sandbox: true,                // RECOMMENDED
    preload: path.join(__dirname, '../preload/preload.js')
  }
});
```

**Purpose**: Prevents renderer process from accessing Node.js APIs directly

#### Content Security Policy

```javascript
// Set CSP header
session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
  callback({
    responseHeaders: {
      ...details.responseHeaders,
      'Content-Security-Policy': [
        "default-src 'self'",
        "script-src 'self'",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data:",
        "connect-src 'self' ws://127.0.0.1:*"
      ].join('; ')
    }
  });
});
```

**Purpose**: Mitigate XSS attacks

#### Disable Remote Module

```javascript
// Already disabled by default in Electron 14+
// Explicitly ensure it's not enabled
enableRemoteModule: false
```

### 2. Credential Storage

#### Encryption at Rest

```javascript
const Store = require('electron-store');

const encryptionKey = getOrCreateEncryptionKey();

const config = new Store({
  encryptionKey: encryptionKey,
  schema: {
    wslUsername: { type: 'string' },
    credentialsSet: { type: 'boolean', default: false }
    // NOTE: Do NOT store passwords
  }
});
```

#### Encryption Key Management

```javascript
function getOrCreateEncryptionKey() {
  // Use OS keychain/credential manager
  const keytar = require('keytar');
  
  const service = 'silmari-coworker';
  const account = 'config-encryption';
  
  let key = keytar.getPassword(service, account);
  
  if (!key) {
    // Generate new key
    key = crypto.randomBytes(32).toString('hex');
    keytar.setPassword(service, account, key);
  }
  
  return key;
}
```

**Security Notes**:
- Passwords are NEVER stored, even encrypted
- Only username and flags are persisted
- Encryption key stored in OS credential manager
- Unique key per installation

### 3. WSL2 Isolation

#### File Permissions

```bash
# Claude Dev workspace permissions
chmod 700 ~/claude-workspace
chown $USER:$USER ~/claude-workspace

# Config files
chmod 600 ~/.claude-config
chown $USER:$USER ~/.claude-config
```

**Access Control**:
- `700`: Owner can read, write, execute; others have no access
- `600`: Owner can read and write; others have no access

#### Non-Root Execution

```javascript
// Always run as the created user, never root
async executeAsUser(command) {
  return this.executeCommand(
    this.distroName,
    command,
    { asUser: this.username }  // Explicit user specification
  );
}
```

**Benefits**:
- Limits blast radius of vulnerabilities
- Prevents system-wide modifications
- Enforces file permission checks

#### Network Isolation

**Default Configuration**:
- WSL2 runs on isolated network namespace
- Only localhost communication enabled
- No external network exposure

```ini
# .wslconfig
[wsl2]
localhostForwarding=true  # Only enable localhost
```

### 4. Communication Security

#### Localhost-Only Binding

```javascript
// In WSL2
const wss = new WebSocket.Server({ 
  host: '127.0.0.1',  // Localhost only
  port: 8765 
});
```

**Purpose**: Prevent network-based attacks

#### Connection Authentication (Optional)

```javascript
// Generate session token
const sessionToken = crypto.randomBytes(32).toString('hex');

// In WSL2 server
wss.on('connection', (ws, request) => {
  const token = request.headers['x-session-token'];
  
  if (token !== sessionToken) {
    ws.close(1008, 'Unauthorized');
    return;
  }
  
  // Proceed with authenticated connection
});

// In Electron client
const ws = new WebSocket('ws://127.0.0.1:8765', {
  headers: {
    'X-Session-Token': sessionToken
  }
});
```

#### Message Validation

```javascript
function validateMessage(message) {
  try {
    const parsed = JSON.parse(message);
    
    // Validate structure
    if (!parsed.type || !parsed.payload) {
      throw new Error('Invalid message structure');
    }
    
    // Validate message type
    const validTypes = ['command', 'response', 'event'];
    if (!validTypes.includes(parsed.type)) {
      throw new Error('Invalid message type');
    }
    
    // Sanitize payload
    parsed.payload = sanitize(parsed.payload);
    
    return parsed;
  } catch (error) {
    console.error('Message validation failed:', error);
    return null;
  }
}
```

### 5. Input Validation

#### Command Sanitization

```javascript
function sanitizeCommand(command) {
  // Remove potentially dangerous characters
  const dangerous = [';', '&&', '||', '|', '`', '$', '(', ')'];
  
  let sanitized = command;
  for (const char of dangerous) {
    if (sanitized.includes(char)) {
      throw new Error(`Dangerous character detected: ${char}`);
    }
  }
  
  return sanitized;
}
```

**Note**: This is a basic approach. For production, use proper command parsing libraries.

#### Path Validation

```javascript
function validatePath(userPath) {
  const normalized = path.normalize(userPath);
  
  // Prevent path traversal
  if (normalized.includes('..')) {
    throw new Error('Path traversal not allowed');
  }
  
  // Ensure within workspace
  const workspace = '/home/username/claude-workspace';
  const absolute = path.join(workspace, normalized);
  
  if (!absolute.startsWith(workspace)) {
    throw new Error('Access outside workspace not allowed');
  }
  
  return absolute;
}
```

### 6. Process Security

#### Least Privilege

```javascript
// Run WSL2 processes with minimal permissions
async executeCommand(command, options = {}) {
  const safeOptions = {
    asUser: this.username,  // Never root unless absolutely necessary
    shell: '/bin/bash',
    env: {
      // Minimal environment variables
      PATH: '/usr/local/bin:/usr/bin:/bin',
      HOME: `/home/${this.username}`,
      USER: this.username
    },
    ...options
  };
  
  return spawn('wsl', ['--user', safeOptions.asUser, ...]);
}
```

#### Resource Limits

```ini
# .wslconfig
[wsl2]
memory=4GB          # Limit memory usage
processors=2        # Limit CPU cores
swap=0              # Disable swap for security
```

### 7. Update Security

#### Secure Updates (Future)

```javascript
// Use electron-updater with signature verification
const { autoUpdater } = require('electron-updater');

autoUpdater.on('checking-for-update', () => {
  console.log('Checking for updates...');
});

// Verify signatures
autoUpdater.checkForUpdatesAndNotify({
  verify: true  // Require code signature verification
});
```

## Security Best Practices

### Development

1. **No Hardcoded Secrets**: Use environment variables or secure storage
2. **Dependency Auditing**: Regular `npm audit` checks
3. **Code Signing**: Sign releases with valid certificate
4. **Security Reviews**: Review code for security issues
5. **Minimal Dependencies**: Reduce attack surface

### Deployment

1. **HTTPS for Updates**: Use secure update channels
2. **Signature Verification**: Verify installer signatures
3. **Admin Rights**: Only request when necessary
4. **Telemetry**: Opt-in only, anonymized if used
5. **Privacy Policy**: Clear communication about data handling

### Runtime

1. **Prompt for Elevation**: Clear user prompts for admin actions
2. **Secure Defaults**: Security-first default configuration
3. **User Education**: Guide users on security practices
4. **Error Messages**: Don't leak sensitive information in errors
5. **Logging**: Log security events without sensitive data

## Compliance Considerations

### Data Privacy

- **No PII Collection**: Application doesn't collect personal data
- **Local Processing**: All data stays on user's machine
- **User Consent**: Explicit consent for any data transmission

### Access Control

- **User Authentication**: WSL2 user authentication
- **Session Management**: Secure session token handling
- **Audit Logging**: Log security-relevant events

## Security Testing

### Test Cases

1. **Penetration Testing**: Test for common vulnerabilities
2. **Fuzzing**: Test input validation with random data
3. **Privilege Escalation**: Verify least privilege enforcement
4. **Credential Exposure**: Check for plain-text credentials
5. **Network Exposure**: Verify localhost-only binding

### Security Checklist

- [ ] Context isolation enabled
- [ ] Node integration disabled
- [ ] CSP headers configured
- [ ] Credentials encrypted at rest
- [ ] No plain-text passwords stored
- [ ] WSL2 runs as non-root user
- [ ] File permissions properly set
- [ ] WebSocket bound to localhost only
- [ ] Input validation implemented
- [ ] Path traversal prevented
- [ ] Dependencies audited
- [ ] Code signing configured
- [ ] Secure update mechanism (future)

## Incident Response

### Security Event Logging

```javascript
class SecurityLogger {
  logEvent(eventType, details) {
    const event = {
      timestamp: new Date().toISOString(),
      type: eventType,
      details: sanitizeForLogging(details),
      severity: this.getSeverity(eventType)
    };
    
    // Log to secure location
    this.writeSecureLog(event);
  }
  
  sanitizeForLogging(details) {
    // Remove sensitive data before logging
    const sanitized = { ...details };
    delete sanitized.password;
    delete sanitized.token;
    delete sanitized.credentials;
    return sanitized;
  }
}
```

### Event Types

- `AUTH_FAILURE`: Failed authentication attempt
- `INVALID_INPUT`: Input validation failure
- `UNAUTHORIZED_ACCESS`: Access control violation
- `SUSPICIOUS_ACTIVITY`: Anomalous behavior detected
- `SECURITY_UPDATE`: Security-related configuration change

## Future Security Enhancements

1. **Hardware Security Module (HSM)**: For key storage
2. **Multi-Factor Authentication**: For sensitive operations
3. **Sandboxing**: Additional WSL2 sandboxing
4. **Intrusion Detection**: Monitor for suspicious activity
5. **Security Telemetry**: Optional, opt-in security analytics
