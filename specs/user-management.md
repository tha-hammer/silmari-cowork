# User Management Specification

## Overview

User management handles the creation, authentication, and management of WSL2 user accounts that will run Claude Dev with proper permissions and isolation.

## Requirements

### Functional Requirements

1. Create non-root user in WSL2
2. Configure sudo access for administrative tasks
3. Set user as default for distribution
4. Store credentials securely
5. Support password changes
6. Validate username and password requirements

### Non-Functional Requirements

1. Secure credential storage
2. No plain-text passwords
3. User-friendly error messages
4. Support standard Linux username conventions

## User Creation Workflow

### Step-by-Step Process

```mermaid
sequenceDiagram
    participant UI as Setup Wizard
    participant Main as Main Process
    participant WSL as WSL Manager
    participant Ubuntu as WSL2 Ubuntu
    
    UI->>Main: Submit username/password
    Main->>Main: Validate credentials
    Main->>WSL: createUser(username, password)
    WSL->>Ubuntu: useradd command
    Ubuntu-->>WSL: User created
    WSL->>Ubuntu: Set password (chpasswd)
    WSL->>Ubuntu: Add to sudo group
    WSL->>Ubuntu: Configure default user
    WSL-->>Main: Success
    Main->>Main: Store encrypted credentials
    Main-->>UI: User created successfully
```

### Implementation

#### User Creation Function

```javascript
async createWSLUser(distroName, username, password) {
  // Step 1: Validate inputs
  this.validateUsername(username);
  this.validatePassword(password);
  
  // Step 2: Check if user exists
  const userExists = await this.checkUserExists(distroName, username);
  if (userExists) {
    throw new Error(`User ${username} already exists`);
  }
  
  // Step 3: Create user with home directory
  await this.executeCommand(
    distroName,
    `useradd -m -s /bin/bash ${username}`,
    { asRoot: true }
  );
  
  // Step 4: Set password
  await this.executeCommand(
    distroName,
    `echo "${username}:${password}" | chpasswd`,
    { asRoot: true }
  );
  
  // Step 5: Add to sudo group
  await this.executeCommand(
    distroName,
    `usermod -aG sudo ${username}`,
    { asRoot: true }
  );
  
  // Step 6: Configure passwordless sudo (optional, for convenience)
  await this.configureSudoers(distroName, username);
  
  // Step 7: Set as default user
  await this.setDefaultUser(distroName, username);
  
  return {
    username,
    homeDirectory: `/home/${username}`,
    groups: ['sudo'],
    shell: '/bin/bash'
  };
}
```

## Username Validation

### Rules

1. **Length**: 3-32 characters
2. **Characters**: Lowercase letters, numbers, hyphens, underscores
3. **Format**: Must start with a letter
4. **Reserved**: Cannot be system usernames (root, daemon, bin, sys, etc.)

### Implementation

```javascript
validateUsername(username) {
  // Check length
  if (username.length < 3 || username.length > 32) {
    throw new ValidationError('Username must be 3-32 characters long');
  }
  
  // Check format
  const usernameRegex = /^[a-z][a-z0-9_-]*$/;
  if (!usernameRegex.test(username)) {
    throw new ValidationError(
      'Username must start with a letter and contain only lowercase letters, numbers, hyphens, and underscores'
    );
  }
  
  // Check reserved names
  const reservedNames = [
    'root', 'daemon', 'bin', 'sys', 'sync', 'games', 'man', 'lp',
    'mail', 'news', 'uucp', 'proxy', 'www-data', 'backup', 'list',
    'irc', 'gnats', 'nobody', 'systemd-network', 'systemd-resolve',
    'syslog', 'messagebus', 'admin', 'sudo'
  ];
  
  if (reservedNames.includes(username)) {
    throw new ValidationError(`Username '${username}' is reserved`);
  }
  
  return true;
}
```

## Password Validation

### Rules

1. **Minimum Length**: 8 characters
2. **Maximum Length**: 128 characters
3. **Complexity** (recommended but not enforced):
   - At least one uppercase letter
   - At least one lowercase letter
   - At least one number
   - At least one special character

### Implementation

```javascript
validatePassword(password) {
  // Check length
  if (password.length < 8) {
    throw new ValidationError('Password must be at least 8 characters long');
  }
  
  if (password.length > 128) {
    throw new ValidationError('Password must not exceed 128 characters');
  }
  
  // Optional: Check complexity (can be made configurable)
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);
  
  const complexityScore = [hasUppercase, hasLowercase, hasNumber, hasSpecial]
    .filter(Boolean).length;
  
  if (complexityScore < 3) {
    // Warning, not error
    console.warn('Password should include uppercase, lowercase, numbers, and special characters');
  }
  
  return true;
}
```

## Password Security

### Storage

**Never store plain-text passwords**

#### Configuration Store

```javascript
class CredentialManager {
  constructor(configStore) {
    this.store = configStore;
  }
  
  // Store only hashed version for verification (optional)
  async storeCredentials(username, password) {
    // DO NOT store the actual password
    // Only store username and indication that password was set
    this.store.set('wslUsername', username);
    this.store.set('credentialsSet', true);
    
    // Password is only used during creation and then discarded
    // User will use their password when sudo is required in WSL
  }
  
  hasCredentials() {
    return this.store.get('credentialsSet', false);
  }
  
  getUsername() {
    return this.store.get('wslUsername');
  }
}
```

### Sudo Configuration

#### Passwordless Sudo (Optional)

For better UX, configure passwordless sudo for specific commands:

```javascript
async configureSudoers(distroName, username) {
  const sudoersContent = `
# Allow ${username} to run specific commands without password
${username} ALL=(ALL) NOPASSWD: /usr/bin/apt-get, /usr/bin/systemctl
`;

  const sudoersFile = `/etc/sudoers.d/${username}`;
  
  // Create sudoers file
  await this.executeCommand(
    distroName,
    `echo '${sudoersContent}' | sudo tee ${sudoersFile}`,
    { asRoot: true }
  );
  
  // Set correct permissions (must be 440)
  await this.executeCommand(
    distroName,
    `sudo chmod 440 ${sudoersFile}`,
    { asRoot: true }
  );
  
  // Validate sudoers file
  await this.executeCommand(
    distroName,
    'sudo visudo -c',
    { asRoot: true }
  );
}
```

## User Existence Check

```javascript
async checkUserExists(distroName, username) {
  try {
    const { stdout } = await this.executeCommand(
      distroName,
      `id ${username}`,
      { asRoot: true }
    );
    return stdout.includes('uid=');
  } catch (error) {
    // id command returns non-zero if user doesn't exist
    return false;
  }
}
```

## Default User Configuration

### Setting Default User

```javascript
async setDefaultUser(distroName, username) {
  // Method 1: Via wsl.conf (preferred)
  const wslConf = `
[user]
default=${username}
`;

  await this.executeCommand(
    distroName,
    `echo '${wslConf}' | sudo tee /etc/wsl.conf`,
    { asRoot: true }
  );
  
  // Method 2: Via Windows registry (fallback)
  // This sets the default user for the distribution
  const regKey = `HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Lxss\\{distro-guid}`;
  // Implementation requires registry manipulation
  
  // Restart distribution for changes to take effect
  await this.terminateDistribution(distroName);
  await sleep(1000);
  await this.startDistribution(distroName);
}
```

## User Information Retrieval

```javascript
async getUserInfo(distroName, username) {
  const { stdout } = await this.executeCommand(
    distroName,
    `id ${username}`,
    { asRoot: true }
  );
  
  // Parse output: uid=1000(username) gid=1000(username) groups=1000(username),27(sudo)
  const uidMatch = stdout.match(/uid=(\d+)/);
  const gidMatch = stdout.match(/gid=(\d+)/);
  const groupsMatch = stdout.match(/groups=(.+)$/);
  
  return {
    username,
    uid: uidMatch ? parseInt(uidMatch[1]) : null,
    gid: gidMatch ? parseInt(gidMatch[1]) : null,
    groups: groupsMatch ? parseGroups(groupsMatch[1]) : [],
    homeDirectory: `/home/${username}`,
    shell: '/bin/bash'
  };
}

function parseGroups(groupsString) {
  // Parse "1000(username),27(sudo),..." into array of group names
  return groupsString
    .split(',')
    .map(group => {
      const match = group.match(/\(([^)]+)\)/);
      return match ? match[1] : null;
    })
    .filter(Boolean);
}
```

## Password Change Support

```javascript
async changePassword(distroName, username, newPassword) {
  // Validate new password
  this.validatePassword(newPassword);
  
  // Change password
  await this.executeCommand(
    distroName,
    `echo "${username}:${newPassword}" | sudo chpasswd`,
    { asRoot: true }
  );
  
  // Emit event
  this.emit('password-changed', username);
}
```

## User Deletion (Cleanup)

```javascript
async deleteUser(distroName, username) {
  // Verify not deleting system user
  if (username === 'root') {
    throw new Error('Cannot delete root user');
  }
  
  // Remove user and home directory
  await this.executeCommand(
    distroName,
    `userdel -r ${username}`,
    { asRoot: true }
  );
  
  // Remove sudoers file
  await this.executeCommand(
    distroName,
    `rm -f /etc/sudoers.d/${username}`,
    { asRoot: true }
  );
  
  this.emit('user-deleted', username);
}
```

## Error Handling

### Error Types

```javascript
class UserManagementError extends Error {
  constructor(message, code) {
    super(message);
    this.code = code;
    this.name = 'UserManagementError';
  }
}

class ValidationError extends UserManagementError {
  constructor(message) {
    super(message, 'VALIDATION_ERROR');
  }
}

class UserExistsError extends UserManagementError {
  constructor(username) {
    super(`User '${username}' already exists`, 'USER_EXISTS');
    this.username = username;
  }
}

class UserCreationError extends UserManagementError {
  constructor(message, originalError) {
    super(message, 'USER_CREATION_FAILED');
    this.originalError = originalError;
  }
}
```

### Error Messages

User-friendly error messages for common scenarios:

| Scenario | User Message |
|----------|-------------|
| Username too short | "Username must be at least 3 characters" |
| Username invalid characters | "Username can only contain lowercase letters, numbers, hyphens, and underscores" |
| Username reserved | "This username is reserved by the system. Please choose another." |
| Password too short | "Password must be at least 8 characters" |
| User already exists | "A user with this name already exists. Please choose a different username." |
| Creation failed | "Failed to create user. Please try again or choose a different username." |

## UI Integration

### Setup Wizard Form

```javascript
// Form validation
function validateUserForm(formData) {
  const errors = {};
  
  try {
    validateUsername(formData.username);
  } catch (error) {
    errors.username = error.message;
  }
  
  try {
    validatePassword(formData.password);
  } catch (error) {
    errors.password = error.message;
  }
  
  if (formData.password !== formData.confirmPassword) {
    errors.confirmPassword = "Passwords do not match";
  }
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}
```

### Progress Indication

```javascript
// User creation progress steps
const USER_CREATION_STEPS = [
  { id: 'validate', label: 'Validating information' },
  { id: 'create', label: 'Creating user account' },
  { id: 'configure', label: 'Configuring permissions' },
  { id: 'finalize', label: 'Finalizing setup' }
];

// Emit progress events
wslManager.on('user-creation-progress', (step) => {
  // Update UI with current step
});
```

## Security Considerations

1. **No Plain-Text Storage**: Never store passwords in plain text
2. **Secure Transmission**: Passwords only used during creation, then discarded
3. **Sudo Configuration**: Limit passwordless sudo to specific safe commands
4. **User Isolation**: Each user runs in their own context
5. **Group Membership**: Only add to necessary groups (sudo for administrative tasks)
6. **Password Complexity**: Encourage strong passwords through validation
7. **Audit Trail**: Log user creation events (without sensitive data)
