# Project Proposal Report: Self-Healing Codebase Platform

> [!NOTE]
> This proposal outlines the project naming acronyms, architectural blueprint, and full decision matrix established during our alignment session.

---

## 1. System Identity

**F.R.I.D.A.Y.** (Fault Remediation & Intelligent Diagnostics for Application Yield)

---

## 2. Decision Tree Matrix (Grill-Me Alignment)

### Question 1: Bug Fix Trigger & Delivery Workflow
- **[SELECTED] (Recommended) Webhook to PR**: Sentry fires a webhook immediately on crash -> AI agent analyzes stack trace, writes fix, and opens a Pull Request on GitHub/GitLab for developer approval.
- **Direct Auto-Deploy**: AI agent directly commits and deploys fixes to production without human intervention.
- **Scheduled Daily Batch**: System runs once a day, collects all Sentry errors from past 24 hours, and generates a daily report with proposed patches.

---

### Question 2: Codebase Access & Deployment Method
- **[SELECTED] (Recommended) Local Codebase Installation & GitHub Setup**: Installed directly into the project codebase directory via local package / CLI installer; connects to GitHub repository credentials during initialization.
- **GitHub / GitLab Remote Only**: The agent runs completely external and only clones via API.
- **Local Server Agent**: The agent runs directly on the host production server.

---

### Question 3: AI Brain & Code Generation Engine
- **[SELECTED] (Recommended) Multi-Agent AI System**: An intelligent agent loop that uses the Sentry stack trace to search the repo, locate matching files, draft fixes, and run automated tests before creating the PR.
- **Single-Prompt LLM Call**: Sends Sentry error trace + failing file directly to an LLM API to generate a quick code diff in a single step.
- **Self-Hosted Open Source Model**: Uses a locally hosted model (DeepSeek-Coder / Llama 3) for zero API usage costs and complete data privacy.

---

### Question 4: Verification & Safety Guardrails
- **[SELECTED] (Recommended) Both Test Suite & Linting (Complete Sandbox)**: Run linters (type checks) AND unit/integration tests in an isolated sandbox (Docker/container) before opening a PR.
- **Test Suite Only**: Run project unit/integration tests (`npm test` / `pytest`) to confirm the bug is fixed.
- **Static Analysis & Syntax Check**: Run syntax checkers and linters to verify code compiles cleanly.

---

### Question 5: Interface & Notification Channel
- **[SELECTED] (Recommended) Local Software Interface (CLI / Desktop UI)**: Standalone local software interface running directly on the developer's machine without external web hosting; authenticates GitHub on install.
- **Web Dashboard (Cloud SaaS)**: Browser-hosted web dashboard.
- **Slack / Discord Bot Only**: Chat notification hooks only.

---

### Question 6: Technology Stack Architecture
- **[SELECTED] (Recommended) R.I.O.T Architecture**:
  - `client/`: React + Vite + CSS (Dashboard UI)
  - `server/`: Express Node.js (Webhooks, Auth, Routing)
  - `fastapi/`: Python FastAPI (AI Multi-Agent & Patching Engine)
  - `orchestrator`: Root script (`start-all.ps1`) for concurrent launching.
- **Vite + React + Express**: Standard modular JavaScript stack.
- **Python FastAPI + React**: Python-centric backend with React frontend.

---

## 3. Risk Analysis, Potential Cons & Built-in Safeguards

> [!WARNING]
> Enterprise deployments must mitigate AI hallucinated fixes, data exposure, and error storm cost spikes.

### 1. Hallucinated Fixes & Subtle Regressions
- **Risk**: AI-generated code might pass basic syntax checks but introduce unexpected business logic errors in edge cases.
- **Safeguard**: Mandatory human developer PR code review on GitHub/GitLab combined with complete isolated sandbox testing (`npm test` / `pytest`) before any PR is created.

### 2. Security & Proprietary Data Privacy
- **Risk**: Transmitting private stack traces and codebase context to third-party LLM APIs may violate enterprise security policies.
- **Safeguard**: Support for self-hosted open-source code models (**Qwen2.5-Coder-32B** or **DeepSeek-Coder-V2**) deployed on private infrastructure via Ollama/vLLM + automated secret redaction.

### 3. PR Spam & Token Cost Spikes (Error Storms)
- **Risk**: A high-traffic application crash (e.g. 5,000 error webhooks/minute) could trigger thousands of duplicate agent runs and blow out API costs.
- **Safeguard**: Sentry `issue_id` fingerprinting deduplication, rate-limiting, and max execution caps (strictly **1** fix job per unique crash ID per 24 hours).

---

## 4. Local Installation Architecture & GitHub Setup

### 1. Interactive Installation Wizard (`npx friday init` / `friday install`)
- **Direct Codebase Integration**: Installed directly into the project directory via local installer or package manager.
- **GitHub Integration**: Prompts and binds GitHub PAT or local Git credentials for immediate remote PR permissions.
- **Dual-Tier Model Selection Wizard**:
  - **Tier 1 (Fast / Economical)** for **Protocol H.E.L.E.N. & V.I.S.I.O.N.** (Triage & Localization): Developer supplies an API key or local endpoint for low-latency triage (e.g., Gemini Flash, Claude 3.5 Haiku, GPT-4o-mini, or local Ollama).
  - **Tier 2 (Frontier Reasoning)** for **Protocol F.O.R.G.E. & A.E.G.I.S.** (Patch Generation & Test Verification): Developer supplies a key or endpoint for deep coding reasoning (e.g., Claude 3.5 Sonnet, GPT-4o, Gemini Pro, or local frontier weights).
  - *Option to use a single key for all protocols or mix-and-match.*
- **Universal Model-Agnostic RAG Layer**: Embedded codebase symbol indexer and search that formats context uniformly regardless of chosen models.

### 2. Software Interface Model
- **Local Application / Desktop Interface**: Standalone local software interface running directly on the developer's machine without external web hosting.
- **Clean & Neutral Styling**: Built by refactoring existing enterprise health dashboard layouts into simple, clean terminology (no Stark branding, no comic lore, professional enterprise labels).

### 3. Integrated Mock Testing Environment
- **Dedicated Mock Project (`playground/mock-app`)**: Standalone companion application with real unit tests and deliberate, triggerable crash cases to safely verify the full end-to-end self-healing lifecycle before production deployment.

---

## 5. AI Multi-Agent Engine Architecture (LangGraph + LiteLLM + FastAPI)

### 1. LangGraph Cyclic Self-Correction Loops
- **Stateful Agent Workflow**: Built on **LangGraph** (Python) to enable cyclic feedback loops (*Draft Fix -> Run Sandbox Test -> Test Fails -> Feedback -> Retry Fix*) ensuring code fixes are verified before submission.
- **Specialized Sub-Agents**:
  - **Protocol H.E.L.E.N. (Intake & Triage)**: Parses Sentry/telemetry payloads, fingerprints errors, and filters deduplicated events (Tier 1 model).
  - **Protocol V.I.S.I.O.N. (Root Cause Localization)**: Inspects repository structure, AST symbols, and git history to pinpoint failing files (Tier 1 model + Universal RAG).
  - **Protocol F.O.R.G.E. (Patch Fabrication)**: Generates minimal, precise code diff patches to repair defects (Tier 2 Frontier model).
  - **Protocol A.E.G.I.S. (Sandbox Verification & PR Dispatch)**: Executes linters and unit test suites; routes failure logs back to F.O.R.G.E. if tests fail, or dispatches a GitHub Pull Request upon verification (Tier 2 Frontier model).

### 2. Universal Model Gateway (LiteLLM)
- **Zero Lock-In**: **LiteLLM** standardizes model API calls, allowing F.R.I.D.A.Y. to switch dynamically between Cloud LLMs (Gemini, Claude, GPT-4o) and Local Models (Qwen2.5-Coder, DeepSeek-Coder via Ollama/vLLM) with 0 code changes.
- **Cost & Reliability**: Automatically handles API rate-limits, automatic retry fallbacks, and token expenditure monitoring.

### 3. FastAPI Microservice Role (`/fastapi`)
- Operates as the dedicated Python AI service listening on internal endpoints (`POST /agent/analyze-and-fix`).
- Receives crash analysis requests from Express backend server, executes the LangGraph workflow, and streams live agent thinking steps back to the React Dashboard via WebSockets.

---

## 6. Executive Summary & Next Steps

The proposed product **F.R.I.D.A.Y.** provides an automated, safe, human-in-the-loop self-healing layer for enterprise websites. By combining standalone `@friday/agent` telemetry, R.I.O.T multi-service architecture, Python LangGraph multi-agent AI verification, and GitHub Pull Requests, companies gain zero-friction maintenance without risking production stability.
