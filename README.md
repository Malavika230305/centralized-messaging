# Quivora – Centralized Messaging Application

A full-stack, real-time centralized messaging application built using **React, TypeScript, Python, FastAPI, PostgreSQL, SQLAlchemy, and WebSockets**.

Quivora provides a centralized platform for users to communicate through private and group conversations with real-time message delivery, online presence, read receipts, message reactions, typing indicators, and conversation management.

---

## Project Overview

Quivora is designed to provide a seamless and reliable messaging experience through a modern web interface and a scalable backend architecture.

The application uses **FastAPI REST APIs** for authentication, user management, conversations, and message operations. **WebSockets** enable real-time communication, instant message delivery, typing indicators, and online presence updates.

The frontend is developed using **React and TypeScript**, while **PostgreSQL and SQLAlchemy** manage persistent application data.

The project follows a structured backend architecture using controllers, services, repositories, models, schemas, and routers.

---

## Key Features

### 1. Authentication and Security

- User registration and login
- JWT-based authentication
- Secure password hashing
- Protected frontend routes
- Authenticated API endpoints
- Active user validation
- Token-based WebSocket authentication

### 2. User Management

- User profile retrieval
- User information management
- User listing
- Active user validation
- Online and offline presence tracking

### 3. Conversation Management

- One-to-one conversations
- Group conversations
- Create and manage group conversations
- Add participants to existing groups
- Conversation listing
- Search conversations
- Filter group conversations
- Pin and unpin conversations
- Pinned conversations displayed at the top
- User-specific conversation pin status

### 4. Real-Time Messaging

- Send and receive messages
- Instant message delivery using WebSockets
- One-to-one messaging
- Group messaging
- Message persistence in PostgreSQL
- Real-time message broadcasting
- Message editing
- Message deletion
- Sender information in conversations

### 5. Advanced Messaging Features

**Message Reactions**

- React to messages using emojis.
- Supported reactions include 👍 ❤️ 😂 😮 😢 🙏 🔥 👏.

**Read Receipts**

- Track message read status.
- Update read receipts when messages are read.

**Typing Indicator**

- Display when another participant is typing.
- Real-time typing status updates.

**Unread Message Counter**

- Display unread message counts in the conversation list.
- Update unread counts when new messages arrive.
- Clear unread counts when conversations are opened.

**Message Management**

- Edit previously sent messages.
- Delete messages.
- Maintain message history.

**Conversation Pinning**

- Pin important conversations.
- Unpin conversations when no longer needed.
- Keep pinned conversations at the top.
- Store pin status separately for each user.

### 6. Online Presence

- Online and offline user status
- Active WebSocket connection tracking
- Real-time presence updates
- Last-seen updates

### 7. Frontend Features

- Responsive messaging interface
- Login and registration pages
- Protected dashboard
- Conversation sidebar
- Individual and group chat windows
- Search and group filters
- Message input and display
- Unread message badges
- Pin and unpin controls
- Light and dark theme support
- Responsive layout

---

## Technology Stack

### Backend

| Technology       | Purpose                      |
| ---------------- | ---------------------------- |
| Python 3.11      | Backend programming language |
| FastAPI          | REST API development         |
| SQLAlchemy       | ORM and database operations  |
| PostgreSQL       | Relational database          |
| Psycopg          | PostgreSQL connectivity      |
| Pydantic         | Data validation and schemas  |
| JWT              | Authentication               |
| Password Hashing | Secure password storage      |
| WebSockets       | Real-time communication      |
| Alembic          | Database migrations          |

### Frontend

| Technology   | Purpose                                    |
| ------------ | ------------------------------------------ |
| React.js     | User interface development                 |
| TypeScript   | Type-safe frontend development             |
| Vite         | Frontend development server and build tool |
| Tailwind CSS | UI styling                                 |
| Axios        | HTTP API communication                     |
| Lucide React | Icons                                      |

### Development and Testing Tools

- Visual Studio Code
- Git and GitHub
- Swagger UI
- Pytest
- FastAPI TestClient
- HTTPX
- PostgreSQL
- npm

---

## System Architecture

Quivora follows a layered backend architecture with a React-based frontend.

```text
                 USER
                  |
                  v
        REACT + TYPESCRIPT
                  |
          -----------------
          |               |
          v               v
       REST API        WEBSOCKET
          |               |
          v               v
             FASTAPI
                |
       ---------------------
       |        |          |
       v        v          v
   CONTROLLERS SERVICES  ROUTERS
                |
                v
           REPOSITORIES
                |
                v
             SQLALCHEMY
                |
                v
            POSTGRESQL
```

### Communication Flow

- REST APIs handle registration, login, user operations, conversation management, and message operations.
- WebSockets handle real-time communication and presence events.
- SQLAlchemy manages database operations.
- PostgreSQL stores users, conversations, participants, messages, reactions, and message receipts.

---

## Project Structure

```text
centralized-messaging/
│
├── backend/
│   ├── app/
│   │   ├── controllers/
│   │   ├── core/
│   │   ├── models/
│   │   ├── repositories/
│   │   ├── routers/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── websocket/
│   │   ├── database.py
│   │   └── main.py
│   │
│   ├── alembic/
│   ├── migrations/
│   ├── tests/
│   ├── requirements.txt
│   ├── alembic.ini
│   └── pytest.ini
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── contexts/
│   │   └── assets/
│   │
│   ├── package.json
│   ├── package-lock.json
│   ├── index.html
│   └── vite.config.ts
│
├── .env.example
├── .gitignore
└── README.md
```

---

# Installation and Setup

Follow the steps below to run the complete application locally.

## Prerequisites

Install the following before starting:

- Python 3.11
- Node.js and npm
- PostgreSQL
- Git
- Visual Studio Code (recommended)

Verify the installations:

```bash
python --version
node --version
npm --version
git --version
```

---

## 1. Clone the Repository

Open your terminal and run:

```bash
git clone https://github.com/Malavika230305/centralized-messaging.git
```

Navigate to the project directory:

```bash
cd centralized-messaging
```

## 2. PostgreSQL Database Configuration

Make sure PostgreSQL is installed and running.

Create a database named:

```sql
CREATE DATABASE centralized_messaging;
```

Keep your PostgreSQL username, password, host, and port ready for the backend configuration.

Default local PostgreSQL settings commonly use:

```text
Host: localhost
Port: 5432
Database: centralized_messaging
```

Use the credentials configured on your own PostgreSQL installation.

## 3. Backend Setup

Open a terminal from the project root.

### Step 1: Navigate to the backend

```powershell
cd backend
```

### Step 2: Create a virtual environment

```powershell
python -m venv .venv
```

### Step 3: Activate the virtual environment

Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

### Step 4: Install backend requirements

```powershell
pip install -r requirements.txt
```

### Backend Environment Configuration

Create a `.env` file inside the `backend` directory.

Configure the following variables according to your local database and application settings:

```env
DB_USER=postgres
DB_PASSWORD=your_database_password
DB_HOST=localhost
DB_PORT=5432
DB_NAME=centralized_messaging

SECRET_KEY=your_secure_secret_key_at_least_32_characters
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60

CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173

SQL_ECHO=False
LOG_LEVEL=INFO
```

**Important:** Use the exact environment variable names expected by your backend configuration. If your application uses a different naming convention, follow the existing configuration in `backend/app/core/config.py`.

Never upload your actual `.env` file or credentials to GitHub.

### Database Migrations

After configuring the database connection, apply the existing migrations using the project's configured Alembic setup.

From the `backend` directory:

```powershell
alembic upgrade head
```

If your migration setup uses a different configuration or migration location, follow the project's existing Alembic configuration.

### Run the Backend Server

From the `backend` directory:

```powershell
uvicorn app.main:app --reload
```

Backend server:

```text
http://127.0.0.1:8000
```

Swagger API documentation:

```text
http://127.0.0.1:8000/docs
```

---

## 4. Frontend Setup

Open a **new terminal** while keeping the backend server running.

### Step 1: Navigate to the frontend

```powershell
cd frontend
```

If the terminal is currently at the project root, use the command above.

### Step 2: Install frontend dependencies

```powershell
npm install
```

### Frontend Environment Configuration

Create a `.env` file inside the `frontend` directory.

Add:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
VITE_WS_BASE_URL=ws://127.0.0.1:8000/ws
```

These values configure the frontend to communicate with the local FastAPI backend.

### Step 3: Run the Frontend

```powershell
npm run dev
```

Frontend development server:

```text
http://localhost:5173
```

---

## 5. Running the Complete Application

Keep both terminals running.

| Application | Command                         | Local URL                                                |
| ----------- | ------------------------------- | -------------------------------------------------------- |
| Backend     | `uvicorn app.main:app --reload` | [http://127.0.0.1:8000](http://127.0.0.1:8000)           |
| Frontend    | `npm run dev`                   | [http://localhost:5173](http://localhost:5173)           |
| Swagger UI  | Available through FastAPI       | [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs) |

Open the frontend URL in your browser.

Register a new account, log in, and start communicating with other registered users.

---

## API Documentation

FastAPI automatically generates interactive API documentation using Swagger UI.

Documentation URL:

```text
http://127.0.0.1:8000/docs
```

The API provides endpoints for:

- Authentication
- User management
- Conversation management
- Group participant management
- Message management
- Message reactions
- Message read receipts
- WebSocket communication

Use the Authorize option in Swagger UI to test protected endpoints with a valid access token.

---

## WebSocket Communication

Quivora uses WebSockets for real-time communication.

Local WebSocket endpoint:

```text
ws://127.0.0.1:8000/ws?token=YOUR_ACCESS_TOKEN
```

A valid JWT access token is required for authenticated WebSocket connections.

WebSocket functionality includes:

- Real-time message delivery
- Group message broadcasting
- Online and offline presence
- Typing indicators
- Real-time conversation updates
- Read receipt events

The WebSocket connection is managed by the backend connection manager.

---

## Database Design

Quivora uses PostgreSQL for persistent data storage and SQLAlchemy for database operations.

Main database entities include:

| Entity            | Description                                                            |
| ----------------- | ---------------------------------------------------------------------- |
| Users             | Stores user account and profile information                            |
| Conversations     | Stores one-to-one and group conversation details                       |
| Participants      | Maintains user-to-conversation relationships and individual pin status |
| Messages          | Stores messages sent within conversations                              |
| Message Receipts  | Tracks message read status                                             |
| Message Reactions | Stores reactions associated with messages                              |

Database migrations are managed through the project's Alembic configuration.

---

## Testing

The backend uses Pytest and FastAPI testing utilities.

Navigate to the backend directory:

```powershell
cd backend
```

Activate the virtual environment if it is not already active:

```powershell
.\.venv\Scripts\Activate.ps1
```

Run the tests:

```powershell
pytest -v
```

During development, the backend test suite passed 11 tests covering authentication, conversations, messaging, users, and WebSocket functionality.

Run the available tests again after setting up the project to verify the current environment.

---

## GitHub Repository

Source code:

[https://github.com/Malavika230305/centralized-messaging](https://github.com/Malavika230305/centralized-messaging)

The repository contains the backend and frontend source code, database migration files, dependency configuration, and project documentation.

---

## Future Enhancements

Potential improvements for future versions include:

- File and image sharing
- Message search
- Push notifications
- Voice and video communication
- Advanced group administration
- Deployment to a cloud platform

---

## Author

**Malavika S**

GitHub: [https://github.com/Malavika230305](https://github.com/Malavika230305)

---

## License

This project is developed for technical learning   and  demonstration.
