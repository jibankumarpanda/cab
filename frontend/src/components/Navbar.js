'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Bell, Globe, Menu, Shield, User, X, LogOut, Clock } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function Navbar() {
  const { user, notifications, logout, markAllNotificationsRead } = useAuth();
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <header className="sticky top-0 z-[1000] bg-black text-white border-b border-white/10">
      <div className="max-w-[1280px] mx-auto px-6 h-16 flex items-center justify-between">
        {/* Left: CAB Logo + Nav Links */}
        <div className="flex items-center gap-8">
          <Link href="/" className="text-2xl font-bold tracking-tight">
            CAB
          </Link>
          <nav className="hidden md:flex items-center gap-1 text-sm font-medium">
            <Link
              href="/ride"
              className="px-3.5 py-2 rounded-full hover:bg-white/10 transition-colors"
            >
              Ride
            </Link>
            <Link
              href="/#drive"
              className="px-3.5 py-2 rounded-full hover:bg-white/10 transition-colors"
            >
              Drive
            </Link>
            <Link
              href="/#business"
              className="px-3.5 py-2 rounded-full hover:bg-white/10 transition-colors"
            >
              Business
            </Link>
            <Link
              href="/trips"
              className="px-3.5 py-2 rounded-full hover:bg-white/10 transition-colors"
            >
              My Trips
            </Link>
            {user?.role === 'ADMIN' && (
              <Link
                href="/admin"
                className="px-3.5 py-2 rounded-full bg-white/15 hover:bg-white/25 transition-colors flex items-center gap-1.5"
              >
                <Shield className="w-3.5 h-3.5" />
                Admin
              </Link>
            )}
          </nav>
        </div>

        {/* Right: Language, Help, Notifications, Auth */}
        <div className="hidden md:flex items-center gap-2 text-sm font-medium">
          <button
            type="button"
            className="flex items-center gap-1.5 px-3 py-2 rounded-full hover:bg-white/10 transition-colors"
          >
            <Globe className="w-4 h-4" />
            <span>EN</span>
          </button>

          {user ? (
            <>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((o) => !o)}
                  className="relative p-2 rounded-full hover:bg-white/10 transition-colors"
                  aria-label="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-uber-green text-[10px] font-bold flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-white text-black rounded-xl shadow-2xl border border-gray-200 overflow-hidden z-50">
                    <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
                      <span className="font-semibold text-sm">Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllNotificationsRead}
                          className="text-xs text-uber-blue hover:underline"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-gray-100">
                      {notifications.length === 0 ? (
                        <p className="p-4 text-xs text-gray-500 text-center">No notifications yet</p>
                      ) : (
                        notifications.map((n) => (
                          <div
                            key={n.id}
                            className={`p-3.5 text-xs ${n.isRead ? 'bg-white' : 'bg-[#F6F6F6]'}`}
                          >
                            <p className="font-semibold text-black">{n.title}</p>
                            <p className="text-gray-600 mt-0.5">{n.message}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <Link
                href="/trips"
                className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/15 hover:bg-white/25 transition-colors"
              >
                <User className="w-4 h-4" />
                <span>{user.name.split(' ')[0]}</span>
              </Link>

              <button
                type="button"
                onClick={logout}
                className="p-2 rounded-full hover:bg-white/10 transition-colors text-gray-300 hover:text-white"
                title="Log out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="px-3.5 py-2 rounded-full hover:bg-white/10 transition-colors"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className="bg-white text-black px-4 py-2 rounded-full hover:bg-[#EEEEEE] transition-colors"
              >
                Sign up
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          className="md:hidden p-2 rounded-full hover:bg-white/10"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden bg-black border-t border-white/10 px-6 py-4 space-y-3 text-sm font-medium">
          <Link href="/ride" onClick={() => setMobileOpen(false)} className="block py-1.5">
            Ride
          </Link>
          <Link href="/trips" onClick={() => setMobileOpen(false)} className="block py-1.5 flex items-center gap-2">
            <Clock className="w-4 h-4" /> My Trips
          </Link>
          {user?.role === 'ADMIN' && (
            <Link href="/admin" onClick={() => setMobileOpen(false)} className="block py-1.5">
              Admin Dashboard
            </Link>
          )}
          <div className="pt-2 border-t border-white/10 flex gap-3">
            {user ? (
              <button
                type="button"
                onClick={() => {
                  logout();
                  setMobileOpen(false);
                }}
                className="bg-white text-black px-4 py-2 rounded-full text-sm font-medium"
              >
                Log out ({user.name.split(' ')[0]})
              </button>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="px-4 py-2 rounded-full border border-white/30"
                >
                  Log in
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setMobileOpen(false)}
                  className="bg-white text-black px-4 py-2 rounded-full"
                >
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
