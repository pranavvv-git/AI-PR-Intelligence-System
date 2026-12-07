# AI PR Intelligence System

### Smarter Code Reviews. Better Developer Experience.

An AI-powered full-stack platform designed to bring GitHub repository management, pull request insights, and intelligent code reviews into one centralized developer workspace.

---

## About

AI PR Intelligence System is a full-stack application that integrates with GitHub to simplify repository management and improve the code review workflow.

The platform aims to help developers analyze pull requests, understand code changes, identify potential issues, and improve software quality through AI-powered code intelligence.

## Tech Stack

| Category         | Technologies                                         |
| ---------------- | ---------------------------------------------------- |
| Frontend         | React, TypeScript                                    |
| Styling          | Tailwind CSS                                         |
| Build Tool       | Vite                                                 |
| Icons            | Lucide React                                         |
| Backend          | Node.js, Express.js                                  |
| Backend Language | TypeScript                                           |
| Database         | MongoDB, Mongoose                                    |
| Authentication   | GitHub OAuth, Express Session                        |
| API Integration  | GitHub REST API                                      |
| Security         | Encrypted GitHub access tokens, protected API routes |

## Project Structure

```text
AI-PR-Intelligence-System/
│
├── apps/
│   ├── web/                  # Frontend application
│   │   └── src/
│   │
│   └── api/                  # Backend application
│       └── src/
│           ├── config/
│           ├── controllers/
│           ├── middleware/
│           ├── models/
│           ├── routes/
│           ├── services/
│           └── types/
│
├── .gitignore
└── README.md
```

## Implemented Features

### Frontend

- Modern dashboard interface
- Sidebar navigation
- GitHub-connected user profile
- Repository overview
- Repository listing and synchronization
- Dashboard statistics interface

### Backend

- Express.js REST API
- GitHub OAuth authentication
- Authenticated user profile endpoint
- GitHub repository integration
- Repository synchronization with MongoDB
- Encrypted GitHub access token storage
- Session-based authentication
- Protected API routes

## Getting Started

### Prerequisites

- Node.js
- npm
- MongoDB Atlas or local MongoDB
- GitHub OAuth application credentials

### 1. Clone the Repository

```bash
git clone https://github.com/pranavvv-git/AI-PR-Intelligence-System.git

cd AI-PR-Intelligence-System
```

### 2. Configure the Backend

Open a terminal in the project root:

```bash
cd apps/api
npm install
```

Configure the required environment variables in the backend `.env` file, including MongoDB connection details, GitHub OAuth credentials, and token encryption settings.

### 3. Start the Backend

```bash
npm run dev
```

The backend API runs on port `5000` by default.

### 4. Configure the Frontend

Open a second terminal from the project root:

```bash
cd apps/web
npm install
```

### 5. Start the Frontend

```bash
npm run dev -- --host 127.0.0.1
```

Open the local URL:

```text
http://127.0.0.1:5173
```

Keep both development servers running while using the application.

## Build

### Frontend

```bash
cd apps/web
npm run build
```

### Backend

```bash
cd apps/api
npm run build
```

## Development Roadmap

- [x] Backend foundation
- [x] GitHub OAuth integration
- [x] GitHub repository integration
- [x] Frontend dashboard integration
- [x] Pull request integration
- [x] Pull request details and code diff analysis
- [x] AI-powered code review engine
- [x] Review history and analytics
- [x] Testing and deployment

## Project Status

The core full-stack foundation is implemented, including GitHub authentication, repository synchronization, MongoDB integration, and frontend-backend connectivity.

The project is actively under development. Pull request analysis and the AI-powered code review engine are planned as the next major development milestones.

---

**AI PR Intelligence System**

*Built to make code reviews smarter and software development better.*
