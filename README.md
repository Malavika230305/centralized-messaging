# Centralized Messaging Application

A real-time centralized messaging application built with **Python, FastAPI, PostgreSQL, SQLAlchemy, and WebSockets**. The application provides secure user authentication, one-to-one messaging, group conversations, message management, and real-time communication.

## Project Overview

The Centralized Messaging Application is designed to provide a single platform for users to communicate through private and group conversations.

The backend uses REST APIs for user management and conversation operations, while WebSockets enable real-time message delivery and online presence tracking.

## Technologies Used

### Backend
- Python 3.11
- FastAPI
- SQLAlchemy
- PostgreSQL
- Psycopg
- JWT Authentication
- Password Hashing
- WebSockets
- Pydantic

### Testing and Tools
- Pytest
- FastAPI TestClient
- Swagger UI
- Git and GitHub
- Visual Studio Code

### Frontend
- React.js
- TypeScript

*Frontend integration is planned as the next development phase.*

## Features

### Authentication and Security
- User registration and login
- JWT-based authentication
- Secure password hashing
- Protected API endpoints
- Active user validation

### User Management
- User information retrieval
- User account management
- Active user status

### Conversation Management
- One-to-one conversations
- Group conversations
- Conversation participant management
- Conversation listing

### Messaging
- Send and receive messages
- Real-time message delivery using WebSockets
- Message editing
- Message deletion
- Message persistence in PostgreSQL
- Group message broadcasting

### Online Presence
- Online and offline user status
- Active WebSocket connection tracking
- Last-seen updates

## Project Structure

```text
centralized-messaging/
│
├── backend/
│   ├── alembic/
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
│   ├── tests/
│   ├── requirements.txt
│   └── pytest.ini
│
├── frontend/
├── .gitignore
└── README.md
```

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/Malavika230305/centralized-messaging.git
```

### 2. Navigate to the Backend

```bash
cd centralized-messaging/backend
```

### 3. Create a Virtual Environment

```bash
python -m venv .venv
```

### 4. Activate the Virtual Environment

**Windows PowerShell:**

```powershell
.\.venv\Scripts\Activate.ps1
```

### 5. Install Dependencies

```bash
pip install -r requirements.txt
```

### 6. Configure Environment Variables

Create a `.env` file in the project root directory.

Configure the following variables:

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

Replace the example database credentials and secret key with your own values. Never commit your actual `.env` file to GitHub.

### 7. Start the Backend Server

From the `backend` directory, run:

```bash
uvicorn app.main:app --reload
```

The backend server will run at:

```text
http://127.0.0.1:8000
```

## API Documentation

FastAPI provides interactive API documentation through Swagger UI.

Open:

```text
http://127.0.0.1:8000/docs
```

You can explore and test the available API endpoints through Swagger UI.

## WebSocket Connection

The application supports real-time communication through WebSockets.

Connection endpoint:

```text
ws://127.0.0.1:8000/ws?token=YOUR_ACCESS_TOKEN
```

A valid JWT access token is required to establish an authenticated WebSocket connection.

## Running Tests

Navigate to the backend directory and execute:

```bash
pytest -v
```

The backend test suite has passed **11 tests** during development.

Tests cover authentication, conversations, messaging, users, and WebSocket connections.

## Database

The application uses PostgreSQL for persistent data storage.

Main database entities include:

- Users
- Conversations
- Participants
- Messages

SQLAlchemy is used for database operations.

## Future Enhancements

- React and TypeScript frontend integration
- Responsive messaging interface
- Chat history and conversation UI
- Improved user experience
- Additional real-time communication features

## Author

**Malavika S**

GitHub: https://github.com/Malavika230305

## License

This project is currently available for learning and portfolio demonstration purposes.
