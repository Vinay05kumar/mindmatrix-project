import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { motion } from 'motion/react';
import { Checklist } from '../types';
import { CheckCircle2, Circle, Save, Trophy, ShieldCheck, Droplets, Utensils, Bed } from 'lucide-react';
import { handleFirestoreError, OperationType } from '../lib/firestore-error';

const CATEGORIES = {
  HYGIENE: { icon: ShieldCheck, color: 'text-blue-500', bg: 'bg-blue-50' },
  WATER: { icon: Droplets, color: 'text-cyan-500', bg: 'bg-cyan-50' },
  ROOM: { icon: Bed, color: 'text-amber-500', bg: 'bg-amber-50' },
  FOOD: { icon: Utensils, color: 'text-emerald-500', bg: 'bg-emerald-50' },
};

const SEED_ITEMS = [
  { id: 'h1', category: 'HYGIENE', title: 'Clean, functional toilet', helper: 'Must be accessible to guests at all times' },
  { id: 'h2', category: 'HYGIENE', title: 'Handwash soap or sanitizer', helper: 'Place near toilet and dining area' },
  { id: 'h3', category: 'HYGIENE', title: 'Fresh bedsheets (within 3 days)', helper: 'Change between every guest' },
  { id: 'h4', category: 'HYGIENE', title: 'No visible pest issues', helper: 'Check for cockroaches, rodents' },
  { id: 'w1', category: 'WATER', title: 'Drinking water is filtered', helper: 'Use RO or boiled + stored water' },
  { id: 'w2', category: 'WATER', title: 'Water available 24 hours', helper: 'Either tank or borewell with motor' },
  { id: 'r1', category: 'ROOM', title: 'Proper ventilation', helper: 'Guests must not feel stuffy - window or fan' },
  { id: 'r2', category: 'ROOM', title: 'Lights and switches working', helper: 'Test all bulbs before check-in' },
  { id: 'r3', category: 'ROOM', title: 'Mosquito repellent available', helper: 'Coil, mat, or net all count' },
  { id: 'r4', category: 'ROOM', title: 'Storage space for belongings', helper: 'Cupboard, shelf, or hooks' },
  { id: 'f1', category: 'FOOD', title: 'Meals cooked fresh', helper: 'No packaged or stale food' },
  { id: 'f2', category: 'FOOD', title: 'Accommodate dietary needs', helper: 'Vegetarian option must be available' },
];

export default function HostChecklist() {
  const { user, profile } = useAuth();
  const [checkedState, setCheckedState] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function loadProgress() {
      if (!user) return;
      try {
        const docSnap = await getDoc(doc(db, 'checklists', user.uid));
        if (docSnap.exists()) {
          setCheckedState(docSnap.data().itemStates || {});
        }
      } catch (e) {
        handleFirestoreError(e, OperationType.GET, `checklists/${user.uid}`);
      } finally {
        setLoading(false);
      }
    }
    loadProgress();
  }, [user]);

  const toggleItem = (id: string) => {
    setCheckedState(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    const score = Object.values(checkedState).filter(v => v).length;
    try {
      await setDoc(doc(db, 'checklists', user.uid), {
        hostUserId: user.uid,
        itemStates: checkedState,
        score,
        completedAt: serverTimestamp()
      }, { merge: true });
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `checklists/${user.uid}`);
    } finally {
      setSaving(false);
    }
  };

  const score = Object.values(checkedState).filter(v => v).length;
  const progress = Math.round((score / SEED_ITEMS.length) * 100);

  if (!profile?.isHost) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center space-y-6">
        <h2 className="text-2xl font-bold">You are in Visitor Mode</h2>
        <p className="text-[#8E9299]">Please switch to Host Mode in your profile to access the readiness checklist.</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-20">
      <header className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl md:text-5xl font-black text-[#141414] tracking-tight">Host <span className="text-[#2E7D32]">Readiness</span></h1>
            <p className="text-[#8E9299] font-medium mt-1">Ensure your homestay meets the Grama quality standards.</p>
          </div>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center justify-center gap-2 px-8 py-4 bg-[#2E7D32] text-white rounded-3xl font-black text-sm uppercase tracking-widest shadow-xl shadow-[#2E7D32]/30 active:scale-95 transition-all hover:bg-[#1B5E20] disabled:opacity-50"
          >
            {saving ? <div className="w-4 h-4 border-2 border-white/50 border-t-white rounded-full animate-spin" /> : <Save className="w-4 h-4" />}
            Save Progress
          </button>
        </div>

        <div className="frosted-glass rounded-[40px] p-10 border-white/40 shadow-2xl space-y-8 overflow-hidden relative">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-6">
              <div className="w-20 h-20 bg-white/40 border border-white/60 rounded-[28px] flex items-center justify-center text-[#F9A825] shadow-xl">
                <Trophy className="w-10 h-10" />
              </div>
              <div>
                <h3 className="text-4xl font-black text-slate-800 tracking-tight font-sans">{progress}% Ready</h3>
                <p className="text-slate-500 font-bold text-base uppercase tracking-widest">Score: {score} of {SEED_ITEMS.length} standards met</p>
              </div>
            </div>
            {progress === 100 && (
               <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="flex items-center gap-3 bg-[#2E7D32] text-white px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest shadow-2xl shadow-[#2E7D32]/40 animate-bounce">
                  Featured Badge Earned! ✨
               </motion.div>
            )}
          </div>
          <div className="h-6 bg-white/40 rounded-full overflow-hidden p-1.5 border border-white/20 shadow-inner">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              className="h-full bg-gradient-to-r from-[#F9A825] to-[#2E7D32] rounded-full shadow-lg"
            />
          </div>
        </div>
      </header>

      <div className="space-y-4">
        {SEED_ITEMS.map((item, i) => {
          const cat = CATEGORIES[item.category as keyof typeof CATEGORIES];
          const isChecked = !!checkedState[item.id];
          return (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              onClick={() => toggleItem(item.id)}
              className={`group cursor-pointer p-8 rounded-[40px] border-2 transition-all duration-500 flex items-center gap-8 ${
                isChecked 
                  ? 'bg-white/40 border-[#2E7D32] frosted-glass shadow-2xl' 
                  : 'bg-white/20 border-white/20 frosted-glass hover:bg-white/40 hover:border-white shadow-sm'
              }`}
            >
              <div className={`w-16 h-16 rounded-2xl flex items-center justify-center shadow-lg transition-all transform group-hover:scale-105 duration-500 ${
                isChecked ? 'bg-[#2E7D32] text-white' : 'bg-white/60 text-slate-400'
              }`}>
                 {isChecked ? <CheckCircle2 className="w-8 h-8" /> : <cat.icon className="w-8 h-8" />}
              </div>
              <div className="flex-1 space-y-2">
                <div className="flex items-center gap-2">
                  <span className={`text-[9px] font-black uppercase tracking-[0.2em] px-3 py-1 rounded-xl border ${
                    isChecked ? 'bg-[#2E7D32]/10 text-[#2E7D32] border-[#2E7D32]/20' : 'bg-white/40 text-slate-400 border-white/60'
                  }`}>
                    {item.category}
                  </span>
                </div>
                <h4 className={`text-xl font-black font-sans tracking-tight transition-colors ${isChecked ? 'text-slate-800' : 'text-slate-600'}`}>{item.title}</h4>
                <p className="text-sm text-slate-500 font-medium leading-relaxed">{item.helper}</p>
              </div>
              <div className={`transition-all duration-700 transform ${isChecked ? 'text-[#2E7D32] scale-125 rotate-0' : 'text-white/40 scale-100 rotate-12 group-hover:rotate-0'}`}>
                {isChecked ? <CheckCircle2 className="w-8 h-8 fill-[#2E7D32] text-white" /> : <Circle className="w-8 h-8" />}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
