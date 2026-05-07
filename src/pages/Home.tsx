import React, { useEffect, useState } from 'react';
import { collection, query, getDocs, setDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Homestay, Activity } from '../types';
import { Search, Star, MapPin, Coffee, Utensils, Wifi, Wind, ChevronRight, X, Heart, MessageSquare } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { handleFirestoreError, OperationType } from '../lib/firestore-error';
import { useWishlist } from '../lib/useWishlist';
import { Review } from '../types';
import { orderBy } from 'firebase/firestore';

export default function Home() {
  const { profile } = useAuth();
  const { wishlist, toggleWishlist } = useWishlist();
  const [homestays, setHomestays] = useState<Homestay[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedHomestay, setSelectedHomestay] = useState<Homestay | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [showBooking, setShowBooking] = useState(false);

  useEffect(() => {
    async function fetchData() {
      try {
        const hSnap = await getDocs(collection(db, 'homestays'));
        const aSnap = await getDocs(collection(db, 'activities'));
        
        setHomestays(hSnap.docs.map(doc => doc.data() as Homestay));
        setActivities(aSnap.docs.map(doc => doc.data() as Activity));
      } catch (e) {
        handleFirestoreError(e, OperationType.LIST, 'homestays/activities');
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  useEffect(() => {
    async function fetchReviews() {
      if (!selectedHomestay) {
        setReviews([]);
        return;
      }
      setLoadingReviews(true);
      try {
        const q = query(
          collection(db, `homestays/${selectedHomestay.id}/reviews`),
          orderBy('createdAt', 'desc')
        );
        const snap = await getDocs(q);
        setReviews(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Review)));
      } catch (e) {
        console.error("Error fetching reviews", e);
      } finally {
        setLoadingReviews(false);
      }
    }
    fetchReviews();
  }, [selectedHomestay]);

  const filteredHomestays = homestays.filter(h => 
    h.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    h.village.toLowerCase().includes(searchQuery.toLowerCase()) ||
    h.district?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const [bookingDate, setBookingDate] = useState('');
  const [guests, setGuests] = useState(1);
  const [isBooking, setIsBooking] = useState(false);

  const handleBooking = async () => {
    if (!profile || !selectedHomestay || !bookingDate) return;
    setIsBooking(true);
    const { setDoc, doc, serverTimestamp } = await import('firebase/firestore');
    const bookingId = Math.random().toString(36).substring(7);
    
    const booking = {
      id: bookingId,
      userId: profile.uid,
      homestayId: selectedHomestay.id,
      checkInDate: new Date(bookingDate),
      checkOutDate: new Date(new Date(bookingDate).getTime() + 86400000), // +1 day
      guestCount: guests,
      totalAmount: selectedHomestay.pricePerNight * guests,
      status: 'pending',
      createdAt: serverTimestamp(),
      paymentStatus: 'simulated'
    };
    
    try {
      await setDoc(doc(db, 'bookings', bookingId), booking);
      alert('Booking request sent! Check your profile for status.');
      setShowBooking(false);
      setSelectedHomestay(null);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `bookings/${bookingId}`);
    } finally {
      setIsBooking(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-12 pb-20">
      {/* Hero Section */}
      <section className="space-y-6">
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="space-y-2"
        >
          <h1 className="text-4xl md:text-5xl font-sans font-bold text-[#141414] tracking-tight">
            Namaskara, <span className="text-[#2E7D32]">{profile?.name?.split(' ')[0] || 'Friend'}!</span> 🙏
          </h1>
          <p className="text-lg text-[#8E9299] font-medium max-w-2xl">
            Escape the city rush. Discover the soulful hospitality of rural Karnataka through authentic homestays and farm experiences.
          </p>
        </motion.div>

        <div className="relative max-w-2xl">
          <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Search villages, homestays, or districts..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-14 pr-6 py-5 frosted-glass rounded-2xl outline-none transition-all placeholder:text-slate-400 font-medium"
          />
        </div>
      </section>

      {/* Featured Homestays */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-slate-800 font-sans">Featured Homestays</h2>
          <button className="text-[#2E7D32] font-bold text-sm hover:underline">View All</button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredHomestays.map((h, i) => (
            <motion.div
              key={h.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              onClick={() => setSelectedHomestay(h)}
              className="frosted-glass rounded-[32px] overflow-hidden group cursor-pointer transition-all duration-500 hover:shadow-2xl hover:border-white"
            >
              <div className="relative aspect-[4/3] overflow-hidden m-2 rounded-[24px]">
                <img 
                  src={h.imageUrls[0]} 
                  alt={h.name} 
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                />
                  <div className="absolute top-4 left-4">
                    <button 
                      onClick={(e) => { e.stopPropagation(); toggleWishlist(h.id); }}
                      className={`p-2 rounded-full backdrop-blur-md border border-white/40 shadow-sm transition-all ${wishlist.includes(h.id) ? 'bg-red-500 text-white' : 'bg-white/70 text-slate-400 hover:text-red-500'}`}
                    >
                      <Heart className={`w-4 h-4 ${wishlist.includes(h.id) ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                  <div className="absolute top-4 right-4 bg-white/70 backdrop-blur-md px-3 py-1.5 rounded-full flex items-center gap-1 border border-white/40 shadow-sm">
                  <Star className="w-4 h-4 text-[#F9A825] fill-[#F9A825]" />
                  <span className="text-sm font-bold text-slate-800">{h.rating}</span>
                </div>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <h3 className="text-xl font-bold text-slate-800 group-hover:text-[#2E7D32] transition-colors">{h.name}</h3>
                  <p className="text-sm text-slate-500 flex items-center gap-1 mt-1 font-medium">
                    <MapPin className="w-3 h-3 text-[#2E7D32]" />
                    {h.village}, {h.district}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {h.amenities.slice(0, 3).map((a) => (
                    <span key={a} className="text-[10px] uppercase tracking-wider font-bold bg-white/40 text-[#2E7D32] px-2.5 py-1 rounded-lg border border-white/20">
                      {a}
                    </span>
                  ))}
                </div>
                <div className="flex items-center justify-between pt-2">
                  <span className="text-xl font-black text-[#2E7D32]">₹{h.pricePerNight}<span className="text-xs font-medium text-slate-500"> / night</span></span>
                  <div className="w-10 h-10 bg-slate-900 text-white rounded-xl flex items-center justify-center hover:bg-[#2E7D32] transition-colors shadow-lg">
                    <ChevronRight className="w-5 h-5" />
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Popular Experiences */}
      <section className="frosted-glass-deep rounded-[40px] p-8 md:p-12 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-[#2E7D32]/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl opacity-50" />
        <div className="relative z-10 space-y-8">
          <div>
            <h2 className="text-3xl font-bold font-sans tracking-tight text-slate-800">Authentic Experiences</h2>
            <p className="text-slate-500 font-medium max-w-xl">From paddy farming to traditional kitchen secrets, live the rural life first-hand.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {activities.map((a) => (
              <div key={a.id} className="bg-white/40 backdrop-blur-lg border border-white/20 rounded-3xl p-4 flex gap-4 hover:bg-white/60 transition-all cursor-pointer group shadow-sm">
                <div className="w-24 h-24 rounded-2xl overflow-hidden shrink-0 shadow-md">
                  <img src={a.imageUrl} alt={a.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform" />
                </div>
                <div className="flex flex-col justify-center">
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-[#2E7D32] mb-1">{a.category}</span>
                  <h4 className="font-bold text-lg leading-tight text-slate-800">{a.name}</h4>
                  <p className="text-xs text-slate-400 mt-1">{a.durationHours} Hours • {a.difficulty}</p>
                  <p className="text-sm font-bold text-[#2E7D32] mt-2">₹{a.pricePerPerson}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Detail Modal */}
      <AnimatePresence>
        {selectedHomestay && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedHomestay(null)}
              className="absolute inset-0 bg-black/60 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl frosted-glass-deep rounded-[40px] shadow-2xl overflow-hidden flex flex-col md:flex-row max-h-[90vh] border-white/40"
            >
              <div className="w-full md:w-1/2 h-64 md:h-auto shrink-0 relative">
                <img src={selectedHomestay.imageUrls[0]} alt={selectedHomestay.name} className="w-full h-full object-cover" />
                <button 
                  onClick={() => setSelectedHomestay(null)}
                  className="absolute top-4 left-4 p-2 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/40 transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
              <div className="p-8 overflow-y-auto space-y-6">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-[10px] font-black uppercase tracking-widest text-[#F9A825] bg-white/40 border border-white/20 px-2 py-1 rounded-lg">Featured</span>
                    <div className="flex items-center gap-1 text-[#F9A825]">
                      <Star className="w-4 h-4 fill-current" />
                      <span className="text-sm font-bold">{selectedHomestay.rating} ({selectedHomestay.reviewCount})</span>
                    </div>
                  </div>
                  <h2 className="text-3xl font-black text-slate-800 tracking-tight">{selectedHomestay.name}</h2>
                  <p className="text-slate-500 font-medium flex items-center gap-1 mt-1">
                    <MapPin className="w-3 h-3 text-[#2E7D32]" /> {selectedHomestay.village}, {selectedHomestay.district}
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-sm font-bold text-slate-400 uppercase tracking-wider">About this home</p>
                  <p className="text-slate-600 font-medium leading-relaxed">{selectedHomestay.description}</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-white/40 rounded-2xl border border-white/20 shadow-sm">
                    <Coffee className="w-5 h-5 text-[#2E7D32] mb-2" />
                    <p className="text-[10px] uppercase font-black text-slate-400">Highlight</p>
                    <p className="font-bold text-slate-800 text-sm">Coffee Picking</p>
                  </div>
                  <div className="p-4 bg-white/40 rounded-2xl border border-white/20 shadow-sm">
                    <Wifi className="w-5 h-5 text-[#2E7D32] mb-2" />
                    <p className="text-[10px] uppercase font-black text-slate-400">Stay</p>
                    <p className="font-bold text-slate-800 text-sm">Eco-Friendly</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-sm font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                    <MessageSquare className="w-4 h-4" /> Guest Reviews
                  </h4>
                  <div className="space-y-4">
                    {loadingReviews ? (
                      <p className="text-xs text-slate-400 animate-pulse">Loading soulful stories...</p>
                    ) : reviews.length === 0 ? (
                      <p className="text-xs text-slate-400 italic">No reviews yet. Be the first to share your journey!</p>
                    ) : (
                      reviews.map(r => (
                        <div key={r.id} className="p-4 bg-white/40 rounded-2xl border border-white/20 shadow-sm space-y-1">
                          <div className="flex justify-between items-center">
                            <p className="text-xs font-bold text-slate-800 tracking-tight">{r.userName}</p>
                            <div className="flex items-center gap-0.5 text-yellow-500">
                              {[...Array(5)].map((_, i) => (
                                <Star key={i} className={`w-2.5 h-2.5 ${i < r.rating ? 'fill-current' : 'opacity-20'}`} />
                              ))}
                            </div>
                          </div>
                          <p className="text-xs text-slate-600 leading-relaxed italic">"{r.comment}"</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="pt-6 border-t border-white/20 flex items-center justify-between sticky bottom-0 bg-transparent backdrop-blur-md">
                  <div>
                    <p className="text-[10px] uppercase font-black text-slate-400">Unit Price</p>
                    <p className="text-2xl font-black text-[#2E7D32]">₹{selectedHomestay.pricePerNight}<span className="text-xs font-medium text-slate-500">/night</span></p>
                  </div>
                  <button 
                    onClick={() => setShowBooking(true)}
                    className="px-8 py-4 bg-blue-600 text-white rounded-2xl font-black text-sm uppercase tracking-widest shadow-xl shadow-blue-600/30 active:scale-95 transition-all"
                  >
                    Reserve Now
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Booking Modal */}
      <AnimatePresence>
        {showBooking && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowBooking(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md frosted-glass-deep border-white/40 rounded-[40px] shadow-2xl p-10 space-y-8"
            >
              <h2 className="text-3xl font-black text-slate-800 tracking-tight">Reserve <span className="text-[#2E7D32]">Stay</span></h2>
              
              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-black text-slate-400 tracking-widest">Select Date</label>
                  <input 
                    type="date" 
                    value={bookingDate}
                    onChange={(e) => setBookingDate(e.target.value)}
                    className="w-full p-4 bg-white/40 border border-white/30 rounded-2xl font-bold outline-none focus:ring-4 focus:ring-white/10 text-slate-800"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-black text-slate-400 tracking-widest">Guests</label>
                  <div className="flex items-center gap-4 bg-white/40 p-2 rounded-2xl border border-white/30">
                    <button onClick={() => setGuests(Math.max(1, guests - 1))} className="w-10 h-10 rounded-xl bg-white/60 flex items-center justify-center font-bold text-xl shadow-sm">-</button>
                    <span className="flex-1 text-center font-black text-slate-800">{guests}</span>
                    <button onClick={() => setGuests(guests + 1)} className="w-10 h-10 rounded-xl bg-white/60 flex items-center justify-center font-bold text-xl shadow-sm">+</button>
                  </div>
                </div>

                <div className="p-6 bg-slate-900/80 backdrop-blur-lg rounded-3xl text-white space-y-2 border border-white/10">
                  <div className="flex justify-between text-xs opacity-70">
                    <span>{guests} Guest(s) x 1 Night</span>
                    <span>₹{selectedHomestay!.pricePerNight * guests}</span>
                  </div>
                  <div className="flex justify-between items-baseline pt-2 mt-2 border-t border-white/10">
                    <span className="font-bold">Estimated Total</span>
                    <span className="text-2xl font-black">₹{selectedHomestay!.pricePerNight * guests}</span>
                  </div>
                </div>

                <button 
                  onClick={handleBooking}
                  disabled={!bookingDate || isBooking}
                  className="w-full py-5 bg-blue-600 text-white rounded-3xl font-black uppercase tracking-[0.2em] shadow-xl shadow-blue-600/30 hover:bg-blue-500 transition-all disabled:opacity-50"
                >
                  {isBooking ? 'Processing...' : 'Confirm Reservation'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
