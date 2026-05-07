import { useState, useEffect } from 'react';
import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import { db } from './firebase';
import { useAuth } from '../context/AuthContext';
import { handleFirestoreError, OperationType } from './firestore-error';

export function useWishlist() {
  const { user } = useAuth();
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setWishlist([]);
      setLoading(false);
      return;
    }

    const unsub = onSnapshot(doc(db, 'wishlists', user.uid), (doc) => {
      if (doc.exists()) {
        setWishlist(doc.data().homestayIds || []);
      } else {
        setWishlist([]);
      }
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `wishlists/${user.uid}`);
    });

    return () => unsub();
  }, [user]);

  const toggleWishlist = async (homestayId: string) => {
    if (!user) return;
    const isWished = wishlist.includes(homestayId);
    const newWishlist = isWished 
      ? wishlist.filter(id => id !== homestayId)
      : [...wishlist, homestayId];
    
    try {
      await setDoc(doc(db, 'wishlists', user.uid), {
        userId: user.uid,
        homestayIds: newWishlist,
        updatedAt: new Date()
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `wishlists/${user.uid}`);
    }
  };

  return { wishlist, toggleWishlist, loading };
}
