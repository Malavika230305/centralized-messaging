from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.logging import configure_logging, logger
from app.core.exceptions import register_exception_handlers

from app.routers import (
    auth,
    users,
    conversations,
    messages,
    presence,
    websocket,
)


configure_logging()


@asynccontextmanager
async def lifespan(app: FastAPI):

    logger.info("Centralized Messaging API starting")

    yield

    logger.info("Centralized Messaging API shutting down")


app = FastAPI(
    title="Quivora",
    description=(
        "Quivora - Connect Instantly, Converse Freely. "
        "A real-time messaging platform supporting "
        "one-to-one conversations, group messaging, "
        "authentication and WebSocket communication."
    ),
    version="1.0.0",
    lifespan=lifespan,
)


# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Global exception handling
register_exception_handlers(app)


# API version prefix
API_PREFIX = "/api/v1"


# Register REST API routers
app.include_router(
    auth.router,
    prefix=API_PREFIX
)

app.include_router(
    users.router,
    prefix=API_PREFIX
)

app.include_router(
    conversations.router,
    prefix=API_PREFIX
)

app.include_router(
    messages.router,
    prefix=API_PREFIX
)

app.include_router(
    presence.router,
    prefix=API_PREFIX
)


# Register WebSocket router
app.include_router(
    websocket.router
)


@app.get("/", tags=["Health"])
def root():
    return {
        "success": True,
        "message": "Quivora API is running",
        "application": "Quivora",
        "version": "1.0.0"
    }


@app.get("/health", tags=["Health"])
def health_check():
    return {
        "success": True,
        "status": "healthy"
    }