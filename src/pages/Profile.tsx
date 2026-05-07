import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { doc, updateDoc, collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Booking, Homestay } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { User, ShieldCheck, Mail, Phone, Calendar, MapPin, CheckCircle2, Clock, XCircle, LogOut, ChevronRight, Heart, Star, MessageSquare } from 'lucide-react';
import { handleFirestoreError, OperationType } from '../lib/firestore-error';
import { useWishlist } from '../lib/useWishlist';
import { Review } from '../types';

export default function Profile() {
  const { profile, user, signOut } = useAuth();
  const { wishlist, toggleWishlist } = useWishlist();
  const [bookings, setBookings] = useState<(Booking & { homestay?: Homestay })[]>([]);
  const [wishlistHomestays, setWishlistHomestays] = useState<Homestay[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [reviewingBooking, setReviewingBooking] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  useEffect(() => {
    async function fetchWishlist() {
      if (!user || wishlist.length === 0) {
        setWishlistHomestays([]);
        return;
      }
      try {
        const hSnap = await getDocs(query(collection(db, 'homestays'), where('id', 'in', wishlist.slice(0, 10))));
        setWishlistHomestays(hSnap.docs.map(doc => doc.data() as Homestay));
      } catch (e) {
        console.error(e);
      }
    }
    fetchWishlist();
  }, [user, wishlist]);

  useEffect(() => {
    async function fetchBookings() {
      if (!user) return;
      try {
        const q = query(
          collection(db, 'bookings'),
          where('userId', '==', user.uid),
          orderBy('createdAt', 'desc')
        );
        const snap = await getDocs(q);
        const bookingData = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Booking));
        
        const enriched = await Promise.all(bookingData.map(async b => {
          const hSnap = await getDocs(query(collection(db, 'homestays'), where('id', '==', b.homestayId)));
          return { ...b, homestay: hSnap.docs[0]?.data() as Homestay };
        }));
        
        setBookings(enriched);
      } catch (e) {
        handleFirestoreError(e, OperationType.LIST, 'bookings');
      } finally {
        setLoading(false);
      }
    }
    fetchBookings();
  }, [user]);

  const toggleHostMode = async () => {
    if (!user || !profile) return;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        isHost: !profile.isHost
      });
      window.location.reload(); // Refresh to update Nav
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const submitReview = async (booking: Booking & { homestay?: Homestay }) => {
    if (!user || !profile || !booking.homestay) return;
    setIsSubmittingReview(true);
    const reviewId = Math.random().toString(36).substring(7);
    const review: Review = {
      id: reviewId,
      userId: user.uid,
      homestayId: booking.homestayId,
      userName: profile.name,
      rating: reviewRating,
      comment: reviewComment,
      createdAt: new Date()
    };

    try {
      const { setDoc, serverTimestamp } = await import('firebase/firestore');
      await setDoc(doc(db, `homestays/${booking.homestayId}/reviews`, reviewId), {
        ...review,
        createdAt: serverTimestamp()
      });
      alert('Thank you for your review!');
      setReviewingBooking(null);
      setReviewComment('');
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `reviews/${reviewId}`);
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const cancelBooking = async (bookingId: string) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;
    try {
      await updateDoc(doc(db, 'bookings', bookingId), {
        status: 'cancelled'
      });
      setBookings(prev => prev.map(b => b.id === bookingId ? { ...b, status: 'cancelled' } : b));
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `bookings/${bookingId}`);
    }
  };

  if (!user) return (
    <div className="flex flex-col items-center justify-center p-12 text-center space-y-6">
      <div className="w-20 h-20 bg-[#FAFAF5] rounded-full flex items-center justify-center text-[#2E7D32]">
        <User className="w-12 h-12" />
      </div>
      <h2 className="text-2xl font-bold">Please sign in to view your profile</h2>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto space-y-12 pb-20">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Profile Card */}
        <div className="lg:col-span-1 space-y-6">
          <div className="frosted-glass rounded-[40px] p-8 space-y-8 border-white/40 sticky top-8 shadow-2xl">
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="relative">
                <div className="w-32 h-32 rounded-[40px] overflow-hidden border-4 border-white shadow-xl">
                  {profile?.profileImageUrl ? (
                    <img src={profile.profileImageUrl} alt="Profile" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <div className="w-full h-full bg-[#2E7D32] flex items-center justify-center text-4xl text-white font-bold">
                      {profile?.name?.[0]}
                    </div>
                  )}
                </div>
                {profile?.isHost && (
                  <div className="absolute -bottom-2 -right-2 bg-[#F9A825] text-white p-2 rounded-2xl shadow-lg ring-4 ring-white">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                )}
              </div>
              <div>
                <h2 className="text-2xl font-black text-slate-800 tracking-tight font-sans">{profile?.name}</h2>
                <p className="text-slate-500 font-medium">{profile?.isHost ? 'Verified Host' : 'Grama Visitor'}</p>
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t border-white/20">
              <div className="flex items-center gap-3 text-sm text-slate-600 font-medium">
                <Mail className="w-4 h-4 text-[#2E7D32]" /> {profile?.email}
              </div>
              <div className="flex items-center gap-3 text-sm text-slate-600 font-medium">
                <Phone className="w-4 h-4 text-[#2E7D32]" /> {profile?.phone || 'No phone added'}
              </div>
              <div className="flex items-center gap-3 text-sm font-medium text-blue-500">
                <Calendar className="w-4 h-4" /> Joined {profile?.createdAt ? new Date(profile.createdAt.seconds * 1000).toLocaleDateString() : 'Today'}
              </div>
            </div>

            <div className="space-y-3 pt-4">
              <button 
                onClick={toggleHostMode}
                className={`w-full py-4 bg-slate-900 text-white rounded-3xl font-black text-sm uppercase tracking-widest transition-all shadow-xl hover:bg-[#2E7D32]`}
              >
                {profile?.isHost ? 'Switch to Visitor' : 'Become a Host'}
              </button>
              <button 
                onClick={() => signOut()}
                className="w-full py-4 bg-white/40 text-red-500 rounded-3xl font-black text-sm uppercase tracking-widest hover:bg-red-50 transition-all flex items-center justify-center gap-2 border border-white/20"
              >
                <LogOut className="w-4 h-4" /> Sign Out
              </button>
            </div>
          </div>
        </div>

        {/* Bookings & Activity */}
        <div className="lg:col-span-2 space-y-8">
          <div>
            <h2 className="text-3xl font-black text-slate-800 tracking-tight mb-2">Your <span className="text-[#2E7D32]">Bookings</span></h2>
            <p className="text-slate-500 font-medium">Keep track of your upcoming rural adventures.</p>
          </div>

          <div className="space-y-4">
            {loading ? (
              [1, 2].map(i => (
                <div key={i} className="h-32 bg-white/40 rounded-3xl animate-pulse" />
              ))
            ) : bookings.length === 0 ? (
              <div className="frosted-glass rounded-[40px] p-12 text-center space-y-6 border-dashed border-white/40 shadow-inner">
                <div className="w-20 h-20 bg-white/40 rounded-full flex items-center justify-center text-[#2E7D32] mx-auto opacity-40">
                  <MapPin className="w-12 h-12" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-2xl font-black text-slate-800">No bookings yet</h3>
                  <p className="text-slate-500 font-medium max-w-xs mx-auto">Start your journey by exploring the authentic homestays in Karnataka's heartland.</p>
                </div>
                <button className="px-10 py-4 bg-[#2E7D32] text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-[#2E7D32]/30 active:scale-95 transition-all">
                  Browse Homestays
                </button>
              </div>
            ) : (
              bookings.map((b) => (
                <motion.div
                  key={b.id}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="frosted-glass rounded-[40px] p-6 border-white/40 transition-all duration-500 group overflow-hidden relative hover:shadow-2xl hover:border-white"
                >
                  <div className="flex flex-col md:flex-row gap-6 items-center">
                    <div className="w-full md:w-32 aspect-square rounded-[24px] overflow-hidden shrink-0 shadow-lg">
                      <img src={b.homestay?.imageUrls[0]} alt={b.homestay?.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                    </div>
                    <div className="flex-1 space-y-4 min-w-0 w-full text-center md:text-left">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                        <div>
                          <h4 className="text-2xl font-black text-slate-800 tracking-tight truncate">{b.homestay?.name}</h4>
                          <p className="text-sm text-slate-500 flex items-center justify-center md:justify-start gap-1 font-medium">
                            <MapPin className="w-3 h-3 text-[#2E7D32]" /> {b.homestay?.village}, {b.homestay?.district}
                          </p>
                        </div>
                        <div className={`self-center md:self-auto px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] flex items-center gap-2 ${
                          b.status === 'confirmed' ? 'bg-[#2E7D32]/10 text-[#2E7D32] border border-[#2E7D32]/20' : 
                          b.status === 'pending' ? 'bg-[#F9A825]/10 text-[#F9A825] border border-[rgb(249,168,37)]/20' : 
                          'bg-red-50 text-red-500 border border-red-200'
                        }`}>
                          {b.status === 'confirmed' ? <CheckCircle2 className="w-3 h-3" /> : 
                           b.status === 'pending' ? <Clock className="w-3 h-3" /> : 
                           <XCircle className="w-3 h-3" />}
                          {b.status}
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center md:text-left pt-4 border-t border-white/20">
                        <div>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.15em] mb-1">Guests</p>
                          <p className="text-sm font-bold text-slate-800">{b.guestCount} People</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.15em] mb-1">Grand Total</p>
                          <p className="text-sm font-black text-[#2E7D32]">₹{b.totalAmount}</p>
                        </div>
                        <div className="col-span-2 flex flex-col md:flex-row md:items-end justify-between gap-4">
                          <div>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.15em] mb-1">Check-in / Out</p>
                            <p className="text-sm font-bold text-slate-800">
                              {b.checkInDate ? new Date(b.checkInDate.seconds * 1000).toLocaleDateString() : 'N/A'} - {b.checkOutDate ? new Date(b.checkOutDate.seconds * 1000).toLocaleDateString() : 'N/A'}
                            </p>
                          </div>
                          {(b.status === 'pending' || b.status === 'confirmed') && (
                            <button 
                              onClick={() => cancelBooking(b.id)}
                              className="px-4 py-2 border border-red-200 text-red-500 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-red-50 transition-colors"
                            >
                              Cancel Stay
                            </button>
                          )}
                          {b.status === 'confirmed' && (
                            <button 
                              onClick={() => setReviewingBooking(b.id)}
                              className="px-4 py-2 bg-[#2E7D32] text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg hover:bg-[#1B5E20] transition-colors"
                            >
                              Review Stay
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </div>

          {/* Review Modal */}
          <AnimatePresence>
            {reviewingBooking && (
              <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setReviewingBooking(null)}
                  className="absolute inset-0 bg-black/60 backdrop-blur-md"
                />
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 20 }}
                  className="relative w-full max-w-md frosted-glass-deep border-white/40 rounded-[40px] shadow-2xl p-10 space-y-8"
                >
                  <h2 className="text-3xl font-black text-slate-800 tracking-tight">Leave a <span className="text-[#2E7D32]">Review</span></h2>
                  
                  <div className="space-y-6">
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase font-black text-slate-400 tracking-widest">Rating</label>
                      <div className="flex gap-2">
                        {[1, 2, 3, 4, 5].map(star => (
                          <button 
                            key={star} 
                            onClick={() => setReviewRating(star)}
                            className={`p-2 transition-all ${reviewRating >= star ? 'text-yellow-500' : 'text-slate-300'}`}
                          >
                            <Star className={`w-8 h-8 ${reviewRating >= star ? 'fill-current' : ''}`} />
                          </button>
                        ))}
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase font-black text-slate-400 tracking-widest">Share your experience</label>
                      <textarea 
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        placeholder="What made your stay special?"
                        className="w-full p-4 bg-white/40 border border-white/30 rounded-2xl font-medium outline-none h-32 resize-none text-sm"
                      />
                    </div>

                    <button 
                      onClick={() => {
                        const booking = bookings.find(b => b.id === reviewingBooking);
                        if (booking) submitReview(booking);
                      }}
                      disabled={!reviewComment || isSubmittingReview}
                      className="w-full py-5 bg-[#2E7D32] text-white rounded-3xl font-black uppercase tracking-[0.2em] shadow-xl shadow-[#2E7D32]/30 transition-all disabled:opacity-50"
                    >
                      {isSubmittingReview ? 'Posting...' : 'Post Review'}
                    </button>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>

          {/* Wishlist Section */}
          <div className="pt-12">
            <h2 className="text-3xl font-black text-slate-800 tracking-tight mb-2 flex items-center gap-2">
              Your <span className="text-red-500 flex items-center gap-1"><Heart className="fill-current w-6 h-6" /> Wishlist</span>
            </h2>
            <p className="text-slate-500 font-medium mb-8">Places you've pinned for future rural explorations.</p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {wishlistHomestays.length === 0 ? (
                <div className="col-span-full py-12 text-center border-2 border-dashed border-white/40 rounded-[40px] text-slate-400 font-medium italic">
                  Your heart list is empty. Start pinning some soulful homes!
                </div>
              ) : (
                wishlistHomestays.map(h => (
                  <div key={h.id} className="frosted-glass rounded-[32px] p-4 flex gap-4 border-white/20 group hover:shadow-xl transition-all">
                    <div className="w-24 h-24 rounded-2xl overflow-hidden shrink-0 shadow-md">
                      <img src={h.imageUrls[0]} alt={h.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform" />
                    </div>
                    <div className="flex-1 flex flex-col justify-center min-w-0">
                      <h4 className="font-bold text-slate-800 truncate">{h.name}</h4>
                      <p className="text-[10px] text-slate-500 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[#2E7D32]" /> {h.village}
                      </p>
                      <p className="text-sm font-black text-[#2E7D32] mt-2">₹{h.pricePerNight}</p>
                    </div>
                    <button 
                      onClick={() => toggleWishlist(h.id)}
                      className="self-center p-2 text-red-500 hover:bg-red-50 rounded-full transition-colors"
                    >
                      <Heart className="w-5 h-5 fill-current" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
