# ARIA Web IDE

A web-based version of ARIA IDE - an AI-powered code editor that runs on localhost.

## Features

### Core IDE Features
- 🎨 **Dual Theme System**: Pure Black and Deep Charcoal themes
- 💻 **Monaco Editor**: Professional code editing with syntax highlighting
- 🤖 **AI Chat Interface**: Multi-model AI support with comparative mode
- 🧠 **Smart Mode**: Planner/Coder/Reviewer agentic pipeline
- 🐚 **Integrated Terminal**: WebSocket-based terminal with shell access
- 📁 **File Explorer**: Workspace file management with git decorations
- ⚙️ **Settings Panel**: API key management and model configuration
- 🔌 **MCP Support**: Model Context Protocol server integration
- 🎬 **Startup Animation**: Premium loading experience

### AI & RAG Features
- 📊 **RAG Pipeline**: Retrieval-Augmented Generation with vector search
- 🗄️ **Memory Server**: SQLite + ChromaDB for persistent memory storage
- 📚 **Dataset Ingestion**: Hugging Face dataset streaming with chunking
- 🔍 **Vector Search**: High-performance similarity search
- 🎯 **Embedding Generation**: Multi-provider embedding support (OpenAI, Anthropic, HF)
- 📈 **Progress Tracking**: Real-time operation progress with cancellation support

### Performance & Reliability
- ⚡ **Code Splitting**: Lazy-loaded components for faster initial load
- 🎯 **Virtualized Lists**: Efficient rendering of large directories
- 🔄 **Debouncing & Throttling**: Optimized WebSocket and git operations
- 🗃️ **Git Operation Queue**: Prevents race conditions in git operations
- 💾 **Caching**: Git blame results and frequently accessed data
- 🛡️ **Error Boundaries**: Graceful error handling with retry logic
- 🔐 **API Key Security**: Backend storage with AES-256-GCM encryption

### Testing & Monitoring
- ✅ **Backend Testing**: Jest unit tests and Supertest integration tests
- 🧪 **Frontend Testing**: Vitest with React Testing Library
- 📊 **Bundle Analysis**: rollup-plugin-visualizer for bundle optimization
- 📝 **Structured Logging**: Request, error, performance, git, and memory server logging
- 🔄 **Log Rotation**: Automatic log rotation with compression

## Quick Start

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn

### Installation

```bash
# Install all dependencies
npm run install:all
```

### Development

```bash
# Start both frontend and backend in development mode
npm run dev
```

This will start:
- Frontend: http://localhost:5173
- Backend: http://localhost:3001

### Production Build

```bash
# Build frontend for production
npm run build:frontend

# Start backend server
npm run start:backend
```

## Project Structure

```
ARIA-Web-IDE/
├── frontend/              # React frontend application
│   ├── src/
│   │   ├── components/    # React components
│   │   │   ├── ActivityBar.jsx
│   │   │   ├── ChatPanel.jsx
│   │   │   ├── FileExplorer.jsx
│   │   │   ├── SettingsPanel.jsx
│   │   │   ├── StartupAnimation.jsx
│   │   │   ├── TerminalPanel.jsx
│   │   │   ├── StatusBar.jsx
│   │   │   ├── HeaderBar.jsx
│   │   │   ├── MenuBar.jsx
│   │   │   ├── panels/        # Panel components
│   │   │   ├── settings/      # Settings sub-components
│   │   │   └── overlays/      # Modal/overlay components
│   │   ├── test/           # Frontend tests
│   │   ├── App.jsx        # Main application component
│   │   └── index.css      # Global styles
│   ├── package.json
│   └── vite.config.js
├── backend/               # Node.js backend server
│   ├── server.js          # Express server with Socket.io
│   ├── db.js              # SQLite database (Memory Server)
│   ├── vectorStore.js      # ChromaDB vector store
│   ├── chunking.js        # Dataset chunking utilities
│   ├── embeddings.js      # Embedding generation
│   ├── chunkStorage.js    # SQLite chunk storage
│   ├── embeddingStore.js  # ChromaDB embedding storage
│   ├── datasetStreamer.js # HF dataset streaming
│   ├── progressTracker.js # Operation progress tracking
│   ├── cancellation.js    # Cancellable operations
│   ├── logger.js          # Structured logging
│   ├── logRotation.js     # Log rotation
│   ├── encryption.js      # API key encryption
│   ├── taskValidation.js  # Task validation
│   ├── errorMessages.js   # Error message utilities
│   ├── retry.js           # Retry with exponential backoff
│   ├── providerFallback.js # Multi-provider fallback
│   ├── cache.js           # Git blame caching
│   ├── batch.js           # Batch operations
│   ├── websocketBatch.js  # WebSocket batching
│   ├── debounce.js        # Debouncing utilities
│   ├── throttle.js        # Throttling utilities
│   ├── __tests__/         # Backend tests
│   └── package.json
├── .env.example           # Environment variables template
└── package.json           # Root package.json
```

## Usage

1. **Open Workspace**: Click "Open Workspace" and enter your project path
2. **Edit Files**: Click on files in the explorer to open them in Monaco Editor
3. **AI Chat**: Use the chat panel to interact with AI models
4. **Terminal**: Execute commands in the integrated terminal
5. **Settings**: Configure API keys and model preferences

## Architecture

### Frontend (React + Vite)
- React 19.2.5 for UI components
- Monaco Editor for code editing
- Socket.io client for real-time terminal
- Framer Motion for animations
- Tailwind CSS for styling
- Vitest for frontend testing
- React Testing Library for component tests

### Backend (Node.js + Express)
- Express for REST API
- Socket.io for WebSocket connections
- SQLite (sql.js) for persistent data storage
- ChromaDB for vector embeddings and RAG
- Simple Git for Git operations
- Chokidar for file watching
- Child processes for terminal execution
- Jest for backend testing
- Supertest for API testing

### RAG & Memory System
- **SQLite**: Stores settings, sessions, skills, metadata, project info
- **ChromaDB**: Stores embeddings, RAG index, vector search
- **Chunking**: Multiple strategies (fixed-size, paragraph, sentence, code)
- **Embeddings**: Multi-provider support (OpenAI, Anthropic, Hugging Face, local)
- **Dataset Streaming**: Server-Sent Events for HF datasets

## API Endpoints

### File Operations
- `GET /api/files` - Get workspace file structure
- `GET /api/file?filePath=<path>` - Get file content
- `POST /api/file` - Save file content
- `POST /api/workspace` - Set workspace path

### Git Operations
- `GET /api/git/status` - Get Git status
- `POST /api/git/commit` - Commit changes
- `GET /api/git/blame?filePath=<path>` - Get git blame for file

### AI & Chat
- `POST /api/chat` - Send chat message to AI
- `POST /api/nvidia/test` - Test NVIDIA NIM endpoint
- `POST /api/embeddings` - Generate embeddings

### Memory Server
- `GET /api/memory/settings` - Get memory settings
- `POST /api/memory/settings` - Update memory settings
- `GET /api/memory/sessions` - Get all sessions
- `POST /api/memory/sessions` - Create new session
- `GET /api/memory/sessions/:id` - Get session details
- `POST /api/memory/sessions/:id/messages` - Add message to session
- `GET /api/memory/skills` - Get all skills
- `POST /api/memory/skills` - Create new skill
- `GET /api/memory/search` - RAG vector search

### Dataset Operations
- `GET /api/datasets/stream` - Stream Hugging Face dataset (SSE)
- `GET /api/datasets/info?datasetId=<id>` - Get dataset info
- `GET /api/datasets/search?q=<query>` - Search datasets

### Operations
- `POST /api/operations/:operationId/cancel` - Cancel operation
- `GET /api/operations/:operationId/status` - Get operation status
- `POST /api/operations/cancel-all` - Cancel all operations
- `GET /api/operations/active` - Get active operations

### WebSocket Events
- `start-terminal` - Start terminal session
- `terminal-input` - Send command to terminal
- `terminal-output` - Receive terminal output
- `terminal-close` - Terminal closed

## Configuration

### Environment Variables
The backend uses a `.env` file for configuration. Copy `.env.example` to `.env` and configure:

```env
PORT=3001
FRONTEND_ORIGIN=http://localhost:8082

# AI Provider API Keys
OPENAI_API_KEY=your_openai_key
ANTHROPIC_API_KEY=your_anthropic_key
GOOGLE_API_KEY=your_google_key
NVIDIA_API_KEY=your_nvidia_key
GROQ_API_KEY=your_groq_key
HUGGINGFACE_TOKEN=your_hf_token
GITHUB_TOKEN=your_github_token
```

### Settings
Settings are stored in localStorage and include:
- API keys for various AI providers (now prioritized from backend .env)
- Custom endpoints configuration
- Model priorities for different tasks
- MCP server connections
- Theme preferences
- Editor settings

## Testing

### Backend Tests
```bash
cd backend
npm test
```

### Frontend Tests
```bash
cd frontend
npm test
```

### Performance Tests
```bash
cd backend
npm test -- vectorSearch.performance.test.js
npm test -- embeddingStorage.test.js
npm test -- ragQuery.performance.test.js
```

## Development Notes

- The backend must be running for terminal and file operations
- WebSocket connection required for terminal functionality
- File system access is limited to the selected workspace
- Git operations require Git to be installed on the system
- ChromaDB requires a local instance running on http://localhost:8000 for vector search
- SQLite database persists data across server restarts
- API keys are encrypted with AES-256-GCM when stored in backend

## Performance Optimization

### Bundle Analysis
Run the build with bundle analyzer:
```bash
cd frontend
npm run build
```
View the bundle analysis at `dist/stats.html`

### Code Splitting
Heavy components are lazy-loaded:
- AgentPanel
- CommandPalette
- InlineAIPrompt
- HelpModal
- FullSettingsPanel

### Caching
- Git blame results are cached to reduce redundant calls
- File watching is optimized with debouncing
- WebSocket updates are batched to reduce network noise

## Troubleshooting

### Common Issues

**Terminal not working**: Ensure backend is running and WebSocket connection is established

**Git operations failing**: Verify Git is installed and workspace is a git repository

**Memory Server data lost**: Check SQLite database file permissions and ChromaDB connection

**Dataset streaming slow**: Reduce chunk size or increase batch size in datasetStreamer.js

**Embedding generation errors**: Verify API keys are correctly configured in backend .env

## License

ISC

## Credits

Based on the original ARIA IDE by Mohammed Awais (AM)