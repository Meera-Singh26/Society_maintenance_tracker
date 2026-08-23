import pytest
from httpx import AsyncClient

@pytest.mark.asyncio
async def test_resident_registration_and_login(client: AsyncClient):
    # 1. Register new resident
    reg_payload = {
        "name": "New Resident",
        "email": "newresident@test.com",
        "password": "Password123!",
        "flat_number": "D-204",
        "phone_number": "+1-555-9999"
    }
    reg_resp = await client.post("/api/v1/auth/register", json=reg_payload)
    assert reg_resp.status_code == 201
    data = reg_resp.json()
    assert "access_token" in data
    assert data["user"]["email"] == "newresident@test.com"
    assert data["user"]["role"] == "resident"
    assert data["user"]["flat_number"] == "D-204"

    # 2. Duplicate registration should fail
    dup_resp = await client.post("/api/v1/auth/register", json=reg_payload)
    assert dup_resp.status_code == 400

    # 3. Login with correct credentials
    login_resp = await client.post("/api/v1/auth/login", json={
        "email": "newresident@test.com",
        "password": "Password123!"
    })
    assert login_resp.status_code == 200
    login_data = login_resp.json()
    assert "access_token" in login_data

    # 4. Login with incorrect password
    wrong_login = await client.post("/api/v1/auth/login", json={
        "email": "newresident@test.com",
        "password": "WrongPassword!"
    })
    assert wrong_login.status_code == 401

@pytest.mark.asyncio
async def test_get_me_profile(client: AsyncClient, resident_token: str):
    headers = {"Authorization": f"Bearer {resident_token}"}
    resp = await client.get("/api/v1/auth/me", headers=headers)
    assert resp.status_code == 200
    data = resp.json()
    assert data["email"] == "resident@test.com"
    assert data["role"] == "resident"
