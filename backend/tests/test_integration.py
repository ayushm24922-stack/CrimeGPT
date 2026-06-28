import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.database import Base, engine

import uuid

client = TestClient(app)

def test_auth_and_cases():
    # Verify Admin registration fails
    admin_reg = client.post("/api/auth/register", json={
        "username": f"admin_{uuid.uuid4().hex[:6]}",
        "password": "securepassword123",
        "role": "Admin"
    })
    assert admin_reg.status_code == 400
    assert "Admin accounts cannot be registered via public signup" in admin_reg.json()["detail"]

    # 1. Register a test user with unique name
    test_username = f"officer_{uuid.uuid4().hex[:6]}"
    reg_response = client.post("/api/auth/register", json={
        "username": test_username,
        "password": "securepassword123",
        "role": "Officer"
    })
    assert reg_response.status_code == 201
    assert reg_response.json()["username"] == test_username
    assert reg_response.json()["role"] == "Officer"

    # 2. Login to get token
    login_response = client.post("/api/auth/login", data={
        "username": test_username,
        "password": "securepassword123"
    })
    assert login_response.status_code == 200
    token = login_response.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 3. Create a case
    case_payload = {
        "title": "Stolen Purse at Metro station",
        "description": "Purse stolen from a bench",
        "raw_input_notes": "Victim reports black leather purse stolen at 5 PM",
        "transcription": "I forgot my purse on the platform bench.",
        "classification": "Theft",
        "recommended_sections": [
            {
                "section": "BNS Section 303(2)",
                "offense": "Theft",
                "description": "Punishment for theft",
                "rationale": "Taken without consent"
            }
        ],
        "drafted_report": "FIRST INFORMATION REPORT\n\nVictim: Jane Doe\nOffense: Theft of Purse",
        "status": "Draft"
    }
    
    case_response = client.post("/api/cases/", json=case_payload, headers=headers)
    assert case_response.status_code == 201
    assert case_response.json()["title"] == "Stolen Purse at Metro station"
    case_id = case_response.json()["id"]

    # 4. Get case by ID
    get_response = client.get(f"/api/cases/{case_id}", headers=headers)
    assert get_response.status_code == 200
    assert get_response.json()["classification"] == "Theft"

    # 5. List all cases
    list_response = client.get("/api/cases/", headers=headers)
    assert list_response.status_code == 200
    assert len(list_response.json()) >= 1
