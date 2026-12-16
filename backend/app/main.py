from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.redis import get_redis, close_redis
from app.core.logging import configure_logging
from app.core.middleware import RateLimitMiddleware, add_request_id_middleware, add_csrf_middleware, add_workspace_context_middleware
from app.db.base import Base
from app.db.session import engine
from app.api.v1 import api_router

configure_logging(settings.log_level)


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    # Seed built-in page templates
    from app.db.session import async_session_factory
    from app.services.page_template_service import seed_builtin_templates
    async with async_session_factory() as session:
        await seed_builtin_templates(session)

    _redis = await get_redis()

    # ── Background automation: due-date scan every 6 h ──────────────────────
    import asyncio
    from app.db.session import async_session_factory
    from app.services.automation_service import fire_due_date_approaching

    async def _due_date_scanner():
        while True:
            try:
                async with async_session_factory() as session:
                    await fire_due_date_approaching(session)
            except Exception:
                pass  # logged inside the service; don't crash the loop
            await asyncio.sleep(6 * 3600)  # every 6 hours

    task = asyncio.create_task(_due_date_scanner())
    yield
    task.cancel()
    await close_redis()


app = FastAPI(
    title="Bloomcraft API",
    version="0.1.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(RateLimitMiddleware)
add_request_id_middleware(app)
add_workspace_context_middleware(app)
add_csrf_middleware(app)

app.include_router(api_router, prefix="/api/v1")


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/")
def root():
    return {"message": "Bloomcraft API is running", "docs": "/docs"}