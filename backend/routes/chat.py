import os
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from groq import Groq
from services.weather import predict_weather

router = APIRouter(prefix="/chat", tags=["chat"])

class ChatRequest(BaseModel):
    message: str
    lat: float
    lon: float

# Initialize Groq client
# Fallback to a dummy key if not set, but the API call will fail unless mocked.
GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")

@router.post("")
def chat_with_bot(request: ChatRequest):
    """
    AI Chatbot (Groq Integration). Uses LLaMA3 or Mixtral to provide contextual responses.
    """
    # 1. Get real-time context
    try:
        weather_intel = predict_weather(request.lat, request.lon)
    except Exception as e:
        print(f"Weather Fetch Error: {e}")
        weather_intel = {
            "current_weather": "Unknown",
            "predicted_rainfall_mm": 0.0,
            "flood_probability_score": 0.0,
            "warning_level": "NORMAL"
        }
    
    system_prompt = f"""You are a disaster assistant for a Flood Evacuation Route Optimizer.
    Current Context for the user's location:
    - Weather: {weather_intel['current_weather']}
    - Predicted Rainfall (next 3h): {weather_intel['predicted_rainfall_mm']} mm
    - Flood Probability Score: {weather_intel['flood_probability_score']} / 1.0
    - Warning Level: {weather_intel['warning_level']}
    
    Answer concisely and helpfully based ONLY on real-time flood and weather data context. 
    If the warning level is SEVERE, urge immediate evacuation. Keep answers under 3 sentences."""
    
    # Retrieve key inside function to ensure it's loaded from .env
    api_key = os.getenv("GROQ_API_KEY", "")
    
    if not api_key or "your_groq_key" in api_key:
        print("WARNING: No GROQ_API_KEY set. Returning simulated response.")
        return {
            "reply": f"Based on local data, the warning level is {weather_intel['warning_level']}. "
                     f"Rainfall is {weather_intel['predicted_rainfall_mm']}mm. "
                     f"Please stay alert and monitor local authorities."
        }
        
    try:
        client = Groq(api_key=api_key)
        chat_completion = client.chat.completions.create(
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": request.message}
            ],
            model="llama-3.1-8b-instant",
        )
        return {"reply": chat_completion.choices[0].message.content}
    except Exception as e:
        print(f"Groq API Error: {e}")
        return {"reply": f"I'm having trouble connecting to my AI brain (Error: {str(e)}), but my local sensors say the warning level is {weather_intel['warning_level']}."}
