# Implementation Plan - Agent Harness

## Phase 1: Foundation & TUI

- [X] Initialize project with TypeScript and Ink
- [X] Basic TUI layout (Input area, Message history, Status bar)
- [X] Model Router using Vercel AI SDK
  - Support for OpenAI, Claude, and Local (vLLM/llama.cpp)
- [X] Basic chat functionality (Human-in-the-loop)

## Phase 2: Core Agent Harness

- [ ] **Session Manager**: Handle multiple conversation sessions
- [ ] **State Store**: Manage agent and session persistence
- [ ] **Context Manager**: Token management and history windowing
- [ ] **Agent Loop**: Implement the core cognitive cycle (Think -> Act -> Observe)

## Phase 3: Tool Integration

- [ ] **Tool Router**: Dispatching calls to specific executors
- [ ] **Shell Tool**: Safe Bash execution environment
- [ ] **Python Sandbox**: Isolated code execution
- [ ] **Web Search**: Integration for real-time information retrieval

## Phase 4: Intelligence & Memory

- [ ] **Short-Term Memory**: Conversation-specific context
- [ ] **Long-Term Memory**: Vector-based RAG or persistent facts
- [ ] **Planner**: Break down complex user requests into sub-tasks
- [ ] **Multi-Agent Coordination**: Support for specialized sub-agents

## Phase 5: Observability & UX

- [ ] **Logs & Metrics**: Track performance and model usage
- [ ] **Web UI**: React-based dashboard (complementary to TUI)
- [ ] **API Layer**: Expose agent capabilities via REST/WebSocket
