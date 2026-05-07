/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Shell from './components/layout/Shell';
import Home from './pages/Home';
import MapPage from './pages/Map';
import CulturalGuide from './pages/CulturalGuide';
import Profile from './pages/Profile';
import Checklist from './pages/Checklist';
import { seedDatabase } from './lib/seed';

function AppContent() {
  const { loading } = useAuth();
  const [seeding, setSeeding] = useState(true);

  useEffect(() => {
    seedDatabase().finally(() => setSeeding(false));
  }, []);

  if (loading || seeding) {
    return (
      <div className="min-h-screen bg-[#FAFAF5] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-[#2E7D32] border-t-transparent rounded-full animate-spin" />
          <p className="text-[#2E7D32] font-medium animate-pulse">Namaskara... Loading Grama-Vasathi</p>
        </div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Shell />}>
          <Route path="/" element={<Home />} />
          <Route path="/map" element={<MapPage />} />
          <Route path="/guide" element={<CulturalGuide />} />
          <Route path="/checklist" element={<Checklist />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
