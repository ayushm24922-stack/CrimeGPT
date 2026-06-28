from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime

# Token Schemas
class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    username: Optional[str] = None
    role: Optional[str] = None

# User Schemas
class UserBase(BaseModel):
    username: str

class UserCreate(UserBase):
    password: str
    role: str = "Officer"  # Officer, Investigator, Admin
    aadhaar: Optional[str] = None
    phone: Optional[str] = None

class UserResponse(UserBase):
    id: int
    role: str
    created_at: datetime
    aadhaar: Optional[str] = None
    phone: Optional[str] = None

    class Config:
        from_attributes = True

# Evidence Schemas
class EvidenceCreate(BaseModel):
    filename: str
    file_type: str
    file_path: str
    file_hash: str

class EvidenceResponse(BaseModel):
    id: int
    case_id: int
    filename: str
    file_type: str
    file_path: str
    file_hash: str
    upload_timestamp: datetime
    uploaded_by_id: int
    tampered: bool
    uploader: UserResponse

    class Config:
        from_attributes = True

# Case Schemas
class CaseBase(BaseModel):
    title: str
    description: Optional[str] = None
    raw_input_notes: Optional[str] = None
    transcription: Optional[str] = None
    classification: Optional[str] = None
    recommended_sections: Optional[List[Dict[str, Any]]] = None
    drafted_report: Optional[str] = None
    status: str = "Draft"
    
    phone: Optional[str] = None
    aadhaar: Optional[str] = None
    vehicle_number: Optional[str] = None

    suspect_details: Optional[List[Dict[str, Any]]] = None
    victim_details: Optional[List[Dict[str, Any]]] = None
    witness_details: Optional[List[Dict[str, Any]]] = None
    weapons: Optional[List[str]] = None
    vehicles: Optional[List[str]] = None

    supervisor_remarks: Optional[str] = None
    digital_signature: Optional[Dict[str, Any]] = None
    qr_code_data: Optional[str] = None
    timeline_events: Optional[List[Dict[str, Any]]] = None
    ai_analysis: Optional[Dict[str, Any]] = None

    location: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None

class CaseCreate(CaseBase):
    pass

class CaseUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    raw_input_notes: Optional[str] = None
    transcription: Optional[str] = None
    classification: Optional[str] = None
    recommended_sections: Optional[List[Dict[str, Any]]] = None
    drafted_report: Optional[str] = None
    status: Optional[str] = None
    
    phone: Optional[str] = None
    aadhaar: Optional[str] = None
    vehicle_number: Optional[str] = None

    suspect_details: Optional[List[Dict[str, Any]]] = None
    victim_details: Optional[List[Dict[str, Any]]] = None
    witness_details: Optional[List[Dict[str, Any]]] = None
    weapons: Optional[List[str]] = None
    vehicles: Optional[List[str]] = None

    supervisor_remarks: Optional[str] = None
    digital_signature: Optional[Dict[str, Any]] = None
    qr_code_data: Optional[str] = None
    timeline_events: Optional[List[Dict[str, Any]]] = None
    ai_analysis: Optional[Dict[str, Any]] = None

    location: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None

class CaseResponse(CaseBase):
    id: int
    created_at: datetime
    created_by_id: int
    approved_by_id: Optional[int] = None
    creator: UserResponse
    approver: Optional[UserResponse] = None
    evidence_locker: List[EvidenceResponse] = []

    class Config:
        from_attributes = True

# AuditLog Schema
class AuditLogResponse(BaseModel):
    id: int
    case_id: Optional[int] = None
    user_id: int
    action: str
    timestamp: datetime
    details: Optional[str] = None
    ip_address: Optional[str] = None
    device_info: Optional[str] = None
    browser_info: Optional[str] = None
    user: UserResponse

    class Config:
        from_attributes = True

# Chatbot Schemas
class ChatRequest(BaseModel):
    case_id: Optional[int] = None
    query: str
    history: Optional[List[Dict[str, str]]] = None # List of {"role": "user/model", "text": "..."}

class ChatResponse(BaseModel):
    response: str
