# F.R.I.D.A.Y. Multi-Agent Engine Architecture Report

> [!NOTE]
> System Design Specification: Fault Remediation & Intelligent Diagnostics for Application Yield (F.R.I.D.A.Y.) Autonomous Multi-Agent Loop.

---

## 1. Executive Summary

The F.R.I.D.A.Y. AI Engine operates as an autonomous, closed-loop multi-agent system powered by **LangGraph**, **LiteLLM**, and **FastAPI**. When telemetry captures an unhandled exception or crash, the multi-agent cluster orchestrates root-cause diagnosis, repository context retrieval, patch generation, isolated sandbox validation, and GitHub/GitLab Pull Request submission.

---

## 2. Multi-Agent Roster & Responsibilities

```mermaid
flowchart TD
    Crash([Telemetry Crash Event]) --> A[1. Diagnostics Agent]
    A --> B[2. Context Agent]
    B --> C[3. Coder Agent]
    C --> D[4. Sandbox Tester Agent]
    D -- "Tests Fail (Retry < 3)" --> C
    D -- "Tests Fail (Retry >= 3)" --> E[Escalation Alert]
    D -- "Tests Pass" --> F[5. Git PR Agent]
    F --> PR([GitHub / GitLab PR Opened])
```

### Agent 1: Diagnostics Agent (The Scanner)
* **Objective**: Ingest raw crash telemetry and pinpoint the error anatomy.
* **Inputs**: Sentry/`@friday/agent` payload (stack trace, error name, breadcrumbs, OS/runtime metadata).
* **Actions**:
  * Strips sensitive secrets, API tokens, and PII from stack traces.
  * Parses frames to isolate the exact fault origin (file path, line number, failing function).
  * Generates issue fingerprint to halt duplicate fix attempts for recurring crash storms.
* **Output**: `DiagnosticContext` schema containing sanitized trace, targeted file reference, and root-cause hypothesis.

---

### Agent 2: Context Agent (The Cartographer)
* **Objective**: Reconstruct the codebase context surrounding the failure point.
* **Inputs**: `DiagnosticContext` and repository access credentials.
* **Actions**:
  * Pulls target source files and adjacent imported modules.
  * Inspects Abstract Syntax Tree (AST), symbol definitions, type signatures, and callers.
  * Locates corresponding test suites (e.g., `*.spec.ts`, `test_*.py`).
* **Output**: `RepoContextBundle` containing relevant code snippets, interfaces, dependencies, and test commands.

---

### Agent 3: Coder Agent (The Fabricator)
* **Objective**: Synthesize a surgical, regression-free code patch.
* **Inputs**: `DiagnosticContext`, `RepoContextBundle`, and feedback from previous test failures (if in retry loop).
* **Actions**:
  * Prompts code-specialized LLMs via the **LiteLLM** universal gateway.
  * Produces targeted, minimal unified diffs (avoiding full-file rewrites).
  * Adds regression test coverage to safeguard against recurrence.
* **Output**: Candidate patch (`UnifiedDiff`) and updated test suite code.

---

### Agent 4: Sandbox Tester Agent (The Proving Ground)
* **Objective**: Validate correctness and safety before touching git branches.
* **Inputs**: Base repo + Candidate patch.
* **Actions**:
  * Applies patch in an isolated ephemeral execution environment (Docker / sandbox container).
  * Executes static linters (`eslint`, `tsc`, `ruff`, `mypy`).
  * Runs automated unit and integration tests (`npm test`, `pytest`).
* **Decision Gate**:
  * **Pass**: Dispatches patch state to the Git PR Agent.
  * **Fail**: Formats compiler/test stdout error log and cycles back to Coder Agent with explicit failure feedback (capped at 3 iterative attempts).

---

### Agent 5: Git PR Agent (The Courier)
* **Objective**: Package the verified fix into a standard developer review pipeline.
* **Inputs**: Verified patch, run logs, diagnostic metadata.
* **Actions**:
  * Branches repo (`shield/fix-<issue-id>`).
  * Commits validated patch code.
  * Opens Pull Request with markdown summary:
    * Crash context & stack trace excerpt.
    * Root-cause breakdown.
    * Sandbox test verification results.
  * Broadcasts dispatch status via WebSockets to React Dashboard and webhooks to Slack/Discord.
* **Output**: Live Pull Request link ready for human developer sign-off.

---

## 3. Agent Interconnection, Overlap & Shared State Diagram

```mermaid
flowchart TB
    subgraph External["Local Interfaces & GitHub"]
        Crash["Local Crash Telemetry / Test Runner"]
        GitHub["GitHub / GitLab (PR & Remote Branch)"]
        Interface["F.R.I.D.A.Y. Local Software / CLI Window"]
    end

    subgraph State["LangGraph Shared Agent State Memory"]
        S_Trace["DiagnosticContext (Sanitized Trace, Line, File)"]
        S_Repo["RepoContextBundle (AST, Imports, Test Files)"]
        S_Patch["PatchState (Unified Diff + Test Code)"]
        S_Logs["TestExecutionLogs (stdout / stderr / Exit Codes)"]
    end

    subgraph Agents["F.R.I.D.A.Y. Multi-Agent Swarm"]
        A1["1. Diagnostics Agent<br/>(Fingerprint, Sanitize & Triage)"]
        A2["2. Context Agent<br/>(Repo Mining & AST Mapping)"]
        A3["3. Coder Agent<br/>(LiteLLM Patch Synthesizer)"]
        A4["4. Sandbox Tester Agent<br/>(Docker Execution & Verification)"]
        A5["5. Git PR Agent<br/>(Branching, Commit & Pull Request)"]
    end

    Crash -->|Webhook Payload| A1
    A1 -->|Write Error Locus| S_Trace
    S_Trace -->|Read Target File| A2

    A2 -->|Index Codebase & Tests| S_Repo
    S_Repo -->|Inject Context| A3
    S_Trace -->|Inject Bug Specs| A3

    A3 -->|Write Candidate Patch| S_Patch
    S_Patch -->|Apply in Sandbox| A4

    A4 -->|Execute npm test / pytest| S_Logs
    S_Logs -->|"Failure Feedback (Retry Loop < 3)"| A3
    
    A4 -->|"Validation Approved"| A5
    S_Patch -->|Read Verified Patch| A5
    A5 -->|Push Branch & Open PR| GitHub

    A1 -.->|Live Agent Status| Interface
    A3 -.->|Live Stream Thought Tokens| Interface
    A4 -.->|Test Run Metrics| Interface
    A5 -.->|PR URL & Dispatch Status| Interface
```

---

## 4. LangGraph Cyclic State Flow

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> IngestingCrash : Webhook Trigger
    IngestingCrash --> Diagnosing : Diagnostics Agent
    Diagnosing --> FetchingContext : Context Agent
    FetchingContext --> DraftingPatch : Coder Agent
    DraftingPatch --> RunningSandbox : Sandbox Tester Agent
    
    state RunningSandbox {
        [*] --> LintCheck
        LintCheck --> TestSuite : Lint Passed
        TestSuite --> VerifyResult
    }

    RunningSandbox --> DraftingPatch : Test Failed (Retry < 3)
    RunningSandbox --> Escalated : Test Failed (Retry >= 3)
    RunningSandbox --> OpeningPR : Test Passed
    OpeningPR --> Completed : Git PR Agent
    Escalated --> Completed : Human Intervention Required
    Completed --> [*]
```

---

## 4. Key Advantages

1. **Deterministic Quality Gate**: No code reaches GitHub unless unit tests pass in an isolated sandbox.
2. **Cyclic Self-Correction**: Fixes iterate against real test runner outputs rather than one-shot guesswork.
3. **Provider Flexibility**: LiteLLM allows hot-swapping between proprietary frontier models (Gemini, Claude, GPT-4o) and local air-gapped models (Qwen2.5-Coder).
4. **Human-in-the-Loop**: Pull Request paradigm preserves developer authority—no unreviewed production mutations.

