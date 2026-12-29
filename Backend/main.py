import os

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import OperationalError

from auth import DB, router as auth_router
from complaints import router as complaints_router
from messages import router as messages_router
from portal import router as portal_router
from support import router as support_router

app = FastAPI(title="CampusPulse API", version="1.0.0")
hosted = os.getenv("VERCEL") == "1"
prefix = "/api" if hosted else ""
origins = {
    origin.strip().rstrip("/") for origin in os.getenv(
        "FRONTEND_ORIGINS", "" if hosted else "http://localhost:3000,http://127.0.0.1:3000"
    ).split(",") if origin.strip()
}
if hosted:
    origins.update(f"https://{os.environ[key]}" for key in
                   ("VERCEL_URL", "VERCEL_PROJECT_PRODUCTION_URL") if os.getenv(key))
app.add_middleware(
    CORSMiddleware,
    allow_origins=sorted(origins),
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH"],
    allow_headers=["Content-Type"],
)


@app.middleware("http")
async def protect_sessions(request: Request, call_next):
    origin = request.headers.get("origin")
    if origin and request.method in {"POST", "PATCH"}:
        if origin not in origins and origin != str(request.base_url).rstrip("/"):
            return JSONResponse({"detail": "Origin not allowed."}, status_code=403)
    response = await call_next(request)
    response.headers["Cache-Control"] = "no-store"
    return response


@app.exception_handler(RequestValidationError)
async def validation_error(request: Request, exc: RequestValidationError):
    # Never echo passwords, cookies or raw request bodies in validation errors.
    errors = [
        {"loc": error["loc"], "msg": error["msg"], "type": error["type"]}
        for error in exc.errors()
    ]
    return JSONResponse({"detail": errors}, status_code=422)


@app.exception_handler(OperationalError)
async def unavailable(request: Request, exc: OperationalError):
    return JSONResponse({"detail": "Database unavailable."}, status_code=503)


@app.get(prefix + "/health", tags=["Service"])
def health(db: DB):
    db.execute(text("SELECT 1"))
    return {"status": "ok"}


for router in (auth_router, complaints_router, messages_router, portal_router, support_router):
    app.include_router(router, prefix=prefix)
