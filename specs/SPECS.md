# Silmari-Coworker Specifications

## Overview

Silmari-Coworker is an Electron desktop application for Windows that automatically provisions a WSL2 Ubuntu environment on first run and provides a GUI wrapper for Claude Dev running inside WSL2, leveraging Linux file permissions for better security.

## Purpose

This application bridges the gap between Windows users and Linux-based development tools, specifically providing a secure and user-friendly interface to Claude Dev while maintaining proper file permissions and isolation through WSL2.

## Specification Documents

| Domain | Document | Description |
|--------|----------|-------------|
| **System Architecture** | [architecture.md](./architecture.md) | Overall system design, component relationships, and architectural patterns |
| **Technology Stack** | [technology-stack.md](./technology-stack.md) | Technologies, frameworks, libraries, and tools used |
| **WSL2 Management** | [wsl2-management.md](./wsl2-management.md) | WSL2 detection, installation, configuration, and lifecycle management |
| **User Management** | [user-management.md](./user-management.md) | WSL2 user creation, authentication, and credential storage |
| **Security** | [security.md](./security.md) | Security considerations, file permissions, credential management |
| **Communication Bridge** | [communication-bridge.md](./communication-bridge.md) | IPC and WebSocket communication between Electron and WSL2 |
| **User Interface** | [user-interface.md](./user-interface.md) | UI components, setup wizard, and main application interface |
| **Configuration Management** | [configuration-management.md](./configuration-management.md) | Application settings, state persistence, and preferences |
| **Application Lifecycle** | [application-lifecycle.md](./application-lifecycle.md) | Startup, shutdown, and state transitions |
| **Build & Deployment** | [build-deployment.md](./build-deployment.md) | Build process, installer creation, and distribution |
| **Testing Strategy** | [testing-strategy.md](./testing-strategy.md) | Testing approach, test cases, and quality assurance |
| **Project Structure** | [project-structure.md](./project-structure.md) | File organization, directory layout, and module structure |

## Quick Reference

### Key Features
- **Automated WSL2 Setup**: First-run wizard installs and configures WSL2 Ubuntu
- **User Creation**: Guided user account creation for WSL2 environment
- **Secure Isolation**: Claude Dev runs in WSL2 with Linux file permissions
- **GUI Wrapper**: User-friendly interface for interacting with Claude Dev
- **Seamless Communication**: Real-time bidirectional communication between Windows UI and Linux backend

### Ultimate Goal: Run Locally on Windows
The application is designed to run entirely on the user's Windows machine: Electron UI on Windows, WSL2 Ubuntu provisioned and managed locally, and Claude Dev running inside that WSL2 environment. No cloud or remote server is required for core operation.

### Target Platforms
- Windows 10 (21H2 or later)
- Windows 11

### System Requirements
- Virtualization enabled in BIOS
- Administrator access (for WSL2 installation)
- Minimum 8GB RAM recommended
- 20GB free disk space

## Document Status

All specification documents are in **DRAFT** status and subject to change during development.

## Version History

| Version | Date | Changes |
|---------|------|---------|
| 0.1.0 | 2026-02-10 | Initial specification draft |
