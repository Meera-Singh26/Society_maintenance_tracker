from typing import AsyncGenerator
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import declarative_base
from app.core.config import settings

# Engine configuration with connection pooling (suitable for both sqlite and postgresql)
connect_args = {"check_same_thread": False} if settings.async_database_url.startswith("sqlite") else {}

engine = create_async_engine(
    settings.async_database_url,
    echo=False,
    connect_args=connect_args,
    future=True,
    pool_pre_ping=True if not settings.async_database_url.startswith("sqlite") else False,
)

AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
    autoflush=False,
)

Base = declarative_base()

async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with AsyncSessionLocal() as session:
        try:
            yield session
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()
