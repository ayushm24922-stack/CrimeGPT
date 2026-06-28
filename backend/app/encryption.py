import os
from cryptography.fernet import Fernet
import base64

# A default key for fallback if not set in .env
DEFAULT_KEY = base64.urlsafe_b64encode(b"crimegpt_secret_encryption_key32")

key = os.getenv("ENCRYPTION_KEY")
if not key:
    key = DEFAULT_KEY
else:
    if isinstance(key, str):
        try:
            base64.urlsafe_b64decode(key.encode('utf-8'))
            key = key.encode('utf-8')
        except Exception:
            import hashlib
            hasher = hashlib.sha256(key.encode('utf-8'))
            key = base64.urlsafe_b64encode(hasher.digest())

fernet = Fernet(key)

def encrypt_field(data: str) -> str:
    if not data:
        return data
    try:
        return fernet.encrypt(data.encode('utf-8')).decode('utf-8')
    except Exception as e:
        print(f"Encryption error: {e}")
        return data

def decrypt_field(encrypted_data: str) -> str:
    if not encrypted_data:
        return encrypted_data
    try:
        return fernet.decrypt(encrypted_data.encode('utf-8')).decode('utf-8')
    except Exception as e:
        # Fallback to returning the raw data if decryption fails (e.g. unencrypted legacy data)
        return encrypted_data
