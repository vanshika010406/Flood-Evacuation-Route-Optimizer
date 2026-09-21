import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import axios from 'axios';
import { X, Phone, Plus, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function SettingsModal({ isOpen, onClose }) {
  const { token } = useContext(AuthContext);
  const [contacts, setContacts] = useState([]);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && token) {
      fetchContacts();
    }
  }, [isOpen, token]);

  const fetchContacts = async () => {
    try {
      const res = await axios.get('http://localhost:8000/auth/contacts', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setContacts(res.data);
    } catch (error) {
      console.error("Failed to fetch contacts", error);
    }
  };

  const addContact = async (e) => {
    e.preventDefault();
    if (!newName || !newPhone) return;
    setLoading(true);
    try {
      await axios.post('http://localhost:8000/auth/contacts', { name: newName, phone_number: newPhone }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNewName('');
      setNewPhone('');
      fetchContacts();
    } catch (error) {
      alert(error.response?.data?.detail || "Failed to add contact");
    } finally {
      setLoading(false);
    }
  };

  const deleteContact = async (id) => {
    try {
      await axios.delete(`http://localhost:8000/auth/contacts/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchContacts();
    } catch (error) {
      console.error("Failed to delete contact", error);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div 
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4"
      >
        <motion.div 
          initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }}
          className="bg-slate-900 border border-slate-700 w-full max-w-lg rounded-3xl p-6 relative shadow-2xl"
        >
          <button onClick={onClose} className="absolute top-4 right-4 text-slate-400 hover:text-white">
            <X size={24} />
          </button>
          
          <h2 className="text-2xl font-bold text-white mb-2">Emergency Contacts</h2>
          <p className="text-sm text-slate-400 mb-6">These numbers will receive an automated SMS when you trigger the SOS.</p>
          
          <div className="space-y-3 mb-6 max-h-48 overflow-y-auto pr-2">
            {contacts.length === 0 ? (
              <p className="text-slate-500 text-center py-4 italic">No emergency contacts saved yet.</p>
            ) : (
              contacts.map(c => (
                <div key={c.id} className="flex justify-between items-center bg-slate-800 p-3 rounded-xl border border-slate-700">
                  <div>
                    <p className="font-semibold text-white">{c.name}</p>
                    <p className="text-sm text-slate-400 font-mono">{c.phone_number}</p>
                  </div>
                  <button onClick={() => deleteContact(c.id)} className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors">
                    <Trash2 size={18} />
                  </button>
                </div>
              ))
            )}
          </div>

          <form onSubmit={addContact} className="flex gap-2">
            <input 
              type="text" placeholder="Name (e.g. Mom)" value={newName} onChange={(e) => setNewName(e.target.value)}
              className="w-1/3 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500"
              required
            />
            <div className="relative flex-1">
              <Phone className="absolute left-2 top-2.5 text-slate-500" size={16} />
              <input 
                type="text" placeholder="10-digit Phone" value={newPhone} onChange={(e) => setNewPhone(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-8 pr-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500"
                required pattern="[0-9]{10}" title="Must be exactly 10 digits"
              />
            </div>
            <button type="submit" disabled={loading} className="bg-blue-600 hover:bg-blue-500 text-white p-2 rounded-xl transition-colors">
              <Plus size={20} />
            </button>
          </form>
          
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
