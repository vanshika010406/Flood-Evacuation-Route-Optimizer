import React, { useState, useEffect, useContext } from 'react';
import { useRealTimeData } from './hooks/useRealTimeData';
import { AuthContext } from './context/AuthContext';
import SOSButton from './components/SOSButton';
import Chatbot from './components/Chatbot';
import Map from './components/Map';
import LoginModal from './components/LoginModal';
import SettingsModal from './components/SettingsModal';
import { Shield, CloudRain, Droplets, AlertTriangle, MapPin, User, LogOut, Settings } from 'lucide-react';
import { motion } from 'framer-motion';

function App() {
  const { user, token, logout } = useContext(AuthContext);
  const [userLoc, setUserLoc] = useState({ lat: 19.0760, lon: 72.8777 }); 
  const [activeLoc, setActiveLoc] = useState({ lat: 19.0760, lon: 72.8777 }); 
  const [safeRoute, setSafeRoute] = useState(null);
  const [isDemo, setIsDemo] = useState(false);
  
  const [showLogin, setShowLogin] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  // Geolocation Effect with High Accuracy
  const refreshLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const coords = { lat: position.coords.latitude, lon: position.coords.longitude };
          setUserLoc(coords);
          setActiveLoc(coords);
          console.log("Location updated:", coords);
        },
        (error) => console.warn("Location error:", error),
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
      );
    }
  };

  useEffect(() => {
    refreshLocation();
    
    // Request Notification Permission for Free Alerts
    if ("Notification" in window) {
      Notification.requestPermission();
    }

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        setUserLoc({ lat: position.coords.latitude, lon: position.coords.longitude });
      },
      null,
      { enableHighAccuracy: true }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  const { mapData, weatherIntel, dynamicRoute, loading } = useRealTimeData(activeLoc.lat, activeLoc.lon, isDemo);
  const riskScore = weatherIntel?.flood_probability_score || 0;

  // Use Mumbai coordinates if in demo mode for the map
  const displayLat = isDemo ? 19.0760 : userLoc.lat;
  const displayLon = isDemo ? 72.8777 : userLoc.lon;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-blue-500/30">
      <nav className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-md px-6 py-4 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-lg">
            <Shield className="text-white" size={24} />
          </div>
          <div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent">
              Flood Evacuation Optimizer
            </h1>
            <p className="text-xs text-slate-400 flex items-center gap-1 mt-1">
              <MapPin size={12} /> {isDemo ? "📍 SIMULATION: MUMBAI" : `Live: ${userLoc.lat.toFixed(4)}, ${userLoc.lon.toFixed(4)}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {Notification.permission === 'denied' && (
            <span className="text-[10px] bg-red-500/20 text-red-400 px-2 py-1 rounded-full animate-pulse border border-red-500/30">
              🔔 Notifications Blocked
            </span>
          )}
          {user ? (
            <div className="flex items-center gap-3 mr-4 bg-slate-800/50 py-1 px-3 rounded-full border border-slate-700">
              <span className="text-sm font-semibold text-blue-300 flex items-center gap-1">
                <User size={14} /> {user}
              </span>
              <div className="w-px h-4 bg-slate-600"></div>
              <button onClick={() => setShowSettings(true)} className="text-slate-400 hover:text-white transition-colors" title="Emergency Contacts">
                <Settings size={16} />
              </button>
              <button onClick={logout} className="text-slate-400 hover:text-red-400 transition-colors" title="Logout">
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <button 
              onClick={() => setShowLogin(true)}
              className="mr-4 px-4 py-2 rounded-full border border-blue-500/50 text-blue-400 hover:bg-blue-500/10 text-sm font-bold transition-all"
            >
              Sign In
            </button>
          )}

          <SOSButton 
            lat={displayLat} 
            lon={displayLon} 
            riskScore={riskScore}
            setSafeRoute={setSafeRoute}
            token={token}
          />
        </div>
      </nav>

      <main className="flex-1 flex flex-col lg:flex-row p-6 gap-6 max-w-[1600px] mx-auto w-full">
        <div className="flex-1 flex flex-col bg-slate-900 rounded-3xl border border-slate-800 p-2 shadow-xl relative overflow-hidden">
          
          <Map 
            mapData={mapData} 
            safeRoute={dynamicRoute || safeRoute} 
            lat={displayLat} 
            lon={displayLon} 
            onMapClick={setActiveLoc}
          />
        </div>

        <div className="w-full lg:w-[400px] flex flex-col gap-6">
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-slate-900 rounded-3xl border border-slate-800 p-6 shadow-xl relative overflow-hidden flex-1"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 blur-3xl rounded-full"></div>
            
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <CloudRain className="text-blue-400" /> Weather Intelligence
            </h2>
            
            {loading || !weatherIntel ? (
              <div className="animate-pulse space-y-3">
                <div className="h-4 bg-slate-800 rounded w-3/4"></div>
                <div className="h-4 bg-slate-800 rounded w-1/2"></div>
                <div className="h-4 bg-slate-800 rounded w-5/6"></div>
              </div>
            ) : (
              <div className="space-y-4 relative z-10">
                <div className="flex justify-between items-center p-3 bg-slate-800/50 rounded-xl border border-slate-700/50">
                  <span className="text-slate-400">Current Weather</span>
                  <span className="font-semibold text-white">{weatherIntel.current_weather}</span>
                </div>
                
                <div className="flex justify-between items-center p-3 bg-slate-800/50 rounded-xl border border-slate-700/50">
                  <span className="text-slate-400">Temperature</span>
                  <span className="font-semibold text-orange-300">{weatherIntel.temperature_c} °C</span>
                </div>

                <div className="flex justify-between items-center p-3 bg-slate-800/50 rounded-xl border border-slate-700/50" title="Height Above Mean Sea Level (AMSL)">
                  <span className="text-slate-400">Ground Elevation</span>
                  <span className="font-semibold text-teal-300">{weatherIntel.elevation_m} m AMSL</span>
                </div>
                
                <div className="flex justify-between items-center p-3 bg-slate-800/50 rounded-xl border border-slate-700/50">
                  <span className="text-slate-400">Rainfall (1h)</span>
                  <span className="font-semibold text-blue-300 flex items-center gap-1">
                    <Droplets size={16} /> {weatherIntel.predicted_rainfall_mm} mm
                  </span>
                </div>
                
                <div className="p-4 bg-slate-800/80 rounded-xl border border-slate-700 mt-4 text-center">
                  <span className="text-xs text-slate-400 uppercase tracking-widest block mb-1">Master Risk Index</span>
                  <div className={`text-4xl font-black mb-1 ${
                    weatherIntel.master_risk_score > 75 ? 'text-red-500' : (weatherIntel.master_risk_score > 40 ? 'text-yellow-500' : 'text-green-500')
                  }`}>
                    {weatherIntel.master_risk_score}
                    <span className="text-lg font-normal text-slate-500 ml-1">/100</span>
                  </div>
                  <div className={`text-xs font-bold px-3 py-1 rounded-full inline-block ${
                    weatherIntel.master_risk_score > 75 ? 'bg-red-500/20 text-red-400' : (weatherIntel.master_risk_score > 40 ? 'bg-yellow-500/20 text-yellow-400' : 'bg-green-500/20 text-green-400')
                  }`}>
                    {weatherIntel.warning_level} STATUS
                  </div>
                  
                  <div className="w-full bg-slate-950 rounded-full h-1.5 mt-4 overflow-hidden">
                    <div 
                      className={`h-full transition-all duration-1000 ${
                        weatherIntel.master_risk_score > 75 ? 'bg-red-500' : (weatherIntel.master_risk_score > 40 ? 'bg-yellow-500' : 'bg-green-500')
                      }`} 
                      style={{ width: `${weatherIntel.master_risk_score}%` }}
                    ></div>
                  </div>
                </div>

                {weatherIntel.warning_level === 'SEVERE' && (
                  <div className="mt-4 p-3 bg-red-950/40 border border-red-900/50 rounded-xl text-red-200 text-sm flex items-start gap-2">
                    <AlertTriangle className="shrink-0 mt-0.5 text-red-500" size={16} />
                    <p>Critical water levels detected. Automated SOS is primed. Follow evacuation routes immediately.</p>
                  </div>
                )}

                {/* Simulation Control */}
                <div className="mt-6 p-4 bg-blue-900/20 rounded-2xl border border-blue-500/30">
                  <h3 className="text-sm font-bold text-blue-400 mb-2 flex items-center gap-2">
                    <Shield size={16} /> Presentation Mode
                  </h3>
                  <button
                    onClick={() => setIsDemo(!isDemo)}
                    className={`w-full py-2 rounded-xl font-bold text-xs transition-all ${
                      isDemo 
                      ? 'bg-red-600 text-white shadow-lg shadow-red-900/20' 
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {isDemo ? "⏹ STOP SIMULATION" : "🚀 SIMULATE MUMBAI EMERGENCY"}
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      </main>

      <Chatbot lat={activeLoc.lat} lon={activeLoc.lon} />

      <LoginModal isOpen={showLogin} onClose={() => setShowLogin(false)} />
      <SettingsModal isOpen={showSettings} onClose={() => setShowSettings(false)} />

    </div>
  );
}

export default App;
