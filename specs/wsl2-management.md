# WSL2 Management Specification

## Overview

The WSL2 Management module is responsible for detecting, installing, configuring, and managing the Windows Subsystem for Linux 2 environment that hosts Claude Dev.

## Responsibilities

1. WSL2 feature detection and installation
2. Ubuntu distribution installation
3. WSL2 instance lifecycle management
4. Environment bootstrapping
5. Health monitoring and recovery

## WSL Manager Module (`wsl-manager.js`)

### Interface

```javascript
class WSLManager {
  // Detection
  async isWSLInstalled()
  async isWSL2Enabled()
  async getWSLVersion()
  async listDistributions()
  
  // Installation
  async installWSL2()
  async installUbuntu()
  async checkRebootRequired()
  
  // Configuration
  async setDefaultDistribution(distroName)
  async configureWSL2Settings()
  
  // Lifecycle
  async startDistribution(distroName)
  async stopDistribution(distroName)
  async terminateDistribution(distroName)
  
  // Health
  async checkDistributionHealth(distroName)
  async getDistributionStatus(distroName)
  
  // Execution
  async executeCommand(distroName, command, options)
  async executeScript(distroName, scriptPath, options)
}
```

## Detection Process

### WSL2 Status Check

```javascript
async isWSL2Enabled() {
  try {
    const { stdout } = await execAsync('wsl --status');
    return stdout.includes('WSL 2') || stdout.includes('Version: 2');
  } catch (error) {
    return false;
  }
}
```

**Detection Steps**:
1. Execute `wsl --status`
2. Parse output for WSL version
3. Check kernel version
4. Verify virtualization platform

**Error Handling**:
- Command not found → WSL not installed
- Access denied → Requires administrator
- Invalid state → Reboot required

### Distribution Detection

```javascript
async listDistributions() {
  const { stdout } = await execAsync('wsl --list --verbose');
  return parseDistributionList(stdout);
}
```

**Output Format**:
```
NAME            STATE           VERSION
* Ubuntu        Running         2
  Ubuntu-20.04  Stopped         2
```

**Parsing Logic**:
1. Skip header line
2. Extract distribution name
3. Extract state (Running/Stopped)
4. Extract WSL version
5. Identify default distribution (*)

## Installation Process

### WSL2 Feature Installation

**Command**:
```bash
wsl --install --no-distribution
```

**Requirements**:
- Administrator privileges
- Internet connection
- Windows 10 version 19041+ or Windows 11

**Installation Steps**:
1. Enable Windows features:
   - Virtual Machine Platform
   - Windows Subsystem for Linux
2. Download WSL2 kernel update
3. Set WSL2 as default version
4. Require system reboot

**Implementation**:
```javascript
async installWSL2() {
  // Check admin privileges
  if (!await isAdmin()) {
    throw new Error('Administrator privileges required');
  }
  
  // Execute installation
  const process = spawn('wsl', ['--install', '--no-distribution'], {
    shell: true,
    stdio: 'pipe'
  });
  
  // Monitor progress
  process.stdout.on('data', (data) => {
    this.emit('install-progress', data.toString());
  });
  
  // Wait for completion
  await new Promise((resolve, reject) => {
    process.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`Installation failed with code ${code}`));
    });
  });
  
  // Check if reboot required
  const rebootNeeded = await this.checkRebootRequired();
  if (rebootNeeded) {
    this.emit('reboot-required');
  }
}
```

### Ubuntu Distribution Installation

**Command**:
```bash
wsl --install -d Ubuntu
```

**Process**:
1. Download Ubuntu image from Microsoft Store
2. Register distribution with WSL
3. Initialize filesystem
4. First-time setup (deferred to user creation)

**Implementation**:
```javascript
async installUbuntu() {
  const distroName = 'Ubuntu';
  
  // Check if already installed
  const distros = await this.listDistributions();
  if (distros.some(d => d.name === distroName)) {
    throw new Error('Ubuntu already installed');
  }
  
  // Install distribution
  const process = spawn('wsl', ['--install', '-d', distroName], {
    shell: true,
    stdio: 'pipe'
  });
  
  // Track progress
  let output = '';
  process.stdout.on('data', (data) => {
    output += data.toString();
    this.emit('distro-install-progress', data.toString());
  });
  
  // Wait for completion
  await new Promise((resolve, reject) => {
    process.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`Ubuntu installation failed: ${output}`));
    });
  });
  
  this.emit('distro-installed', distroName);
}
```

## User Creation

### Automated User Setup

**Approach**: Use stdin piping to automate user creation

**Implementation**:
```javascript
async createWSLUser(distroName, username, password) {
  // Validate inputs
  if (!validateUsername(username)) {
    throw new Error('Invalid username');
  }
  
  if (!validatePassword(password)) {
    throw new Error('Password does not meet requirements');
  }
  
  // Create user creation script
  const script = `
#!/bin/bash
useradd -m -s /bin/bash ${username}
echo "${username}:${password}" | chpasswd
usermod -aG sudo ${username}
echo "User created successfully"
`;

  // Execute script in WSL
  await this.executeScript(distroName, script, { asRoot: true });
  
  // Set as default user
  await this.setDefaultUser(distroName, username);
}
```

**Validation Rules**:
- Username: 3-32 characters, lowercase, alphanumeric, hyphens, underscores
- Password: Minimum 8 characters, complexity optional

### Default User Configuration

**Method**: Modify WSL configuration file

**Configuration File**: `/etc/wsl.conf`

```ini
[user]
default=${username}
```

**Implementation**:
```javascript
async setDefaultUser(distroName, username) {
  const wslConf = `
[user]
default=${username}
`;

  await this.executeCommand(
    distroName,
    `echo '${wslConf}' | sudo tee /etc/wsl.conf`,
    { asRoot: true }
  );
  
  // Restart distribution for changes to take effect
  await this.terminateDistribution(distroName);
  await this.startDistribution(distroName);
}
```

## Environment Bootstrapping

### Bootstrap Script (`setup-wsl-environment.sh`)

**Purpose**: Install required software and configure environment

**Script Content**:
```bash
#!/bin/bash
set -e

echo "Starting WSL2 environment setup..."

# Update package lists
sudo apt-get update

# Install Node.js LTS
echo "Installing Node.js..."
curl -fsSL https://deb.nodesource.com/setup_lts.x | sudo -E bash -
sudo apt-get install -y nodejs

# Verify installation
node --version
npm --version

# Install git
echo "Installing git..."
sudo apt-get install -y git

# Install build essentials (for native modules)
echo "Installing build tools..."
sudo apt-get install -y build-essential

# Create workspace directory
echo "Creating workspace..."
mkdir -p ~/claude-workspace

# Install Claude Dev (method TBD based on actual Claude Dev distribution)
# Option 1: npm global install
# npm install -g @anthropic/claude-dev

# Option 2: Clone repository
# git clone https://github.com/anthropic/claude-dev.git ~/claude-dev

# Set up communication bridge
echo "Setting up communication bridge..."
# This will be project-specific setup

echo "WSL2 environment setup complete!"
```

**Execution**:
```javascript
async bootstrapEnvironment(distroName, username) {
  // Copy script to WSL
  const scriptPath = path.join(__dirname, '../../scripts/setup-wsl-environment.sh');
  const wslScriptPath = '/tmp/setup-wsl-environment.sh';
  
  // Copy file to WSL
  await this.copyFileToWSL(distroName, scriptPath, wslScriptPath);
  
  // Make executable
  await this.executeCommand(distroName, `chmod +x ${wslScriptPath}`);
  
  // Execute script
  const process = await this.executeCommand(
    distroName,
    wslScriptPath,
    { asUser: username, streamOutput: true }
  );
  
  // Stream output to UI
  process.stdout.on('data', (data) => {
    this.emit('bootstrap-progress', data.toString());
  });
  
  await new Promise((resolve, reject) => {
    process.on('close', (code) => {
      if (code === 0) {
        this.emit('bootstrap-complete');
        resolve();
      } else {
        reject(new Error(`Bootstrap failed with code ${code}`));
      }
    });
  });
}
```

## Lifecycle Management

### Starting Distribution

```javascript
async startDistribution(distroName) {
  const status = await this.getDistributionStatus(distroName);
  
  if (status === 'Running') {
    return; // Already running
  }
  
  // Start by executing a simple command
  await this.executeCommand(distroName, 'echo "Starting"');
}
```

### Stopping Distribution

```javascript
async stopDistribution(distroName) {
  await execAsync(`wsl --terminate ${distroName}`);
  this.emit('distribution-stopped', distroName);
}
```

### Graceful Shutdown

```javascript
async gracefulShutdown(distroName) {
  // Signal running processes
  await this.executeCommand(distroName, 'sudo shutdown -h now').catch(() => {});
  
  // Wait a moment
  await sleep(2000);
  
  // Force terminate if still running
  await this.terminateDistribution(distroName);
}
```

## Health Monitoring

### Health Check

```javascript
async checkDistributionHealth(distroName) {
  try {
    // Try to execute simple command
    const { stdout } = await this.executeCommand(
      distroName,
      'echo "healthy"',
      { timeout: 5000 }
    );
    
    return stdout.trim() === 'healthy';
  } catch (error) {
    return false;
  }
}
```

### Status Monitoring

**Metrics**:
- Distribution state (Running/Stopped)
- CPU usage (via wsl metrics)
- Memory usage
- Disk usage

### Automatic Recovery

```javascript
async recoverDistribution(distroName) {
  this.emit('recovery-started', distroName);
  
  try {
    // Terminate
    await this.terminateDistribution(distroName);
    
    // Wait
    await sleep(2000);
    
    // Restart
    await this.startDistribution(distroName);
    
    // Verify health
    const healthy = await this.checkDistributionHealth(distroName);
    
    if (healthy) {
      this.emit('recovery-successful', distroName);
    } else {
      throw new Error('Health check failed after recovery');
    }
  } catch (error) {
    this.emit('recovery-failed', distroName, error);
    throw error;
  }
}
```

## Error Handling

### Error Categories

1. **Not Installed**: WSL2 feature not enabled
2. **Reboot Required**: Windows features installed, pending reboot
3. **Admin Required**: Elevation needed for installation
4. **Distribution Not Found**: Specified distribution doesn't exist
5. **Execution Failed**: Command execution error
6. **Network Error**: Distribution download failure
7. **Timeout**: Operation exceeded time limit

### Error Recovery Strategies

| Error Type | Recovery Action |
|------------|----------------|
| Not Installed | Prompt for installation with admin |
| Reboot Required | Notify user, schedule post-reboot setup |
| Admin Required | Request elevation via UAC |
| Distribution Not Found | Offer installation |
| Execution Failed | Retry with exponential backoff |
| Network Error | Retry, check connectivity |
| Timeout | Increase timeout, check system load |

## Configuration

### WSL2 Configuration File

**Location**: `%USERPROFILE%\.wslconfig`

**Settings**:
```ini
[wsl2]
memory=4GB
processors=2
localhostForwarding=true
```

**Management**:
```javascript
async configureWSL2Settings(settings) {
  const configPath = path.join(os.homedir(), '.wslconfig');
  const config = generateWSLConfig(settings);
  await fs.writeFile(configPath, config);
  
  // Restart WSL for changes to take effect
  await execAsync('wsl --shutdown');
}
```

## Events

### Event Emissions

```javascript
wslManager.on('install-progress', (message) => { });
wslManager.on('reboot-required', () => { });
wslManager.on('distro-installed', (distroName) => { });
wslManager.on('bootstrap-progress', (message) => { });
wslManager.on('bootstrap-complete', () => { });
wslManager.on('distribution-stopped', (distroName) => { });
wslManager.on('recovery-started', (distroName) => { });
wslManager.on('recovery-successful', (distroName) => { });
wslManager.on('recovery-failed', (distroName, error) => { });
```
