import tempfile
import os
from dotenv import load_dotenv
import google.generativeai as genai
import json
from typing import Dict, Any, List

# Load environment variables from .env file in the parent directory of this file (backend/.env)
load_dotenv(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '.env'))

# Configure Gemini
api_key = os.getenv("GEMINI_API_KEY")
if api_key:
    genai.configure(api_key=api_key)
    has_api_key = True
else:
    has_api_key = False

def get_mock_analysis(text: str = None) -> Dict[str, Any]:
    txt_to_check = text.lower() if text else ""
    
    # Generic base structure
    result = {
        "title": "General Investigation Inquiry",
        "transcription": text or "The complainant reported general suspicious activity or a dispute.",
        "classification": "General Dispute",
        "location": "Koramangala, Bengaluru",
        "latitude": 12.9352,
        "longitude": 77.6244,
        "suspect_details": [{"name": "Unknown", "description": "N/A", "confidence_score": 0.8}],
        "victim_details": [{"name": "Mohith Neravati", "phone": "9876543210", "aadhaar": "1234-5678-9012", "confidence_score": 0.95}],
        "witness_details": [],
        "weapons": [],
        "vehicles": [],
        "recommended_sections": [
            {
                "section": "BNS Section 352 (formerly IPC Section 504)",
                "offense": "Intentional insult with intent to provoke breach of the peace",
                "description": "Punishment for insulting intentionally to cause provocation.",
                "rationale": "A verbal altercation occurred, which may qualify as intentional insult to breach public peace.",
                "confidence_score": 0.85
            }
        ],
        "drafted_report": "INCIDENT DOCUMENTATION REPORT\n\n1. Date: 2026-06-27\n2. Summary of Complaint:\nThe complainant reports a verbal altercation and general dispute over a localized boundary. No physical assault or property damage was reported at the time of filing.\n3. Recommendation:\nMediate or refer to civil dispute handling. Recommended legal check under BNS Section 352.",
        "ai_analysis": {
          "risk_level": "Low",
          "risk_rationale": "No physical violence or weapons involved. It remains a localized verbal dispute.",
          "risk_confidence": 0.9,
          "suggestions": ["Advise both parties to maintain peace.", "Collect statement from neighbors if dispute persists."],
          "next_steps": ["Register a non-cognizable report (NCR).", "Conduct routine patrol in the area."],
          "missing_evidence": ["CCTV coverage of the street segment where dispute occurred."],
          "analysis_confidence": 0.85
        }
    }
    
    # Modify mock responses based on keyword detection
    if "phone" in txt_to_check or "stole" in txt_to_check or "theft" in txt_to_check:
        result.update({
            "title": "Theft of Mobile Device",
            "classification": "Theft",
            "location": "Koramangala 3rd Block, Bengaluru",
            "latitude": 12.9348,
            "longitude": 77.6189,
            "suspect_details": [{"name": "Unidentified Individual", "description": "Medium build, wearing black jacket and cap", "confidence_score": 0.85}],
            "victim_details": [{"name": "Mohith Neravati", "phone": "9876543210", "aadhaar": "1234-5678-9012", "confidence_score": 0.98}],
            "recommended_sections": [
                {
                    "section": "BNS Section 303(2) (formerly IPC Section 379)",
                    "offense": "Theft",
                    "description": "Punishment for simple theft (imprisonment up to 3 years, or fine, or both).",
                    "rationale": "The personal property (iPhone) was dishonestly taken out of the possession of the owner without consent.",
                    "confidence_score": 0.95
                }
            ],
            "drafted_report": "FIRST INFORMATION REPORT (FIR)\n\nUnder Section 154 CrPC / 173 BNSS\n\n1. District: Bengaluru City | Police Station: Koramangala\n2. Complainant: Mohith Neravati\n3. Details of Incident:\n   - Date & Time: 2026-06-27 at approximately 10:15 AM\n   - Place of Occurrence: Local Coffee Shop, Koramangala\n4. Description of Offense:\n   The complainant reports that while ordering a beverage, an unknown individual removed their iPhone 14 Pro (valued at approximately Rs. 80,000) from their table without consent. The incident happened within a 5-minute window.\n5. Property Stolen:\n   - iPhone 14 Pro, Black Color, IMEI: 358765432109876\n6. Legal Sections Applied:\n   - BNS Section 303(2) (Theft)\n\nSubmitted by Officer for review.",
            "ai_analysis": {
              "risk_level": "Low",
              "risk_rationale": "Simple property theft without physical threat or weapons.",
              "risk_confidence": 0.95,
              "suggestions": ["Verify matching IMEI blacklists.", "Request coffee shop registers for guest logs."],
              "next_steps": ["Submit IMEI tracking request to Cyber cell.", "Acquire shop entry logs."],
              "missing_evidence": ["Coffee shop CCTV surveillance footages.", "IMEI box purchase receipt."],
              "analysis_confidence": 0.92
            }
        })
    elif "accident" in txt_to_check or "hit" in txt_to_check or "car" in txt_to_check:
        result.update({
            "title": "Road Traffic Accident - Hit and Run",
            "classification": "Traffic Accident",
            "location": "Koramangala Ring Road, Bengaluru",
            "latitude": 12.9294,
            "longitude": 77.6283,
            "suspect_details": [{"name": "Driver of Red SUV", "description": "Fled scene immediately after collision", "confidence_score": 0.9}],
            "victim_details": [{"name": "Pedestrian (Unknown)", "phone": "N/A", "aadhaar": "N/A", "confidence_score": 0.8}],
            "witness_details": [{"name": "Karthik Asuri", "statement_summary": "Witnessed red speeding SUV hit crossing pedestrian and speed away.", "confidence_score": 0.95}],
            "vehicles": ["Red SUV (Partial Registration: KA-01-XX-XXXX)"],
            "recommended_sections": [
                {
                    "section": "BNS Section 281 (formerly IPC Section 279)",
                    "offense": "Rash driving on a public way",
                    "description": "Punishment for driving rashly or negligibly endangering human life.",
                    "rationale": "The driver of the SUV was speeding and hit a pedestrian, showing negligent behavior on a public road.",
                    "confidence_score": 0.92
                },
                {
                    "section": "BNS Section 125(A) (formerly IPC Section 337)",
                    "offense": "Causing hurt by act endangering life",
                    "description": "Punishment for causing hurt by rash or negligent act.",
                    "rationale": "The collision resulted in visible physical injuries, satisfying the criteria for causing hurt.",
                    "confidence_score": 0.95
                }
            ],
            "drafted_report": "FIRST INFORMATION REPORT (FIR)\n\nUnder Section 154 CrPC / 173 BNSS\n\n1. District: Bengaluru City | Police Station: Koramangala\n2. Complainant: Witness Statement (Karthik Asuri)\n3. Details of Incident:\n   - Date & Time: 2026-06-27 at approximately 09:30 AM\n   - Place of Occurrence: Near Koramangala Ring Road Intersection\n4. Description of Offense:\n   A speeding red SUV collided with a pedestrian crossing the street. The driver immediately fled the scene without offering assistance. The victim sustained visible leg lacerations and was transported to the hospital.\n5. Legal Sections Applied:\n   - BNS Section 281 (Rash Driving)\n   - BNS Section 125(A) (Causing Hurt by Negligence)\n\nSubmitted by Officer for review.",
            "ai_analysis": {
              "risk_level": "Medium",
              "risk_rationale": "Collision involved bodily harm and driver fled the scene to evade responsibility.",
              "risk_confidence": 0.9,
              "suggestions": ["Broadcast partial plates to neighboring traffic posts.", "Acquire traffic camera logs for the Ring Road intersections."],
              "next_steps": ["Inspect nearest camera feed for absolute plate verification.", "Collect doctor's medical report of victim."],
              "missing_evidence": ["High resolution vehicle camera feed.", "Medical certificate detailing extent of injuries."],
              "analysis_confidence": 0.95
            }
        })
        
    return result

def analyze_statement(text: str) -> Dict[str, Any]:
    if not has_api_key:
        return get_mock_analysis(text)
        
    prompt = f"""
    You are CrimeGPT, an AI-powered legal assistant designed to help police officers draft formal First Information Reports (FIRs) and incident reports, categorize crimes, and recommend correct sections under the Indian Penal Code (IPC) and Bharatiya Nyaya Sanhita (BNS).

    Analyze the following statement (which may be in English, Hindi, Telugu, or Gujarati. If it is in a non-English language, translate the transcription to English):
    ---
    {text}
    ---

    Provide a JSON response matching this EXACT schema:
    {{
      "title": "A short descriptive title for the case",
      "transcription": "Verbatim transcription in English (translated if inputs were in Hindi/Telugu/Gujarati)",
      "classification": "The category of crime (e.g., Theft, Physical Assault, Fraud, Cybercrime, Traffic Accident, Housebreaking)",
      "location": "The extracted location/area where crime occurred, ideally mapping to Bengaluru/Koramangala region if context allows",
      "latitude": 12.9716, // estimate latitude (decimal float) based on location
      "longitude": 77.5946, // estimate longitude (decimal float)
      "suspect_details": [
        {{ "name": "Name/Alias or Description", "description": "physical description/clothing details", "confidence_score": 0.9 }}
      ],
      "victim_details": [
        {{ "name": "Name", "phone": "extracted phone", "aadhaar": "extracted Aadhaar", "confidence_score": 0.95 }}
      ],
      "witness_details": [
        {{ "name": "Name", "statement_summary": "summary of what they saw", "confidence_score": 0.9 }}
      ],
      "weapons": ["list of weapons detected, if any"],
      "vehicles": ["list of vehicle registration plates or descriptions, if any"],
      "recommended_sections": [
        {{
          "section": "The specific Section of law under IPC and its BNS equivalent (e.g., BNS Section 303(2) (IPC Section 379))",
          "offense": "Name of the offense",
          "description": "Official legal description",
          "rationale": "Clear logical rationale matching facts of the case",
          "confidence_score": 0.95
        }}
      ],
      "drafted_report": "A professionally formatted, detailed legal First Information Report (FIR) or incident report written in a formal police tone in English.",
      "ai_analysis": {{
        "risk_level": "Low / Medium / High",
        "risk_rationale": "Reason for assigning this risk level",
        "risk_confidence": 0.9,
        "suggestions": ["investigation suggestion 1", "investigation suggestion 2"],
        "next_steps": ["next step 1", "next step 2"],
        "missing_evidence": ["what evidence should be collected next"],
        "analysis_confidence": 0.95
      }}
    }}

    Ensure the response is valid JSON and only contains the JSON block, no surrounding markdown wrappers except valid JSON.
    """
    
    try:
        model = genai.GenerativeModel("gemini-3.5-flash")
        response = model.generate_content(
            prompt,
            generation_config={"response_mime_type": "application/json"}
        )
        return json.loads(response.text)
    except Exception as e:
        print(f"Error calling Gemini API for text analysis: {e}")
        return get_mock_analysis(text)

def transcribe_and_analyze_audio(file_bytes: bytes, filename: str) -> Dict[str, Any]:
    if not has_api_key:
        return get_mock_analysis()
        
    temp_dir = tempfile.gettempdir()
    temp_path = os.path.join(temp_dir, filename)
    
    with open(temp_path, "wb") as f:
        f.write(file_bytes)
        
    try:
        audio_file = genai.upload_file(path=temp_path)
        
        prompt = [
            audio_file,
            """
            You are CrimeGPT, an AI-powered legal assistant designed to help police officers transcribe and document crimes.
            The audio statement may be spoken in English, Hindi, Telugu, or Gujarati.
            
            1. Transcribe the audio statement accurately, translating it to English.
            2. Analyze the transcript to draft a formal First Information Report (FIR).
            3. Extract all details matching the schema below.

            Provide a JSON response matching this EXACT schema:
            {
              "title": "A short descriptive title for the case",
              "transcription": "The transcription in English",
              "classification": "The category of crime (e.g., Theft, Physical Assault, Fraud, Cybercrime, Traffic Accident)",
              "location": "The location/area where crime occurred",
              "latitude": 12.9716,
              "longitude": 77.5946,
              "suspect_details": [
                { "name": "Name/Alias or Description", "description": "physical description/clothing details", "confidence_score": 0.9 }
              ],
              "victim_details": [
                { "name": "Name", "phone": "phone number", "aadhaar": "Aadhaar number", "confidence_score": 0.95 }
              ],
              "witness_details": [
                { "name": "Name", "statement_summary": "summary", "confidence_score": 0.9 }
              ],
              "weapons": ["weapons list"],
              "vehicles": ["vehicles list"],
              "recommended_sections": [
                {
                  "section": "BNS Section X (IPC Section Y)",
                  "offense": "Name of the offense",
                  "description": "Legal description",
                  "rationale": "Rationale explanation",
                  "confidence_score": 0.95
                }
              ],
              "drafted_report": "A professionally formatted, detailed legal First Information Report (FIR) in English.",
              "ai_analysis": {
                "risk_level": "Low / Medium / High",
                "risk_rationale": "Reason for risk level",
                "risk_confidence": 0.9,
                "suggestions": ["suggestion 1", "suggestion 2"],
                "next_steps": ["next step 1", "next step 2"],
                "missing_evidence": ["missing evidence 1"],
                "analysis_confidence": 0.95
              }
            }

            Ensure the response is valid JSON and only contains the JSON block.
            """
        ]
        
        model = genai.GenerativeModel("gemini-3.5-flash")
        response = model.generate_content(
            prompt,
            generation_config={"response_mime_type": "application/json"}
        )
        
        try:
            genai.delete_file(audio_file.name)
        except Exception:
            pass
            
        return json.loads(response.text)
    except Exception as e:
        print(f"Error calling Gemini API for audio analysis: {e}")
        return get_mock_analysis()
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)

def legal_chat_assistant(case_context: str, user_query: str, history: List[Dict[str, str]] = None) -> str:
    if not has_api_key:
        # A simple fallback for local offline testing
        query_lower = user_query.lower()
        if "ipc" in query_lower or "bns" in query_lower:
            return "According to the Indian Penal Code (IPC) and Bharatiya Nyaya Sanhita (BNS), criminal offenses require both actus reus (guilty act) and mens rea (guilty mind). For example, Theft under BNS Section 303(2) (formerly IPC Section 379) carries imprisonment up to 3 years. For investigation guidelines, ensure you secure witness logs and physical evidence within 24 hours of filing the FIR."
        elif "evidence" in query_lower or "collection" in query_lower:
            return "Standard evidence collection guidelines for case investigations dictate that: 1. Secure all digital feeds (CCTV, audio logs) immediately. 2. Chain of custody must be strictly documented using SHA-256 hashes for all digital lockers. 3. Physical weapons must be sealed and forwarded to Forensic Science Labs (FSL)."
        else:
            return "Based on the case details: Please verify the suspect's timeline, review phone tracking logs, and follow standard CrPC / BNSS guidelines for arresting or questioning the accused. Let me know if you need specific IPC or BNS section parameters."

    # Build history context
    chat_history = []
    if history:
        for item in history:
            role = item.get("role", "user")
            # Gemini expects 'user' or 'model' roles
            gemini_role = "user" if role == "user" else "model"
            chat_history.append({"role": gemini_role, "parts": [item.get("text", "")]})

    system_prompt = f"""
    You are CrimeGPT Legal AI Chatbot, an expert legal advisor assisting police officers in case investigations.
    You have deep knowledge of the Indian Penal Code (IPC), Bharatiya Nyaya Sanhita (BNS), Code of Criminal Procedure (CrPC), Bharatiya Nagarik Suraksha Sanhita (BNSS), Indian Evidence Act, and Bharatiya Sakshya Adhiniyam (BSA).

    Here is the context of the current case you are assisting with:
    ---
    {case_context}
    ---

    Provide clear, professional, objective advice to the officer's queries. Reference specific sections of IPC/BNS and state investigation steps, evidence collection requirements, or next procedures when relevant.
    """

    try:
        model = genai.GenerativeModel(
            model_name="gemini-3.5-flash",
            system_instruction=system_prompt
        )
        chat = model.start_chat(history=chat_history)
        response = chat.send_message(user_query)
        return response.text
    except Exception as e:
        print(f"Error calling Gemini for chatbot: {e}")
        return "Legal Chatbot failed to contact Gemini server. Default offline response: Please ensure you follow the standard CrPC/BNSS guidelines for documentation and file integrity."
