from fastapi import APIRouter
from pydantic import BaseModel
from services.simulation import get_simulated_map_data, calculate_dynamic_safe_route
from services.weather import predict_weather

router = APIRouter(prefix="/map", tags=["map"])

class Coordinates(BaseModel):
    lat: float
    lon: float
    demo: bool = False

@router.post("/data")
def get_map_data(coords: Coordinates):
    # Force Mumbai in demo mode
    lat = 19.0760 if coords.demo else coords.lat
    lon = 72.8777 if coords.demo else coords.lon
    data = get_simulated_map_data(lat, lon, demo=coords.demo)
    return data

@router.post("/route")
def get_evacuation_route(coords: Coordinates):
    lat = 19.0760 if coords.demo else coords.lat
    lon = 72.8777 if coords.demo else coords.lon
    route = calculate_dynamic_safe_route(lat, lon, demo=coords.demo)
    return {"safe_route": route}

@router.post("/weather")
def get_weather_intelligence(coords: Coordinates):
    lat = 19.0760 if coords.demo else coords.lat
    lon = 72.8777 if coords.demo else coords.lon
    weather_intel = predict_weather(lat, lon, demo=coords.demo)
    return weather_intel
