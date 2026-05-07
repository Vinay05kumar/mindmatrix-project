import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Home, Map as MapIcon, BookOpen, CheckSquare, User, LogOut, Menu, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../../context/AuthContext';
import { signInWithGoogle } from '../../lib/firebase';

export default function Shell() {
  const { user, profile, signOut } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = React.useState(false);
  const navigate = useNavigate();

  const navItems = [
    { to: '/', icon: Home, label: 'Discovery' },
    { to: '/map', icon: MapIcon, label: 'Explore Map' },
    { to: '/guide', icon: BookOpen, label: 'Cultural Guide' },
    ...(profile?.isHost ? [{ to: '/checklist', icon: CheckSquare, label: 'Host Readiness' }] : []),
    { to: '/profile', icon: User, label: 'Profile' },
  ];

  return (
    <div className="min-h-screen bg-[#FAFAF5] flex flex-col md:flex-row">
      {/* Mobile Top Bar */}
      <div className="md:hidden flex items-center justify-between px-4 h-16 bg-white/70 backdrop-blur-xl border-b border-white/40 z-50">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-[#2E7D32] rounded-lg flex items-center justify-center shadow-lg">
            <MapIcon className="w-5 h-5 text-white" />
          </div>
          <span className="font-sans font-bold text-[#2E7D32]">Grama-Vasathi</span>
        </div>
        <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="p-2 text-[#2E7D32]">
          {isMenuOpen ? <X /> : <Menu />}
        </button>
      </div>

      {/* Desktop Sidebar / Mobile Drawer */}
      <AnimatePresence>
        {(isMenuOpen || window.innerWidth >= 768) && (
          <motion.aside
            initial={{ x: -100, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -100, opacity: 0 }}
            className={`fixed md:sticky top-0 left-0 h-screen w-72 frosted-glass-deep z-40 flex flex-col pt-20 md:pt-0 ${
              isMenuOpen ? 'flex w-full' : 'hidden md:flex'
            }`}
          >
            <div className="hidden md:flex items-center gap-3 px-8 h-20 border-b border-white/20">
              <div className="w-10 h-10 bg-[#2E7D32] rounded-xl flex items-center justify-center shadow-xl shadow-[#2E7D32]/20">
                <MapIcon className="w-6 h-6 text-white" />
              </div>
              <h1 className="font-sans font-extrabold text-xl tracking-tight text-[#141414]">
                Gama-<span className="text-[#2E7D32]">Vasathi</span>
              </h1>
            </div>

            <nav className="flex-1 px-4 py-8 space-y-2">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setIsMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-4 px-4 py-3 rounded-2xl transition-all duration-300 ${
                      isActive
                        ? 'bg-[#2E7D32] text-white shadow-xl shadow-[#2E7D32]/30'
                        : 'text-slate-500 hover:bg-white/40 hover:text-[#2E7D32]'
                    }`
                  }
                >
                  <item.icon className="w-5 h-5" />
                  <span className="font-sans font-medium">{item.label}</span>
                </NavLink>
              ))}
            </nav>

            <div className="p-4 border-t border-white/20">
              {user ? (
                <div className="flex items-center gap-3 px-4 py-3 bg-white/40 rounded-2xl border border-white/30">
                  <div className="w-10 h-10 rounded-full bg-[#F9A825] overflow-hidden border-2 border-white shadow-md">
                    {profile?.profileImageUrl ? (
                      <img src={profile.profileImageUrl} alt="Profile" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-white font-bold">
                        {profile?.name?.[0]}
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-slate-800 truncate">{profile?.name}</p>
                    <button
                      onClick={() => signOut()}
                      className="text-xs text-slate-500 hover:text-red-500 flex items-center gap-1 transition-colors"
                    >
                      <LogOut className="w-3 h-3" /> Sign Out
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => signInWithGoogle()}
                  className="w-full py-4 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/20"
                >
                  Sign In with Google
                </button>
              )}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1 overflow-auto relative">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
            className="p-4 md:p-8"
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
