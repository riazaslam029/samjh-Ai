from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi.errors import RateLimitExceeded
from sqlalchemy import text

from app.api.routes import assessments, auth, courses, documents, mastery, topics
from app.core.config import get_settings
from app.core.database import Base, SessionLocal, engine
from app.core.security import limiter
from app.models import entities  # noqa: F401

settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="Samajhai Adaptive Learning API",
    description="Your Personal AI Learning Coach — Knowledge-Gap Detection & Adaptive Mastery Engine.",
    version="1.0.0",
    lifespan=lifespan,
)

app.state.limiter = limiter


@app.exception_handler(RateLimitExceeded)
def rate_limit_handler(_request: Request, _exc: RateLimitExceeded):
    return JSONResponse(
        status_code=429,
        content={"detail": "Too many requests. Please slow down and try again shortly."},
    )


app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", tags=["Health"])
def health_check():
    db_ok = False
    try:
        db = SessionLocal()
        db.execute(text("SELECT 1"))
        db_ok = True
        db.close()
    except Exception:
        db_ok = False

    db_source, _ = settings.database_env_source
    return {
        "status": "ok" if db_ok else "degraded",
        "database": "connected" if db_ok else "unreachable",
        "persistence": "sqlite" if settings.effective_database_url.startswith("sqlite") else "postgres",
        "db_env_key": db_source,
        "ai_provider": "gemini" if settings.ai_provider_configured else "deterministic_local",
        "gemini_configured": settings.ai_provider_configured,
    }


app.include_router(auth.router, prefix="/api")
app.include_router(courses.router, prefix="/api")
app.include_router(documents.router, prefix="/api")
app.include_router(topics.router, prefix="/api")
app.include_router(assessments.router, prefix="/api")
app.include_router(mastery.router, prefix="/api")
