import os
import requests
import numpy as np
from typing import List, Dict, Any
from services.weather import predict_weather

def calculate_dynamic_safe_route(start_lat: float, start_lon: float, demo: bool = False) -> List[Dict[str, float]]:
    """
    Calculates a safe escape route dynamically using the Free OSRM Public API.
    """
    weather = predict_weather(start_lat, start_lon, demo=demo)
    rain_mm = weather["predicted_rainfall_mm"]
    
    # If no rain and NOT demo mode, just return current spot
    if rain_mm <= 0.1 and not demo:
        return [{"lat": start_lat, "lon": start_lon}]

    # 1. Project a "Safe Zone" Coordinate
    # We simulate an uphill location roughly 2km away (0.02 degrees)
    # For safety, we route to the North-East by default
    safe_lat = start_lat + 0.02
    safe_lon = start_lon + 0.02
    
    # 2. Hit the free OSRM Routing API for real road coordinates
    try:
        # Note: OSRM expects coordinates in lon,lat order!
        url = f"http://router.project-osrm.org/route/v1/driving/{start_lon},{start_lat};{safe_lon},{safe_lat}?overview=full&geometries=geojson"
        response = requests.get(url, timeout=5)
        
        if response.status_code == 200:
            data = response.json()
            if "routes" in data and len(data["routes"]) > 0:
                coords = data["routes"][0]["geometry"]["coordinates"]
                
                # Convert from [lon, lat] GeoJSON to our {lat, lon} format
                route = [{"lat": c[1], "lon": c[0]} for c in coords]
                return route
    except Exception as e:
        print(f"OSRM Route Error: {e}")

    # Fallback to straight line if OSRM fails
    return [
        {"lat": start_lat, "lon": start_lon},
        {"lat": safe_lat, "lon": safe_lon}
    ]

def get_simulated_map_data(center_lat: float, center_lon: float, demo: bool = False) -> Dict[str, Any]:
    """Generates localized water level heatmap and gradient arrows driven by REAL weather data."""
    GRID_SIZE = 10
    
    # Fetch weather data for the center location
    weather = predict_weather(center_lat, center_lon, demo=demo)
    rain_mm = weather["predicted_rainfall_mm"]

    # Use deterministic seed based on location so map terrain stays consistent
    np.random.seed(int(center_lat * 1000) + int(center_lon * 1000)) 
    
    base_elevation = np.random.uniform(10, 50, (GRID_SIZE, GRID_SIZE))
    
    # REAL-TIME WATER LEVEL: Direct mathematical function of live rainfall
    water_level = np.random.uniform(0, 1, (GRID_SIZE, GRID_SIZE)) * (rain_mm * 0.1)
    total_depth = base_elevation + water_level
    gy, gx = np.gradient(total_depth)

    # Grid step size
    step = 0.005
    lat_start = center_lat - (GRID_SIZE/2 * step)
    lon_start = center_lon - (GRID_SIZE/2 * step)

    nodes = []
    for i in range(GRID_SIZE):
        for j in range(GRID_SIZE):
            node = {
                "id": f"{i}_{j}",
                "lat": float(lat_start + i * step),
                "lon": float(lon_start + j * step),
                "elevation": float(base_elevation[i, j]),
                "water_level": float(water_level[i, j]),
                "flow_dy": float(-gy[i, j]),
                "flow_dx": float(-gx[i, j]),
                "safe_dy": float(gy[i, j]),
                "safe_dx": float(gx[i, j]),
                "risk_score": min(1.0, float(water_level[i, j] / 5.0))
            }
            nodes.append(node)
    
    return {"nodes": nodes}
