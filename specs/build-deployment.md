# Build & Deployment Specification

## Overview

This document defines the build process, packaging, installer creation, and distribution strategy for Silmari-Coworker on Windows.

## Build System

### electron-builder Configuration

**File**: `electron-builder.json`

```json
{
  "appId": "com.silmari.coworker",
  "productName": "Silmari-Coworker",
  "copyright": "Copyright © 2026",
  "directories": {
    "output": "dist",
    "buildResources": "build"
  },
  "files": [
    "src/**/*",
    "node_modules/**/*",
    "package.json"
  ],
  "extraFiles": [
    {
      "from": "scripts/setup-wsl-environment.sh",
      "to": "resources/scripts/setup-wsl-environment.sh"
    }
  ],
  "win": {
    "target": [
      {
        "target": "nsis",
        "arch": ["x64"]
      }
    ],
    "icon": "build/icon.ico",
    "artifactName": "${productName}-Setup-${version}.${ext}",
    "requestedExecutionLevel": "requireAdministrator"
  },
  "nsis": {
    "oneClick": false,
    "allowToChangeInstallationDirectory": true,
    "createDesktopShortcut": true,
    "createStartMenuShortcut": true,
    "shortcutName": "Silmari-Coworker",
    "include": "build/installer.nsh",
    "warningsAsErrors": false
  },
  "publish": null
}
```

### Package.json Scripts

```json
{
  "name": "silmari-coworker",
  "version": "0.1.0",
  "description": "AI-powered development assistant running in WSL2",
  "main": "src/main/index.js",
  "scripts": {
    "start": "electron .",
    "dev": "electron . --dev",
    "build": "electron-builder --win",
    "build:dir": "electron-builder --win --dir",
    "rebuild": "electron-rebuild",
    "lint": "eslint src/",
    "lint:fix": "eslint src/ --fix",
    "format": "prettier --write \"src/**/*.{js,jsx,json,css}\"",
    "test": "jest",
    "test:watch": "jest --watch",
    "clean": "rimraf dist",
    "prepack": "npm run clean && npm run rebuild",
    "pack": "electron-builder --win --dir",
    "dist": "npm run prepack && electron-builder --win"
  },
  "dependencies": {
    "electron": "^28.0.0",
    "electron-store": "^8.1.0",
    "ws": "^8.16.0"
  },
  "devDependencies": {
    "electron-builder": "^24.9.0",
    "@electron/rebuild": "^3.5.0",
    "eslint": "^8.56.0",
    "prettier": "^3.2.0",
    "jest": "^29.7.0",
    "rimraf": "^5.0.5"
  },
  "engines": {
    "node": ">=18.0.0",
    "npm": ">=9.0.0"
  }
}
```

## Build Process

### Development Build

**Purpose**: Quick builds for testing during development

```bash
# Start in development mode
npm run dev

# Or with Electron directly
electron . --dev
```

**Features**:
- Hot reload (manual restart)
- DevTools enabled
- Detailed logging
- No code signing
- No compression

### Production Build

**Purpose**: Optimized builds for distribution

```bash
# Full production build with installer
npm run dist

# Build without creating installer (faster for testing)
npm run build:dir
```

**Process**:
1. Clean previous builds
2. Rebuild native modules for Electron
3. Bundle application files
4. Optimize assets
5. Create ASAR archive
6. Generate installer
7. (Optional) Sign code
8. Create distribution package

### Build Steps Detail

#### 1. Pre-build

```javascript
// prebuild.js
const fs = require('fs');
const path = require('path');

console.log('Running pre-build tasks...');

// Ensure directories exist
const dirs = ['dist', 'build'];
dirs.forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Copy assets
fs.copyFileSync(
  'assets/icon.png',
  'build/icon.png'
);

// Generate version info
const packageJson = require('./package.json');
const buildInfo = {
  version: packageJson.version,
  buildDate: new Date().toISOString(),
  nodeVersion: process.version
};

fs.writeFileSync(
  'src/build-info.json',
  JSON.stringify(buildInfo, null, 2)
);

console.log('Pre-build complete');
```

#### 2. Native Module Rebuild

```bash
# Rebuild native modules for Electron
npm run rebuild

# Or manually
electron-rebuild -f -w ws
```

**Why**: Native Node modules need to be recompiled for Electron's Node version

#### 3. Asset Optimization

**Images**:
- Convert to appropriate formats
- Compress without quality loss
- Generate different sizes for icons

**Scripts**:
- Minify JavaScript (optional for Electron)
- Remove comments
- Tree shaking (if using bundler)

#### 4. ASAR Packaging

**Purpose**: Bundle application into single archive

```json
{
  "asar": true,
  "asarUnpack": [
    "**/node_modules/native-module/**/*"
  ]
}
```

**Benefits**:
- Faster startup
- Protects source code (mild obfuscation)
- Reduces file count

## Installer Configuration

### NSIS Installer

**Custom Script**: `build/installer.nsh`

```nsis
; Custom NSIS installer script

; Check Windows version
!macro customInit
  ${IfNot} ${AtLeastWin10}
    MessageBox MB_OK "Windows 10 version 19041 or later is required."
    Quit
  ${EndIf}
!macroend

; Check prerequisites
!macro customInstall
  ; Check if virtualization is enabled
  nsExec::ExecToLog 'systeminfo | find "Hyper-V"'
  Pop $0
  ${If} $0 != 0
    MessageBox MB_YESNO "Virtualization may not be enabled. WSL2 requires virtualization support. Continue anyway?" IDYES ContinueInstall
    Quit
    ContinueInstall:
  ${EndIf}
  
  ; Create shortcuts
  CreateShortcut "$DESKTOP\Silmari-Coworker.lnk" "$INSTDIR\Silmari-Coworker.exe"
!macroend

; Post-install actions
!macro customUnInit
  ; Clean up user data (prompt user)
  MessageBox MB_YESNO "Do you want to remove user data and settings?" IDNO SkipDataRemoval
    RMDir /r "$APPDATA\silmari-coworker"
  SkipDataRemoval:
!macroend
```

### Installer Features

**Welcome Screen**:
- Application name and version
- Brief description
- System requirements notice

**License Agreement**:
- Display license (if applicable)
- Require acceptance

**Installation Directory**:
- Default: `C:\Program Files\Silmari-Coworker`
- Allow customization

**Component Selection** (optional):
- Main application (required)
- Desktop shortcut (optional)
- Start menu shortcut (optional)

**Installation Progress**:
- File extraction progress
- Status messages

**Completion Screen**:
- Launch application checkbox
- View README option

## Code Signing

### Windows Code Signing

**Certificate Requirements**:
- Code signing certificate from trusted CA
- Valid for at least 1 year
- SHA-256 signature

**Configuration**:

```json
{
  "win": {
    "certificateFile": "path/to/certificate.pfx",
    "certificatePassword": "${env.CERTIFICATE_PASSWORD}",
    "signingHashAlgorithms": ["sha256"],
    "signDlls": true
  }
}
```

**Environment Variable**:
```bash
set CERTIFICATE_PASSWORD=your-secure-password
```

**Signing Process**:
1. Sign main executable
2. Sign DLL files
3. Sign installer
4. Verify signatures

**Verification**:
```bash
# Verify signature
signtool verify /pa dist/Silmari-Coworker-Setup-0.1.0.exe
```

## Versioning

### Semantic Versioning

Format: `MAJOR.MINOR.PATCH`

- **MAJOR**: Breaking changes
- **MINOR**: New features, backward compatible
- **PATCH**: Bug fixes, backward compatible

**Examples**:
- `0.1.0` - Initial development release
- `0.2.0` - Added new features
- `0.2.1` - Bug fixes
- `1.0.0` - First stable release

### Version Management

```javascript
// update-version.js
const fs = require('fs');
const path = require('path');

function updateVersion(newVersion) {
  // Update package.json
  const packagePath = path.join(__dirname, 'package.json');
  const packageJson = require(packagePath);
  packageJson.version = newVersion;
  fs.writeFileSync(packagePath, JSON.stringify(packageJson, null, 2));
  
  // Update version in code
  const versionPath = path.join(__dirname, 'src/version.js');
  fs.writeFileSync(versionPath, `export const VERSION = '${newVersion}';\n`);
  
  console.log(`Version updated to ${newVersion}`);
}

// Usage: node update-version.js 0.2.0
const newVersion = process.argv[2];
if (newVersion) {
  updateVersion(newVersion);
}
```

## Distribution

### Distribution Channels

**1. Direct Download**:
- Host installer on website
- Provide download link
- Include checksum (SHA-256)

**2. GitHub Releases** (recommended):
- Create release tag
- Upload installer as asset
- Automatic changelog generation

**3. Microsoft Store** (future):
- Submit MSIX package
- Microsoft approval process
- Automatic updates

### Release Process

**Step-by-step**:

1. **Prepare Release**
   ```bash
   # Update version
   npm version minor  # or major, patch
   
   # Update changelog
   git add CHANGELOG.md
   ```

2. **Build Release**
   ```bash
   # Clean build
   npm run clean
   
   # Build with signing
   npm run dist
   ```

3. **Test Installer**
   - Install on clean Windows system
   - Verify all features work
   - Test uninstall process

4. **Create Release Tag**
   ```bash
   git tag -a v0.1.0 -m "Release version 0.1.0"
   git push origin v0.1.0
   ```

5. **Upload to GitHub**
   ```bash
   gh release create v0.1.0 \
     dist/Silmari-Coworker-Setup-0.1.0.exe \
     --title "Silmari-Coworker v0.1.0" \
     --notes-file RELEASE_NOTES.md
   ```

6. **Generate Checksum**
   ```bash
   certutil -hashfile dist/Silmari-Coworker-Setup-0.1.0.exe SHA256
   ```

### Release Artifacts

**Files to distribute**:
- `Silmari-Coworker-Setup-0.1.0.exe` - Installer
- `Silmari-Coworker-Setup-0.1.0.exe.blockmap` - Update metadata
- `CHECKSUM.txt` - SHA-256 checksums
- `RELEASE_NOTES.md` - Release notes

## Continuous Integration

### GitHub Actions Workflow

**File**: `.github/workflows/build.yml`

```yaml
name: Build

on:
  push:
    branches: [ main, develop ]
  pull_request:
    branches: [ main ]
  release:
    types: [ created ]

jobs:
  build:
    runs-on: windows-latest
    
    steps:
    - name: Checkout code
      uses: actions/checkout@v3
    
    - name: Setup Node.js
      uses: actions/setup-node@v3
      with:
        node-version: '20'
        cache: 'npm'
    
    - name: Install dependencies
      run: npm ci
    
    - name: Lint
      run: npm run lint
    
    - name: Run tests
      run: npm test
    
    - name: Build application
      run: npm run dist
      env:
        CERTIFICATE_PASSWORD: ${{ secrets.CERTIFICATE_PASSWORD }}
    
    - name: Upload artifacts
      uses: actions/upload-artifact@v3
      with:
        name: installer
        path: dist/*.exe
    
    - name: Upload to release
      if: github.event_name == 'release'
      uses: softprops/action-gh-release@v1
      with:
        files: |
          dist/*.exe
          dist/*.blockmap
      env:
        GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
```

## Auto-Update (Future)

### Update Server Configuration

```javascript
// Update configuration
const { autoUpdater } = require('electron-updater');

autoUpdater.setFeedURL({
  provider: 'github',
  owner: 'your-username',
  repo: 'silmari-coworker'
});

// Check for updates
autoUpdater.checkForUpdatesAndNotify();
```

### Update Flow

1. Application checks for updates on startup
2. Download update in background
3. Notify user when ready
4. Install on next restart

## Build Optimization

### Size Reduction

**Techniques**:
1. Remove dev dependencies from production
2. Use ASAR packaging
3. Exclude unnecessary files
4. Compress assets

**electron-builder config**:
```json
{
  "files": [
    "!**/*.map",
    "!**/*.md",
    "!**/test/**",
    "!**/{docs,examples}/**"
  ]
}
```

### Performance Optimization

**Startup Time**:
- Lazy load modules
- Use V8 snapshots
- Minimize synchronous operations

**Resource Usage**:
- Limit memory usage
- Optimize image assets
- Use efficient data structures

## Quality Assurance

### Pre-release Checklist

- [ ] All tests passing
- [ ] Linting errors resolved
- [ ] Version number updated
- [ ] Changelog updated
- [ ] Release notes prepared
- [ ] Code signed
- [ ] Installer tested on clean system
- [ ] WSL2 setup tested
- [ ] Uninstall tested
- [ ] Documentation updated
- [ ] Screenshots updated (if UI changed)

### Build Verification

```bash
# Verify build integrity
certutil -hashfile dist/Silmari-Coworker-Setup-0.1.0.exe SHA256

# Check file size
dir dist/Silmari-Coworker-Setup-0.1.0.exe

# Verify signature
signtool verify /pa dist/Silmari-Coworker-Setup-0.1.0.exe
```

## Documentation

### Build Documentation

**README.md** sections:
- System requirements
- Installation instructions
- Building from source
- Troubleshooting

**BUILDING.md**:
- Detailed build instructions
- Prerequisites
- Build script explanations
- Common issues and solutions

## Troubleshooting

### Common Build Issues

**Issue**: Native module rebuild fails
**Solution**: Install Windows Build Tools
```bash
npm install --global windows-build-tools
```

**Issue**: Code signing fails
**Solution**: Verify certificate is valid and password is correct

**Issue**: Installer too large
**Solution**: Exclude unnecessary files, optimize assets

**Issue**: Application won't start after build
**Solution**: Check for missing dependencies, verify ASAR packing
