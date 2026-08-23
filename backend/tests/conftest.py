import os
import pytest
from httpx import AsyncClient, ASGITransport
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

# Set test environment variable for in-memory SQLite database
os.environ["DATABASE_URL"] = "sqlite+aiosqlite:///:memory:"
os.environ["EMAIL_PROVIDER"] = "mock"

from app.core.database import Base, get_db
from app.core.security import get_password_hash
from app.main import app
from app.models.setting import Setting
from app.models.user import User, UserRole
from app.services.email_service import MockEmailProvider, email_service

TEST_DATABASE_URL = "sqlite+aiosqlite:///:memory:"

test_engine = create_async_engine(
    TEST_DATABASE_URL,
    connect_args={"check_same_thread": False},
    future=True,
)

TestingSessionLocal = async_sessionmaker(
    bind=test_engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
    autoflush=False,
)

@pytest.fixture(autouse=True)
async def init_test_db():
    # Setup test mock email provider
    mock_email = MockEmailProvider()
    email_service.set_provider(mock_email)

    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)

    async with TestingSessionLocal() as session:
        # Seed default overdue threshold
        threshold = Setting(key="overdue_threshold_days", value="3", description="Test threshold")
        # Seed test admin
        admin = User(
            id="admin-uuid-1234",
            name="Admin User",
            email="admin@test.com",
            hashed_password=get_password_hash("AdminPass123!"),
            role=UserRole.ADMIN,
        )
        # Seed test resident
        resident = User(
            id="resident-uuid-5678",
            name="Resident User",
            email="resident@test.com",
            hashed_password=get_password_hash("ResidentPass123!"),
            role=UserRole.RESIDENT,
            flat_number="A-101",
        )
        session.add_all([threshold, admin, resident])
        await session.commit()

    yield

    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)

async def override_get_db():
    async with TestingSessionLocal() as session:
        try:
            yield session
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()

app.dependency_overrides[get_db] = override_get_db

@pytest.fixture
async def client():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac

@pytest.fixture
async def resident_token(client: AsyncClient):
    response = await client.post("/api/v1/auth/login", json={
        "email": "resident@test.com",
        "password": "ResidentPass123!"
    })
    assert response.status_code == 200
    return response.json()["access_token"]

@pytest.fixture
async def admin_token(client: AsyncClient):
    response = await client.post("/api/v1/auth/login", json={
        "email": "admin@test.com",
        "password": "AdminPass123!"
    })
    assert response.status_code == 200
    return response.json()["access_token"]
