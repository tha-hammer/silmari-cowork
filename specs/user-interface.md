# User Interface Specification

## Overview

The user interface provides an intuitive, modern experience for interacting with Claude Dev through Silmari-Coworker, with two primary interfaces: the Setup Wizard (first-run) and the Main Application interface.

## UI Architecture

### Component Structure

```
App
├── Setup Wizard (First Run)
│   ├── Welcome Screen
│   ├── System Check Screen
│   ├── User Creation Screen
│   ├── Installation Progress Screen
│   └── Setup Complete Screen
│
└── Main Application
    ├── Header
    │   ├── Connection Status
    │   ├── Settings Menu
    │   └── Window Controls
    ├── Main Content Area
    │   ├── Claude Interface
    │   │   ├── Chat/Terminal View
    │   │   ├── Input Area
    │   │   └── Command Bar
    │   └── Side Panel (Optional)
    │       ├── File Browser
    │       └── Activity Log
    └── Status Bar
        ├── WSL2 Status
        ├── Connection Info
        └── Notifications
```

## Setup Wizard

### 1. Welcome Screen

**Purpose**: Introduce the application and set expectations

**Layout**:
```
┌─────────────────────────────────────┐
│                                     │
│        [Silmari-Coworker Logo]      │
│                                     │
│     Welcome to Silmari-Coworker     │
│                                     │
│  Your AI-powered development        │
│  assistant, running securely        │
│  in Windows Subsystem for Linux     │
│                                     │
│                                     │
│           [Get Started]             │
│                                     │
└─────────────────────────────────────┘
```

**Components**:
- Application logo/icon
- Welcome message
- Brief description (2-3 sentences)
- "Get Started" button

**Implementation**:
```javascript
function WelcomeScreen({ onNext }) {
  return (
    <div className="setup-screen welcome-screen">
      <img src="logo.png" alt="Silmari-Coworker" className="logo" />
      <h1>Welcome to Silmari-Coworker</h1>
      <p className="description">
        Your AI-powered development assistant, running securely
        in Windows Subsystem for Linux.
      </p>
      <button onClick={onNext} className="primary-button">
        Get Started
      </button>
    </div>
  );
}
```

### 2. System Check Screen

**Purpose**: Verify system requirements and WSL2 readiness

**Layout**:
```
┌─────────────────────────────────────┐
│  System Requirements Check          │
│                                     │
│  ✓ Windows 10 (21H2 or later)      │
│  ✓ Virtualization enabled           │
│  ⏳ WSL2 feature (Installing...)     │
│  ⏹ Ubuntu distribution (Pending)    │
│                                     │
│  [Progress Bar: 50%]                │
│                                     │
│  Please wait while we set up        │
│  your environment...                │
│                                     │
│  [Installing WSL2...]               │
│                                     │
└─────────────────────────────────────┘
```

**States**:
- ✓ Complete
- ⏳ In Progress
- ⏹ Pending
- ✗ Failed

**Implementation**:
```javascript
function SystemCheckScreen({ onNext, onError }) {
  const [checks, setChecks] = useState({
    windows: 'pending',
    virtualization: 'pending',
    wsl2: 'pending',
    ubuntu: 'pending'
  });
  
  useEffect(() => {
    performSystemChecks();
  }, []);
  
  async function performSystemChecks() {
    // Check Windows version
    setChecks(prev => ({ ...prev, windows: 'checking' }));
    const windowsOk = await window.systemAPI.checkWindows();
    setChecks(prev => ({ ...prev, windows: windowsOk ? 'complete' : 'failed' }));
    
    // Check virtualization
    setChecks(prev => ({ ...prev, virtualization: 'checking' }));
    const virtOk = await window.systemAPI.checkVirtualization();
    setChecks(prev => ({ ...prev, virtualization: virtOk ? 'complete' : 'failed' }));
    
    // Install WSL2
    if (windowsOk && virtOk) {
      setChecks(prev => ({ ...prev, wsl2: 'checking' }));
      const wsl2Ok = await window.systemAPI.installWSL2();
      setChecks(prev => ({ ...prev, wsl2: wsl2Ok ? 'complete' : 'failed' }));
      
      // Install Ubuntu
      setChecks(prev => ({ ...prev, ubuntu: 'checking' }));
      const ubuntuOk = await window.systemAPI.installUbuntu();
      setChecks(prev => ({ ...prev, ubuntu: ubuntuOk ? 'complete' : 'failed' }));
      
      if (ubuntuOk) {
        onNext();
      }
    }
  }
  
  return (
    <div className="setup-screen system-check-screen">
      <h2>System Requirements Check</h2>
      <CheckList checks={checks} />
      <ProgressBar progress={calculateProgress(checks)} />
      <StatusMessage checks={checks} />
    </div>
  );
}
```

### 3. User Creation Screen

**Purpose**: Create WSL2 user account

**Layout**:
```
┌─────────────────────────────────────┐
│  Create Your User Account           │
│                                     │
│  Username:                          │
│  [___________________________]      │
│  3-32 characters, lowercase only    │
│                                     │
│  Password:                          │
│  [___________________________]      │
│  Minimum 8 characters               │
│                                     │
│  Confirm Password:                  │
│  [___________________________]      │
│                                     │
│  [✓] Show passwords                 │
│                                     │
│           [Create Account]          │
│                                     │
└─────────────────────────────────────┘
```

**Validation**:
- Real-time username validation
- Password strength indicator
- Password match verification

**Implementation**:
```javascript
function UserCreationScreen({ onNext, onError }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [isCreating, setIsCreating] = useState(false);
  
  function validateUsername(value) {
    if (value.length < 3) {
      return 'Username must be at least 3 characters';
    }
    if (!/^[a-z][a-z0-9_-]*$/.test(value)) {
      return 'Username must start with a letter and contain only lowercase letters, numbers, hyphens, and underscores';
    }
    return null;
  }
  
  function validatePassword(value) {
    if (value.length < 8) {
      return 'Password must be at least 8 characters';
    }
    return null;
  }
  
  async function handleSubmit(e) {
    e.preventDefault();
    
    // Validate
    const usernameError = validateUsername(username);
    const passwordError = validatePassword(password);
    const matchError = password !== confirmPassword ? 'Passwords do not match' : null;
    
    if (usernameError || passwordError || matchError) {
      setErrors({
        username: usernameError,
        password: passwordError,
        confirmPassword: matchError
      });
      return;
    }
    
    // Create user
    setIsCreating(true);
    try {
      await window.systemAPI.createUser(username, password);
      onNext();
    } catch (error) {
      onError(error.message);
    } finally {
      setIsCreating(false);
    }
  }
  
  return (
    <div className="setup-screen user-creation-screen">
      <h2>Create Your User Account</h2>
      <form onSubmit={handleSubmit}>
        <FormField
          label="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          error={errors.username}
          hint="3-32 characters, lowercase only"
        />
        <FormField
          label="Password"
          type={showPassword ? 'text' : 'password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          hint="Minimum 8 characters"
        />
        <PasswordStrengthIndicator password={password} />
        <FormField
          label="Confirm Password"
          type={showPassword ? 'text' : 'password'}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          error={errors.confirmPassword}
        />
        <Checkbox
          checked={showPassword}
          onChange={(e) => setShowPassword(e.target.checked)}
          label="Show passwords"
        />
        <button 
          type="submit" 
          className="primary-button"
          disabled={isCreating}
        >
          {isCreating ? 'Creating Account...' : 'Create Account'}
        </button>
      </form>
    </div>
  );
}
```

### 4. Installation Progress Screen

**Purpose**: Show environment setup progress

**Layout**:
```
┌─────────────────────────────────────┐
│  Setting Up Your Environment        │
│                                     │
│  [Progress Bar: 65%]                │
│                                     │
│  Current Step:                      │
│  Installing Node.js...              │
│                                     │
│  ┌───────────────────────────────┐ │
│  │ $ curl -fsSL ...              │ │
│  │ $ sudo apt-get install -y ... │ │
│  │ Node.js v20.10.0 installed    │ │
│  │                               │ │
│  └───────────────────────────────┘ │
│                                     │
│  This may take a few minutes...     │
│                                     │
└─────────────────────────────────────┘
```

**Features**:
- Real-time progress updates
- Live terminal output
- Estimated time remaining

**Implementation**:
```javascript
function InstallationProgressScreen({ onNext, onError }) {
  const [progress, setProgress] = useState(0);
  const [currentStep, setCurrentStep] = useState('');
  const [output, setOutput] = useState([]);
  
  useEffect(() => {
    const unsubscribe = window.systemAPI.onBootstrapProgress((data) => {
      setProgress(data.progress);
      setCurrentStep(data.step);
      setOutput(prev => [...prev, data.message]);
    });
    
    window.systemAPI.bootstrapEnvironment()
      .then(() => onNext())
      .catch((error) => onError(error.message));
    
    return unsubscribe;
  }, []);
  
  return (
    <div className="setup-screen progress-screen">
      <h2>Setting Up Your Environment</h2>
      <ProgressBar progress={progress} />
      <div className="current-step">
        <strong>Current Step:</strong> {currentStep}
      </div>
      <TerminalOutput output={output} />
      <p className="help-text">This may take a few minutes...</p>
    </div>
  );
}
```

### 5. Setup Complete Screen

**Purpose**: Confirm successful setup and launch application

**Layout**:
```
┌─────────────────────────────────────┐
│                                     │
│            [✓ Success]              │
│                                     │
│      Setup Complete!                │
│                                     │
│  Your environment is ready.         │
│  Click Launch to start using        │
│  Silmari-Coworker.                  │
│                                     │
│                                     │
│            [Launch]                 │
│                                     │
└─────────────────────────────────────┘
```

**Implementation**:
```javascript
function SetupCompleteScreen({ onLaunch }) {
  return (
    <div className="setup-screen complete-screen">
      <div className="success-icon">✓</div>
      <h2>Setup Complete!</h2>
      <p>
        Your environment is ready. Click Launch to start using Silmari-Coworker.
      </p>
      <button onClick={onLaunch} className="primary-button">
        Launch
      </button>
    </div>
  );
}
```

## Main Application Interface

### Header Component

**Layout**:
```
┌─────────────────────────────────────────────────────────┐
│ [☰] Silmari-Coworker    [● Connected]  [⚙] [─][□][×]   │
└─────────────────────────────────────────────────────────┘
```

**Components**:
- Menu button
- Application title
- Connection status indicator
- Settings button
- Window controls

**Implementation**:
```javascript
function Header({ connectionStatus, onSettingsClick }) {
  return (
    <header className="app-header">
      <div className="header-left">
        <button className="menu-button">☰</button>
        <h1 className="app-title">Silmari-Coworker</h1>
      </div>
      <div className="header-center">
        <ConnectionStatus status={connectionStatus} />
      </div>
      <div className="header-right">
        <button className="settings-button" onClick={onSettingsClick}>
          ⚙
        </button>
        <WindowControls />
      </div>
    </header>
  );
}

function ConnectionStatus({ status }) {
  const statusConfig = {
    connected: { icon: '●', color: 'green', text: 'Connected' },
    disconnected: { icon: '●', color: 'red', text: 'Disconnected' },
    connecting: { icon: '◐', color: 'yellow', text: 'Connecting...' }
  };
  
  const config = statusConfig[status] || statusConfig.disconnected;
  
  return (
    <div className={`connection-status status-${status}`}>
      <span className="status-icon" style={{ color: config.color }}>
        {config.icon}
      </span>
      <span className="status-text">{config.text}</span>
    </div>
  );
}
```

### Claude Interface Component

**Layout**:
```
┌─────────────────────────────────────────────────────────┐
│  Chat/Terminal View                                     │
│  ┌───────────────────────────────────────────────────┐ │
│  │ You: Analyze the authentication code               │ │
│  │                                                     │ │
│  │ Claude: I'll analyze the authentication system.   │ │
│  │ [Analysis results...]                              │ │
│  │                                                     │ │
│  │ You: Can you refactor it?                         │ │
│  │                                                     │ │
│  │ Claude: [Typing...]                               │ │
│  │                                                     │ │
│  └───────────────────────────────────────────────────┘ │
│                                                         │
│  Input Area                                            │
│  ┌───────────────────────────────────────────────────┐ │
│  │ Type your message...              [📎] [Send]     │ │
│  └───────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
```

**Features**:
- Scrollable message history
- Syntax highlighting for code blocks
- File attachments
- Real-time typing indicators
- Message timestamps

**Implementation**:
```javascript
function ClaudeInterface() {
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  
  useEffect(() => {
    // Scroll to bottom when new messages arrive
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);
  
  useEffect(() => {
    // Listen for Claude events
    window.claudeAPI.onEvent((event) => {
      if (event.type === 'response') {
        addMessage('claude', event.data);
        setIsTyping(false);
      } else if (event.type === 'typing_start') {
        setIsTyping(true);
      }
    });
  }, []);
  
  function addMessage(sender, content) {
    setMessages(prev => [...prev, {
      id: Date.now(),
      sender,
      content,
      timestamp: new Date()
    }]);
  }
  
  async function handleSend() {
    if (!inputValue.trim()) return;
    
    // Add user message
    addMessage('user', inputValue);
    setInputValue('');
    setIsTyping(true);
    
    // Send to Claude
    try {
      const result = await window.claudeAPI.execute('chat', {
        message: inputValue
      });
      
      if (!result.success) {
        addMessage('system', `Error: ${result.error}`);
        setIsTyping(false);
      }
    } catch (error) {
      addMessage('system', `Error: ${error.message}`);
      setIsTyping(false);
    }
  }
  
  return (
    <div className="claude-interface">
      <div className="messages-container">
        {messages.map(msg => (
          <Message key={msg.id} message={msg} />
        ))}
        {isTyping && <TypingIndicator />}
        <div ref={messagesEndRef} />
      </div>
      <div className="input-container">
        <textarea
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyPress={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
          }}
          placeholder="Type your message..."
          className="message-input"
        />
        <button onClick={handleSend} className="send-button">
          Send
        </button>
      </div>
    </div>
  );
}

function Message({ message }) {
  const isUser = message.sender === 'user';
  const isSystem = message.sender === 'system';
  
  return (
    <div className={`message message-${message.sender}`}>
      <div className="message-header">
        <span className="message-sender">
          {isUser ? 'You' : isSystem ? 'System' : 'Claude'}
        </span>
        <span className="message-timestamp">
          {formatTime(message.timestamp)}
        </span>
      </div>
      <div className="message-content">
        <MessageContent content={message.content} />
      </div>
    </div>
  );
}
```

### Status Bar Component

**Layout**:
```
┌─────────────────────────────────────────────────────────┐
│ WSL2: Running  │  Port: 8765  │  Last updated: 2m ago   │
└─────────────────────────────────────────────────────────┘
```

**Implementation**:
```javascript
function StatusBar({ wslStatus, connectionInfo, lastUpdate }) {
  return (
    <div className="status-bar">
      <div className="status-item">
        <span className="status-label">WSL2:</span>
        <span className={`status-value status-${wslStatus.toLowerCase()}`}>
          {wslStatus}
        </span>
      </div>
      <div className="status-item">
        <span className="status-label">Port:</span>
        <span className="status-value">{connectionInfo.port}</span>
      </div>
      <div className="status-item">
        <span className="status-label">Last updated:</span>
        <span className="status-value">{formatRelativeTime(lastUpdate)}</span>
      </div>
    </div>
  );
}
```

## Styling Guidelines

### Color Palette

```css
:root {
  /* Primary Colors */
  --primary-color: #007ACC;
  --primary-hover: #005A9E;
  --primary-active: #004578;
  
  /* Status Colors */
  --success-color: #28A745;
  --warning-color: #FFC107;
  --error-color: #DC3545;
  --info-color: #17A2B8;
  
  /* Neutral Colors */
  --background: #1E1E1E;
  --surface: #252526;
  --border: #3E3E42;
  --text-primary: #CCCCCC;
  --text-secondary: #858585;
  
  /* Syntax Highlighting */
  --code-background: #1E1E1E;
  --code-keyword: #569CD6;
  --code-string: #CE9178;
  --code-comment: #6A9955;
}
```

### Typography

```css
:root {
  --font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
  --font-monospace: 'Consolas', 'Courier New', monospace;
  
  --font-size-small: 12px;
  --font-size-normal: 14px;
  --font-size-large: 16px;
  --font-size-xlarge: 20px;
  
  --line-height-normal: 1.5;
  --line-height-tight: 1.2;
}
```

### Spacing

```css
:root {
  --spacing-xs: 4px;
  --spacing-sm: 8px;
  --spacing-md: 16px;
  --spacing-lg: 24px;
  --spacing-xl: 32px;
}
```

## Accessibility

### Keyboard Navigation
- Tab order follows logical flow
- All interactive elements keyboard accessible
- Escape key closes modals/dialogs
- Enter key submits forms

### Screen Reader Support
- ARIA labels on all interactive elements
- Semantic HTML structure
- Alt text for images
- Status announcements for dynamic content

### Visual Accessibility
- High contrast mode support
- Minimum 4.5:1 contrast ratio
- Scalable text (up to 200%)
- Focus indicators

## Responsive Design

The application is designed for desktop Windows, but should handle different window sizes:

- **Minimum**: 800x600px
- **Recommended**: 1200x800px
- **Maximum**: Unlimited (scales appropriately)
