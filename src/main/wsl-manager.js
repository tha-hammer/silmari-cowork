'use strict';

const { EventEmitter } = require('events');
const { promisify } = require('util');
const { exec, spawn } = require('child_process');
const fs = require('fs').promises;
const path = require('path');
const os = require('os');

const {
  WSL2Error,
  createWSL2Error,
  ERROR_CODES
} = require('../common/errors');
const { WSL_EVENTS } = require('../common/events');
const {
  validateUsername,
  validatePassword,
  containsPathTraversal,
  sanitizeInput
} = require('../common/validators');
const { WSL, TIMEOUTS, PATHS, USER_VALIDATION } = require('../common/constants');

const execAsync = promisify(exec);

/**
 * WSLManager handles all WSL2-related operations including detection,
 * installation, lifecycle management, health monitoring, and bootstrap.
 */
class WSLManager extends EventEmitter {
  constructor() {
    super();
  }

  // ==================== Detection Methods ====================

  /**
   * Check if WSL is installed on the system
   * @returns {Promise<boolean>} True if WSL is installed
   */
  async isWSLInstalled() {
    try {
      await execAsync('wsl --status');
      return true;
    } catch (error) {
      if (error.code === 'ENOENT' || error.code === 'EACCES') {
        return false;
      }
      return false;
    }
  }

  /**
   * Check if WSL2 is enabled
   * @returns {Promise<boolean>} True if WSL2 is enabled
   */
  async isWSL2Enabled() {
    try {
      const { stdout } = await execAsync('wsl --status');
      return stdout.includes('WSL 2') || 
             stdout.includes('Version: 2') || 
             stdout.includes('Default Version: 2');
    } catch (error) {
      return false;
    }
  }

  /**
   * Get WSL version information
   * @returns {Promise<string>} WSL version string
   * @throws {WSL2Error} If WSL is not installed
   */
  async getWSLVersion() {
    try {
      const { stdout } = await execAsync('wsl --status');
      return stdout.trim();
    } catch (error) {
      if (error.code === 'ENOENT') {
        throw createWSL2Error(
          ERROR_CODES.WSL.COMMAND_NOT_FOUND,
          'WSL is not installed on this system',
          { cause: error }
        );
      }
      throw createWSL2Error(
        ERROR_CODES.WSL.COMMAND_NOT_FOUND,
        'Failed to get WSL version',
        { cause: error }
      );
    }
  }

  /**
   * List all installed WSL distributions
   * @returns {Promise<Array>} Array of distribution objects
   */
  async listDistributions() {
    try {
      const { stdout } = await execAsync('wsl --list --verbose');
      return this._parseDistributionList(stdout);
    } catch (error) {
      throw createWSL2Error(
        ERROR_CODES.WSL.COMMAND_NOT_FOUND,
        'Failed to list distributions',
        { cause: error }
      );
    }
  }

  /**
   * Parse WSL distribution list output
   * @private
   * @param {string} output - Output from wsl --list --verbose
   * @returns {Array} Parsed distribution array
   */
  _parseDistributionList(output) {
    const lines = output.split('\n').filter(line => line.trim());
    const distros = [];

    // Skip header line (NAME STATE VERSION)
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      // Parse line: * Ubuntu Running 2
      const isDefault = line.startsWith('*');
      const cleanLine = line.replace(/^\*\s*/, '');
      
      // Split by multiple spaces to separate columns
      const parts = cleanLine.split(/\s{2,}|\s+(?=Running|Stopped|\d)/);
      
      if (parts.length >= 3) {
        distros.push({
          name: parts[0].trim(),
          state: parts[1].trim(),
          version: parseInt(parts[2].trim(), 10),
          isDefault
        });
      }
    }

    return distros;
  }

  // ==================== Installation Methods ====================

  /**
   * Install WSL2 (without distribution)
   * @returns {Promise<void>}
   * @throws {WSL2Error} If installation fails
   */
  async installWSL2() {
    return new Promise((resolve, reject) => {
      const process = spawn('wsl', ['--install', '--no-distribution'], {
        shell: true,
        stdio: 'pipe'
      });

      let errorOutput = '';

      process.stdout.on('data', (data) => {
        const message = data.toString();
        this.emit(WSL_EVENTS.INSTALL_PROGRESS, message);
      });

      process.stderr.on('data', (data) => {
        errorOutput += data.toString();
      });

      process.on('close', async (code) => {
        if (code === 0) {
          // Check if reboot is required
          const rebootNeeded = await this.checkRebootRequired();
          if (rebootNeeded) {
            this.emit(WSL_EVENTS.REBOOT_REQUIRED);
          }
          resolve();
        } else {
          reject(createWSL2Error(
            ERROR_CODES.WSL.INSTALL_FAILED,
            `WSL2 installation failed with code ${code}: ${errorOutput}`,
            { recoverable: true }
          ));
        }
      });

      process.on('error', (error) => {
        if (error.code === 'EACCES' || error.message.includes('administrator')) {
          reject(createWSL2Error(
            ERROR_CODES.WSL.ADMIN_REQUIRED,
            'Administrator privileges required for WSL2 installation',
            { recoverable: true }
          ));
        } else {
          reject(createWSL2Error(
            ERROR_CODES.WSL.INSTALL_FAILED,
            'WSL2 installation failed',
            { cause: error, recoverable: true }
          ));
        }
      });
    });
  }

  /**
   * Install Ubuntu distribution
   * @returns {Promise<void>}
   * @throws {WSL2Error} If Ubuntu is already installed or installation fails
   */
  async installUbuntu() {
    const distroName = 'Ubuntu';

    // Check if already installed
    const distros = await this.listDistributions();
    if (distros.some(d => d.name === distroName)) {
      throw createWSL2Error(
        ERROR_CODES.WSL.UBUNTU_EXISTS,
        'Ubuntu is already installed',
        { recoverable: false }
      );
    }

    return new Promise((resolve, reject) => {
      const process = spawn('wsl', ['--install', '-d', distroName], {
        shell: true,
        stdio: 'pipe'
      });

      let output = '';
      let errorOutput = '';

      process.stdout.on('data', (data) => {
        const message = data.toString();
        output += message;
        this.emit(WSL_EVENTS.DISTRO_INSTALL_PROGRESS, message);
      });

      process.stderr.on('data', (data) => {
        errorOutput += data.toString();
      });

      process.on('close', (code) => {
        if (code === 0) {
          this.emit(WSL_EVENTS.DISTRO_INSTALLED, distroName);
          resolve();
        } else {
          reject(createWSL2Error(
            ERROR_CODES.WSL.INSTALL_FAILED,
            `Ubuntu installation failed: ${errorOutput || output}`,
            { recoverable: true }
          ));
        }
      });

      process.on('error', (error) => {
        reject(createWSL2Error(
          ERROR_CODES.WSL.INSTALL_FAILED,
          'Ubuntu installation failed',
          { cause: error, recoverable: true }
        ));
      });
    });
  }

  /**
   * Check if system reboot is required
   * @returns {Promise<boolean>} True if reboot is needed
   */
  async checkRebootRequired() {
    try {
      const { stdout } = await execAsync('wsl --status');
      const lowerOutput = stdout.toLowerCase();
      return lowerOutput.includes('restart') || 
             lowerOutput.includes('reboot') ||
             lowerOutput.includes('please restart your machine');
    } catch (error) {
      return false;
    }
  }

  // ==================== Lifecycle Methods ====================

  /**
   * Start a WSL distribution
   * @param {string} distroName - Distribution name
   * @returns {Promise<void>}
   */
  async startDistribution(distroName) {
    try {
      // Starting a distribution is done by executing a command
      await this.executeCommand(distroName, 'echo "Starting"');
      this.emit(WSL_EVENTS.DISTRIBUTION_STARTED, distroName);
    } catch (error) {
      throw createWSL2Error(
        ERROR_CODES.WSL.DISTRO_NOT_FOUND,
        `Failed to start distribution: ${distroName}`,
        { cause: error }
      );
    }
  }

  /**
   * Stop a WSL distribution
   * @param {string} distroName - Distribution name
   * @returns {Promise<void>}
   */
  async stopDistribution(distroName) {
    await this.terminateDistribution(distroName);
    this.emit(WSL_EVENTS.DISTRIBUTION_STOPPED, distroName);
  }

  /**
   * Terminate a WSL distribution
   * @param {string} distroName - Distribution name
   * @returns {Promise<void>}
   */
  async terminateDistribution(distroName) {
    try {
      await execAsync(`wsl --terminate ${distroName}`);
    } catch (error) {
      throw createWSL2Error(
        ERROR_CODES.WSL.DISTRO_NOT_FOUND,
        `Failed to terminate distribution: ${distroName}`,
        { cause: error }
      );
    }
  }

  // ==================== Health Methods ====================

  /**
   * Check if a distribution is healthy
   * @param {string} distroName - Distribution name
   * @returns {Promise<boolean>} True if healthy
   */
  async checkDistributionHealth(distroName) {
    try {
      const { stdout } = await this.executeCommand(
        distroName,
        'echo "healthy"',
        { timeout: TIMEOUTS.WSL_HEALTH_CHECK }
      );
      return stdout.trim() === 'healthy';
    } catch (error) {
      return false;
    }
  }

  /**
   * Get distribution status
   * @param {string} distroName - Distribution name
   * @returns {Promise<string>} Status (Running/Stopped)
   * @throws {WSL2Error} If distribution not found
   */
  async getDistributionStatus(distroName) {
    const distros = await this.listDistributions();
    const distro = distros.find(d => d.name === distroName);
    
    if (!distro) {
      throw createWSL2Error(
        ERROR_CODES.WSL.DISTRO_NOT_FOUND,
        `Distribution not found: ${distroName}`,
        { recoverable: false }
      );
    }

    return distro.state;
  }

  /**
   * Attempt to recover a distribution
   * @param {string} distroName - Distribution name
   * @returns {Promise<void>}
   * @throws {WSL2Error} If recovery fails
   */
  async recoverDistribution(distroName) {
    this.emit(WSL_EVENTS.RECOVERY_STARTED, distroName);

    try {
      // Terminate distribution
      await this.terminateDistribution(distroName);

      // Wait for clean shutdown
      await this._sleep(2000);

      // Restart distribution
      await this.startDistribution(distroName);

      // Verify health
      const healthy = await this.checkDistributionHealth(distroName);

      if (!healthy) {
        throw new Error('Health check failed after recovery');
      }

      this.emit(WSL_EVENTS.RECOVERY_COMPLETE, distroName);
    } catch (error) {
      this.emit(WSL_EVENTS.RECOVERY_FAILED, distroName, error);
      throw createWSL2Error(
        ERROR_CODES.WSL.RECOVERY_FAILED,
        `Failed to recover distribution: ${distroName}`,
        { cause: error, recoverable: false }
      );
    }
  }

  // ==================== Execution Methods ====================

  /**
   * Execute a command in a WSL distribution
   * @param {string} distroName - Distribution name
   * @param {string} command - Command to execute
   * @param {Object} options - Execution options
   * @param {boolean} options.asRoot - Execute as root
   * @param {string} options.asUser - Execute as specific user
   * @param {number} options.timeout - Command timeout
   * @param {boolean} options.streamOutput - Return spawned process for streaming
   * @returns {Promise<Object>|ChildProcess} Command result or spawned process
   */
  executeCommand(distroName, command, options = {}) {
    const {
      asRoot = false,
      asUser = null,
      timeout = 30000,
      streamOutput = false
    } = options;

    // Build WSL command
    let wslCmd = `wsl -d ${distroName}`;
    
    if (asRoot) {
      wslCmd += ' -u root';
    } else if (asUser) {
      wslCmd += ` -u ${asUser}`;
    }

    wslCmd += ` -- ${command}`;

    // If streaming, return spawned process
    if (streamOutput) {
      return spawn('wsl', ['-d', distroName, '-u', asUser || 'root', '--', command], {
        shell: true,
        stdio: 'pipe'
      });
    }

    // Execute with timeout
    return this._execWithTimeout(wslCmd, timeout);
  }

  /**
   * Execute a script in a WSL distribution
   * @param {string} distroName - Distribution name
   * @param {string} scriptPath - Path to script file
   * @param {Object} options - Execution options
   * @returns {Promise<Object>} Command result
   */
  async executeScript(distroName, scriptPath, options = {}) {
    // Read script content
    const scriptContent = await fs.readFile(scriptPath, 'utf-8');

    // Create temp script path in WSL
    const tempScriptPath = `/tmp/script-${Date.now()}.sh`;

    // Write script to WSL
    await this.executeCommand(
      distroName,
      `cat > ${tempScriptPath} << 'SCRIPT_EOF'\n${scriptContent}\nSCRIPT_EOF`,
      { asRoot: true }
    );

    // Make executable
    await this.executeCommand(
      distroName,
      `chmod +x ${tempScriptPath}`,
      { asRoot: true }
    );

    // Execute script
    const result = await this.executeCommand(
      distroName,
      tempScriptPath,
      options
    );

    return result;
  }

  /**
   * Execute command with timeout
   * @private
   * @param {string} command - Command to execute
   * @param {number} timeout - Timeout in milliseconds
   * @returns {Promise<Object>} Command result
   */
  _execWithTimeout(command, timeout) {
    return new Promise((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        reject(new Error(`Command timeout after ${timeout}ms`));
      }, timeout);

      execAsync(command)
        .then(result => {
          clearTimeout(timeoutId);
          resolve(result);
        })
        .catch(error => {
          clearTimeout(timeoutId);
          // Sanitize error message to remove sensitive data
          const sanitizedError = this._sanitizeError(error);
          reject(sanitizedError);
        });
    });
  }

  /**
   * Sanitize error messages to remove sensitive data
   * @private
   * @param {Error} error - Error to sanitize
   * @returns {Error} Sanitized error
   */
  _sanitizeError(error) {
    if (!error.message) return error;
    
    // Remove potential passwords and sensitive data
    let sanitized = error.message;
    
    // Remove password patterns
    sanitized = sanitized.replace(/password:\s*\S+/gi, 'password: [REDACTED]');
    sanitized = sanitized.replace(/pwd:\s*\S+/gi, 'pwd: [REDACTED]');
    sanitized = sanitized.replace(/pass:\s*\S+/gi, 'pass: [REDACTED]');
    
    // Create new error with sanitized message
    const sanitizedError = new Error(sanitized);
    sanitizedError.code = error.code;
    sanitizedError.stack = error.stack;
    
    return sanitizedError;
  }

  // ==================== User Management Methods ====================

  /**
   * Create a WSL user
   * @param {string} distroName - Distribution name
   * @param {string} username - Username to create
   * @param {string} password - User password
   * @returns {Promise<Object>} User information
   * @throws {WSL2Error} If validation fails or user exists
   */
  async createWSLUser(distroName, username, password) {
    // Validate username (throws ValidationError on failure)
    try {
      validateUsername(username);
    } catch (error) {
      throw createWSL2Error(
        ERROR_CODES.WSL.INVALID_USERNAME,
        error.message,
        { recoverable: false, cause: error }
      );
    }

    // Validate password (throws ValidationError on failure)
    try {
      validatePassword(password);
    } catch (error) {
      throw createWSL2Error(
        ERROR_CODES.WSL.PASSWORD_REJECTED,
        error.message,
        { recoverable: false, cause: error }
      );
    }

    // Check if user already exists
    const userExists = await this.checkUserExists(distroName, username);
    if (userExists) {
      throw createWSL2Error(
        ERROR_CODES.WSL.INVALID_USERNAME,
        `User ${username} already exists`,
        { recoverable: false }
      );
    }

    try {
      // Create user
      await this.executeCommand(
        distroName,
        `useradd -m -s /bin/bash ${username}`,
        { asRoot: true }
      );

      // Set password (escape special characters)
      const escapedPassword = password.replace(/'/g, "'\\''");
      await this.executeCommand(
        distroName,
        `echo '${username}:${escapedPassword}' | chpasswd`,
        { asRoot: true }
      );

      // Add to sudo group
      await this.executeCommand(
        distroName,
        `usermod -aG sudo ${username}`,
        { asRoot: true }
      );

      // Set as default user
      await this.setDefaultUser(distroName, username);

      return {
        username,
        homeDirectory: `/home/${username}`,
        groups: ['sudo'],
        shell: '/bin/bash'
      };
    } catch (error) {
      throw createWSL2Error(
        ERROR_CODES.WSL.INVALID_USERNAME,
        `Failed to create user: ${username}`,
        { cause: error, recoverable: false }
      );
    }
  }

  /**
   * Set default user for a distribution
   * @param {string} distroName - Distribution name
   * @param {string} username - Username to set as default
   * @returns {Promise<void>}
   */
  async setDefaultUser(distroName, username) {
    const wslConf = `[user]\ndefault=${username}`;

    // Write wsl.conf
    await this.executeCommand(
      distroName,
      `echo '${wslConf}' | tee /etc/wsl.conf > /dev/null`,
      { asRoot: true }
    );

    // Restart distribution for changes to take effect
    await this.terminateDistribution(distroName);
    await this._sleep(1000);
    await this.startDistribution(distroName);
  }

  /**
   * Check if a user exists in a distribution
   * @param {string} distroName - Distribution name
   * @param {string} username - Username to check
   * @returns {Promise<boolean>} True if user exists
   */
  async checkUserExists(distroName, username) {
    try {
      const { stdout } = await this.executeCommand(
        distroName,
        `id ${username}`,
        { asRoot: true }
      );
      return stdout.includes(`uid=`) && stdout.includes(`(${username})`);
    } catch (error) {
      return false;
    }
  }

  // ==================== Bootstrap Methods ====================

  /**
   * Bootstrap WSL environment with required software
   * @param {string} distroName - Distribution name
   * @param {string} username - User to run bootstrap as
   * @returns {Promise<void>}
   * @throws {WSL2Error} If bootstrap fails
   */
  async bootstrapEnvironment(distroName, username) {
    const scriptPath = path.resolve(__dirname, '../../scripts/setup-wsl-environment.sh');

    // Verify script exists
    try {
      await fs.access(scriptPath);
    } catch (error) {
      throw createWSL2Error(
        ERROR_CODES.WSL.BOOTSTRAP_FAILED,
        'Bootstrap script not found',
        { cause: error }
      );
    }

    // Copy script to WSL
    const wslScriptPath = '/tmp/setup-wsl-environment.sh';
    await this.copyFileToWSL(distroName, scriptPath, wslScriptPath);

    // Make executable
    await this.executeCommand(
      distroName,
      `chmod +x ${wslScriptPath}`,
      { asRoot: true }
    );

    // Execute script with streaming output
    return new Promise((resolve, reject) => {
      const process = spawn('wsl', ['-d', distroName, '-u', username, '--', 'bash', wslScriptPath], {
        shell: true,
        stdio: 'pipe'
      });

      let errorOutput = '';

      process.stdout.on('data', (data) => {
        const message = data.toString();
        this.emit(WSL_EVENTS.BOOTSTRAP_PROGRESS, message);
      });

      process.stderr.on('data', (data) => {
        errorOutput += data.toString();
      });

      process.on('close', (code) => {
        if (code === 0) {
          this.emit(WSL_EVENTS.BOOTSTRAP_COMPLETE);
          resolve();
        } else {
          reject(createWSL2Error(
            ERROR_CODES.WSL.BOOTSTRAP_FAILED,
            `Bootstrap failed with code ${code}: ${errorOutput}`,
            { recoverable: true }
          ));
        }
      });

      process.on('error', (error) => {
        reject(createWSL2Error(
          ERROR_CODES.WSL.BOOTSTRAP_FAILED,
          'Bootstrap execution failed',
          { cause: error, recoverable: true }
        ));
      });
    });
  }

  /**
   * Copy a file to WSL distribution
   * @param {string} distroName - Distribution name
   * @param {string} localPath - Local file path
   * @param {string} wslPath - Destination path in WSL
   * @returns {Promise<void>}
   * @throws {WSL2Error} If copy fails
   */
  async copyFileToWSL(distroName, localPath, wslPath) {
    // Validate paths
    if (containsPathTraversal(wslPath)) {
      throw createWSL2Error(
        ERROR_CODES.SECURITY.INVALID_INPUT,
        'Path traversal detected in WSL path',
        { recoverable: false }
      );
    }

    // Check if source file exists
    try {
      await fs.access(localPath);
    } catch (error) {
      throw createWSL2Error(
        ERROR_CODES.WSL.BOOTSTRAP_FAILED,
        `Source file not found: ${localPath}`,
        { cause: error }
      );
    }

    // Read file content
    const content = await fs.readFile(localPath, 'utf-8');

    // Escape single quotes in content
    const escapedContent = content.replace(/'/g, "'\\''");

    // Write to WSL
    await this.executeCommand(
      distroName,
      `cat > ${wslPath} << 'FILE_EOF'\n${escapedContent}\nFILE_EOF`,
      { asRoot: true }
    );
  }

  // ==================== Configuration Methods ====================

  /**
   * Set default WSL distribution
   * @param {string} distroName - Distribution name
   * @returns {Promise<void>}
   */
  async setDefaultDistribution(distroName) {
    await execAsync(`wsl --set-default ${distroName}`);
  }

  /**
   * Configure WSL2 settings via .wslconfig
   * @param {Object} settings - WSL2 settings
   * @param {string} settings.memory - Memory limit (e.g. '4GB')
   * @param {number} settings.processors - Number of processors
   * @param {boolean} settings.localhostForwarding - Enable localhost forwarding
   * @returns {Promise<void>}
   */
  async configureWSL2Settings(settings = {}) {
    const {
      memory = WSL.MEMORY_LIMIT,
      processors = WSL.PROCESSORS,
      localhostForwarding = true
    } = settings;

    const configContent = `[wsl2]
memory=${memory}
processors=${processors}
localhostForwarding=${localhostForwarding}
`;

    const configPath = path.join(os.homedir(), '.wslconfig');
    await fs.writeFile(configPath, configContent, 'utf-8');

    // Restart WSL for changes to take effect
    await execAsync('wsl --shutdown');
  }

  // ==================== Utility Methods ====================

  /**
   * Sleep for specified milliseconds
   * @private
   * @param {number} ms - Milliseconds to sleep
   * @returns {Promise<void>}
   */
  _sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

module.exports = WSLManager;
