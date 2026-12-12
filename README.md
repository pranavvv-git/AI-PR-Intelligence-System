# AI PR Intelligence System

### Understand Every Change. Detect Every Risk. Ship with Confidence.

An AI-powered developer intelligence platform that transforms GitHub pull requests into actionable code insights through intelligent reviews, security analysis, risk assessment, and merge readiness evaluation.

<p align="center">

  **Code Intelligence · Security Insights · Release Confidence**

</p>

<p align="center">

  ![React](https://img.shields.io/badge/React-2026-61DAFB?logo=react&logoColor=black)
  ![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)
  ![Node.js](https://img.shields.io/badge/Node.js-Backend-339933?logo=node.js&logoColor=white)
  ![MongoDB](https://img.shields.io/badge/MongoDB-Database-47A248?logo=mongodb&logoColor=white)
  ![AI](https://img.shields.io/badge/AI-Gemini-4285F4?logo=google&logoColor=white)

</p>

---

## Table of Contents

- [Overview](#overview)
- [Why AI PR Intelligence System?](#why-ai-pr-intelligence-system)
- [Core Capabilities](#core-capabilities)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Running the Application](#running-the-application)
- [Testing](#testing)
- [Security](#security)
- [Project Roadmap](#project-roadmap)
- [Author](#author)

---

## Overview

Code reviews are an essential part of software development, but understanding complex changes, identifying security concerns, and evaluating release risks can take significant time.

**AI PR Intelligence System** brings these workflows together in one centralized developer workspace.

It connects directly with GitHub, retrieves repository and pull request information, and combines AI-powered analysis with rule-based security checks to provide meaningful insights into code changes.

Instead of treating a pull request as just a collection of changed files, the platform evaluates it from multiple perspectives:

- Code quality and potential issues.
- Security vulnerabilities and suspicious patterns.
- Overall pull request risk.
- Review and CI status.
- Merge readiness based on available evidence.

The result is a more informed and structured pull request review workflow.

## Why AI PR Intelligence System?

| Traditional Workflow | AI PR Intelligence System |
|---|---|
| Manually inspect every change | AI-assisted code review |
| Separate security checks | Centralized security intelligence |
| Subjective risk evaluation | Structured PR risk assessment |
| Check merge conditions manually | Evidence-based merge readiness |
| Review information across multiple pages | Unified developer workspace |

## Core Capabilities

### 01. GitHub Integration

Connect your GitHub account and manage repository activity from a centralized dashboard.

- GitHub OAuth authentication.
- Repository synchronization.
- Public and private repository visibility.
- Pull request synchronization.
- Repository and pull request metadata retrieval.

### 02. AI Code Intelligence

Turn pull request changes into understandable and actionable review insights.

- AI-generated pull request summaries.
- Code quality scoring.
- Potential bug and code issue identification.
- Contextual review findings.
- Explanations and suggested improvements.
- Persistent review history.

### 03. Security Intelligence

Combine AI-assisted security analysis with rule-based detection.

- Potential security issue identification.
- Secret and credential pattern detection.
- Dynamic code execution detection.
- Insecure TLS configuration detection.
- Severity-based findings.
- Suggested remediation guidance.

### 04. Pull Request Risk Engine

Evaluate the potential risk associated with a pull request.

- Risk score calculation.
- Critical, high, medium, and low severity classification.
- Findings breakdown.
- Risk explanations.
- Review-based recommendations.

### 05. Merge Readiness Intelligence

Understand whether a pull request has sufficient evidence to be considered ready for merging.

- AI review and security evidence.
- Critical and high-severity finding checks.
- GitHub review status.
- CI check status.
- Merge conflict awareness.
- Missing and outdated evidence detection.

### 06. Developer Analytics

Get a centralized overview of repository and pull request activity.

- Pull request statistics.
- AI review quality trends.
- Security findings distribution.
- Pull request risk distribution.
- Repository-level insights.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript |
| Styling | Tailwind CSS |
| Build Tool | Vite |
| Icons | Lucide React |
| Backend | Node.js, Express.js |
| Backend Language | TypeScript |
| Database | MongoDB, Mongoose |
| Authentication | GitHub OAuth, Express Session |
| External API | GitHub REST API |
| AI Integration | Google Gemini API |
| Token Security | AES-256-GCM encryption |
| Testing | Node.js Test Runner |

## System Architecture

The platform follows a modular full-stack architecture.

```text
                 DEVELOPER
                     |
                     v
          +----------------------+
          |    React Frontend    |
          |   TypeScript + Vite  |
          +----------------------+
                     |
                     v
          +----------------------+
          |    Express REST API  |
          |      TypeScript      |
          +----------------------+
                     |
          +----------+-----------+
          |          |           |
          v          v           v
      GitHub API  AI Services  MongoDB
          |          |           |
          v          v           v
      Repository  Code Review  User Data
      & PR Data   Security     PR Records
                  Analysis     Review History
                     |
                     v
          +----------------------+
          | Intelligence Engines|
          |----------------------|
          | PR Risk Assessment   |
          | Merge Readiness      |
          | Security Rules       |
          +----------------------+
                     |
                     v
          +----------------------+
          |  Developer Dashboard |
          | Insights & Analytics |
          +----------------------+
```

## Project Structure

```text
AI-PR-Intelligence-System/
│
├── apps/
│   │
│   ├── web/                       # React frontend
│   │   └── src/
│   │       ├── components/
│   │       ├── config/
│   │       ├── App.tsx
│   │       ├── App.css
│   │       └── main.tsx
│   │
│   └── api/                       # Express backend
│       └── src/
│           ├── config/
│           ├── controllers/
│           ├── middleware/
│           ├── models/
│           ├── routes/
│           ├── services/
│           ├── types/
│           └── server.ts
│
├── .gitignore
└── README.md
```

---

## Getting Started

### Prerequisites

Make sure you have the following installed:

- Node.js
- npm
- MongoDB Atlas or local MongoDB
- GitHub OAuth application credentials
- Google Gemini API key

### 1. Clone the Repository

```bash
git clone https://github.com/pranavvv-git/AI-PR-Intelligence-System.git

cd AI-PR-Intelligence-System
```

### 2. Backend Setup

```bash
cd apps/api
npm install
```

Create a `.env` file inside `apps/api`:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string

GITHUB_CLIENT_ID=your_github_client_id
GITHUB_CLIENT_SECRET=your_github_client_secret

SESSION_SECRET=your_session_secret
TOKEN_ENCRYPTION_KEY=your_token_encryption_key

GEMINI_API_KEY=your_gemini_api_key
```

Replace the placeholder values with your own credentials.

**Important:** Never commit environment files, API keys, or authentication secrets to GitHub.

### 3. Start the Backend

```bash
npm run dev
```

Backend runs at:

```text
http://localhost:5000
```

### 4. Frontend Setup

Open a second terminal from the project root:

```bash
cd apps/web
npm install
```

Create a `.env` file inside `apps/web`:

```env
VITE_API_URL=http://127.0.0.1:5000/api
```

### 5. Start the Frontend

```bash
npm run dev -- --host 127.0.0.1
```

Open the application:

```text
http://127.0.0.1:5173
```

Keep both frontend and backend development servers running.

---

## Build

**Frontend**

```bash
cd apps/web
npm run build
```

**Backend**

```bash
cd apps/api
npm run build
```

## Testing

Run the backend automated test suite:

```bash
cd apps/api
npm test
```

The current test suite covers:

- Security rule detection.
- AI security review response validation.
- Pull request risk assessment.
- Merge readiness evaluation.

---

## Security

Security is an important part of the platform's architecture.

- GitHub OAuth authentication.
- Protected backend API routes.
- Session-based authentication.
- AES-256-GCM encrypted GitHub token storage.
- Environment-based secret management.
- Validation of AI-generated analysis responses.

**Note:** AI-generated findings and merge recommendations are decision-support signals, not guarantees. Developers should manually verify findings and review code before merging.

## Project Roadmap

- [x] Full-stack application foundation
- [x] GitHub OAuth integration
- [x] Repository synchronization
- [x] Pull request integration
- [x] Pull request code diff retrieval
- [x] AI-powered code review
- [x] Security analysis engine
- [x] Rule-based security checks
- [x] Pull request risk assessment
- [x] Merge readiness evaluation
- [x] Review history
- [x] Analytics dashboard
- [x] Backend automated tests
- [ ] Production deployment
- [ ] End-to-end production verification

### Future Enhancements

- Repository health scoring.
- Change impact visualization.
- Test gap analysis.
- Technical debt intelligence.
- Expanded security detection rules.
- Advanced analytics and observability.

---

## Author

**Pranav Thakur**

GitHub: [@pranavvv-git](https://github.com/pranavvv-git)

Project Repository: [AI PR Intelligence System](https://github.com/pranavvv-git/AI-PR-Intelligence-System)

---

**AI PR Intelligence System**

*Understand the code. Uncover the risks. Make better release decisions.*
