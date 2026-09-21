import React, { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, useMap, useMapEvents, Marker, Polyline, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import 'leaflet.heat'; 

// --- Heatmap Layer Component ---
function HeatmapLayer({ points }) {
  const map = useMap();
  const layerRef = useRef(null);

  useEffect(() => {
    if (!points || points.length === 0) return;

    const heatData = points.map(p => [p.lat, p.lon, p.risk_score]);

    if (!layerRef.current) {
      layerRef.current = L.heatLayer(heatData, {
        radius: 30,
        blur: 15,
        maxZoom: 17,
        max: 0.5, // Make it more sensitive to low risk
        minOpacity: 0.4,
        gradient: { 
          0.1: 'blue', 
          0.2: 'cyan', 
          0.4: 'lime', 
          0.6: 'yellow', 
          0.8: 'red' 
        }
      }).addTo(map);
    } else {
      layerRef.current.setLatLngs(heatData);
    }

    return () => {
      if (layerRef.current) {
        map.removeLayer(layerRef.current);
        layerRef.current = null;
      }
    };
  }, [points, map]);

  return null;
}

// --- Arrows and Routes Layer Component ---
function ArrowsLayer({ nodes, safeRoute }) {
  const map = useMap();

  useEffect(() => {
    if (!nodes) return;

    const markers = [];
    
    const createArrowIcon = (dx, dy, color) => {
        const angle = Math.atan2(dy, dx) * (180 / Math.PI);
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" transform="rotate(${90 - angle})"><line x1="12" y1="19" x2="12" y2="5"></line><polyline points="5 12 12 5 19 12"></polyline></svg>`;
        
        return L.divIcon({
            html: svg,
            className: 'flow-arrow-icon',
            iconSize: [24, 24],
            iconAnchor: [12, 12]
        });
    };

    const sampleNodes = nodes.filter((_, i) => i % 5 === 0);
    
    sampleNodes.forEach(node => {
      if (node.water_level > 2) {
         const flowIcon = createArrowIcon(node.flow_dx, node.flow_dy, 'rgba(255, 0, 0, 0.7)');
         const m1 = L.marker([node.lat, node.lon], { icon: flowIcon }).addTo(map);
         markers.push(m1);
      }
    });

    return () => {
      markers.forEach(m => map.removeLayer(m));
    };
  }, [nodes, map]);

  return (
      <>
        {/* Draw the OSMnx precise street route! */}
        {safeRoute && safeRoute.length > 0 && (
            <Polyline 
                positions={safeRoute.map(p => [p.lat, p.lon])} 
                pathOptions={{ color: 'lime', weight: 5, opacity: 0.8 }} 
            />
        )}
      </>
  );
}

// --- Clickable Region Interactor ---
function ClickableRegions({ nodes, onMapClick }) {
  const [selectedPoint, setSelectedPoint] = useState(null);

  useMapEvents({
    click(e) {
      const clickedLat = e.latlng.lat;
      const clickedLon = e.latlng.lng;
      
      // Update global active location for continuous routing!
      if (onMapClick) {
        onMapClick({ lat: clickedLat, lon: clickedLon });
      }
      
      let nearestNode = null;
      let minDistance = Infinity;
      
      if (nodes && nodes.length > 0) {
        nodes.forEach(node => {
          const dist = Math.pow(node.lat - clickedLat, 2) + Math.pow(node.lon - clickedLon, 2);
          if (dist < minDistance) {
            minDistance = dist;
            nearestNode = node;
          }
        });
      }

      if (nearestNode) {
        setSelectedPoint({
          lat: clickedLat,
          lon: clickedLon,
          risk: nearestNode.risk_score,
          water_level: nearestNode.water_level
        });
      }
    }
  });

  return selectedPoint === null ? null : (
    <Popup position={[selectedPoint.lat, selectedPoint.lon]} onClose={() => setSelectedPoint(null)}>
      <div className="p-1 min-w-[150px] text-slate-800">
        <h3 className="font-bold border-b pb-1 mb-1 text-sm">Dynamic Evacuation Zone</h3>
        <p className="text-xs font-mono mb-2">{selectedPoint.lat.toFixed(4)}, {selectedPoint.lon.toFixed(4)}</p>
        <div className="flex justify-between items-center mb-1 text-sm">
           <span>Simulated Water Level:</span>
           <span className="font-semibold">{selectedPoint.water_level.toFixed(2)}m</span>
        </div>
        <div className="text-xs text-blue-600 italic mt-2">
          Computing fastest OSMnx route from this pin...
        </div>
      </div>
    </Popup>
  );
}

// Auto-center map to user location initially
function LocationMarker({ lat, lon }) {
  const map = useMap();
  useEffect(() => {
    // Only fly on initial load or major shift to avoid interrupting panning
    map.setView([lat, lon], map.getZoom());
  }, [lat, lon, map]);

  return <Marker position={[lat, lon]} />;
}

export default function Map({ mapData, safeRoute, lat, lon, onMapClick }) {
  const [showHeatmap, setShowHeatmap] = useState(true);
  const mapRef = useRef(null);
  const position = [lat, lon];

  const handleRecenter = () => {
    if (mapRef.current) {
      mapRef.current.setView([lat, lon], 15, { animate: true });
    }
    onMapClick({ lat, lon });
  };

  return (
    <div className="h-full w-full relative z-0 group">
      <MapContainer 
        center={position} 
        zoom={14} 
        ref={mapRef}
        className="h-full w-full rounded-2xl overflow-hidden shadow-2xl border border-slate-700/50"
      >
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://carto.com/">CartoDB</a>'
        />
        {mapData && mapData.nodes && (
          <>
            {showHeatmap && <HeatmapLayer points={mapData.nodes} />}
            <ArrowsLayer nodes={mapData.nodes} safeRoute={safeRoute} />
            <ClickableRegions nodes={mapData.nodes} onMapClick={onMapClick} />
          </>
        )}
        <LocationMarker lat={lat} lon={lon} />
        {safeRoute && safeRoute.length > 0 && (
          <Marker position={[safeRoute[safeRoute.length-1].lat, safeRoute[safeRoute.length-1].lon]} />
        )}
      </MapContainer>

      {/* Map Controls Overlay */}
      <div className="absolute top-4 right-4 z-[1000] flex flex-col gap-2">
        <button
          onClick={() => setShowHeatmap(!showHeatmap)}
          className={`px-4 py-2 rounded-lg text-sm font-bold shadow-lg transition-all border ${
            showHeatmap 
              ? 'bg-blue-600 text-white border-blue-400' 
              : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
          }`}
        >
          {showHeatmap ? '🔥 Hide Heatmap' : '❄️ Show Heatmap'}
        </button>
        
        <button
          onClick={handleRecenter}
          className="px-4 py-2 rounded-lg text-sm font-bold bg-slate-800 text-white border border-slate-700 shadow-lg hover:bg-slate-700 transition-all"
        >
          📍 Recenter on Me
        </button>
      </div>

      {/* Map Legend */}
      <div className="absolute bottom-6 left-6 z-[1000] bg-slate-900/90 backdrop-blur-md p-4 rounded-xl border border-slate-700 shadow-xl text-xs text-slate-300">
        <h4 className="font-bold text-white mb-2 uppercase tracking-wider">Flood Legend</h4>
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)]"></div>
            <span>Critical Danger (&gt;3m)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
            <span>Warning Level</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-blue-500"></div>
            <span>Water Flow</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-lime-500"></div>
            <span>Evacuation Route</span>
          </div>
        </div>
      </div>
    </div>
  );
}
