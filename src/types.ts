export interface UserProfile {
  uid: string;
  name: string;
  phone?: string;
  email: string;
  isHost: boolean;
  profileImageUrl?: string;
  fcmToken?: string;
  createdAt: any;
}

export interface Homestay {
  id: string;
  name: string;
  village: string;
  district: string;
  state: string;
  pricePerNight: number;
  description: string;
  imageUrls: string[];
  hostId: string;
  isAvailable: boolean;
  amenities: string[];
  rating: number;
  reviewCount: number;
  location: {
    lat: number;
    lng: number;
  };
  createdAt: any;
}

export interface Activity {
  id: string;
  name: string;
  description: string;
  durationHours: number;
  difficulty: 'Easy' | 'Moderate' | 'Challenging';
  pricePerPerson: number;
  imageUrl: string;
  category: 'Farming' | 'Cooking' | 'Culture' | 'Nature';
  homestayId: string;
  isAvailable: boolean;
}

export interface Booking {
  id: string;
  userId: string;
  homestayId: string;
  activityId?: string;
  checkInDate: any;
  checkOutDate: any;
  guestCount: number;
  totalAmount: number;
  status: 'pending' | 'confirmed' | 'cancelled';
  bookingReference?: string;
  createdAt: any;
  paymentStatus: string;
}

export interface Checklist {
  hostUserId: string;
  completedAt?: any;
  score: number;
  itemStates: Record<string, boolean>;
}

export interface CulturalEntry {
  id: string;
  category: 'Tradition' | 'Food' | 'Language' | 'Etiquette';
  title: string;
  content: string;
  imageUrl: string;
  region: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

export interface Review {
  id: string;
  userId: string;
  homestayId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: any;
}

export interface Wishlist {
  userId: string;
  homestayIds: string[];
  updatedAt: any;
}
