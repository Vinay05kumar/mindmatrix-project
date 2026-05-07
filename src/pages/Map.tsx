import React, { useState, useEffect, useRef, useMemo } from 'react';
import { APIProvider, Map, AdvancedMarker, Pin, InfoWindow, useMap, useMapsLibrary, ControlPosition, MapControl } from '@vis.gl/react-google-maps';
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { Send, Bot, User as UserIcon, Loader2, Navigation, MessageCircle, X, Search, SlidersHorizontal, ArrowUpDown, Star, Flag, MapPin, ChevronRight, Share2, Heart, MessageSquare } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, getDocs, query, orderBy, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Homestay, ChatMessage, Review } from '../types';
import { handleFirestoreError, OperationType } from '../lib/firestore-error';
import { useWishlist } from '../lib/useWishlist';

const API_KEY = process.env.GOOGLE_MAPS_PLATFORM_KEY || '';
const GEMINI_KEY = process.env.GEMINI_API_KEY || '';

const ai = new GoogleGenAI({ apiKey: GEMINI_KEY });

function PlaceAutocomplete({ onPlaceSelect }: { onPlaceSelect: (place: google.maps.places.PlaceResult | null) => void }) {
  const [placeAutocomplete, setPlaceAutocomplete] = useState<google.maps.places.Autocomplete | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const places = useMapsLibrary('places');

  useEffect(() => {
    if (!places || !inputRef.current) return;

    const options = {
      componentRestrictions: { country: 'in' },
      fields: ['geometry', 'name', 'formatted_address']
    };

    setPlaceAutocomplete(new places.Autocomplete(inputRef.current, options));
  }, [places]);

  useEffect(() => {
    if (!placeAutocomplete) return;

    placeAutocomplete.addListener('place_changed', () => {
      onPlaceSelect(placeAutocomplete.getPlace());
    });
  }, [onPlaceSelect, placeAutocomplete]);

  return (
    <div className="relative flex-1">
      <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
      <input 
        ref={inputRef}
        type="text" 
        placeholder="Jump to a location (e.g. Coorg, Mysore)..."
        className="w-full pl-12 pr-4 py-3 bg-white/90 backdrop-blur-md rounded-2xl shadow-xl border border-white/20 focus:ring-4 focus:ring-[#2E7D32]/20 outline-none text-sm font-medium"
      />
    </div>
  );
}

// Chatbot component
function MapChat({ onLocate }: { onLocate: (location: { lat: number, lng: number }, label: string) => void }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim()) return;
    
    const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', text: input, timestamp: Date.now() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          { role: 'user', parts: [{ text: `System: You are an AI guide for the Grama-Vasathi rural homestay app in Karnataka. You help users find places, understand local culture, and navigate the map. If a user asks to see a place or find something, try to provide coordinates if possible in your text like [LOC: lat, lng, label]. Prompt: ${input}` }] }
        ],
        config: {
          tools: [{ googleMaps: {} }],
          toolConfig: { includeServerSideToolInvocations: true }
        }
      });

      const text = response.text;
      const botMsg: ChatMessage = { id: (Date.now() + 1).toString(), role: 'model', text, timestamp: Date.now() };
      setMessages(prev => [...prev, botMsg]);

      // Parse for location commands
      const locMatch = text.match(/\[LOC:\s*(-?\d+\.?\d*),\s*(-?\d+\.?\d*),\s*(.*?)\]/);
      if (locMatch) {
        onLocate({ lat: parseFloat(locMatch[1]), lng: parseFloat(locMatch[2]) }, locMatch[3]);
      }
    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, { id: 'err', role: 'model', text: "Namaskara! I'm having a bit of a connection issue. Try again?", timestamp: Date.now() }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex flex-col h-full frosted-glass-deep rounded-[32px] shadow-2xl border-white/30 overflow-hidden">
      <div className="p-6 border-b border-white/20 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#2E7D32] rounded-xl flex items-center justify-center shadow-lg shadow-[#2E7D32]/20">
            <Bot className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-lg">Grama AI</h3>
            <p className="text-[10px] text-slate-500 uppercase tracking-widest font-black">Spatial Intelligence</p>
          </div>
        </div>
      </div>
      
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-4 bg-white/20">
        {messages.length === 0 && (
          <div className="text-center py-8 space-y-4">
            <div className="w-12 h-12 bg-[#2E7D32]/10 rounded-full flex items-center justify-center mx-auto">
              <MessageCircle className="w-6 h-6 text-[#2E7D32]" />
            </div>
            <p className="text-sm text-[#8E9299] font-medium">Ask me about homestays in Coorg, local traditions, or places to visit!</p>
          </div>
        )}
        {messages.map(m => (
          <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] rounded-2xl p-3 text-sm ${
              m.role === 'user' 
                ? 'bg-[#2E7D32] text-white rounded-br-none' 
                : 'bg-white border border-[#2E7D32]/10 text-[#141414] rounded-bl-none shadow-sm'
            }`}>
              {m.text}
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-white border border-[#2E7D32]/10 p-3 rounded-2xl rounded-bl-none shadow-sm">
              <Loader2 className="w-4 h-4 animate-spin text-[#2E7D32]" />
            </div>
          </div>
        )}
      </div>

      <div className="p-6 bg-white/40 border-t border-white/20 backdrop-blur-md">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Ask a question..."
            className="flex-1 frosted-glass border-white/40 rounded-xl px-4 py-3 text-sm focus:ring-4 focus:ring-[#2E7D32]/10 outline-none transition-all placeholder:text-slate-400"
          />
          <button
            onClick={handleSend}
            disabled={isTyping}
            className="w-12 h-12 bg-slate-900 text-white rounded-xl flex items-center justify-center hover:bg-[#2E7D32] transition-colors disabled:opacity-50 shadow-xl"
          >
            {isTyping ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function MapPage() {
  const { wishlist, toggleWishlist } = useWishlist();
  const [homestays, setHomestays] = useState<Homestay[]>([]);
  const [selected, setSelected] = useState<Homestay | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [mapCenter, setMapCenter] = useState({ lat: 12.9716, lng: 77.5946 }); 

  useEffect(() => {
    async function fetchReviews() {
      if (!selected) {
        setReviews([]);
        return;
      }
      setLoadingReviews(true);
      try {
        const q = query(
          collection(db, `homestays/${selected.id}/reviews`),
          orderBy('createdAt', 'desc')
        );
        const snap = await getDocs(q);
        setReviews(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Review)));
      } catch (e) {
        console.error(e);
      } finally {
        setLoadingReviews(false);
      }
    }
    fetchReviews();
  }, [selected]);
  const [zoom, setZoom] = useState(7);
  const [aiMarker, setAiMarker] = useState<{ lat: number, lng: number, label: string } | null>(null);
  
  // Search, Filter, Sort State
  const [searchQuery, setSearchQuery] = useState('');
  const [maxPrice, setMaxPrice] = useState(5000);
  const [sortBy, setBy] = useState<'price_asc' | 'price_desc' | 'rating'>('rating');
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    async function fetchHomestays() {
      try {
        const snap = await getDocs(collection(db, 'homestays'));
        setHomestays(snap.docs.map(doc => doc.data() as Homestay));
      } catch (e) {
        handleFirestoreError(e, OperationType.LIST, 'homestays');
      }
    }
    fetchHomestays();
  }, []);

  const filteredHomestays = React.useMemo(() => {
    let result = homestays.filter(h => {
      const matchesSearch = h.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           h.village.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           h.district.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesPrice = h.pricePerNight <= maxPrice;
      return matchesSearch && matchesPrice;
    });

    result.sort((a, b) => {
      if (sortBy === 'price_asc') return a.pricePerNight - b.pricePerNight;
      if (sortBy === 'price_desc') return b.pricePerNight - a.pricePerNight;
      if (sortBy === 'rating') return b.rating - a.rating;
      return 0;
    });

    return result;
  }, [homestays, searchQuery, maxPrice, sortBy]);

  const handleReport = async (homestayId: string) => {
    if (!window.confirm("Are you sure you want to report this homestay? Our team will review it within 24 hours.")) return;
    try {
      const { addDoc, serverTimestamp } = await import('firebase/firestore');
      await addDoc(collection(db, 'reports'), {
        homestayId,
        reportedAt: serverTimestamp(),
        status: 'pending',
        reason: 'User reported from map'
      });
      alert("Report submitted. Thank you for keeping Grama-Vasathi safe!");
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, 'reports');
    }
  };

  const hasValidKey = Boolean(API_KEY) && API_KEY !== 'YOUR_API_KEY';

  if (!hasValidKey) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-8rem)] text-center p-8 bg-white rounded-3xl border-2 border-dashed border-[#2E7D32]/20">
        <div className="max-w-md space-y-4">
          <Navigation className="w-12 h-12 text-[#2E7D32] mx-auto animate-bounce" />
          <h2 className="text-2xl font-bold text-[#141414]">Maps Setup Required</h2>
          <p className="text-[#8E9299]">To see the interactive map, follow these steps:</p>
          <div className="text-left bg-[#FAFAF5] p-6 rounded-2xl text-sm space-y-4 border border-[#2E7D32]/10">
            <div>
              <p className="font-bold text-[#2E7D32] mb-1">1. Set Secret Key</p>
              <p className="text-slate-500 text-xs">Add <code className="bg-[#2E7D32]/10 px-1 rounded text-[#2E7D32]">GOOGLE_MAPS_PLATFORM_KEY</code> in Settings {'->'} Secrets.</p>
            </div>
            <div>
              <p className="font-bold text-[#2E7D32] mb-1">2. Enable APIs in Google Console</p>
              <p className="text-slate-500 text-xs">Visit your Google Cloud Console and ensure these are ENABLED:</p>
              <ul className="list-disc list-inside text-[10px] mt-1 text-slate-400 font-bold uppercase tracking-tight">
                <li>Maps JavaScript API</li>
                <li>Places API</li>
                <li>Geocoding API</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row h-[calc(100vh-8rem)] gap-6 relative">
      <APIProvider apiKey={API_KEY} version="weekly">
        {/* Map Container */}
        <div className="flex-1 rounded-[40px] overflow-hidden shadow-2xl border-8 border-white relative min-h-[400px]">
          {/* Search & Filter Overlay */}
          <div className="absolute top-6 left-6 right-6 z-10 flex flex-col gap-2 pointer-events-none">
            <div className="flex flex-col md:flex-row gap-2 pointer-events-auto">
              <PlaceAutocomplete onPlaceSelect={(place) => {
                if (place?.geometry?.location) {
                  setMapCenter({
                    lat: place.geometry.location.lat(),
                    lng: place.geometry.location.lng()
                  });
                  setZoom(13);
                }
              }} />
              
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input 
                  type="text" 
                  placeholder="Filter homestays by name..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-white/90 backdrop-blur-md rounded-2xl shadow-xl border border-white/20 focus:ring-4 focus:ring-[#2E7D32]/20 outline-none text-sm font-medium"
                />
              </div>
              <div className="flex gap-2">
                <button 
                  onClick={() => setShowFilters(!showFilters)}
                  className={`px-4 py-3 rounded-2xl flex items-center gap-2 font-bold text-sm transition-all shadow-xl ${showFilters ? 'bg-[#2E7D32] text-white' : 'bg-white/90 backdrop-blur-md text-slate-700 hover:bg-white'}`}
                >
                  <SlidersHorizontal className="w-4 h-4" /> Filters
                </button>
                <select 
                  value={sortBy}
                  onChange={(e) => setBy(e.target.value as any)}
                  className="px-4 py-3 bg-white/90 backdrop-blur-md text-slate-700 rounded-2xl shadow-xl border border-white/20 focus:ring-4 focus:ring-[#2E7D32]/20 outline-none text-sm font-bold appearance-none cursor-pointer"
                >
                  <option value="rating">Top Rated</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                </select>
              </div>
            </div>
            
            {/* Filter Drawer */}
            <AnimatePresence>
              {showFilters && (
                <motion.div 
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="p-4 bg-white/90 backdrop-blur-md rounded-2xl shadow-2xl border border-white/20 max-w-sm pointer-events-auto"
                >
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Max Price: ₹{maxPrice}</label>
                      </div>
                      <input 
                        type="range" 
                        min="500" 
                        max="10000" 
                        step="500"
                        value={maxPrice}
                        onChange={(e) => setMaxPrice(parseInt(e.target.value))}
                        className="w-full accent-[#2E7D32]"
                      />
                    </div>
                    <div className="flex gap-2">
                      {[1000, 2000, 5000].map(p => (
                        <button 
                          key={p}
                          onClick={() => setMaxPrice(p)}
                          className={`px-3 py-1 text-[10px] font-bold rounded-full border ${maxPrice === p ? 'bg-[#2E7D32] border-[#2E7D32] text-white' : 'border-slate-200 text-slate-500'}`}
                        >
                          Under ₹{p}
                        </button>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <Map
            defaultCenter={mapCenter}
            center={mapCenter}
            defaultZoom={zoom}
            zoom={zoom}
            onCenterChanged={(e) => setMapCenter(e.detail.center)}
            onZoomChanged={(e) => setZoom(e.detail.zoom)}
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            style={{ width: '100%', height: '100%' }}
            disableDefaultUI
          >
            {filteredHomestays.map(h => (
              <AdvancedMarker
                key={h.id}
                position={h.location}
                onClick={() => {
                  setSelected(h);
                  setMapCenter(h.location);
                  setZoom(14);
                }}
              >
                <div className="group relative">
                  <Pin background={selected?.id === h.id ? "#F9A825" : "#2E7D32"} borderColor="#fff" glyphColor="#fff" />
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 bg-white/90 backdrop-blur-sm px-3 py-1.5 rounded-xl shadow-xl opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap text-xs font-bold border border-white/40">
                    {h.name} • ₹{h.pricePerNight}
                  </div>
                </div>
              </AdvancedMarker>
            ))}

            {aiMarker && (
              <AdvancedMarker position={aiMarker}>
                <Pin background="#1565C0" glyphColor="#fff" />
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 bg-[#1565C0] text-white px-2 py-1 rounded shadow-lg whitespace-nowrap text-xs font-bold border border-white/20 animate-pulse">
                  📍 {aiMarker.label}
                </div>
              </AdvancedMarker>
            )}
          </Map>

          {/* Selected Homestay Detail Overlay */}
          <AnimatePresence>
            {selected && (
              <motion.div 
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                className="absolute top-0 right-0 h-full w-full md:w-80 bg-white/90 backdrop-blur-xl shadow-[-10px_0_30px_rgba(0,0,0,0.1)] border-l border-white/40 p-6 z-20 flex flex-col"
              >
                <button 
                  onClick={() => setSelected(null)}
                  className="absolute top-4 left-4 w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-lg hover:bg-slate-50 transition-colors z-10"
                >
                  <X className="w-5 h-5 text-slate-600" />
                </button>
                
                <div className="flex-1 overflow-y-auto space-y-6 pt-10">
                  <div className="relative h-48 -mx-6 -mt-10 overflow-hidden">
                    <img src={selected.imageUrls?.[0]} alt={selected.name} className="w-full h-full object-cover" />
                    <div className="absolute top-4 right-4 flex gap-2">
                      <button 
                        onClick={() => toggleWishlist(selected.id)}
                        className={`p-2 rounded-lg backdrop-blur-md shadow-sm transition-all ${wishlist.includes(selected.id) ? 'bg-red-500 text-white' : 'bg-white/20 text-white hover:bg-white/40'}`}
                      >
                        <Heart className={`w-4 h-4 ${wishlist.includes(selected.id) ? 'fill-current' : ''}`} />
                      </button>
                      <button className="p-2 bg-white/20 backdrop-blur-md rounded-lg text-white hover:bg-white/40 transition-colors">
                        <Share2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">

                    <div className="flex items-center gap-2">
                      <span className="bg-[#2E7D32]/10 text-[#2E7D32] px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-widest">{selected.district}</span>
                      <div className="flex items-center gap-1 text-yellow-500 text-xs font-bold">
                        <Star className="w-3 h-3 fill-yellow-500" /> {selected.rating} ({selected.reviewCount})
                      </div>
                    </div>
                    <h3 className="text-2xl font-black text-slate-800 tracking-tight leading-tight">{selected.name}</h3>
                    <p className="text-slate-500 flex items-center gap-1 text-sm font-medium">
                      <MapPin className="w-3 h-3" /> {selected.village}
                    </p>
                  </div>

                  <div className="p-4 bg-[#FAFAF5] rounded-2xl space-y-2 border border-[#2E7D32]/5">
                    <p className="text-xs text-slate-600 leading-relaxed font-medium">
                      {selected.description}
                    </p>
                  </div>

                  <div className="space-y-4">
                    <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Amenities</h4>
                    <div className="flex flex-wrap gap-2">
                      {selected.amenities?.map(a => (
                        <span key={a} className="px-3 py-1 bg-white border border-slate-100 rounded-lg text-[10px] font-bold text-slate-600">{a}</span>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
                      <MessageSquare className="w-3 h-3" /> Reviews
                    </h4>
                    <div className="space-y-3 pb-4">
                      {loadingReviews ? (
                        <p className="text-[10px] text-slate-400 animate-pulse">Fetching stories...</p>
                      ) : reviews.length === 0 ? (
                        <p className="text-[10px] text-slate-400 italic">No reviews yet.</p>
                      ) : (
                        reviews.map(r => (
                          <div key={r.id} className="p-3 bg-[#FAFAF5] rounded-xl border border-[#2E7D32]/5 space-y-1">
                            <div className="flex justify-between items-center">
                              <span className="text-[10px] font-bold text-slate-700">{r.userName}</span>
                              <div className="flex gap-0.5 text-yellow-500">
                                {[...Array(5)].map((_, i) => (
                                  <Star key={i} className={`w-2 h-2 ${i < r.rating ? 'fill-current' : 'opacity-20'}`} />
                                ))}
                              </div>
                            </div>
                            <p className="text-[10px] text-slate-600 italic">"{r.comment}"</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                <div className="pt-6 border-t border-slate-100 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex flex-col">
                      <span className="text-[10px] font-black uppercase text-slate-400">Price per night</span>
                      <span className="text-xl font-black text-[#2E7D32]">₹{selected.pricePerNight}</span>
                    </div>
                    <button className="px-8 py-3 bg-slate-900 text-white rounded-xl font-black text-xs uppercase tracking-widest hover:bg-[#2E7D32] transition-colors shadow-lg active:scale-95">
                      Book Now
                    </button>
                  </div>
                  <button 
                    onClick={() => handleReport(selected.id)}
                    className="w-full py-2 flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-widest text-red-400 hover:text-red-500 transition-colors"
                  >
                    <Flag className="w-3 h-3" /> Report Homestay
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </APIProvider>


      {/* Chat Sidebar */}
      <div className="w-full lg:w-96 shrink-0 h-full">
        <MapChat 
          onLocate={(loc, label) => {
            setMapCenter(loc);
            setZoom(15);
            setAiMarker({ ...loc, label });
          }} 
        />
      </div>
    </div>
  );
}
