'use strict';

const { EventEmitter } = require('events');
const { promisify } = require('util');
const { exec, spawn } = require('child_process');
const fs = require('fs').promises;
const path = require('path');
const os = require('os');

// Mock child_process
jest.mock('child_process');

// Mock fs promises
jest.mock('fs', () => ({
  promises: {
    readFile: jest.fn(),
    writeFile: jest.fn(),
    access: jest.fn(),
    chmod: jest.fn(),
    copyFile: jest.fn()
  }
}));

const {
  WSL2Error,
  createWSL2Error,
  ERROR_CODES
} = require('../../common/errors');
const { WSL_EVENTS } = require('../../common/events');
const { validateUsername, validatePassword } = require('../../common/validators');
const { WSL, TIMEOUTS } = require('../../common/constants');

// Will be imported after implementation
let WSLManager;

describe('WSLManager', () => {
  let wslManager;
  let mockExecAsync;
  let mockSpawn;

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Mock execAsync
    mockExecAsync = jest.fn();
    exec.mockImplementation((cmd, callback) => {
      mockExecAsync(cmd)
        .then(result => callback(null, result))
        .catch(err => callback(err));
    });

    // Mock spawn
    mockSpawn = jest.fn();
    spawn.mockImplementation((...args) => mockSpawn(...args));

    // Import WSLManager (will be implemented)
    try {
      WSLManager = require('../wsl-manager');
      wslManager = new WSLManager();
    } catch (err) {
      // WSLManager doesn't exist yet - tests will fail until implemented
    }
  });

  afterEach(() => {
    if (wslManager && typeof wslManager.removeAllListeners === 'function') {
      wslManager.removeAllListeners();
    }
  });

  describe('initialization', () => {
    it('should create a WSLManager instance', () => {
      expect(wslManager).toBeDefined();
    });

    it('should be an EventEmitter', () => {
      expect(wslManager).toBeInstanceOf(EventEmitter);
    });
  });

  describe('detection methods', () => {
    describe('isWSLInstalled', () => {
      it('should return true when WSL is installed', async () => {
        mockExecAsync.mockResolvedValue({
          stdout: 'WSL version: 2.0.0.0',
          stderr: ''
        });

        const result = await wslManager.isWSLInstalled();
        expect(result).toBe(true);
        expect(mockExecAsync).toHaveBeenCalledWith(expect.stringContaining('wsl --status'));
      });

      it('should return false when WSL is not installed', async () => {
        mockExecAsync.mockRejectedValue({
          code: 'ENOENT',
          message: 'Command not found'
        });

        const result = await wslManager.isWSLInstalled();
        expect(result).toBe(false);
      });

      it('should return false on access denied', async () => {
        mockExecAsync.mockRejectedValue({
          code: 'EACCES',
          message: 'Access denied'
        });

        const result = await wslManager.isWSLInstalled();
        expect(result).toBe(false);
      });
    });

    describe('isWSL2Enabled', () => {
      it('should return true when WSL2 is enabled', async () => {
        mockExecAsync.mockResolvedValue({
          stdout: 'Default Version: 2\nWSL 2 kernel version: 5.10.0',
          stderr: ''
        });

        const result = await wslManager.isWSL2Enabled();
        expect(result).toBe(true);
      });

      it('should return false when only WSL1 is available', async () => {
        mockExecAsync.mockResolvedValue({
          stdout: 'Default Version: 1',
          stderr: ''
        });

        const result = await wslManager.isWSL2Enabled();
        expect(result).toBe(false);
      });

      it('should return false when WSL is not installed', async () => {
        mockExecAsync.mockRejectedValue({
          code: 'ENOENT'
        });

        const result = await wslManager.isWSL2Enabled();
        expect(result).toBe(false);
      });
    });

    describe('getWSLVersion', () => {
      it('should return WSL version string', async () => {
        mockExecAsync.mockResolvedValue({
          stdout: 'WSL version: 2.0.0.0\nKernel version: 5.10.102.1',
          stderr: ''
        });

        const result = await wslManager.getWSLVersion();
        expect(result).toContain('2.0.0.0');
      });

      it('should throw error when WSL is not installed', async () => {
        mockExecAsync.mockRejectedValue({
          code: 'ENOENT',
          message: 'wsl not found'
        });

        await expect(wslManager.getWSLVersion()).rejects.toThrow();
      });
    });

    describe('listDistributions', () => {
      it('should parse and return distribution list', async () => {
        mockExecAsync.mockResolvedValue({
          stdout: `  NAME            STATE           VERSION
* Ubuntu          Running         2
  Ubuntu-20.04    Stopped         2
  Debian          Stopped         1`,
          stderr: ''
        });

        const result = await wslManager.listDistributions();
        expect(result).toHaveLength(3);
        expect(result[0]).toMatchObject({
          name: 'Ubuntu',
          state: 'Running',
          version: 2,
          isDefault: true
        });
        expect(result[1]).toMatchObject({
          name: 'Ubuntu-20.04',
          state: 'Stopped',
          version: 2,
          isDefault: false
        });
      });

      it('should return empty array when no distributions installed', async () => {
        mockExecAsync.mockResolvedValue({
          stdout: '  NAME            STATE           VERSION',
          stderr: ''
        });

        const result = await wslManager.listDistributions();
        expect(result).toEqual([]);
      });

      it('should handle distribution names with spaces', async () => {
        mockExecAsync.mockResolvedValue({
          stdout: `  NAME                STATE           VERSION
* Ubuntu-22.04 LTS    Running         2`,
          stderr: ''
        });

        const result = await wslManager.listDistributions();
        expect(result).toHaveLength(1);
        expect(result[0].name).toBe('Ubuntu-22.04 LTS');
      });
    });
  });

  describe('installation methods', () => {
    describe('installWSL2', () => {
      it('should install WSL2 successfully', async () => {
        const mockProcess = new EventEmitter();
        mockProcess.stdout = new EventEmitter();
        mockProcess.stderr = new EventEmitter();
        mockSpawn.mockReturnValue(mockProcess);

        const installPromise = wslManager.installWSL2();

        // Simulate progress
        setTimeout(() => {
          mockProcess.stdout.emit('data', Buffer.from('Installing...'));
          mockProcess.emit('close', 0);
        }, 10);

        await installPromise;
        expect(mockSpawn).toHaveBeenCalledWith(
          'wsl',
          ['--install', '--no-distribution'],
          expect.objectContaining({ shell: true })
        );
      });

      it('should emit install-progress events', async () => {
        const mockProcess = new EventEmitter();
        mockProcess.stdout = new EventEmitter();
        mockProcess.stderr = new EventEmitter();
        mockSpawn.mockReturnValue(mockProcess);

        const progressMessages = [];
        wslManager.on(WSL_EVENTS.INSTALL_PROGRESS, (msg) => {
          progressMessages.push(msg);
        });

        const installPromise = wslManager.installWSL2();

        setTimeout(() => {
          mockProcess.stdout.emit('data', Buffer.from('Step 1'));
          mockProcess.stdout.emit('data', Buffer.from('Step 2'));
          mockProcess.emit('close', 0);
        }, 10);

        await installPromise;
        expect(progressMessages).toContain('Step 1');
        expect(progressMessages).toContain('Step 2');
      });

      it('should emit reboot-required event when needed', async () => {
        const mockProcess = new EventEmitter();
        mockProcess.stdout = new EventEmitter();
        mockProcess.stderr = new EventEmitter();
        mockSpawn.mockReturnValue(mockProcess);

        mockExecAsync.mockResolvedValue({
          stdout: 'Reboot required',
          stderr: ''
        });

        const rebootEmitted = new Promise((resolve) => {
          wslManager.on(WSL_EVENTS.REBOOT_REQUIRED, () => resolve(true));
        });

        const installPromise = wslManager.installWSL2();

        setTimeout(() => {
          mockProcess.emit('close', 0);
        }, 10);

        await installPromise;
        await expect(rebootEmitted).resolves.toBe(true);
      });

      it('should throw error on installation failure', async () => {
        const mockProcess = new EventEmitter();
        mockProcess.stdout = new EventEmitter();
        mockProcess.stderr = new EventEmitter();
        mockSpawn.mockReturnValue(mockProcess);

        const installPromise = wslManager.installWSL2();

        setTimeout(() => {
          mockProcess.stderr.emit('data', Buffer.from('Error occurred'));
          mockProcess.emit('close', 1);
        }, 10);

        await expect(installPromise).rejects.toThrow();
      });
    });

    describe('installUbuntu', () => {
      it('should install Ubuntu successfully', async () => {
        // Mock listDistributions to show Ubuntu not installed
        mockExecAsync.mockResolvedValueOnce({
          stdout: '  NAME            STATE           VERSION',
          stderr: ''
        });

        const mockProcess = new EventEmitter();
        mockProcess.stdout = new EventEmitter();
        mockProcess.stderr = new EventEmitter();
        mockSpawn.mockReturnValue(mockProcess);

        const installPromise = wslManager.installUbuntu();

        setTimeout(() => {
          mockProcess.stdout.emit('data', Buffer.from('Downloading Ubuntu...'));
          mockProcess.emit('close', 0);
        }, 10);

        await installPromise;
        expect(mockSpawn).toHaveBeenCalledWith(
          'wsl',
          ['--install', '-d', 'Ubuntu'],
          expect.any(Object)
        );
      });

      it('should throw error if Ubuntu already installed', async () => {
        mockExecAsync.mockResolvedValue({
          stdout: `  NAME            STATE           VERSION
* Ubuntu          Running         2`,
          stderr: ''
        });

        await expect(wslManager.installUbuntu()).rejects.toThrow('Ubuntu is already installed');
      });

      it('should emit distro-installed event on success', async () => {
        mockExecAsync.mockResolvedValue({
          stdout: '  NAME            STATE           VERSION',
          stderr: ''
        });

        const mockProcess = new EventEmitter();
        mockProcess.stdout = new EventEmitter();
        mockProcess.stderr = new EventEmitter();
        mockSpawn.mockReturnValue(mockProcess);

        const distroInstalled = new Promise((resolve) => {
          wslManager.on(WSL_EVENTS.DISTRO_INSTALLED, (name) => resolve(name));
        });

        const installPromise = wslManager.installUbuntu();

        setTimeout(() => {
          mockProcess.emit('close', 0);
        }, 10);

        await installPromise;
        await expect(distroInstalled).resolves.toBe('Ubuntu');
      });
    });

    describe('checkRebootRequired', () => {
      it('should return true when reboot is required', async () => {
        mockExecAsync.mockResolvedValue({
          stdout: 'Please restart your machine',
          stderr: ''
        });

        const result = await wslManager.checkRebootRequired();
        expect(result).toBe(true);
      });

      it('should return false when no reboot needed', async () => {
        mockExecAsync.mockResolvedValue({
          stdout: 'Installation complete',
          stderr: ''
        });

        const result = await wslManager.checkRebootRequired();
        expect(result).toBe(false);
      });
    });
  });

  describe('lifecycle methods', () => {
    describe('startDistribution', () => {
      it('should start a stopped distribution', async () => {
        mockExecAsync.mockResolvedValue({
          stdout: 'Starting',
          stderr: ''
        });

        await wslManager.startDistribution('Ubuntu');
        expect(mockExecAsync).toHaveBeenCalled();
      });

      it('should not error if distribution is already running', async () => {
        mockExecAsync.mockResolvedValue({
          stdout: 'Running',
          stderr: ''
        });

        await expect(wslManager.startDistribution('Ubuntu')).resolves.not.toThrow();
      });
    });

    describe('stopDistribution', () => {
      it('should stop a running distribution', async () => {
        mockExecAsync.mockResolvedValue({ stdout: '', stderr: '' });

        await wslManager.stopDistribution('Ubuntu');
        expect(mockExecAsync).toHaveBeenCalledWith(
          expect.stringContaining('wsl --terminate Ubuntu')
        );
      });

      it('should emit distribution-stopped event', async () => {
        mockExecAsync.mockResolvedValue({ stdout: '', stderr: '' });

        const stoppedEvent = new Promise((resolve) => {
          wslManager.on(WSL_EVENTS.DISTRIBUTION_STOPPED, (name) => resolve(name));
        });

        await wslManager.stopDistribution('Ubuntu');
        await expect(stoppedEvent).resolves.toBe('Ubuntu');
      });
    });

    describe('terminateDistribution', () => {
      it('should terminate a distribution', async () => {
        mockExecAsync.mockResolvedValue({ stdout: '', stderr: '' });

        await wslManager.terminateDistribution('Ubuntu');
        expect(mockExecAsync).toHaveBeenCalledWith(
          expect.stringContaining('wsl --terminate Ubuntu')
        );
      });

      it('should handle non-existent distribution', async () => {
        mockExecAsync.mockRejectedValue({
          message: 'distribution not found'
        });

        await expect(wslManager.terminateDistribution('NonExistent')).rejects.toThrow();
      });
    });
  });

  describe('health methods', () => {
    describe('checkDistributionHealth', () => {
      it('should return true for healthy distribution', async () => {
        mockExecAsync.mockResolvedValue({
          stdout: 'healthy\n',
          stderr: ''
        });

        const result = await wslManager.checkDistributionHealth('Ubuntu');
        expect(result).toBe(true);
      });

      it('should return false for unhealthy distribution', async () => {
        mockExecAsync.mockRejectedValue(new Error('Command failed'));

        const result = await wslManager.checkDistributionHealth('Ubuntu');
        expect(result).toBe(false);
      });

      it('should use health check timeout from constants', async () => {
        mockExecAsync.mockImplementation(() => new Promise((resolve) => {
          setTimeout(() => resolve({ stdout: 'healthy', stderr: '' }), 1000);
        }));

        const result = await wslManager.checkDistributionHealth('Ubuntu');
        expect(result).toBe(true);
      });
    });

    describe('getDistributionStatus', () => {
      it('should return Running for active distribution', async () => {
        mockExecAsync.mockResolvedValue({
          stdout: `  NAME            STATE           VERSION
* Ubuntu          Running         2`,
          stderr: ''
        });

        const result = await wslManager.getDistributionStatus('Ubuntu');
        expect(result).toBe('Running');
      });

      it('should return Stopped for inactive distribution', async () => {
        mockExecAsync.mockResolvedValue({
          stdout: `  NAME            STATE           VERSION
  Ubuntu          Stopped         2`,
          stderr: ''
        });

        const result = await wslManager.getDistributionStatus('Ubuntu');
        expect(result).toBe('Stopped');
      });

      it('should throw error for non-existent distribution', async () => {
        mockExecAsync.mockResolvedValue({
          stdout: '  NAME            STATE           VERSION',
          stderr: ''
        });

        await expect(wslManager.getDistributionStatus('NonExistent')).rejects.toThrow('Distribution not found');
      });
    });

    describe('recoverDistribution', () => {
      it('should recover a distribution successfully', async () => {
        mockExecAsync
          .mockResolvedValueOnce({ stdout: '', stderr: '' }) // terminate
          .mockResolvedValueOnce({ stdout: 'Starting', stderr: '' }) // start
          .mockResolvedValueOnce({ stdout: 'healthy', stderr: '' }); // health check

        const recoveryStarted = new Promise((resolve) => {
          wslManager.on(WSL_EVENTS.RECOVERY_STARTED, (name) => resolve(name));
        });

        const recoveryComplete = new Promise((resolve) => {
          wslManager.on(WSL_EVENTS.RECOVERY_COMPLETE, (name) => resolve(name));
        });

        await wslManager.recoverDistribution('Ubuntu');

        await expect(recoveryStarted).resolves.toBe('Ubuntu');
        await expect(recoveryComplete).resolves.toBe('Ubuntu');
      });

      it('should emit recovery-failed on failure', async () => {
        mockExecAsync
          .mockResolvedValueOnce({ stdout: '', stderr: '' }) // terminate
          .mockRejectedValueOnce(new Error('Start failed')); // start fails

        const recoveryFailed = new Promise((resolve) => {
          wslManager.on(WSL_EVENTS.RECOVERY_FAILED, (name, error) => resolve({ name, error }));
        });

        await expect(wslManager.recoverDistribution('Ubuntu')).rejects.toThrow();

        const result = await recoveryFailed;
        expect(result.name).toBe('Ubuntu');
        expect(result.error).toBeDefined();
      });
    });
  });

  describe('execution methods', () => {
    describe('executeCommand', () => {
      it('should execute command in distribution', async () => {
        mockExecAsync.mockResolvedValue({
          stdout: 'command output',
          stderr: ''
        });

        const result = await wslManager.executeCommand('Ubuntu', 'echo "test"');
        expect(result.stdout).toBe('command output');
        expect(mockExecAsync).toHaveBeenCalledWith(
          expect.stringContaining('wsl -d Ubuntu')
        );
      });

      it('should execute command as root when asRoot option is true', async () => {
        mockExecAsync.mockResolvedValue({
          stdout: 'root output',
          stderr: ''
        });

        await wslManager.executeCommand('Ubuntu', 'apt-get update', { asRoot: true });
        expect(mockExecAsync).toHaveBeenCalledWith(
          expect.stringContaining('wsl -d Ubuntu -u root')
        );
      });

      it('should execute command as specific user when asUser option is provided', async () => {
        mockExecAsync.mockResolvedValue({
          stdout: 'user output',
          stderr: ''
        });

        await wslManager.executeCommand('Ubuntu', 'whoami', { asUser: 'testuser' });
        expect(mockExecAsync).toHaveBeenCalledWith(
          expect.stringContaining('wsl -d Ubuntu -u testuser')
        );
      });

      it('should handle command timeout', async () => {
        mockExecAsync.mockImplementation(() => new Promise(() => {})); // never resolves

        await expect(
          wslManager.executeCommand('Ubuntu', 'sleep 100', { timeout: 100 })
        ).rejects.toThrow();
      });

      it('should return spawned process when streamOutput is true', async () => {
        const mockProcess = new EventEmitter();
        mockProcess.stdout = new EventEmitter();
        mockProcess.stderr = new EventEmitter();
        mockSpawn.mockReturnValue(mockProcess);

        const result = wslManager.executeCommand('Ubuntu', 'echo test', { streamOutput: true });
        expect(result).toBe(mockProcess);
      });
    });

    describe('executeScript', () => {
      it('should execute script in distribution', async () => {
        fs.readFile.mockResolvedValue('#!/bin/bash\necho "script"');
        mockExecAsync.mockResolvedValue({
          stdout: 'script output',
          stderr: ''
        });

        const result = await wslManager.executeScript('Ubuntu', '/path/to/script.sh');
        expect(result.stdout).toBe('script output');
      });

      it('should execute script as root when asRoot option is true', async () => {
        fs.readFile.mockResolvedValue('#!/bin/bash\necho "script"');
        mockExecAsync.mockResolvedValue({
          stdout: 'root script output',
          stderr: ''
        });

        await wslManager.executeScript('Ubuntu', '/path/to/script.sh', { asRoot: true });
        expect(mockExecAsync).toHaveBeenCalledWith(
          expect.stringContaining('wsl -d Ubuntu -u root')
        );
      });
    });
  });

  describe('user management methods', () => {
    describe('createWSLUser', () => {
      it('should create a valid WSL user', async () => {
        // Mock all commands in the createWSLUser flow
        mockExecAsync
          .mockRejectedValueOnce({ code: 1, message: 'user not found' }) // checkUserExists (id command fails)
          .mockResolvedValueOnce({ stdout: 'User created', stderr: '' }) // useradd
          .mockResolvedValueOnce({ stdout: '', stderr: '' }) // chpasswd
          .mockResolvedValueOnce({ stdout: '', stderr: '' }) // usermod
          .mockResolvedValueOnce({ stdout: '', stderr: '' }) // setDefaultUser - write wsl.conf
          .mockResolvedValueOnce({ stdout: '', stderr: '' }) // terminateDistribution
          .mockResolvedValueOnce({ stdout: 'Starting', stderr: '' }); // startDistribution

        const result = await wslManager.createWSLUser('Ubuntu', 'testuser', 'password123');
        expect(result).toMatchObject({
          username: 'testuser',
          homeDirectory: '/home/testuser',
          groups: expect.arrayContaining(['sudo']),
          shell: '/bin/bash'
        });
      });

      it('should validate username', async () => {
        await expect(
          wslManager.createWSLUser('Ubuntu', 'invalid user', 'password123')
        ).rejects.toThrow('Username can only contain');
      });

      it('should validate password', async () => {
        await expect(
          wslManager.createWSLUser('Ubuntu', 'testuser', 'short')
        ).rejects.toThrow();
      });

      it('should reject reserved usernames', async () => {
        await expect(
          wslManager.createWSLUser('Ubuntu', 'root', 'password123')
        ).rejects.toThrow();
      });

      it('should throw error if user already exists', async () => {
        mockExecAsync.mockResolvedValue({
          stdout: 'uid=1000(testuser)',
          stderr: ''
        });

        await expect(
          wslManager.createWSLUser('Ubuntu', 'testuser', 'password123')
        ).rejects.toThrow('already exists');
      });
    });

    describe('setDefaultUser', () => {
      it('should set default user in wsl.conf', async () => {
        mockExecAsync
          .mockResolvedValueOnce({ stdout: '', stderr: '' }) // write wsl.conf
          .mockResolvedValueOnce({ stdout: '', stderr: '' }) // terminate
          .mockResolvedValueOnce({ stdout: '', stderr: '' }); // start

        await wslManager.setDefaultUser('Ubuntu', 'testuser');
        expect(mockExecAsync).toHaveBeenCalledWith(
          expect.stringContaining('/etc/wsl.conf')
        );
      });

      it('should restart distribution after setting default user', async () => {
        mockExecAsync
          .mockResolvedValueOnce({ stdout: '', stderr: '' }) // write
          .mockResolvedValueOnce({ stdout: '', stderr: '' }) // terminate
          .mockResolvedValueOnce({ stdout: '', stderr: '' }); // start

        await wslManager.setDefaultUser('Ubuntu', 'testuser');
        expect(mockExecAsync).toHaveBeenCalledWith(
          expect.stringContaining('wsl --terminate')
        );
      });
    });

    describe('checkUserExists', () => {
      it('should return true if user exists', async () => {
        mockExecAsync.mockResolvedValue({
          stdout: 'uid=1000(testuser)',
          stderr: ''
        });

        const result = await wslManager.checkUserExists('Ubuntu', 'testuser');
        expect(result).toBe(true);
      });

      it('should return false if user does not exist', async () => {
        mockExecAsync.mockRejectedValue({
          code: 1,
          message: 'no such user'
        });

        const result = await wslManager.checkUserExists('Ubuntu', 'testuser');
        expect(result).toBe(false);
      });
    });
  });

  describe('bootstrap methods', () => {
    describe('bootstrapEnvironment', () => {
      it('should bootstrap WSL environment', async () => {
        fs.access.mockResolvedValue();
        fs.readFile.mockResolvedValue('#!/bin/bash\necho "setup"');
        
        mockExecAsync
          .mockResolvedValueOnce({ stdout: '', stderr: '' }) // copyFile
          .mockResolvedValueOnce({ stdout: '', stderr: '' }); // chmod

        const mockProcess = new EventEmitter();
        mockProcess.stdout = new EventEmitter();
        mockProcess.stderr = new EventEmitter();
        mockSpawn.mockReturnValue(mockProcess);

        const bootstrapPromise = wslManager.bootstrapEnvironment('Ubuntu', 'testuser');

        setTimeout(() => {
          mockProcess.stdout.emit('data', Buffer.from('Installing Node.js...'));
          mockProcess.emit('close', 0);
        }, 10);

        await bootstrapPromise;
        expect(mockSpawn).toHaveBeenCalled();
      });

      it('should emit bootstrap-progress events', async () => {
        fs.access.mockResolvedValue();
        fs.readFile.mockResolvedValue('#!/bin/bash\necho "setup"');
        
        mockExecAsync
          .mockResolvedValue({ stdout: '', stderr: '' });

        const mockProcess = new EventEmitter();
        mockProcess.stdout = new EventEmitter();
        mockProcess.stderr = new EventEmitter();
        mockSpawn.mockReturnValue(mockProcess);

        const progressMessages = [];
        wslManager.on(WSL_EVENTS.BOOTSTRAP_PROGRESS, (msg) => {
          progressMessages.push(msg);
        });

        const bootstrapPromise = wslManager.bootstrapEnvironment('Ubuntu', 'testuser');

        setTimeout(() => {
          mockProcess.stdout.emit('data', Buffer.from('Step 1\n'));
          mockProcess.stdout.emit('data', Buffer.from('Step 2\n'));
          mockProcess.emit('close', 0);
        }, 10);

        await bootstrapPromise;
        expect(progressMessages).toContain('Step 1\n');
        expect(progressMessages).toContain('Step 2\n');
      });

      it('should emit bootstrap-complete on success', async () => {
        fs.access.mockResolvedValue();
        fs.readFile.mockResolvedValue('#!/bin/bash\necho "setup"');
        mockExecAsync.mockResolvedValue({ stdout: '', stderr: '' });

        const mockProcess = new EventEmitter();
        mockProcess.stdout = new EventEmitter();
        mockProcess.stderr = new EventEmitter();
        mockSpawn.mockReturnValue(mockProcess);

        const completeEvent = new Promise((resolve) => {
          wslManager.on(WSL_EVENTS.BOOTSTRAP_COMPLETE, () => resolve(true));
        });

        const bootstrapPromise = wslManager.bootstrapEnvironment('Ubuntu', 'testuser');

        setTimeout(() => {
          mockProcess.emit('close', 0);
        }, 10);

        await bootstrapPromise;
        await expect(completeEvent).resolves.toBe(true);
      });

      it('should throw error on bootstrap failure', async () => {
        fs.access.mockResolvedValue();
        fs.readFile.mockResolvedValue('#!/bin/bash\necho "setup"');
        mockExecAsync.mockResolvedValue({ stdout: '', stderr: '' });

        const mockProcess = new EventEmitter();
        mockProcess.stdout = new EventEmitter();
        mockProcess.stderr = new EventEmitter();
        mockSpawn.mockReturnValue(mockProcess);

        const bootstrapPromise = wslManager.bootstrapEnvironment('Ubuntu', 'testuser');

        setTimeout(() => {
          mockProcess.stderr.emit('data', Buffer.from('Error!'));
          mockProcess.emit('close', 1);
        }, 10);

        await expect(bootstrapPromise).rejects.toThrow('Bootstrap failed');
      });
    });

    describe('copyFileToWSL', () => {
      it('should copy file to WSL distribution', async () => {
        fs.access.mockResolvedValue();
        fs.readFile.mockResolvedValue('file content');
        mockExecAsync.mockResolvedValue({ stdout: '', stderr: '' });

        await wslManager.copyFileToWSL('Ubuntu', '/local/path/file.txt', '/wsl/path/file.txt');
        expect(mockExecAsync).toHaveBeenCalled();
      });

      it('should throw error if source file does not exist', async () => {
        fs.access.mockRejectedValue(new Error('ENOENT'));

        await expect(
          wslManager.copyFileToWSL('Ubuntu', '/nonexistent/file.txt', '/wsl/path/file.txt')
        ).rejects.toThrow();
      });

      it('should validate path for traversal attacks', async () => {
        fs.access.mockResolvedValue();

        await expect(
          wslManager.copyFileToWSL('Ubuntu', '/local/path/file.txt', '/../../../etc/passwd')
        ).rejects.toThrow();
      });
    });
  });

  describe('configuration methods', () => {
    describe('setDefaultDistribution', () => {
      it('should set default WSL distribution', async () => {
        mockExecAsync.mockResolvedValue({ stdout: '', stderr: '' });

        await wslManager.setDefaultDistribution('Ubuntu');
        expect(mockExecAsync).toHaveBeenCalledWith(
          expect.stringContaining('wsl --set-default Ubuntu')
        );
      });
    });

    describe('configureWSL2Settings', () => {
      it('should write .wslconfig file', async () => {
        fs.writeFile.mockResolvedValue();
        mockExecAsync.mockResolvedValue({ stdout: '', stderr: '' });

        await wslManager.configureWSL2Settings({
          memory: '4GB',
          processors: 2,
          localhostForwarding: true
        });

        expect(fs.writeFile).toHaveBeenCalled();
        const callArgs = fs.writeFile.mock.calls[0];
        expect(callArgs[0]).toContain('.wslconfig');
        expect(callArgs[1]).toContain('memory=4GB');
      });

      it('should shutdown WSL after config change', async () => {
        fs.writeFile.mockResolvedValue();
        mockExecAsync.mockResolvedValue({ stdout: '', stderr: '' });

        await wslManager.configureWSL2Settings({ memory: '4GB' });
        expect(mockExecAsync).toHaveBeenCalledWith(
          expect.stringContaining('wsl --shutdown')
        );
      });
    });
  });

  describe('error handling', () => {
    it('should throw WSL2Error for WSL-specific errors', async () => {
      mockExecAsync.mockRejectedValue({
        code: 'ENOENT',
        message: 'wsl not found'
      });

      await expect(wslManager.getWSLVersion()).rejects.toThrow(WSL2Error);
    });

    it('should sanitize error messages', async () => {
      mockExecAsync.mockRejectedValue({
        message: 'Password: secret123 failed'
      });

      try {
        await wslManager.executeCommand('Ubuntu', 'test');
        throw new Error('Should have thrown an error');
      } catch (err) {
        expect(err.message).not.toContain('secret123');
        expect(err.message).toContain('[REDACTED]');
      }
    });
  });
});
