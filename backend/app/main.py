import os
from dotenv import load_dotenv
# Load environment variables from .env file in the parent directory of this file (backend/.env)
load_dotenv(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '.env'))

from fastapi import FastAPI, Depends, HTTPException, status, UploadFile, File, Form, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from typing import List, Optional
from fastapi.responses import FileResponse
import json
import os
import hashlib
import uuid
import datetime
import difflib

from .database import engine, Base, get_db, SessionLocal
from . import models, schemas, auth, ai_service

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="CrimeGPT Enterprise API", version="2.0.0")

# CORS configurations
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = "/Users/mohithneravati/Downloads/CrimeGPT/backend/uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

# Helper function to write audit logs with device/IP headers
def create_audit_log(
    db: Session, 
    user_id: int, 
    action: str, 
    case_id: Optional[int] = None, 
    details: Optional[str] = None,
    request: Optional[Request] = None
):
    ip = None
    device = None
    browser = None
    
    if request:
        ip = request.client.host
        user_agent = request.headers.get("user-agent", "")
        # Basic parsing of user-agent
        browser = "Chrome/Firefox/Safari"
        if "Firefox" in user_agent:
            browser = "Firefox"
        elif "Safari" in user_agent and "Chrome" not in user_agent:
            browser = "Safari"
        elif "Chrome" in user_agent:
            browser = "Chrome"
            
        device = "Desktop"
        if "Mobi" in user_agent or "Android" in user_agent or "iPhone" in user_agent:
            device = "Mobile"

    audit_entry = models.AuditLog(
        user_id=user_id,
        case_id=case_id,
        action=action,
        details=details,
        ip_address=ip,
        device_info=device,
        browser_info=browser
    )
    db.add(audit_entry)
    db.commit()

# --- STARTUP SEEDING ---

@app.on_event("startup")
def seed_database():
    db = SessionLocal()
    try:
        # 1. Seed Users
        seed_users = [
            {"username": "admin", "password": "adminpassword123", "role": "Admin"},
            {"username": "officer1", "password": "password123", "role": "Officer"},
            {"username": "investigator1", "password": "password123", "role": "Investigator"},
        ]
        for u in seed_users:
            exists = db.query(models.User).filter(models.User.username == u["username"]).first()
            if not exists:
                hashed = auth.get_password_hash(u["password"])
                db.add(models.User(username=u["username"], hashed_password=hashed, role=u["role"]))
        db.commit()

        # Get officer ID for seeding cases
        officer = db.query(models.User).filter(models.User.role == "Officer").first()
        officer_id = officer.id if officer else 1

        # 2. Seed Approved Cases for Heatmap and Similarity Search
        sample_cases = [
            {
                "title": "Armed Robbery at Gold Jewellery Shop",
                "classification": "Theft/Robbery",
                "location": "Jayanagar 4th Block, Bengaluru",
                "latitude": 12.9279,
                "longitude": 77.5871,
                "raw_input_notes": "Three suspects entered the shop carrying knives. They threatened the store staff and stole gold chains worth Rs. 5,00,000 before fleeing on a black motorcycle.",
                "transcription": "They came in with sharp knives, forced us to open the showcase, took the gold chains, and ran out to their motorcycle.",
                "drafted_report": "INCIDENT REPORT\n\nOffense: Armed Robbery (IPC 392 / BNS 309)\nLocation: Jayanagar\nSummary: Armed suspects stole ornaments using physical intimidation.",
                "recommended_sections": [
                    {"section": "BNS Section 309(4) (IPC Section 392)", "offense": "Armed Robbery", "description": "Punishment for robbery with weapon.", "rationale": "Used knives to threaten the jewelry store staff.", "confidence_score": 0.95}
                ],
                "status": "Approved",
                "supervisor_remarks": "Investigation ongoing. Forensics secured footprints.",
                "qr_code_data": str(uuid.uuid4()),
                "digital_signature": {"signed_by": "investigator1", "timestamp": "2026-06-25T14:32:00Z", "hash": "sig_hash_robbery_gold_991"}
            },
            {
                "title": "Corporate Email Phishing Fraud",
                "classification": "Cybercrime",
                "location": "Indiranagar 80 Feet Rd, Bengaluru",
                "latitude": 12.9719,
                "longitude": 77.6412,
                "raw_input_notes": "An accounting manager received a spoofed email from the CEO requesting an emergency wire transfer of Rs. 10,00,000 to a vendor bank account.",
                "transcription": "The email looked exactly like the CEO's. I processed the wire transfer, and only found out it was fake when he called me later.",
                "drafted_report": "INCIDENT REPORT\n\nOffense: Cyber Fraud / Impersonation (IPC 419/420 & IT Act 66D / BNS 318/319)\nSummary: Financial wire transaction triggered via spoofed email communication.",
                "recommended_sections": [
                    {"section": "BNS Section 318(4) (IPC Section 420)", "offense": "Cheating by Personation", "description": "Cheating by pretending to be another person.", "rationale": "Spoofed the email identity of the CEO to transfer funds.", "confidence_score": 0.98}
                ],
                "status": "Approved",
                "supervisor_remarks": "Funds trace request filed with beneficiary bank.",
                "qr_code_data": str(uuid.uuid4()),
                "digital_signature": {"signed_by": "investigator1", "timestamp": "2026-06-26T11:15:00Z", "hash": "sig_hash_phishing_corp_102"}
            },
            {
                "title": "Physical Assault at Park Intersection",
                "classification": "Physical Assault",
                "location": "Cubbon Park, Bengaluru",
                "latitude": 12.9738,
                "longitude": 77.5954,
                "raw_input_notes": "Two individuals got into a heated argument regarding pet leash rules. The suspect pushed the victim, causing minor head bruises.",
                "transcription": "He started shouting about my dog, then grabbed my collar and pushed me onto the concrete curb. I hit my head.",
                "drafted_report": "INCIDENT REPORT\n\nOffense: Simple Assault / Voluntarily Causing Hurt (IPC 323 / BNS 115)\nSummary: Altercation led to minor injury of victim.",
                "recommended_sections": [
                    {"section": "BNS Section 115(2) (IPC Section 323)", "offense": "Voluntarily Causing Hurt", "description": "Punishment for causing hurt by rash acts.", "rationale": "Suspect pushed victim causing a head contusion.", "confidence_score": 0.9}
                ],
                "status": "Approved",
                "supervisor_remarks": "Compromise refused. Medical certificate attached.",
                "qr_code_data": str(uuid.uuid4()),
                "digital_signature": {"signed_by": "investigator1", "timestamp": "2026-06-24T09:20:00Z", "hash": "sig_hash_assault_cubbon_554"}
            }
        ]

        for sc in sample_cases:
            exists = db.query(models.Case).filter(models.Case.title == sc["title"]).first()
            if not exists:
                db.add(models.Case(
                    title=sc["title"],
                    classification=sc["classification"],
                    location=sc["location"],
                    latitude=sc["latitude"],
                    longitude=sc["longitude"],
                    raw_input_notes=sc["raw_input_notes"],
                    transcription=sc["transcription"],
                    drafted_report=sc["drafted_report"],
                    recommended_sections=sc["recommended_sections"],
                    status=sc["status"],
                    supervisor_remarks=sc["supervisor_remarks"],
                    qr_code_data=sc["qr_code_data"],
                    digital_signature=sc["digital_signature"],
                    created_by_id=officer_id,
                    timeline_events=[
                        {"name": "Incident Logged", "time": "2026-06-27T10:00:00Z", "user": "officer1"},
                        {"name": "Evidence Filed", "time": "2026-06-27T10:15:00Z", "user": "officer1"},
                        {"name": "Approved", "time": "2026-06-27T10:30:00Z", "user": "investigator1"}
                    ]
                ))
        db.commit()
    finally:
        db.close()

# --- AUTH ENDPOINTS ---

@app.post("/api/auth/register", response_model=schemas.UserResponse, status_code=status.HTTP_201_CREATED)
def register(user_in: schemas.UserCreate, request: Request, db: Session = Depends(get_db)):
    if user_in.role == "Admin":
        raise HTTPException(status_code=400, detail="Admin accounts cannot be registered via public signup.")
    
    db_user = db.query(models.User).filter(models.User.username == user_in.username).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Username already registered")
    
    hashed = auth.get_password_hash(user_in.password)
    new_user = models.User(username=user_in.username, hashed_password=hashed, role=user_in.role)
    if user_in.phone:
        new_user.phone = user_in.phone
    if user_in.aadhaar:
        new_user.aadhaar = user_in.aadhaar
        
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    create_audit_log(db, user_id=new_user.id, action="REGISTER", details=f"Created role: {new_user.role}", request=request)
    return new_user

@app.post("/api/auth/login", response_model=schemas.Token)
def login(request: Request, form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.username == form_data.username).first()
    if not user or not auth.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Incorrect username or password")
    
    access_token = auth.create_access_token(data={"sub": user.username, "role": user.role})
    create_audit_log(db, user_id=user.id, action="LOGIN", details="Successful user login", request=request)
    return {"access_token": access_token, "token_type": "bearer"}

@app.get("/api/auth/me", response_model=schemas.UserResponse)
def get_me(current_user: models.User = Depends(auth.get_current_user)):
    return current_user

# --- CASES ENDPOINTS ---

@app.get("/api/cases/", response_model=List[schemas.CaseResponse])
def get_cases(
    status: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    query = db.query(models.Case)
    
    if status:
        query = query.filter(models.Case.status == status)
        
    if search:
        query = query.filter(
            (models.Case.title.contains(search)) | 
            (models.Case.classification.contains(search)) |
            (models.Case.description.contains(search)) |
            (models.Case.location.contains(search)) |
            (models.Case.vehicle_number.contains(search))
        )
        
    cases = query.order_by(models.Case.created_at.desc()).all()
    return cases

@app.post("/api/cases/", response_model=schemas.CaseResponse, status_code=status.HTTP_201_CREATED)
def create_case(
    case_in: schemas.CaseCreate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_officer)
):
    # Set up basic timeline events
    timeline = [
        {
            "name": "Incident Logged",
            "time": datetime.datetime.utcnow().isoformat() + "Z",
            "user": current_user.username
        }
    ]
    
    new_case = models.Case(
        title=case_in.title,
        description=case_in.description,
        raw_input_notes=case_in.raw_input_notes,
        transcription=case_in.transcription,
        classification=case_in.classification,
        recommended_sections=case_in.recommended_sections,
        drafted_report=case_in.drafted_report,
        status=case_in.status,
        vehicle_number=case_in.vehicle_number,
        suspect_details=case_in.suspect_details,
        victim_details=case_in.victim_details,
        witness_details=case_in.witness_details,
        weapons=case_in.weapons,
        vehicles=case_in.vehicles,
        location=case_in.location,
        latitude=case_in.latitude or 12.9716,
        longitude=case_in.longitude or 77.5946,
        ai_analysis=case_in.ai_analysis,
        timeline_events=timeline,
        created_by_id=current_user.id
    )
    if case_in.phone:
        new_case.phone = case_in.phone
    if case_in.aadhaar:
        new_case.aadhaar = case_in.aadhaar
        
    db.add(new_case)
    db.commit()
    db.refresh(new_case)
    
    create_audit_log(db, user_id=current_user.id, case_id=new_case.id, action="CREATE_CASE", details=f"Case created with status: {new_case.status}", request=request)
    return new_case
# --- SIMILAR CASES SEARCH ENDPOINT ---

@app.get("/api/cases/similar-cases")
def get_similar_cases(
    case_id: Optional[int] = None,
    text: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    if case_id is not None:
        current_case = db.query(models.Case).filter(models.Case.id == case_id).first()
        if not current_case:
            raise HTTPException(status_code=404, detail="Case not found")
        text_to_compare = current_case.raw_input_notes or current_case.transcription or ""
    elif text is not None:
        text_to_compare = text
    else:
        raise HTTPException(status_code=400, detail="Either case_id or text parameter must be provided")
        
    query = db.query(models.Case).filter(models.Case.status == "Approved")
    if case_id is not None:
        query = query.filter(models.Case.id != case_id)
    approved_cases = query.all()
    
    similar = []
    
    for ac in approved_cases:
        ac_text = ac.raw_input_notes or ac.transcription or ""
        ratio = difflib.SequenceMatcher(None, text_to_compare, ac_text).ratio()
        if ratio > 0.15:
            similar.append({
                "id": ac.id,
                "title": ac.title,
                "similarity_percentage": round(ratio * 100, 1),
                "classification": ac.classification,
                "recommended_sections": ac.recommended_sections,
                "investigation_outcome": ac.supervisor_remarks or "No remarks provided"
            })
            
    similar = sorted(similar, key=lambda x: x["similarity_percentage"], reverse=True)[:5]
    return similar

@app.get("/api/cases/{case_id}", response_model=schemas.CaseResponse)
def get_case(
    case_id: int,
    request: Request,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    case = db.query(models.Case).filter(models.Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
        
    # Check if files in evidence locker have been tampered with
    for ev in case.evidence_locker:
        try:
            if os.path.exists(ev.file_path):
                with open(ev.file_path, "rb") as f:
                    current_hash = hashlib.sha256(f.read()).hexdigest()
                if current_hash != ev.file_hash:
                    ev.tampered = True
                    db.commit()
            else:
                ev.tampered = True
                db.commit()
        except Exception:
            pass

    create_audit_log(db, user_id=current_user.id, case_id=case.id, action="VIEW_CASE", details="Case dossier accessed", request=request)
    return case

@app.put("/api/cases/{case_id}", response_model=schemas.CaseResponse)
def update_case(
    case_id: int,
    case_in: schemas.CaseUpdate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_officer)
):
    case = db.query(models.Case).filter(models.Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
        
    changes = {}
    for field, val in case_in.dict(exclude_unset=True).items():
        if field in ["phone", "aadhaar"]:
            old_val = getattr(case, field)
            if old_val != val:
                changes[field] = "sensitive_updated"
                setattr(case, field, val)
        else:
            old_val = getattr(case, field)
            if old_val != val:
                changes[field] = {"old": old_val, "new": val}
                setattr(case, field, val)
            
    if changes:
        # Append timeline event if status changed
        if "status" in changes:
            timeline = list(case.timeline_events or [])
            timeline.append({
                "name": f"Status changed to {case_in.status.replace('_', ' ')}",
                "time": datetime.datetime.utcnow().isoformat() + "Z",
                "user": current_user.username
            })
            case.timeline_events = timeline

        db.commit()
        db.refresh(case)
        create_audit_log(db, user_id=current_user.id, case_id=case.id, action="EDIT_CASE", details=json.dumps(changes), request=request)
        
    return case

@app.post("/api/cases/{case_id}/approve", response_model=schemas.CaseResponse)
def approve_case(
    case_id: int,
    request: Request,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_investigator)
):
    case = db.query(models.Case).filter(models.Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
        
    case.status = "Approved"
    case.approved_by_id = current_user.id
    
    # Write digital signature
    case.digital_signature = {
        "signed_by": current_user.username,
        "timestamp": datetime.datetime.utcnow().isoformat() + "Z",
        "hash": hashlib.sha256(f"signed_case_{case.id}_{current_user.username}".encode('utf-8')).hexdigest()
    }
    case.qr_code_data = str(uuid.uuid4())
    
    timeline = list(case.timeline_events or [])
    timeline.append({
        "name": "FIR Approved & Signed",
        "time": datetime.datetime.utcnow().isoformat() + "Z",
        "user": current_user.username
    })
    case.timeline_events = timeline

    db.commit()
    db.refresh(case)
    create_audit_log(db, user_id=current_user.id, case_id=case.id, action="APPROVE_CASE", details="Case digitally signed and approved", request=request)
    return case

@app.post("/api/cases/{case_id}/needs-changes", response_model=schemas.CaseResponse)
def needs_changes_case(
    case_id: int,
    request: Request,
    remarks: str = Form(...),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_investigator)
):
    case = db.query(models.Case).filter(models.Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
        
    case.status = "Needs_Changes"
    case.supervisor_remarks = remarks
    
    timeline = list(case.timeline_events or [])
    timeline.append({
        "name": "Revisions Requested",
        "time": datetime.datetime.utcnow().isoformat() + "Z",
        "user": current_user.username
    })
    case.timeline_events = timeline

    db.commit()
    db.refresh(case)
    create_audit_log(db, user_id=current_user.id, case_id=case.id, action="REJECT_CASE", details=f"Revisions requested: {remarks}", request=request)
    return case

@app.post("/api/cases/{case_id}/close", response_model=schemas.CaseResponse)
def close_case(
    case_id: int,
    request: Request,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_investigator)
):
    case = db.query(models.Case).filter(models.Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
        
    case.status = "Closed"
    
    timeline = list(case.timeline_events or [])
    timeline.append({
        "name": "Case Closed",
        "time": datetime.datetime.utcnow().isoformat() + "Z",
        "user": current_user.username
    })
    case.timeline_events = timeline

    db.commit()
    db.refresh(case)
    create_audit_log(db, user_id=current_user.id, case_id=case.id, action="CLOSE_CASE", details="Case marked closed", request=request)
    return case

# --- EVIDENCE STORAGE ENDPOINTS ---

@app.post("/api/cases/{case_id}/evidence", response_model=schemas.EvidenceResponse)
async def upload_evidence(
    case_id: int,
    request: Request,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_officer)
):
    case = db.query(models.Case).filter(models.Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
        
    # Read file content to generate hash
    file_bytes = await file.read()
    file_hash = hashlib.sha256(file_bytes).hexdigest()
    
    # Save file securely
    unique_filename = f"{uuid.uuid4().hex}_{file.filename}"
    file_path = os.path.join(UPLOAD_DIR, unique_filename)
    with open(file_path, "wb") as f:
        f.write(file_bytes)
        
    # Deduce type
    ext = file.filename.split('.')[-1].lower() if '.' in file.filename else ""
    file_type = "Document"
    if ext in ["png", "jpg", "jpeg", "webp", "gif"]:
        file_type = "Image"
    elif ext in ["mp4", "mkv", "avi", "mov"]:
        file_type = "Video"
    elif ext in ["mp3", "wav", "m4a", "webm"]:
        file_type = "Audio"
    elif ext == "pdf":
        file_type = "PDF"
        
    new_evidence = models.Evidence(
        case_id=case_id,
        filename=file.filename,
        file_type=file_type,
        file_path=file_path,
        file_hash=file_hash,
        uploaded_by_id=current_user.id
    )
    
    db.add(new_evidence)
    
    # Add timeline event
    timeline = list(case.timeline_events or [])
    timeline.append({
        "name": f"Evidence Added: {file.filename}",
        "time": datetime.datetime.utcnow().isoformat() + "Z",
        "user": current_user.username
    })
    case.timeline_events = timeline
    
    db.commit()
    db.refresh(new_evidence)
    
    create_audit_log(db, user_id=current_user.id, case_id=case.id, action="UPLOAD_EVIDENCE", details=f"Uploaded: {file.filename} (SHA256: {file_hash})", request=request)
    return new_evidence

@app.get("/api/cases/{case_id}/evidence/{evidence_id}")
def download_evidence(
    case_id: int,
    evidence_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    evidence = db.query(models.Evidence).filter(
        models.Evidence.case_id == case_id,
        models.Evidence.id == evidence_id
    ).first()
    
    if not evidence:
        raise HTTPException(status_code=404, detail="Evidence not found")
        
    if not os.path.exists(evidence.file_path):
        raise HTTPException(status_code=404, detail="File not found on disk")
        
    return FileResponse(
        path=evidence.file_path,
        filename=evidence.filename
    )

# --- SIMILAR CASES SEARCH ENDED ---

# --- AI PROCESSING ENDPOINTS ---

@app.post("/api/ai/analyze-notes")
def analyze_notes(
    notes: str = Form(...),
    current_user: models.User = Depends(auth.require_officer)
):
    analysis = ai_service.analyze_statement(notes)
    return analysis

@app.post("/api/ai/analyze-audio")
async def analyze_audio(
    file: UploadFile = File(...),
    current_user: models.User = Depends(auth.require_officer)
):
    file_bytes = await file.read()
    analysis = ai_service.transcribe_and_analyze_audio(file_bytes, file.filename)
    return analysis

@app.post("/api/ai/chat", response_model=schemas.ChatResponse)
def get_ai_chat(
    chat_in: schemas.ChatRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    context = "General criminal law consultation."
    if chat_in.case_id:
        case = db.query(models.Case).filter(models.Case.id == chat_in.case_id).first()
        if case:
            context = f"""
            Case Details:
            Title: {case.title}
            Classification: {case.classification}
            Raw notes: {case.raw_input_notes}
            Transcription: {case.transcription}
            Legal sections recommended: {json.dumps(case.recommended_sections)}
            Draft report: {case.drafted_report}
            """
    response_text = ai_service.legal_chat_assistant(context, chat_in.query, chat_in.history)
    return {"response": response_text}

# --- AUDIT LOGS ENDPOINTS ---

@app.get("/api/audit-logs/", response_model=List[schemas.AuditLogResponse])
def get_audit_logs(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_admin)
):
    logs = db.query(models.AuditLog).order_by(models.AuditLog.timestamp.desc()).all()
    return logs

# --- LOGOUT AUDIT ENDPOINT ---

@app.post("/api/auth/logout")
def logout_audit(
    request: Request,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    create_audit_log(db, user_id=current_user.id, action="LOGOUT", details="Successful user logout", request=request)
    return {"detail": "Logged out successfully"}
