'use strict';

const BridgeServer = require('./server');
const ClaudeDevInterface = require('./claude-interface');
const MessageValidator = require('./message-validator');

// Export components
module.exports = {
  BridgeServer,
  ClaudeDevInterface,
  MessageValidator
};

// If run directly (not required as a module), start the server
if (require.main === module) {
  // Parse command line arguments
  const args = process.argv.slice(2);
  const port = args.find(arg => arg.startsWith('--port='))?.split('=')[1] || 8765;
  const host = args.find(arg => arg.startsWith('--host='))?.split('=')[1] || '127.0.0.1';

  console.log('Starting Claude Bridge Server...');
  console.log(`Options: host=${host}, port=${port}`);

  // Create and start server
  const server = new BridgeServer({
    host,
    port: parseInt(port, 10)
  });

  console.log('Server started. Press Ctrl+C to stop.');
}
