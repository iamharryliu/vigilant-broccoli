# Agentic Workflow Orchestration

## Table of Contents

- [Diagram](#diagram)
- [Context](#context)
  - [Suggest Context](#suggest-context)

## Diagram

```mermaid
flowchart LR
    Task[Task] --> Prompts
    subgraph Session[Claude Session]
        Prompts[Develop Prompts]
    end
    subgraph Solve[Agentic Solve]
        Local
        Container
        VM
    end
    Prompts -- Dispatch --> Solve
    Solve --> PR --> Review[Review PR]
    Review -- Feedback --> Session
    Review -- Approved --> Merge[Merge to main]
    Session --> Cleanup[Session Cleanup]
```

| Stage | Goal |
| --- | --- |
| Task | The request to be done. |
| Claude Session | Subgraph containing Develop Prompts. |
| Develop Prompts | Research the request, settle open questions and turn the findings into self-contained prompts, one per change. |
| Agentic Solve | Subgraph where an agent per dispatched prompt implements it and opens a PR, running Local, in a Container or on a VM. |
| Local | Agent runs in a local worktree and tmux session. |
| Container | Agent runs in a local Docker sandbox. |
| VM | Agent runs on the remote code-server VM. |
| PR | The pull request the agent opens. |
| Review PR | Read the diff and CI results, and decide whether it is ready to merge. |
| Merge to main | Merge the approved PR. |
| Session Cleanup | Remove worktrees, branches and tmux sessions of merged or closed PRs, and stop servers and containers the session started. |

## Context

### Suggest Context

```mermaid
flowchart LR
    subgraph History[Prompt History]
        Session[Session Prompts]
        Previous[Previous Sessions]
    end
    History --> Mine[Find Patterns]
    Mine --> Check[Check Existing Context]
    Check --> Home[Choose Home]
    Home --> Report[Report Suggestions]
    Report --> Review[Review Suggestions]
    Review --> Update[Update Agent Context]
```
