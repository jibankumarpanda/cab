'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {
  Calendar,
  Clock,
  ShieldCheck,
  Briefcase,
  ArrowRight,
  Smartphone,
  MapPin,
  UserCheck,
  BarChart3,
  ClipboardList,
} from 'lucide-react';
import LocationInput from '@/components/LocationInput';
import { fetchRoute } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

const MapCanvas = dynamic(() => import('@/components/MapCanvas'), { ssr: false });

export default function HomePage() {
  const router = useRouter();
  const { user } = useAuth();

  const [pickup, setPickup] = useState({
    label: 'Park Street, Kolkata',
    lat: 22.5513,
    lng: 88.3526,
  });
  const [dropoff, setDropoff] = useState({
    label: 'Netaji Subhas Chandra Bose International Airport, Kolkata',
    lat: 22.6547,
    lng: 88.4467,
  });
  const [travelDate, setTravelDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [bookingTime, setBookingTime] = useState('Now');
  const [routeCoords, setRouteCoords] = useState([]);
  const [routeMeta, setRouteMeta] = useState({ distanceKm: 16.2, durationMin: 32 });

  useEffect(() => {
    if (pickup && dropoff) {
      fetchRoute(pickup, dropoff).then((r) => {
        setRouteCoords(r.coordinates);
        setRouteMeta({ distanceKm: r.distanceKm, durationMin: r.durationMin });
      });
    }
  }, [pickup, dropoff]);

  const handleSeePrices = (e) => {
    e.preventDefault();
    const params = new URLSearchParams({
      pickupLabel: pickup.label,
      pickupLat: String(pickup.lat),
      pickupLng: String(pickup.lng),
      dropLabel: dropoff.label,
      dropLat: String(dropoff.lat),
      dropLng: String(dropoff.lng),
      date: travelDate,
      time: bookingTime,
    });
    router.push(`/ride?${params.toString()}`);
  };

  return (
    <div className="bg-white text-black">
      {/* 1. HERO SECTION (2-Column Split with Interactive Map) */}
      <section className="max-w-[1280px] mx-auto px-6 py-12 lg:py-16 grid lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-5 space-y-6">
          <h1 className="text-4xl sm:text-[52px] font-bold leading-[1.08] tracking-tight">
            Go anywhere with CAB
          </h1>

          <form onSubmit={handleSeePrices} className="space-y-3 relative z-20">
            <div className="space-y-3">
              <LocationInput
                placeholder="Pickup location"
                value={pickup}
                onSelect={setPickup}
                variant="pickup"
              />
              <LocationInput
                placeholder="Dropoff location"
                value={dropoff}
                onSelect={setDropoff}
                variant="dropoff"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex items-center gap-2.5 bg-[#EEEEEE] rounded-lg px-3.5 py-3 border border-transparent focus-within:border-black focus-within:bg-white transition-all">
                <Calendar className="w-4 h-4 text-black shrink-0" />
                <input
                  type="date"
                  value={travelDate}
                  onChange={(e) => setTravelDate(e.target.value)}
                  className="w-full bg-transparent text-black text-sm font-medium outline-none min-w-0"
                />
              </div>
              <div className="flex items-center gap-2.5 bg-[#EEEEEE] rounded-lg px-3.5 py-3 border border-transparent focus-within:border-black focus-within:bg-white transition-all">
                <Clock className="w-4 h-4 text-black shrink-0" />
                <select
                  value={bookingTime}
                  onChange={(e) => setBookingTime(e.target.value)}
                  className="w-full bg-transparent text-black text-sm font-medium outline-none min-w-0"
                >
                  <option value="Now">Now</option>
                  <option value="In 30 mins">In 30 mins</option>
                  <option value="In 1 hour">In 1 hour</option>
                  <option value="Tomorrow 9:00 AM">Tomorrow 9:00 AM</option>
                </select>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <button type="submit" className="uber-btn-primary">
                See prices
              </button>
              {!user && (
                <Link
                  href="/login"
                  className="text-sm font-medium text-black underline underline-offset-4 hover:text-gray-600"
                >
                  Log in to see your recent activity
                </Link>
              )}
            </div>
          </form>

          <p className="text-xs text-uber-gray500">
            Estimated route: <span className="font-semibold text-black">{routeMeta.distanceKm} km</span> ·{' '}
            <span className="font-semibold text-black">{routeMeta.durationMin} mins</span>
          </p>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl overflow-hidden border border-gray-200 shadow-sm">
            <MapCanvas
              pickup={pickup}
              dropoff={dropoff}
              routeCoords={routeCoords}
              className="h-[340px] lg:h-[380px] w-full"
            />
          </div>

          <div className="bg-[#F6F6F6] rounded-2xl px-6 py-4 border border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="inline-block text-[11px] font-semibold uppercase tracking-wider bg-black text-white px-2.5 py-0.5 rounded-full">
                CAB Premier
              </span>
              <h3 className="text-lg font-bold tracking-tight">
                Top-rated sedans, instant pickup
              </h3>
              <p className="text-xs text-uber-gray600">
                Upfront pricing · Verified drivers · Real-time route tracking
              </p>
            </div>
            <img
              src="/images/hero-sedan.png"
              alt="CAB Premier Sedan"
              className="w-48 sm:w-56 h-auto object-contain drop-shadow-md shrink-0"
            />
          </div>
        </div>
      </section>

      {/* 2. EXPLORE WHAT YOU CAN DO WITH CAB (3x2 Dark Grid) */}
      <section className="bg-black text-white py-16">
        <div className="max-w-[1280px] mx-auto px-6">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-8">
            Explore what you can do with CAB
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              {
                title: 'Ride',
                desc: 'Go anywhere with CAB. Request a ride, hop in, and go.',
                href: '/ride',
                img: '/images/ride.jpg',
              },
              {
                title: 'Reserve',
                desc: 'Reserve your ride in advance so you can relax on the day of your trip.',
                href: '/ride?time=Tomorrow%209%3A00%20AM',
                img: '/images/reserve.jpg',
              },
              {
                title: 'Bike',
                desc: 'Get affordable motorbike rides in minutes at your doorstep.',
                href: '/ride?cabType=MOTO',
                img: '/images/bike.jpg',
              },
              {
                title: 'Intercity',
                desc: 'Get convenient, affordable outstation cabs anytime at your door.',
                href: '/ride?cabType=PREMIER',
                img: '/images/intercity.jpg',
              },
              {
                title: 'Parcel',
                desc: 'CAB makes same-day item delivery easier than ever.',
                href: '/ride?cabType=AUTO',
                img: '/images/parcel.jpg',
              },
              {
                title: 'Airport',
                desc: 'Request a ride to or from the airport with room for your luggage.',
                href: '/ride?cabType=XL',
                img: '/images/airport.jpg',
              },
            ].map((card) => (
              <div
                key={card.title}
                className="bg-[#1F1F1F] rounded-xl p-5 flex items-center justify-between gap-4 border border-white/5 hover:bg-[#292929] transition-colors"
              >
                <div className="flex flex-col justify-between items-start gap-3 min-w-0">
                  <div className="space-y-1.5">
                    <h3 className="text-base font-bold text-white">{card.title}</h3>
                    <p className="text-xs text-gray-300 leading-relaxed">{card.desc}</p>
                  </div>
                  <Link
                    href={card.href}
                    className="inline-block bg-white text-black text-xs font-semibold px-4 py-2 rounded-full hover:bg-gray-200 transition-colors"
                  >
                    Details
                  </Link>
                </div>
                <img
                  src={card.img}
                  alt={card.title}
                  className="w-24 h-24 sm:w-28 sm:h-28 object-cover rounded-lg shrink-0"
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. HOW TO REQUEST A RIDE (3-Step Editorial Cards) */}
      <section className="bg-black text-white py-14 border-t border-white/10">
        <div className="max-w-[1280px] mx-auto px-6">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-10">
            How to request a ride
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                title: 'Get started',
                desc: 'Enter your destination on CAB.com or in the CAB app. Choose a ride and confirm.',
                img: '/images/step-request.jpg',
                icon: MapPin,
              },
              {
                title: 'Get matched with a driver',
                desc: "A nearby driver accepts your request. You'll be notified when they're close.",
                img: '/images/step-driver.jpg',
                icon: UserCheck,
              },
              {
                title: 'Meet your driver',
                desc: "Verify your driver's name, vehicle details and your destination, then enter the vehicle.",
                img: '/images/intercity.jpg',
                icon: ShieldCheck,
              },
            ].map((step) => (
              <div key={step.title} className="space-y-4">
                <div className="relative">
                  <img
                    src={step.img}
                    alt={step.title}
                    className="w-full h-44 object-cover rounded-xl bg-[#1F1F1F]"
                  />
                  <div className="-mt-6 ml-4 relative z-10 w-12 h-12 rounded-xl bg-white text-black flex items-center justify-center shadow-lg">
                    <step.icon className="w-5 h-5" />
                  </div>
                </div>
                <div className="space-y-1.5 pt-1">
                  <h3 className="text-lg font-bold text-white">{step.title}</h3>
                  <p className="text-xs text-gray-300 leading-relaxed">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. READY TO TRAVEL COLLAGE + AUTO DRIVER BRIDGE BANNER */}
      <section className="bg-black text-white pt-10 pb-0">
        <div className="max-w-[1000px] mx-auto px-6 pb-14">
          <div className="relative">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-4">
                <img
                  src="/images/step-request.jpg"
                  alt="Request a ride"
                  className="w-full h-44 sm:h-52 object-cover rounded-xl"
                />
                <img
                  src="/images/step-driver.jpg"
                  alt="Driver navigation"
                  className="w-full h-44 sm:h-52 object-cover rounded-xl"
                />
              </div>
              <div className="space-y-4 pt-6">
                <img
                  src="/images/business-passenger.jpg"
                  alt="Business travel"
                  className="w-full h-44 sm:h-52 object-cover rounded-xl"
                />
                <img
                  src="/images/auto-banner.jpg"
                  alt="City rides"
                  className="w-full h-44 sm:h-52 object-cover rounded-xl"
                />
              </div>
            </div>

            {/* Frosted Glass CTA Overlay */}
            <div className="mt-[-48px] relative z-10 mx-auto max-w-xl backdrop-blur-md bg-white/15 border border-white/20 rounded-2xl px-6 py-4 flex items-center justify-between gap-4 shadow-2xl">
              <span className="text-base sm:text-lg font-semibold text-white">
                Ready to travel?
              </span>
              <Link
                href="/ride?time=Tomorrow%209%3A00%20AM"
                className="bg-white text-black text-xs sm:text-sm font-semibold px-5 py-2.5 rounded-full hover:bg-gray-200 transition-colors shrink-0"
              >
                Schedule ahead
              </Link>
            </div>
          </div>
        </div>

        {/* Wide Rounded Auto-Rickshaw Banner Bridging Black -> White */}
        <div className="relative">
          <div className="absolute inset-x-0 top-0 h-1/2 bg-black" />
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-white" />
          <div className="relative z-10 max-w-[1280px] mx-auto px-6">
            <div className="rounded-2xl overflow-hidden shadow-xl border border-black/10">
              <img
                src="/images/auto-banner.jpg"
                alt="CAB Auto Partner"
                className="w-full h-48 sm:h-64 object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 5. ALL THE BENEFITS OF CAB, REIMAGINED FOR BUSINESS (Circular Portrait + 3 Dark Feature Cards) */}
      <section id="business" className="bg-white text-black py-16 lg:py-20">
        <div className="max-w-[1280px] mx-auto px-6 grid md:grid-cols-12 gap-12 items-center">
          <div className="md:col-span-6 flex flex-col items-center">
            <div className="w-64 h-64 sm:w-80 sm:h-80 rounded-full overflow-hidden shadow-xl border border-gray-200">
              <img
                src="/images/business-passenger.jpg"
                alt="CAB for Business"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="-mt-12 relative z-10 grid grid-cols-3 gap-3 w-full max-w-sm">
              {[
                { label: 'Corporate Rides', icon: Briefcase, color: 'text-sky-400' },
                { label: 'Live Analytics', icon: BarChart3, color: 'text-emerald-400' },
                { label: 'Trip Reports', icon: ClipboardList, color: 'text-amber-300' },
              ].map((item) => (
                <div
                  key={item.label}
                  className="bg-[#141414] text-white rounded-2xl p-4 flex flex-col items-center justify-center gap-2 shadow-xl border border-white/10 aspect-square"
                >
                  <item.icon className={`w-8 h-8 ${item.color}`} />
                  <span className="text-[11px] font-medium text-center text-gray-200">
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="md:col-span-6 space-y-5">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
              All the benefits of CAB, reimagined for business
            </h2>
            <p className="text-sm text-uber-gray600 leading-relaxed max-w-md">
              CAB for Business gives your organization more control, deeper insights, and features
              built for enterprise users. Manage and track business travel, commuter programs, and
              more on one dashboard.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Link href="/ride" className="uber-btn-primary inline-block">
                Learn more
              </Link>
              <Link
                href={user ? '/trips' : '/login'}
                className="text-sm font-medium text-black underline underline-offset-4 hover:text-gray-600"
              >
                {user ? 'View your recent trips' : 'Log in to your account'}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 6. APP DOWNLOAD & ADMIN CONSOLE SECTION */}
      <section id="drive" className="bg-uber-gray100 py-14">
        <div className="max-w-[1280px] mx-auto px-6">
          <h2 className="text-3xl font-bold tracking-tight mb-8">It&apos;s easier in the apps</h2>
          <div className="grid md:grid-cols-2 gap-6">
            {[
              {
                title: 'Download the CAB app',
                subtitle: 'Book rides, track drivers live, and pay seamlessly',
                href: '/ride',
                icon: Smartphone,
              },
              {
                title: 'Fleet & Admin Console',
                subtitle: 'Manage cabs, drivers, assignments, and revenue reports',
                href: '/admin',
                icon: ShieldCheck,
              },
            ].map((item) => (
              <Link
                key={item.title}
                href={item.href}
                className="bg-white rounded-xl p-6 flex items-center justify-between border border-gray-200 hover:shadow-md transition-shadow"
              >
                <div className="flex items-center gap-5">
                  <div className="w-16 h-16 bg-black text-white rounded-xl flex items-center justify-center shrink-0">
                    <item.icon className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold">{item.title}</h3>
                    <p className="text-sm text-uber-gray600">{item.subtitle}</p>
                  </div>
                </div>
                <ArrowRight className="w-5 h-5 text-black shrink-0" />
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
