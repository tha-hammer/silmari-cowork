#!/bin/bash
# Silmari-Coworker WSL2 Environment Setup Script
# This script installs all required dependencies and configures the WSL2 environment
# for running the Silmari-Coworker bridge server and Claude Dev integration.

# Exit on any error
set -e

# Exit on undefined variable
set -u

# Print each command before executing (useful for debugging)
# set -x

echo "=========================================="
echo "  Silmari-Coworker WSL Environment Setup  "
echo "=========================================="
echo ""
echo "Starting WSL2 environment setup..."
echo ""

# Function to check if a command exists
command_exists() {
  command -v "$1" >/dev/null 2>&1
}

# Function to check if a package is installed (Debian/Ubuntu)
package_installed() {
  dpkg-query -W -f='${Status}' "$1" 2>/dev/null | grep -q "install ok installed"
}

# Update package lists
echo "Updating package lists..."
sudo apt-get update -qq

# Install git if not already installed
if command_exists git; then
  echo "git is already installed ($(git --version))"
else
  echo "Installing git..."
  sudo apt-get install -y git
  echo "✓ git installed successfully ($(git --version))"
fi
echo ""

# Install build-essential if not already installed
if package_installed build-essential; then
  echo "build-essential is already installed"
else
  echo "Installing build tools..."
  sudo apt-get install -y build-essential
  echo "✓ build-essential installed successfully"
fi
echo ""

# Install Node.js LTS if not already installed or if version is outdated
if command_exists node; then
  CURRENT_VERSION=$(node --version | sed 's/v//')
  MAJOR_VERSION=$(echo "$CURRENT_VERSION" | cut -d. -f1)
  
  # Check if Node.js version is recent enough (v18+)
  if [ "$MAJOR_VERSION" -ge 18 ]; then
    echo "Node.js is already installed (v$CURRENT_VERSION)"
    echo "npm is installed ($(npm --version))"
  else
    echo "Node.js version $CURRENT_VERSION is outdated. Installing latest LTS..."
    curl -fsSL https://deb.nodesource.com/setup_lts.x | sudo -E bash -
    sudo apt-get install -y nodejs
    echo "✓ Node.js upgraded to $(node --version)"
    echo "✓ npm upgraded to $(npm --version)"
  fi
else
  echo "Installing Node.js LTS..."
  curl -fsSL https://deb.nodesource.com/setup_lts.x | sudo -E bash -
  sudo apt-get install -y nodejs
  
  # Verify installation
  if command_exists node && command_exists npm; then
    echo "✓ Node.js installed successfully ($(node --version))"
    echo "✓ npm installed successfully ($(npm --version))"
  else
    echo "✗ Error: Node.js or npm installation failed"
    exit 1
  fi
fi
echo ""

# Create workspace directory
echo "Creating workspace directory..."
WORKSPACE_DIR="$HOME/claude-workspace"
if [ -d "$WORKSPACE_DIR" ]; then
  echo "Workspace directory already exists: $WORKSPACE_DIR"
else
  mkdir -p "$WORKSPACE_DIR"
  echo "✓ Created workspace directory: $WORKSPACE_DIR"
fi
echo ""

# Placeholder for Claude Dev setup
echo "Setting up communication bridge..."
echo "Note: Claude Dev integration will be configured separately"
# TODO: Add Claude Dev setup when distribution method is determined
# Option 1: npm install -g @anthropic/claude-dev
# Option 2: git clone https://github.com/anthropic/claude-dev.git ~/claude-dev
echo ""

# Verify all installations
echo "Verifying installation..."
echo "  ✓ git:   $(git --version)"
echo "  ✓ gcc:   $(gcc --version | head -n1)"
echo "  ✓ node:  $(node --version)"
echo "  ✓ npm:   v$(npm --version)"
echo "  ✓ workspace: $WORKSPACE_DIR"
echo ""

echo "=========================================="
echo "  WSL2 environment setup complete!        "
echo "=========================================="
echo ""
echo "Your environment is ready for Silmari-Coworker."
echo "Workspace location: $WORKSPACE_DIR"
echo ""

exit 0
