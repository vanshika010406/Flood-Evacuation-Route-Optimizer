import React, { useState } from 'react';
import axios from 'axios';
import { AlertTriangle } from 'lucide-react';
import { motion } from 'framer-motion';

export default function SOSButton({ lat, lon, riskScore, setSafeRoute, token }) {
  const [status, setStatus] = useState('idle'); // idle, sending, sent
  const [error, setError] = useState('');
  const [smsStatus, setSmsStatus] = useState('');
  const [telegramStatus, setTelegramStatus] = useState('');

  const triggerSOS = async () => {
    setStatus('sending');
    try {
      const voiceMsg = riskScore > 0.4 
        ? "Flood risk detected. Please move to a safe zone immediately." 
        : "SOS triggered. You are currently in a safe zone.";
      const utterance = new SpeechSynthesisUtterance(voiceMsg);
      window.speechSynthesis.speak(utterance);

      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      const res = await axios.post('http://localhost:8000/sos', 
        { lat, lon, risk_score: riskScore },
        { headers }
      );
      
      setStatus('sent');
      setSmsStatus(res.data.sms_status);
      setTelegramStatus(res.data.telegram_status);

      // Trigger FREE Browser Notification
      if (Notification.permission === "granted") {
        new Notification("🚨 FLOOD EMERGENCY", {
          body: res.data.message,
          icon: "/favicon.ico"
        });
      } else {
        // Absolute fallback if notifications are blocked
        alert("🚨 SOS TRIGGERED: " + res.data.message);
      }
      
      if (res.data.safe_route) {
        setSafeRoute(res.data.safe_route);
      }
      setTimeout(() => setStatus('idle'), 6000);
    } catch (err) {
      setError('Failed to trigger SOS');
      setStatus('idle');
    }
  };

  // Auto trigger SOS if risk score is extremely high
  React.useEffect(() => {
    if (riskScore > 0.8 && status === 'idle') {
      triggerSOS();
    }
  }, [riskScore]);

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex items-center gap-4">
        {status === 'sent' && (
          <div className="text-right">
             <span className="text-green-400 font-semibold animate-pulse text-sm block">SOS Triggered!</span>
             <div className="text-[10px] text-slate-400 mt-1">
               <div>📱 SMS: {smsStatus}</div>
               <div>🤖 Telegram: {telegramStatus}</div>
             </div>
          </div>
        )}
        {error && <span className="text-red-400 text-sm">{error}</span>}
        
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={triggerSOS}
          disabled={status === 'sending'}
          className={`flex items-center gap-2 px-6 py-3 rounded-full font-bold shadow-lg transition-all
            ${status === 'sending' ? 'bg-red-800 text-red-200' : 'bg-red-600 hover:bg-red-500 text-white animate-pulse'}`}
        >
          <AlertTriangle size={24} />
          {status === 'sending' ? 'Triggering...' : 'EMERGENCY SOS'}
        </motion.button>
      </div>
    </div>
  );
}
