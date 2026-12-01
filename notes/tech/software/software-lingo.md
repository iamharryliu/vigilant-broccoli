# Software Lingo

## Table of Contents

- [Code](#code)
  - [Programming Paradigms](#programming-paradigms)
  - [Programming Concepts](#programming-concepts)
  - [Programming Terms](#programming-terms)
  - [Object-Oriented Programming](#object-oriented-programming)
- [Data](#data)
- [App Development](#app-development)
  - [Methodologies](#methodologies)
    - [Practices](#practices)
  - [Frontend](#frontend)
  - [Backend](#backend)
  - [Platform](#platform)
  - [CI/CD](#cicd)
  - [Infrastructure](#infrastructure)
    - [Kubernetes](#kubernetes)
- [Networking](#networking)
- [Testing](#testing)
- [Security Testing and Team Colors](#security-testing-and-team-colors)
- [Performance](#performance)
- [Software Roles](#software-roles)
- [Tooling](#tooling)
- [AI and LLMs](#ai-and-llms)
- [Cloud Service Models](#cloud-service-models)
- [Software Solutions](#software-solutions)
- [Software Business](#software-business)

## Code

### Programming Paradigms

| Term | Definition |
| :-- | :-- |
| Declarative programming | A paradigm where you describe the result you want and the engine works out the steps (e.g. SQL, HTML/CSS, Terraform). |
| Functional programming | A paradigm that builds programs by composing pure functions over immutable data, avoiding shared state and side effects (e.g. Haskell, Elixir). |
| Imperative programming | A paradigm where you spell out the steps that change program state; procedural and object-oriented programming are imperative styles. |
| Logic programming | A declarative paradigm where you state facts and rules and the engine searches for answers that satisfy them (e.g. Prolog). |
| Object-oriented programming | A paradigm that organizes code into objects bundling data with the behaviour that operates on it, using encapsulation, inheritance and polymorphism (e.g. Java, C#). Also OOP. |
| Procedural programming | A paradigm that structures a program as an ordered sequence of steps grouped into reusable procedures or functions that operate on shared data (e.g. C, Bash). |

### Programming Concepts

| Term | Definition |
| :-- | :-- |
| Closure | Enables functions to keep state. |
| Compiled | Source code is translated ahead of time into machine code or bytecode that runs without the original source (e.g. C, Rust, Go; Java and C# to bytecode). |
| Dependency Injection | Passing a component the dependencies it needs (via constructor, setter or a container) instead of having it create them itself, so implementations can be swapped and mocked in tests. A technique for achieving Inversion of Control. |
| Dependency Inversion | Implementing code so that high-level modules do not depend on low-level modules, ie abstract DB (could use MySQL or Postgres) |
| DTO | Data Transfer Object — a plain object with no behaviour that defines the shape of data passed between layers or over the network (e.g. an API request or response body), decoupling it from internal domain models. |
| Dynamically Typed | Variable types are checked at runtime, so a variable can hold values of any type and type errors surface only when the code executes (e.g. Python, JavaScript, Ruby). |
| first class citizen | a particular entity in a language—like a function, object, or data type—can be used freely and fully like any other value. |
| Garbage collected | Memory is freed automatically by the runtime once objects are no longer reachable, instead of the programmer freeing it manually (e.g. Java, Python, Go, JavaScript). |
| High-level language | A programming language that is closer to human language, abstracting away hardware details. Easier to read, write, and maintain (e.g., Python). |
| immutable | Cannot be changed after it’s created. |
| Interpreted | Source code is executed directly at runtime by an interpreter, with no separate build step (e.g. Python, Ruby, Bash). |
| Inversion of Control | A general principle where a framework or container calls your code and controls flow and object creation, instead of your code driving them ("Hollywood principle": don't call us, we'll call you). Dependency Injection, callbacks and event handlers are ways to achieve it. |
| Low-level language | A programming language that is closer to machine code, with less abstraction from hardware. Provides more control but is harder to use (e.g., C). |
| Statically Typed | Variable types are known at compile time. |
| Transpiled | Source code is translated ahead of time into source code of another language at a similar level of abstraction (e.g. TypeScript to JavaScript). |

### Programming Terms

| Term | Definition |
| :-- | :-- |
| Bytecode | A compact, platform-independent instruction set that a virtual machine executes or JIT compiles, rather than the CPU directly (e.g. JVM `.class` files, .NET IL, Python `.pyc`). |
| Compiler | A tool that converts source code written in one programming language into another, typically into machine code. |
| DSL | Domain-Specific Language. A language built for one narrow job (e.g. SQL, regex, CSS, HCL) rather than general programming, usually declarative: you describe the desired result and the tool works out the steps. |
| FOSS | Free and Open Source Software — software whose source code is freely available to view, modify, and redistribute, usually under a license like MIT, GPL, or Apache. |
| Intellectual Property | Legal ownership of creations of the mind, such as source code, designs and brands, protected by copyright, patents, trademarks and licenses. |
| Machine code | Binary instructions executed directly by a specific CPU architecture (e.g. x86-64, ARM64); the lowest level of software. |
| Open source | Software whose source code is publicly available to view, modify and redistribute under a license (e.g. MIT, Apache, GPL); see FOSS. |
| Ternary Operator | A one line if else statement. |
| Transpiler | Transforms code syntax and features so the code runs across different environments. |

### Object-Oriented Programming

| Term | Definition |
| :-- | :-- |
| Abstraction | Exposing only what a caller needs and hiding the implementation behind a simpler interface, such as an abstract class or interface. |
| Composition | Building behaviour by holding other objects as fields and delegating to them ("has-a"), instead of extending a parent class ("is-a"). Usually preferred over inheritance because it avoids tight coupling to a class hierarchy. |
| Encapsulation | Bundling data with the methods that act on it and restricting direct access to internal state (for example with private fields), so an object controls how its data changes. |
| Inheritance | A class reusing and extending the fields and methods of a parent class ("is-a"). Powerful but couples the child to the parent's implementation. |
| Interface | A contract listing the methods a type must provide, with no implementation. Callers depend on the interface, so implementations can be swapped (see Dependency Inversion). |
| Polymorphism | Treating different types through one shared interface or base type, with each type supplying its own behaviour. |
| SOLID | Five design principles for maintainable object-oriented code: single responsibility, open/closed, Liskov substitution, interface segregation and dependency inversion. See [SOLID Principles](./general/solid-principles.md). |

## Data

| Term | Definition |
| :-- | :-- |
| ACID | A set of properties that guarantee reliable transaction processing in relational database systems |
| Hard delete | Physically removing a row from the database, so it cannot be recovered without a backup. The opposite of a soft delete. |
| Soft delete | Marking a record deleted (a `deleted_at` timestamp or flag) instead of removing the row, so it stays recoverable. A hard delete removes the row. |

## App Development

| Term | Definition |
| :-- | :-- |
| Distributed systems | A system whose components run on multiple networked machines and coordinate by passing messages, so it appears to users as a single system. |
| Embedded Software | Software written to run on dedicated hardware with a specific function (e.g. firmware on a microcontroller), as opposed to general-purpose software running on a computer. |
| ephemeral | Short lived or temporary. |
| Event Driven Architecture | A design where components communicate by emitting and reacting to events (e.g. "order placed") through a broker or queue instead of calling each other directly, so producers and consumers stay decoupled and asynchronous. |
| Firmware | Low-level software written to a device's non-volatile memory that directly controls its hardware, such as the code running on a microcontroller. |
| LTS | Long term support. |
| Microcontroller | A small computer on a single chip (CPU, memory, and I/O) built to run one dedicated task, typically the target hardware for embedded software. |
| Monorepo | A single repository that contains multiple projects, often related, to simplify development and collaboration. |

### Methodologies

| Term | Definition |
| :-- | :-- |
| Agile | Iterative approach that delivers working software in short cycles and adapts to changing requirements through continuous feedback, favoring working software and collaboration over exhaustive upfront documentation. |
| DevOps | Culture and practice of merging development and operations so teams build, ship and run software together, relying on automation (CI/CD, infrastructure as code, monitoring) for fast, reliable releases. |
| Kanban | Agile method that visualizes work on a board, limits work in progress per stage and pulls new items as capacity frees up, with no fixed iterations. |
| Lean | Approach borrowed from manufacturing that cuts waste, delivers in small increments and optimizes the flow of value to users. |
| Scrum | Agile framework that works in fixed-length sprints (1-4 weeks) with defined roles (product owner, scrum master, team) and events (planning, daily standup, review, retrospective). |
| SDLC | Software Development Life Cycle. The end-to-end stages software moves through: planning, requirements, design, implementation, testing, deployment and maintenance. Models like waterfall and agile arrange those stages differently. |
| Spiral | Risk-driven model that repeats planning, risk analysis, building and evaluation in loops, growing the product with each pass. |
| V-Model | Waterfall variant in which each development phase is paired with a matching testing phase (e.g. requirements with acceptance tests, design with integration tests). |
| Waterfall | Linear model where each phase (requirements, design, implementation, testing, deployment, maintenance) must finish before the next begins. Predictable and well documented, but changes late in the project are costly. |
| XP | Extreme Programming. Agile method built on engineering practices such as pair programming, TDD, continuous integration, small frequent releases and constant refactoring. |

#### Practices

| Term | Definition |
| :-- | :-- |
| BDD | Behavior-Driven Development. Requirements are written as plain-language Given-When-Then scenarios and automated as tests. See [BDD](./general/software-testing.md#behavior-driven-development-bdd). |
| CI/CD | Continuous Integration/Continuous Deployment (or Delivery). CI automatically builds and tests every merged change; CD automatically ships passing changes to staging or production. |
| TDD | Test-Driven Development. You write the test first and then the code that makes it pass. |

### Frontend

| Term | Definition |
| :-- | :-- |
| [CSS](./web-dev/frontend/css.md) | Cascading Style Sheets — the language used to style a document, including colors, fonts, spacing, and layout. |
| CSSOM | CSS Object Model — the browser's representation of stylesheets and their rules, exposed through APIs that JavaScript can read and modify. |
| DOM | Document Object Model — the live tree of nodes representing a document, exposed through APIs that JavaScript can use to read, create, and update its content and structure. |
| Frontend | The client-side part of an application responsible for user interface and interaction. |
| HTML | HyperText Markup Language — the markup language that defines a web document's content, structure, and semantics. The browser parses HTML into DOM nodes. |
| [JavaScript](./languages/javascript/javascript.md) | A programming language used in browsers to implement behavior, respond to events, and update the DOM and styles; it also runs outside browsers. |
| Micro frontend | Splitting a web UI into independently built and deployed pieces, each owned by a separate team, that are composed into one page in the browser or at build time (e.g. via Module Federation, iframes or Web Components). The frontend counterpart of microservices. |
| Shadow DOM | A browser feature that attaches an encapsulated DOM tree to a host element, commonly used for a Web Component's internal markup and styles. It scopes styles across the boundary but is not a security boundary. |

### Backend

| Term | Definition |
| :-- | :-- |
| API | Application Programming Interface — a defined set of rules and protocols that lets one piece of software request services or data from another. |
| Backend | The server-side part of an application responsible for data processing, storage, and business logic. |
| daemon | A background process that runs continuously and handles tasks or requests without direct user interaction. Common in operating systems and servers. |
| microservices | Breaking applications into tiny remote services that run independently of each other. |
| Pub/Sub Model | Publisher -> Message Broker (routes topics) -> Subscriber |

### Platform

| Term | Definition |
| :-- | :-- |
| Grafana | A dashboard and alerting UI that queries data sources such as Prometheus (metrics) and Loki (logs) and visualizes them in one place. |
| KMS | Key Management Service. A system used to securely create, store, and control cryptographic keys used for encryption. |
| Loki | A log aggregation system from Grafana Labs. It indexes only labels, not full log text, which keeps it cheap, and is queried with LogQL. |
| Platform engineering | Building an internal developer platform of self-service tooling and paved paths so product teams can ship and run software without managing the underlying infrastructure. |
| Prometheus | An open-source monitoring system that scrapes numeric metrics from services on an interval, stores them as time series and is queried with PromQL. Commonly feeds Grafana and alerts. |
| SLA | Service Level Agreement — a contract between a provider and a customer promising a measurable level of service (e.g. 99.9% uptime), with penalties such as service credits when it is missed. |
| SLI | Service Level Indicator — the actual measured metric an SLO and SLA are judged on, e.g. the percentage of successful requests or requests served under 200 ms. |
| SLO | Service Level Objective — the internal target for an SLI, usually set stricter than the SLA so the team has headroom before the contractual promise is broken. |

### CI/CD

| Term | Definition |
| :-- | :-- |
| Argo CD | A GitOps continuous delivery tool for Kubernetes. It watches a Git repo and syncs the cluster to match it, flagging and optionally reverting drift. |
| GitOps | Using Git as the single source of truth for infrastructure and app config. Changes are made by pull request and an automated agent (Argo CD, Flux) applies them to the environment. |

### Infrastructure

| Term | Definition |
| :-- | :-- |
| Container orchestration | Automating how containers are scheduled, scaled, networked and restarted across a cluster of machines. Kubernetes is the dominant implementation. |
| Container runtime | The software on each node that pulls images and starts, stops and manages containers (e.g. containerd, CRI-O). |
| IaC | Infrastructure as Code. Defining servers, networks and clusters in version-controlled files (Terraform, Ansible) so environments are reproducible and reviewable. |

#### Kubernetes

| Term | Definition |
| :-- | :-- |
| API server | The Kubernetes control plane front door. Every client (`kubectl`, the scheduler, kubelets) reads and writes cluster state through its REST API. |
| Control plane | The part of a Kubernetes cluster that decides what runs where and keeps it that way. Made of the API server, etcd, scheduler and controller manager, as opposed to the worker nodes that run the workloads. |
| Controller manager | The control plane process that runs controllers, loops that compare actual state to desired state and act to close the gap (e.g. keeping a Deployment at 3 replicas). |
| Deployment | A Kubernetes object that declares how many replicas of a pod to run and handles rolling updates and rollbacks. |
| etcd | A distributed key-value store that holds all Kubernetes cluster state. The API server is its only client. |
| Helm | The package manager for Kubernetes. A chart bundles templated manifests plus default values, and installing it creates a versioned release you can upgrade or roll back. |
| Helm chart | A Helm package: a directory of templated Kubernetes manifests and a `values.yaml` of defaults that you override per environment. |
| Ingress | A Kubernetes object that routes external HTTP(S) traffic to services inside the cluster by host or path, implemented by an ingress controller such as NGINX or Traefik. |
| k3s | A lightweight, certified Kubernetes distribution packaged as a single small binary, suited to edge, homelab and CI clusters. |
| Kube Proxy | A node component that maintains network rules so traffic to a Service reaches the right pods, load balancing across them. |
| kubectl | The command-line client for the Kubernetes API, used to apply manifests, inspect resources and read logs. |
| kubelet | The agent on each node that takes pod specs from the API server, has the container runtime run them and reports status back. |
| Kubernetes | Often written K8s. An open-source container orchestrator that runs workloads declaratively: you describe the desired state and controllers keep the cluster matching it. |
| Managed Kubernetes | A cloud-hosted Kubernetes where the provider runs the control plane: GKE (Google), EKS (AWS) and AKS (Azure). |
| minikube | A tool that runs a single-node Kubernetes cluster on a laptop for local development and learning. |
| Namespace | A Kubernetes scope that groups and isolates resources within one cluster, commonly per team or environment. |
| Node | A worker machine (VM or physical) in a Kubernetes cluster. Runs the kubelet, kube-proxy, a container runtime and the pods. |
| Operator | A Kubernetes controller that encodes operational knowledge for an application, managing it through custom resources (e.g. a database operator handling backups and failover). |
| Pod | The smallest deployable Kubernetes unit: one or more containers that share networking and storage and are scheduled together onto one node. |
| Rancher | A management platform for running many Kubernetes clusters from one UI and API, adding centralized authentication, RBAC, policy and provisioning across clouds and on-prem. Also the maker of k3s and RKE2. |
| Scheduler | The control plane component that assigns each new pod to a node based on available resources and constraints. |
| Service | A stable network address and load balancer in front of a changing set of pods, so other workloads reach them by name. |

## Networking

| Term | Definition |
| :-- | :-- |
| Deep link | A URL that opens a specific page or screen inside a website or app (e.g. a product page or a mobile app view) instead of its home page. |
| Edge Requests | Requests served/handled at edge servers close to users. Benefits are lower latency, faster response, smarter request handling. |
| URI | Uniform Resource Identifier. |
| URL | Uniform Resource Locator. |

## Testing

| Test Type | Description | Best Used For |
| --- | --- | --- |
| A/B | Compares two variants of a feature against real users to measure impact. | Making data-driven product decisions. |
| Acceptance (UAT) | Validates the software against business/user requirements, often performed by stakeholders. | Confirming the product meets user needs before sign-off. |
| Accessibility | Checks that the application is usable by people with disabilities (screen readers, keyboard nav, contrast, etc.). | Meeting a11y standards (e.g. WCAG) and ensuring inclusive UX. |
| Canary | Rolls a change out to a small subset of real traffic/users before a full release. | Detecting regressions in production with limited blast radius. |
| Chaos | Deliberately injects failures (e.g. killing services, network partitions) into a system. | Validating resilience and fault tolerance in production-like environments. |
| Contract | Verifies that the interface between two services (e.g. API request/response shape) matches an agreed contract. | Catching breaking changes between independently deployed services. |
| End-to-End (E2E) | Simulates real user workflows through the entire application stack, from UI to backend. | Confirming complete user journeys work as intended. |
| Exploratory | Unscripted, ad hoc testing driven by tester intuition and domain knowledge. | Finding edge cases and usability issues that scripted tests miss. |
| Integration | Verifies that multiple components or services work correctly together (e.g. a service and a database). | Catching issues at the boundaries between modules or systems. |
| Load | Tests system behavior under expected or peak concurrent usage. | Validating performance and stability under normal-to-high traffic. |
| Mutation | Introduces small code changes ("mutants") to check whether the existing test suite catches them. | Measuring the effectiveness/quality of a test suite. |
| Regression | Re-runs existing tests after a change to confirm previously working functionality still works. | Preventing new changes from breaking existing behavior. |
| Sanity | A narrow, focused check that a specific bug fix or new change works as expected, without a full regression pass. | Quickly validating a recent code change or hotfix. |
| Security | Probes for vulnerabilities (injection, auth bypass, data exposure, etc.). | Identifying exploitable weaknesses before attackers do. |
| Smoke | A quick, shallow pass over the most critical functionality to confirm a build isn't fundamentally broken. | Gatekeeping a new build/deploy before investing in deeper testing. |
| Stress | Pushes the system beyond normal capacity to find its breaking point. | Understanding failure modes and capacity limits. |
| System | Tests the fully integrated application as a whole against its overall requirements. | Validating end-to-end functional and non-functional requirements before release. |
| Unit | Verifies a single function, method, or class in isolation, typically with dependencies mocked/stubbed. | Catching logic bugs early, fast feedback during development. |

## Security Testing and Team Colors

| Term | Definition |
| :-- | :-- |
| Black box | A test where the tester gets no internal knowledge of the target, only what an outside attacker would see. |
| Black hat | A hacker who breaks into systems without permission, for personal gain or to cause harm. |
| Blue team | The defenders: monitor, detect, respond to and harden against attacks (e.g. SOC analysts, incident responders). |
| Bug bounty | A program that pays outside researchers to report vulnerabilities found in a company's systems within agreed rules. |
| C2 (command and control) | Infrastructure an attacker, or a red team simulating one, uses to remotely control compromised machines. |
| Exploit | Code or a technique that takes advantage of a vulnerability to gain unintended behavior or access. |
| Gray box | A test where the tester gets partial knowledge of the target, such as a low-privilege account or architecture diagram. |
| Gray hat | A hacker who probes systems without permission but without malicious intent, often disclosing what they find. |
| Green team | Bridges security and development or operations teams, helping fix findings and build security into the pipeline. Usage varies. |
| Lateral movement | Moving from one compromised system to others inside a network to reach the real target. |
| Orange team | Trains and educates developers and the blue team, using red team findings to improve security awareness. Usage varies. |
| Payload | The part of an exploit that does the attacker's intended action once it runs (e.g. opening a reverse shell). |
| Pentest (penetration test) | An authorized, time-boxed simulated attack that finds and exploits vulnerabilities to show real risk. Usually broad and focused on finding weaknesses. |
| Persistence | Techniques an attacker uses to keep access to a compromised system across reboots or credential changes. |
| Privilege escalation | Gaining higher permissions than initially granted, such as user to admin or root. |
| Purple team | Red and blue teams working together, sharing attack techniques and detection results so defenses improve faster. Often a collaborative exercise rather than a standing team. |
| Recon (reconnaissance) | Gathering information about a target before attacking, either passive (public sources, OSINT) or active (scanning). |
| Red team | The attackers: run realistic, goal-driven simulated attacks (often stealthy and over weeks) to test whether the organization detects and responds. Broader than a pentest. |
| Rules of engagement | The written scope, limits and permissions agreed before a pentest or red team exercise. |
| Vulnerability assessment | A scan-and-report review that lists known weaknesses without exploiting them; shallower than a pentest. |
| White box | A test where the tester gets full internal knowledge, such as source code, configs and architecture. |
| White hat | An ethical hacker who tests systems with permission to find and fix weaknesses. |
| Yellow team | The builders (developers and architects) who create the software and systems the other teams test. Usage varies. |

## Performance

| Term | Definition |
| --- | --- |
| AOT | Ahead-of-time compilation: translating code to machine code at build time, before it runs. Gives fast startup and no runtime compiler cost, but cannot optimize from observed behavior and ties the binary to a platform. |
| Backpressure | A consumer signaling a faster producer to slow down (or dropping, buffering or rejecting work) when it cannot keep up, so queues and memory stay bounded instead of growing until the system fails. Examples: TCP flow control, bounded queues, HTTP 429 or 503 responses, streaming APIs. |
| Benchmarking | Running a repeatable workload against a system to measure its performance, so results can be compared before and after a change or against alternatives. |
| Bottleneck | The slowest stage or most constrained resource in a system, which caps overall throughput or latency; speeding up anything else barely helps. |
| Eager loading | Fetching or initializing data up front, such as an ORM loading a related entity with the parent query. Pays the cost once and avoids N+1 queries, but wastes work if the data goes unused. |
| JIT | Just-in-time compilation: compiling code to machine code at runtime, usually for hot paths. Can reach higher peak speed by optimizing from observed behavior, but slows startup and uses extra CPU and memory while warming up. |
| Latency | The time one operation takes from request to response, usually in milliseconds. Reported as percentiles (p50, p95, p99) because the average hides the slow tail. |
| Lazy loading | Deferring a load until first access, such as an ORM fetching a related entity only when it is read. Can cause N+1 queries. |
| Memory leak | Memory that a program no longer needs but never releases, such as unfreed allocations in manual-memory languages or lingering references (listeners, caches, closures) that stop a garbage collector from reclaiming it. Usage grows over time until performance degrades or the process crashes with out-of-memory. Found with heap profiling or heap snapshots. |
| p50 | 50th percentile (median): half of measurements fall at or below it. Shows typical latency. |
| p95 | 95th percentile: the value that 95% of measurements fall at or below, so only the slowest 5% exceed it. Used for latency, where it shows the slow tail that the average hides. |
| p99 | 99th percentile: only the slowest 1% of measurements exceed it. Shows worst-case tail latency, which affects the most heavily loaded users and requests. |
| Profiling | Measuring where a running program spends its time and resources (CPU, memory, I/O, queries) to find what to optimize instead of guessing. |
| Throughput | The amount of work completed per unit of time, such as requests per second. Distinct from latency: a system can have high throughput and still be slow for each individual request. |

## Software Roles

| Term | Definition |
| :-- | :-- |
| Backend developer | Builds the server side of an application: APIs, business logic, databases, authentication and integrations with other services. |
| DevOps engineer | Bridges development and operations by automating build, test and deployment (CI/CD), provisioning infrastructure as code and monitoring running systems so teams ship reliably. |
| Frontend developer | Builds what users see and interact with in the browser or app: UI components, layout, state, accessibility and performance, consuming backend APIs. |
| Fullstack developer | Works across the frontend, backend and database to deliver a feature end to end, trading depth in any one layer for breadth. |
| Infrastructure engineer | Designs, provisions and maintains the underlying compute, networking, storage and cloud resources that applications run on, typically through infrastructure as code. |
| Platform engineer | Builds an internal developer platform of self-service tooling and paved paths so product teams can ship and run software without managing the infrastructure themselves. |
| Site reliability engineer | Often shortened to SRE. Applies software engineering to operations: sets reliability targets (SLOs), builds monitoring and automation, and leads incident response. |
| Staff engineer | A senior individual-contributor level above senior engineer that sets technical direction across teams, leads cross-cutting projects and mentors others without managing people. |
| Systems engineer | Designs and integrates the components of a larger system (hardware, software, networks and the interfaces between them), defining requirements and making sure the whole works together. |

## Tooling

| Term | Definition |
| :-- | :-- |
| Bookmarklet | A bookmark whose URL is a `javascript:` snippet that runs against the current page when clicked. Limited by CORS and CSP, so it often opens a URL with data in the query string instead (related: userscript, browser extension). |
| Bundler | A tool that packages multiple files and their dependencies into a single file or set of files for deployment. |
| CPU bound | A condition where the speed of a program is limited by the processor's computation power. |
| cron | Operating system utility used to schedule automation script executions. |
| Elasticsearch | A distributed, open-source search and analytics engine for handling large volumes of data in real time. |
| Hadoop | An open-source framework for distributed storage and processing of large data sets using clusters of computers. |
| IO bound | A condition where the speed of a program is limited by input/output operations like reading files or network requests. |
| Package Manager | A tool that automates the process of installing, upgrading, and managing software dependencies. |
| Prune | Remove unused or unneeded items (dead code, dependencies, stale branches, old data) to cut size and clutter. |
| Redis | An in-memory data structure store used as a database, cache, and message broker for high-performance applications. |
| Runtime | The environment in which a program or script executes, including the necessary tools and resources. |
| tree shaking | A code optimization technique that removes unused code (dead code) from the final bundle during the build process. |

## AI and LLMs

| Term | Definition |
| :-- | :-- |
| Agent | An LLM run in a loop that decides which tools to call, reads the results and repeats until the task is done, instead of answering once. |
| Auto mode | An agentic coding tool mode where the agent proceeds without asking for each step: routine, low-risk actions are approved automatically, while risky ones are still blocked or sent for confirmation. |
| Context compaction | Summarizing earlier conversation history into a shorter form when the context window fills, so a long session can continue. |
| Context window | The maximum number of tokens a model can consider at once, covering the system prompt, history, tool results and its own reply. |
| Embedding | A vector of numbers that represents the meaning of text, so similar texts sit close together. Used for semantic search and RAG. |
| Hallucination | A model stating something false or invented with confidence. |
| Harness | The program around a model that supplies its system prompt and tools, runs the agent loop and enforces permissions. Claude Code and Codex are harnesses. |
| Inference | Running a trained model to produce output, as opposed to training it. |
| Max output | The cap on how many tokens a model can generate in a single response, separate from the context window. |
| MCP | Model Context Protocol, an open standard for connecting an AI application to external tools and data through servers that expose them in a uniform way. |
| Ollama | A local runtime that downloads open-weight models, runs them on your own hardware and serves them through an HTTP API, so tools can use them instead of a hosted provider. |
| Open-weight model | A model whose trained weights are published for download, so it can be run locally. Not necessarily open source, since training data and code may be withheld. |
| Prompt caching | Reusing the already-processed start of a repeated prompt to cut cost and latency on later requests. |
| Quantization | Storing model weights at lower numeric precision to shrink memory use and speed up inference, at a small cost in quality. |
| RAG | Retrieval-augmented generation: fetching relevant documents and adding them to the prompt so the model answers from them. |
| Skill | A packaged set of instructions an agent loads when a task matches, instead of keeping them in every prompt. |
| Subagent | A separate agent started by another agent for a subtask, with its own context window, that returns only its result. |
| System Prompt | A predefined instruction that sets the AI’s behavior, tone, and constraints. |
| Temperature | Controls randomness in responses. Higher values are more creative, lower are more deterministic. |
| Token | The unit of text a model reads and writes, roughly a word fragment. Context limits, output limits and billing are counted in tokens. |
| Tool use | A model requesting that the harness run a function, such as a shell command or file read, and then receiving the result. |
| User Prompt | The input provided by the user to request information or an action. |
| Yolo mode | An agentic coding tool mode that disables permission prompts so the agent runs every command and file edit unattended ("you only live once"). Fastest but unsafe; use only in a sandbox or disposable environment. |

## Cloud Service Models

| Term | Definition |
| :-- | :-- |
| IaaS | Infrastructure as a Service — the provider rents raw compute, storage and networking (e.g. virtual machines); you manage the OS, runtime and app (e.g. AWS EC2, Hetzner, DigitalOcean). |
| PaaS | Platform as a Service — the provider runs the servers and runtime; you deploy only your code or container and configure it (e.g. Fly.io, Render, Heroku). |
| SaaS | Software as a Service — software licensed on a subscription basis and hosted centrally, accessed by users over the internet. |

## Software Solutions

| Term | Definition |
| :-- | :-- |
| BI | Business Intelligence — software that pulls data from many sources into dashboards and reports for analysis and decisions (e.g. Tableau, Power BI, Metabase). |
| CMS | Content Management System — software for creating, editing and publishing content (pages, posts, media), usually with roles and workflows, without writing code for each change. Headless CMSs expose content over an API instead of rendering the site (e.g. WordPress, Contentful, Strapi). |
| CRM | Customer Relationship Management — software that tracks contacts, accounts, deals and interactions so sales, marketing and support teams share one view of each customer (e.g. Salesforce, HubSpot). |
| ERP | Enterprise Resource Planning. Software that integrates core business processes (finance, HR, supply chain, inventory, manufacturing) into a single system. |
| HRIS | Human Resources Information System — software that stores employee records and handles payroll, benefits, time off and onboarding (e.g. Workday, BambooHR). |
| ITSM | IT Service Management — software for handling IT requests, incidents and changes through tickets and workflows (e.g. ServiceNow, Jira Service Management). |
| LMS | Learning Management System — software for delivering, tracking and grading courses and training (e.g. Moodle, Canvas). |
| WMS | Warehouse Management System — software that tracks inventory locations and directs receiving, picking, packing and shipping inside a warehouse. |

## Software Business

| Model | Description | Examples |
| --- | --- | --- |
| Ad-Supported | Free to use; revenue comes from ads shown to users instead of a direct charge. | Free mobile games, free tiers of Spotify/YouTube |
| Donation / Pay-What-You-Want | Software is free; users optionally pay any amount they choose. | Wikipedia, VLC, many open-source CLI tools |
| Freemium | A free tier with core functionality, plus a paid tier that unlocks advanced features, higher limits, or removes restrictions. | Notion, Dropbox, Slack (free vs. paid workspaces) |
| Marketplace / Commission-Based | The platform is free to join; revenue comes from a cut of transactions or listings made through it. | Shopify App Store, Apple App Store, Steam |
| Open-Core | The base product is open-source and free; proprietary add-ons, support, or a hosted version are sold on top. | GitLab, Elastic, HashiCorp (pre-license-change) |
| Perpetual License | A one-time payment grants indefinite use of a specific version, often with paid upgrades for major new versions. | Older versions of Microsoft Office, JetBrains perpetual fallback license |
| Subscription (SaaS) | Recurring (monthly/annual) payment for continued access; typically hosted and continuously updated by the vendor. | Salesforce, Microsoft 365, Adobe Creative Cloud |
| Tiered Licensing | Multiple fixed packages (e.g. Basic/Pro/Enterprise) differentiated by feature set, seats, or support level. | Zoom, Atlassian products, GitHub plans |
| Usage-Based (Pay-As-You-Go) | Charges scale with actual consumption — API calls, compute time, storage, or seats used. | AWS, Twilio, OpenAI/Anthropic API billing |
| White-Label / OEM Licensing | The software is licensed to another company to rebrand and resell as part of its own product. | Payment processors embedded in POS systems, chat widgets rebranded by agencies |
