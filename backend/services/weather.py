import os
import requests
from dotenv import load_dotenv

load_dotenv()

def predict_weather(lat: float, lon: float, demo: bool = False) -> dict:
    if demo:
        return {
            "current_weather": "Severe Storm (Demo)",
            "temperature_c": 28.5,
            "elevation_m": 1.5,
            "predicted_rainfall_mm": 18.5,
            "flood_probability_score": 0.98,
            "master_risk_score": 98.0,
            "warning_level": "SEVERE"
        }
    api_key = os.getenv("WEATHER_API_KEY")
    
    # Fallback default values
    temp_c = 25.0
    rain_mm = 0.0
    weather_desc = "Clear"
    elevation_m = 10.0
    
    # 1. Fetch geographic elevation from Free Open-Meteo API
    try:
        elev_url = f"https://api.open-meteo.com/v1/elevation?latitude={lat}&longitude={lon}"
        elev_res = requests.get(elev_url, timeout=5)
        if elev_res.status_code == 200:
            elev_data = elev_res.json()
            if "elevation" in elev_data and len(elev_data["elevation"]) > 0:
                elevation_m = elev_data["elevation"][0]
    except Exception as e:
        print(f"Open-Meteo elevation error: {e}")

    # 2. Fetch live weather from OpenWeatherMap
    if api_key and api_key != "your_openweathermap_api_key_here":
        try:
            url = f"https://api.openweathermap.org/data/2.5/weather?lat={lat}&lon={lon}&appid={api_key}&units=metric"
            response = requests.get(url, timeout=5)
            
            if response.status_code == 200:
                data = response.json()
                weather_desc = data.get("weather", [{}])[0].get("description", "Clear")
                
                # Temperature in Celsius
                temp_c = data.get("main", {}).get("temp", 25.0)
                
                # Extract rain volume (mm) over last 1h
                rain_data = data.get("rain", {})
                rain_mm = rain_data.get("1h", 0.0)
                
                # A heuristic for flood if rain is heavy
                if "thunderstorm" in weather_desc.lower() and rain_mm == 0:
                    rain_mm = 5.0
                    
        except Exception as e:
            print(f"OpenWeatherMap API error: {e}")

    # Multi-Factor Disaster Risk Calculation (0-100)
    # 1. Rainfall Impact (70% weight)
    rain_impact = min(1.0, rain_mm / 15.0) * 70
    
    # 2. Elevation Impact (30% weight) - Lower elevation = higher risk
    # Areas below 10m are high risk, above 50m are safe
    elevation_impact = max(0, min(1.0, (50 - elevation_m) / 40.0)) * 30
    
    master_risk_score = round(rain_impact + elevation_impact, 1)
    
    # Normalize back to 0.0-1.0 for legacy code
    risk_score = min(1.0, master_risk_score / 100.0)
    
    warning_level = "NORMAL"
    if master_risk_score > 75:
        warning_level = "SEVERE"
    elif master_risk_score > 40:
        warning_level = "ELEVATED"

    return {
        "current_weather": weather_desc.title(),
        "temperature_c": round(temp_c, 1),
        "elevation_m": round(elevation_m, 1),
        "predicted_rainfall_mm": round(rain_mm, 2),
        "flood_probability_score": risk_score,
        "master_risk_score": master_risk_score,
        "warning_level": warning_level
    }
