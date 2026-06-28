from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, JSON, Float, Boolean
from sqlalchemy.orm import relationship
import datetime
from .database import Base
from .encryption import encrypt_field, decrypt_field

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(String, default="Officer") # Officer, Investigator, Admin
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Encrypted fields for user profiles if needed
    aadhaar_encrypted = Column(String, nullable=True)
    phone_encrypted = Column(String, nullable=True)

    # Properties to handle automatic encryption/decryption transparently
    @property
    def aadhaar(self):
        return decrypt_field(self.aadhaar_encrypted)

    @aadhaar.setter
    def aadhaar(self, value):
        self.aadhaar_encrypted = encrypt_field(value)

    @property
    def phone(self):
        return decrypt_field(self.phone_encrypted)

    @phone.setter
    def phone(self, value):
        self.phone_encrypted = encrypt_field(value)

    # Relationships
    created_cases = relationship("Case", foreign_keys="Case.created_by_id", back_populates="creator")
    approved_cases = relationship("Case", foreign_keys="Case.approved_by_id", back_populates="approver")
    audit_logs = relationship("AuditLog", back_populates="user")

class Case(Base):
    __tablename__ = "cases"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    raw_input_notes = Column(Text, nullable=True)
    transcription = Column(Text, nullable=True)
    classification = Column(String, nullable=True) # e.g. Theft, Assault, Cybercrime
    recommended_sections = Column(JSON, nullable=True) # JSON list of recommended sections
    drafted_report = Column(Text, nullable=True)
    status = Column(String, default="Draft") # Draft, Under_Review, Needs_Changes, Approved, Closed
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    
    # Encrypted fields for sensitive victim/suspect contact info
    phone_encrypted = Column(String, nullable=True)
    aadhaar_encrypted = Column(String, nullable=True)
    vehicle_number = Column(String, nullable=True)

    # Details mapped by AI
    suspect_details = Column(JSON, nullable=True)
    victim_details = Column(JSON, nullable=True)
    witness_details = Column(JSON, nullable=True)
    weapons = Column(JSON, nullable=True)
    vehicles = Column(JSON, nullable=True)
    
    # Timeline and audit remarks
    supervisor_remarks = Column(Text, nullable=True)
    digital_signature = Column(JSON, nullable=True) # Digital sign metadata (signed_by, timestamp, hash)
    qr_code_data = Column(String, nullable=True)
    timeline_events = Column(JSON, nullable=True) # Chronological events
    ai_analysis = Column(JSON, nullable=True) # Next steps, suggestions, risk level, missing evidence

    # Crime location data
    location = Column(String, nullable=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)

    created_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    approved_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)

    # Properties to handle automatic encryption/decryption transparently
    @property
    def phone(self):
        return decrypt_field(self.phone_encrypted)

    @phone.setter
    def phone(self, value):
        self.phone_encrypted = encrypt_field(value)

    @property
    def aadhaar(self):
        return decrypt_field(self.aadhaar_encrypted)

    @aadhaar.setter
    def aadhaar(self, value):
        self.aadhaar_encrypted = encrypt_field(value)

    # Relationships
    creator = relationship("User", foreign_keys=[created_by_id], back_populates="created_cases")
    approver = relationship("User", foreign_keys=[approved_by_id], back_populates="approved_cases")
    audit_logs = relationship("AuditLog", back_populates="case")
    evidence_locker = relationship("Evidence", back_populates="case", cascade="all, delete-orphan")

class Evidence(Base):
    __tablename__ = "evidence"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    filename = Column(String, nullable=False)
    file_type = Column(String, nullable=False) # Image, Video, Audio, Document
    file_path = Column(String, nullable=False)
    file_hash = Column(String, nullable=False) # SHA-256
    upload_timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    uploaded_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    tampered = Column(Boolean, default=False)

    # Relationships
    case = relationship("Case", back_populates="evidence_locker")
    uploader = relationship("User")

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    action = Column(String, nullable=False) # e.g. LOGIN, LOGOUT, REGISTER, CREATE_CASE, EDIT_CASE, APPROVE_CASE
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    details = Column(Text, nullable=True)

    # Client environment tracking
    ip_address = Column(String, nullable=True)
    device_info = Column(String, nullable=True)
    browser_info = Column(String, nullable=True)

    # Relationships
    user = relationship("User", back_populates="audit_logs")
    case = relationship("Case", back_populates="audit_logs")
