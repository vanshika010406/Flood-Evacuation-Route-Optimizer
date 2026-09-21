import os
import requests
from fastapi import APIRouter, Depends, Header
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional
from services.simulation import calculate_dynamic_safe_route
import jwt
from routes.auth import SECRET_KEY, ALGORITHM
from database import get_db
import models

router = APIRouter(prefix="/sos", tags=["sos"])

class SOSRequest(BaseModel):
    lat: float
    lon: float
    risk_score: float

# Fallback Dummy numbers if user is not logged in
TARGET_NUMBERS = ["9876543210", "8123456789"]

# Load SMS API Key
sms_api_key = os.getenv("SMS_API_KEY", "")

@router.post("")
def trigger_sos(request: SOSRequest, authorization: Optional[str] = Header(None), db: Session = Depends(get_db)):
    """
    Trigger SOS automatically if risk is high.
    Returns the suggested safe route.
    """
    sms_status = "Pending"
    # 1. Determine safe route
    safe_route = calculate_dynamic_safe_route(request.lat, request.lon)
    
    # 2. Prepare context-aware message
    # Threshold 0.7 (70%) is SEVERE status
    if request.risk_score >= 0.7:
        message = f"DANGER ALERT: Severe Flood Risk ({request.risk_score*100:.0f}%) at [{request.lat:.4f}, {request.lon:.4f}]. Evacuate NOW!"
    else:
        message = f"SAFE ZONE CHECK: SOS triggered at [{request.lat:.4f}, {request.lon:.4f}]. Risk is LOW ({request.risk_score*100:.0f}%). You are currently SAFE."
    
    # 3. Determine Target Numbers (from DB if logged in, else fallback)
    valid_numbers = TARGET_NUMBERS
    if authorization and authorization.startswith("Bearer "):
        token = authorization.split(" ")[1]
        try:
            payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
            username = payload.get("sub")
            if username:
                user = db.query(models.User).filter(models.User.username == username).first()
                if user and user.contacts:
                    valid_numbers = [c.phone_number for c in user.contacts]
                    print(f"Using Auth User Contacts: {valid_numbers}")
        except Exception as e:
            print(f"JWT Error during SOS: {e}")
            
    # 4. Trigger FREE Telegram Alert
    telegram_token = os.getenv("TELEGRAM_BOT_TOKEN")
    telegram_chat_id = os.getenv("TELEGRAM_CHAT_ID")
    telegram_status = "Skipped"

    if telegram_token and telegram_chat_id and "YOUR_BOT_TOKEN" not in telegram_token:
        try:
            tg_url = f"https://api.telegram.org/bot{telegram_token}/sendMessage"
            tg_payload = {
                "chat_id": telegram_chat_id,
                "text": f"🚨 *FLOOD SOS TRIGGERED*\n\n{message}\n\n📍 [View Location](https://www.google.com/maps?q={request.lat},{request.lon})",
                "parse_mode": "Markdown"
            }
            tg_res = requests.post(tg_url, json=tg_payload, timeout=5)
            if tg_res.status_code == 200:
                telegram_status = "Sent Successfully (FREE)"
                print("Telegram Alert Sent!")
            else:
                telegram_status = f"Telegram Error: {tg_res.status_code}"
        except Exception as e:
            print(f"Telegram API Error: {e}")
            telegram_status = "Connection Failed"

    # 5. Trigger Fast2SMS API (Paid Fallback)
    if valid_numbers and sms_api_key and sms_api_key != "your_sms_api_key_here":
        try:
            url = "https://www.fast2sms.com/dev/bulkV2"
            numbers_str = ",".join(valid_numbers)
            
            payload = {
                "sender_id": "TXTIND",
                "message": message,
                "route": "q",
                "numbers": numbers_str
            }
            headers = {
                'authorization': sms_api_key,
                'Cache-Control': "no-cache"
            }
            
            response = requests.post(url, data=payload, headers=headers)
            res_data = response.json()
            
            if res_data.get("return") == True:
                sms_status = f"Sent to {len(valid_numbers)} numbers"
            else:
                error_msg = res_data.get("message", "Unknown Fast2SMS Error")
                sms_status = f"SMS API Error: {error_msg}"
                
        except Exception as e:
            sms_status = "Failed to connect to SMS API"
    else:
        sms_status = "Mocked (API Key Missing or Default)"

    return {
        "status": "SOS Triggered",
        "message": message,
        "safe_route": safe_route,
        "sms_status": sms_status,
        "telegram_status": telegram_status
    }
