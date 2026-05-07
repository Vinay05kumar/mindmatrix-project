import { collection, doc, writeBatch, getDocs, serverTimestamp, query, limit } from 'firebase/firestore';
import { db } from './firebase';

export async function seedDatabase() {
  const homestaysRef = collection(db, 'homestays');
  const snapshot = await getDocs(query(homestaysRef, limit(1)));
  
  if (!snapshot.empty) return; // Already seeded

  const batch = writeBatch(db);

  const homestays = [
    {
      id: "ks001",
      name: "Kamath Mane",
      village: "Madikeri",
      district: "Coorg",
      state: "Karnataka",
      pricePerNight: 1200,
      description: "Experience life on a 3-acre coffee estate. Help with coffee picking, taste freshly brewed filter coffee, and sleep under a canopy of silver oak trees.",
      amenities: ["Fresh meals", "Coffee tour", "Nature walk", "Wi-Fi"],
      rating: 4.7,
      reviewCount: 24,
      imageUrls: ["https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&q=80&w=800"],
      hostId: "system",
      isAvailable: true,
      location: { lat: 12.4244, lng: 75.7382 },
      createdAt: serverTimestamp()
    },
    {
      id: "hs002",
      name: "Heggade Farm Stay",
      village: "Sakleshpur",
      district: "Hassan",
      pricePerNight: 900,
      description: "Nestled in cardamom and tea gardens. Wake up to mist, walk the pepper trails, and bathe in a natural stream.",
      amenities: ["3 meals", "Tea garden walk", "Waterfall trek", "Campfire"],
      rating: 4.5,
      reviewCount: 18,
      imageUrls: ["https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&q=80&w=800"],
      hostId: "system",
      isAvailable: true,
      location: { lat: 12.9431, lng: 75.7873 },
      createdAt: serverTimestamp()
    },
    {
      id: "bv003",
      name: "Bhat's Village Home",
      village: "Gokarna",
      district: "Uttara Kannada",
      pricePerNight: 700,
      description: "Traditional coastal Karnataka life. Fish with local fishermen, learn to make Konkani fish curry, and watch the sun set over a deserted beach.",
      amenities: ["Coastal meals", "Fishing trip", "Beach access", "Bicycle"],
      rating: 4.3,
      reviewCount: 32,
      imageUrls: ["https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?auto=format&fit=crop&q=80&w=800"],
      hostId: "system",
      isAvailable: true,
      location: { lat: 14.5441, lng: 74.3185 },
      createdAt: serverTimestamp()
    },
    {
      id: "nk004",
      name: "Nayak Krishi Vasathi",
      village: "Nippani",
      district: "Belagavi",
      pricePerNight: 600,
      description: "Sugarcane farming experience in North Karnataka. Ride a tractor, learn jaggery making, and taste fresh sugarcane juice.",
      amenities: ["Farm meals", "Tractor ride", "Jaggery tour", "Bullock cart"],
      rating: 4.1,
      reviewCount: 12,
      imageUrls: ["https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&q=80&w=800"],
      hostId: "system",
      isAvailable: true,
      location: { lat: 16.3986, lng: 74.3792 },
      createdAt: serverTimestamp()
    }
  ];

  homestays.forEach(h => {
    batch.set(doc(db, 'homestays', h.id), h);
  });

  const activities = [
    {
      id: "act001",
      name: "Paddy Farming",
      durationHours: 3,
      difficulty: "Easy",
      pricePerPerson: 200,
      description: "Step into the flooded paddy field and plant seedlings alongside local farmers. Includes a mud-boots kit and a post-farm lunch.",
      category: "Farming",
      homestayId: "ks001",
      isAvailable: true,
      imageUrl: "https://images.unsplash.com/photo-1590487988220-377484d5df6d?auto=format&fit=crop&q=80&w=400"
    },
    {
      id: "act002",
      name: "Traditional Cooking Class",
      durationHours: 2,
      difficulty: "Easy",
      pricePerPerson: 300,
      description: "Cook Ragi mudde, sambar, and rice on a wood-fire chulha under the guidance of the host family.",
      category: "Cooking",
      homestayId: "ks001",
      isAvailable: true,
      imageUrl: "https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&q=80&w=400"
    },
    {
      id: "act003",
      name: "Bullock Cart Village Ride",
      durationHours: 1,
      difficulty: "Easy",
      pricePerPerson: 150,
      description: "Sunset tour of the village on a decorated bullock cart. Visit the local temple and the village well.",
      category: "Culture",
      homestayId: "bv003",
      isAvailable: true,
      imageUrl: "https://images.unsplash.com/photo-1532135674395-5f91e925345d?auto=format&fit=crop&q=80&w=400"
    }
  ];

  activities.forEach(a => {
    batch.set(doc(db, 'activities', a.id), a);
  });

  const culturalEntries = [
    {
      id: "trad001",
      category: "Tradition",
      title: "Namaskara Greeting",
      content: "Join palms, slight bow — always greet elders first. It is the respectful way to say hello in Karnataka.",
      imageUrl: "https://images.unsplash.com/photo-1528605248644-14dd04cb74c7?auto=format&fit=crop&q=80&w=400",
      region: "Statewide"
    }
  ];

  culturalEntries.forEach(c => {
    batch.set(doc(db, 'culturalGuide', c.id), c);
  });

  await batch.commit();
}
