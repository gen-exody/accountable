"""The app. Every error has one shape: a message for the user, and a message for each field that has a problem."""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException

from accountable.db import setup
from accountable.errors import NotFound, RuleBroken
from accountable.routes import router
from accountable.schemas import MISSING

log = logging.getLogger("uvicorn.error")


@asynccontextmanager
async def prepare_database(_app: FastAPI):
    setup.prepare()
    yield


app = FastAPI(title="Accountable", lifespan=prepare_database)
app.include_router(router, prefix="/api")
# Without this, a malicious website could point its own name at this computer (DNS rebinding), and the browser would let it
# read and change everything. The answer is plain text, because the app itself never gets it.
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1"])


def _error(status: int, message: str, fields: dict[str, str] | None = None) -> JSONResponse:
    return JSONResponse({"message": message, "fields": fields or {}}, status_code=status)


@app.exception_handler(NotFound)
def not_found(_request: Request, error: NotFound):
    return _error(404, error.message)


@app.exception_handler(RuleBroken)
def rule_broken(_request: Request, error: RuleBroken):
    return _error(422, error.message, {error.field: error.message} if error.field else None)


@app.exception_handler(RequestValidationError)
def wrong_fields(_request: Request, error: RequestValidationError):
    fields: dict[str, str] = {}
    for problem in error.errors():
        place, *names = problem["loc"]
        if place == "path":
            return _error(404, "We couldn't find that record.")
        if not names or not isinstance(names[0], str) or problem["type"] == "json_invalid":
            return _error(422, "The request couldn't be read.")
        if problem["type"] == "missing":
            message = MISSING.get(names[0], "Fill this in.")
        elif problem["type"] == "extra_forbidden":
            message = "This can't be set."
        elif problem["type"] == "accountable":
            message = problem["msg"]
        else:
            message = "This isn't valid."
        fields.setdefault(names[0], message)
    return _error(422, " ".join(dict.fromkeys(fields.values())), fields)


@app.exception_handler(HTTPException)
def wrong_address(_request: Request, error: HTTPException):
    return _error(error.status_code, "There's nothing at this address.")


@app.exception_handler(Exception)
def unexpected(_request: Request, error: Exception):
    log.error("Unexpected error", exc_info=error)
    return _error(500, "Something went wrong, and nothing was saved. Try again.")
