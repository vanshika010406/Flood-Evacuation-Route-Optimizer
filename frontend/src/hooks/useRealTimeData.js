import { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE = 'http://localhost:8000';

export function useRealTimeData(lat, lon, isDemo = false) {
  const [mapData, setMapData] = useState(null);
  const [weatherIntel, setWeatherIntel] = useState(null);
  const [dynamicRoute, setDynamicRoute] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const payload = { lat, lon, demo: isDemo };
      const results = await Promise.allSettled([
        axios.post(`${API_BASE}/map/data`, payload),
        axios.post(`${API_BASE}/map/weather`, payload),
        axios.post(`${API_BASE}/map/route`, payload)
      ]);
      
      if (results[0].status === 'fulfilled') setMapData(results[0].value.data);
      if (results[1].status === 'fulfilled') setWeatherIntel(results[1].value.data);
      if (results[2].status === 'fulfilled') setDynamicRoute(results[2].value.data.safe_route);
      
      setLoading(false);
    } catch (error) {
      console.error("Error fetching real-time data:", error);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // Auto-refresh every 15 seconds
    const interval = setInterval(fetchData, 15000);
    return () => clearInterval(interval);
  }, [lat, lon, isDemo]);

  return { mapData, weatherIntel, dynamicRoute, loading };
}
