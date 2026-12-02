'use client';

import { useState, useEffect, useRef } from 'react';
import { MapPin, Navigation, LocateFixed } from 'lucide-react';
import { searchLocations, reverseGeocode } from '@/lib/api';

const PRESETS = [
  { label: 'Park Street, Kolkata', lat: 22.5513, lng: 88.3526 },
  { label: 'Netaji Subhas Chandra Bose International Airport, Kolkata', lat: 22.6547, lng: 88.4467 },
  { label: 'Howrah Junction, Kolkata', lat: 22.5839, lng: 88.3426 },
  { label: 'Salt Lake Sector V, Kolkata', lat: 22.5735, lng: 88.4331 },
  { label: 'Connaught Place, New Delhi', lat: 28.6315, lng: 77.2167 },
];

export default function LocationInput({
  placeholder,
  value,
  onSelect,
  variant = 'pickup',
}) {
  const [query, setQuery] = useState(value?.label || '');
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  const wrapperRef = useRef(null);

  const handleUseCurrentLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const label = await reverseGeocode(lat, lng);
        setQuery(label);
        onSelect({ label, lat, lng });
        setOpen(false);
        setLocating(false);
      },
      () => {
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  useEffect(() => {
    setQuery(value?.label || '');
  }, [value]);

  useEffect(() => {
    function handleClickOutside(e) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(async () => {
      if (query.trim().length >= 2) {
        const items = await searchLocations(query);
        setResults(items.length > 0 ? items : PRESETS);
      } else {
        setResults(PRESETS);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query, open]);

  return (
    <div ref={wrapperRef} className="relative">
      <div className="flex items-center gap-3 w-full bg-[#EEEEEE] rounded-lg px-3.5 py-3 border border-transparent focus-within:border-black focus-within:bg-white transition-all">
        <span className="text-black shrink-0">
          {variant === 'pickup' ? (
            <span className="block w-2.5 h-2.5 rounded-full bg-black" />
          ) : (
            <span className="block w-2.5 h-2.5 bg-black" />
          )}
        </span>
        <input
          type="text"
          value={query}
          onFocus={() => {
            setOpen(true);
            if (results.length === 0) setResults(PRESETS);
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder={placeholder}
          className="w-full bg-transparent text-black placeholder-[#545454] text-sm font-medium outline-none min-w-0"
        />
        {variant === 'pickup' ? (
          <button
            type="button"
            onClick={handleUseCurrentLocation}
            title="Use current location"
            className="text-gray-600 hover:text-black shrink-0 transition-colors"
          >
            <Navigation className={`w-4 h-4 ${locating ? 'animate-pulse text-black' : ''}`} />
          </button>
        ) : (
          <MapPin className="w-4 h-4 text-gray-500 shrink-0" />
        )}
      </div>

      {open && (results.length > 0 || variant === 'pickup') && (
        <div className="absolute left-0 right-0 mt-1.5 bg-white rounded-xl shadow-2xl border border-gray-200 z-50 max-h-60 overflow-y-auto divide-y divide-gray-100">
          {variant === 'pickup' && (
            <button
              type="button"
              onClick={handleUseCurrentLocation}
              className="w-full text-left px-4 py-2.5 hover:bg-[#F6F6F6] transition-colors flex items-center gap-2.5 text-black"
            >
              <LocateFixed className="w-4 h-4 text-black shrink-0" />
              <span className="text-xs font-semibold">
                {locating ? 'Detecting current location...' : 'Use my current location'}
              </span>
            </button>
          )}
          {results.map((item, idx) => (
            <button
              key={`${item.lat}-${item.lng}-${idx}`}
              type="button"
              onClick={() => {
                setQuery(item.label);
                onSelect(item);
                setOpen(false);
              }}
              className="w-full text-left px-4 py-2.5 hover:bg-[#F6F6F6] transition-colors flex items-start gap-2.5"
            >
              <MapPin className="w-4 h-4 text-gray-600 mt-0.5 shrink-0" />
              <span className="text-xs font-medium text-black line-clamp-2">{item.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
