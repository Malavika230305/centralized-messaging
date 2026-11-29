import logging

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse


logger = logging.getLogger("centralized_messaging")


async def global_exception_handler(
    request: Request,
    exc: Exception
):
    logger.exception(
        "Unhandled application error: %s %s",
        request.method,
        request.url.path
    )

    return JSONResponse(
        status_code=500,
        content={
            "success": False,
            "message": "Internal server error"
        }
    )


def register_exception_handlers(app: FastAPI):

    app.add_exception_handler(
        Exception,
        global_exception_handler
    )