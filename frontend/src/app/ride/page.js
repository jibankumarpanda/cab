'use client';

import { Suspense, useEffect, useState, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import {
  Car,
  Bike,
  Users,
  CheckCircle2,
  CreditCard,
  Shield,
  Clock,
  Star,
} from 'lucide-react';
import LocationInput from '@/components/LocationInput';
import { apiRequest, fetchRoute } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

const MapCanvas = dynamic(() => import('@/components/MapCanvas'), { ssr: false });

function RideContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, refreshNotifications } = useAuth();

  const [pickup, setPickup] = useState(() => ({
    label: searchParams.get('pickupLabel') || 'Park Street, Kolkata',
    lat: parseFloat(searchParams.get('pickupLat')) || 22.5513,
    lng: parseFloat(searchParams.get('pickupLng')) || 88.3526,
  }));

  const [dropoff, setDropoff] = useState(() => ({
    label: searchParams.get('dropLabel') || 'Netaji Subhas Chandra Bose International Airport, Kolkata',
    lat: parseFloat(searchParams.get('dropLat')) || 22.6547,
    lng: parseFloat(searchParams.get('dropLng')) || 88.4467,
  }));

  const [travelDate, setTravelDate] = useState(
    () => searchParams.get('date') || new Date().toISOString().split('T')[0]
  );
  const [bookingTime, setBookingTime] = useState(() => searchParams.get('time') || 'Now');
  const [cabTypeFilter, setCabTypeFilter] = useState(() => searchParams.get('cabType') || 'ALL');

  const [routeCoords, setRouteCoords] = useState([]);
  const [distanceKm, setDistanceKm] = useState(16.2);
  const [durationMin, setDurationMin] = useState(32);

  const [cabs, setCabs] = useState([]);
  const [selectedCabId, setSelectedCabId] = useState(null);
  const [loadingCabs, setLoadingCabs] = useState(false);
  const [bookingResult, setBookingResult] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [paying, setPaying] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [error, setError] = useState('');

  const searchAvailableCabs = useCallback(async () => {
    setLoadingCabs(true);
    setError('');
    try {
      const route = await fetchRoute(pickup, dropoff);
      setRouteCoords(route.coordinates);
      setDistanceKm(route.distanceKm);
      setDurationMin(route.durationMin);

      const qs = new URLSearchParams({
        pickupLat: String(pickup.lat),
        pickupLng: String(pickup.lng),
        dropLat: String(dropoff.lat),
        dropLng: String(dropoff.lng),
        distanceKm: String(route.distanceKm),
        cabType: cabTypeFilter,
      });

      const data = await apiRequest(`/api/cabs/search?${qs.toString()}`);
      setCabs(data.cabs || []);
      if (data.cabs?.length > 0) {
        setSelectedCabId((prev) =>
          data.cabs.some((c) => c.id === prev) ? prev : data.cabs[0].id
        );
      } else {
        setSelectedCabId(null);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingCabs(false);
    }
  }, [pickup, dropoff, cabTypeFilter]);

  useEffect(() => {
    searchAvailableCabs();
  }, [searchAvailableCabs]);

  const selectedCab = cabs.find((c) => c.id === selectedCabId) || null;

  const handleBookRide = async () => {
    if (!user) {
      router.push('/login');
      return;
    }
    if (!selectedCab) return;

    setBookingLoading(true);
    setError('');
    try {
      const data = await apiRequest('/api/bookings', {
        method: 'POST',
        body: JSON.stringify({
          cabId: selectedCab.id,
          pickupLocation: pickup.label,
          pickupLat: pickup.lat,
          pickupLng: pickup.lng,
          dropLocation: dropoff.label,
          dropLat: dropoff.lat,
          dropLng: dropoff.lng,
          distanceKm,
          durationMin,
          travelDate,
          bookingTime,
        }),
      });
      setBookingResult(data.booking);
      await refreshNotifications();
      await searchAvailableCabs();
    } catch (err) {
      setError(err.message);
    } finally {
      setBookingLoading(false);
    }
  };

  const handlePayNow = async () => {
    if (!bookingResult) return;
    setPaying(true);
    setError('');
    try {
      const data = await apiRequest('/api/payments', {
        method: 'POST',
        body: JSON.stringify({
          bookingId: bookingResult.id,
          paymentMethod,
          amount: bookingResult.estimatedFare,
          transactionDetails: `${paymentMethod} online checkout`,
        }),
      });
      setBookingResult((prev) => ({ ...prev, payment: data.payment }));
      await refreshNotifications();
    } catch (err) {
      setError(err.message);
    } finally {
      setPaying(false);
    }
  };

  const renderTierIcon = (type) => {
    const map = {
      MOTO: '/images/bike.jpg',
      AUTO: '/images/auto.jpg',
      GO: '/images/ride.jpg',
      PREMIER: '/images/intercity.jpg',
      XL: '/images/suv.jpg',
    };
    return (
      <img
        src={map[type] || '/images/ride.jpg'}
        alt={type}
        className="w-12 h-12 rounded-xl object-cover shrink-0"
      />
    );
  };

  return (
    <div className="max-w-[1280px] mx-auto px-6 py-8">
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Route Search & Cab Selection */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white border border-gray-200 rounded-2xl p-5 space-y-3 shadow-sm">
            <h1 className="text-xl font-bold tracking-tight">Get a ride</h1>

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

            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="date"
                value={travelDate}
                onChange={(e) => setTravelDate(e.target.value)}
                className="uber-input text-xs"
              />
              <select
                value={bookingTime}
                onChange={(e) => setBookingTime(e.target.value)}
                className="uber-input text-xs"
              >
                <option value="Now">Pickup now</option>
                <option value="In 30 mins">In 30 mins</option>
                <option value="In 1 hour">In 1 hour</option>
                <option value="Tomorrow 9:00 AM">Tomorrow 9:00 AM</option>
              </select>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {['ALL', 'MOTO', 'AUTO', 'GO', 'PREMIER', 'XL'].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setCabTypeFilter(t)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                    cabTypeFilter === t
                      ? 'bg-black text-white'
                      : 'bg-uber-gray100 text-black hover:bg-uber-gray200'
                  }`}
                >
                  {t === 'ALL' ? 'All rides' : t}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-uber-red text-sm rounded-xl px-4 py-3">
              {error}
            </div>
          )}

          {/* BOOKING CONFIRMATION & PAYMENT PANEL */}
          {bookingResult ? (
            <div className="bg-white border-2 border-black rounded-2xl p-5 space-y-4 shadow-md">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-uber-green font-semibold text-sm">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Booking Confirmed</span>
                </div>
                <span className="text-xs font-mono bg-uber-gray100 px-2.5 py-1 rounded-full">
                  #{bookingResult.id.slice(-6).toUpperCase()}
                </span>
              </div>

              <div className="bg-uber-gray100 rounded-xl p-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-uber-gray600">Vehicle</span>
                  <span className="font-semibold">
                    {bookingResult.cab?.model} ({bookingResult.cab?.vehicleNumber})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-uber-gray600">Driver</span>
                  <span className="font-semibold">
                    {bookingResult.driver
                      ? `${bookingResult.driver.name} · ${bookingResult.driver.phone}`
                      : 'Assigning soon'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-uber-gray600">Status</span>
                  <span className="font-semibold text-uber-green">{bookingResult.status}</span>
                </div>
                <div className="flex justify-between border-t border-gray-200 pt-2">
                  <span className="font-semibold">Total Fare</span>
                  <span className="font-bold text-base">₹{bookingResult.estimatedFare}</span>
                </div>
              </div>

              {bookingResult.payment ? (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 text-xs space-y-1">
                  <p className="font-bold text-uber-green">
                    Payment Completed ({bookingResult.payment.paymentMethod})
                  </p>
                  <p className="text-gray-700">
                    Transaction ID: <span className="font-mono">{bookingResult.payment.transactionId}</span>
                  </p>
                </div>
              ) : (
                <div className="space-y-3 pt-1">
                  <label className="block text-xs font-semibold uppercase text-uber-gray600">
                    Select Payment Method
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {['UPI', 'CARD', 'WALLET', 'CASH'].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setPaymentMethod(m)}
                        className={`py-2 rounded-lg text-xs font-semibold border transition-colors ${
                          paymentMethod === m
                            ? 'bg-black text-white border-black'
                            : 'bg-white text-black border-gray-200 hover:bg-uber-gray100'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handlePayNow}
                    disabled={paying}
                    className="uber-btn-primary w-full flex items-center justify-center gap-2"
                  >
                    <CreditCard className="w-4 h-4" />
                    {paying ? 'Processing...' : `Pay ₹${bookingResult.estimatedFare} now`}
                  </button>
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => router.push('/trips')}
                  className="flex-1 bg-uber-gray100 hover:bg-uber-gray200 text-black font-medium text-xs py-2.5 rounded-lg"
                >
                  Manage in My Trips
                </button>
                <button
                  type="button"
                  onClick={() => setBookingResult(null)}
                  className="flex-1 border border-gray-300 hover:bg-uber-gray100 text-black font-medium text-xs py-2.5 rounded-lg"
                >
                  Book another ride
                </button>
              </div>
            </div>
          ) : (
            /* AVAILABLE CABS LIST */
            <div className="bg-white border border-gray-200 rounded-2xl p-5 space-y-4 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold">Choose a ride</h2>
                <span className="text-xs text-uber-gray500 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> {distanceKm} km · {durationMin} min
                </span>
              </div>

              {loadingCabs ? (
                <p className="text-sm text-uber-gray500 py-6 text-center">Finding nearby cabs...</p>
              ) : cabs.length === 0 ? (
                <p className="text-sm text-uber-gray500 py-6 text-center">
                  No cabs available right now for this category.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {cabs.map((cab) => {
                    const active = cab.id === selectedCabId;
                    return (
                      <button
                        key={cab.id}
                        type="button"
                        onClick={() => setSelectedCabId(cab.id)}
                        className={`w-full text-left p-3.5 rounded-xl border-2 transition-all flex items-center justify-between gap-3 ${
                          active
                            ? 'border-black bg-uber-gray100'
                            : 'border-transparent hover:bg-uber-gray100/60'
                        }`}
                      >
                        <div className="flex items-center gap-3.5">
                          {renderTierIcon(cab.cabType)}
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-sm">{cab.tierLabel}</span>
                              <span className="text-xs text-uber-gray600 flex items-center gap-0.5">
                                <Users className="w-3 h-3" /> {cab.seatingCapacity}
                              </span>
                            </div>
                            <p className="text-xs text-uber-gray600">
                              {cab.etaMin} mins away · {cab.model}
                            </p>
                            {cab.availableDriver && (
                              <p className="text-[11px] text-uber-gray500 flex items-center gap-1 mt-0.5">
                                <Star className="w-3 h-3 fill-black text-black" />
                                {cab.availableDriver.ratingAvg.toFixed(1)} · {cab.availableDriver.name}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <p className="font-bold text-base">₹{cab.estimatedFare}</p>
                          <p className="text-[10px] text-uber-gray500">
                            Base ₹{cab.baseFare} + ₹{cab.perKmRate}/km
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {selectedCab && (
                <div className="pt-2 space-y-3 border-t border-gray-100">
                  <div className="flex items-center justify-between text-xs text-uber-gray600">
                    <span className="flex items-center gap-1">
                      <Shield className="w-3.5 h-3.5 text-uber-green" /> Upfront fare guarantee
                    </span>
                    <span>
                      Platform fee ₹{selectedCab.fareBreakdown?.platformFee || 20}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleBookRide}
                    disabled={bookingLoading}
                    className="uber-btn-primary w-full"
                  >
                    {bookingLoading
                      ? 'Confirming ride...'
                      : user
                      ? `Request ${selectedCab.tierLabel} · ₹${selectedCab.estimatedFare}`
                      : `Log in to request ${selectedCab.tierLabel}`}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Live Interactive Map */}
        <div className="lg:col-span-7 lg:sticky lg:top-20">
          <div className="rounded-2xl overflow-hidden border border-gray-200 shadow-sm">
            <MapCanvas
              pickup={pickup}
              dropoff={dropoff}
              routeCoords={routeCoords}
              cabs={cabs}
              selectedCabId={selectedCabId}
              onSelectCab={setSelectedCabId}
              className="h-[520px] lg:h-[640px] w-full"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function RidePage() {
  return (
    <Suspense fallback={<div className="max-w-[1280px] mx-auto px-6 py-12 text-sm">Loading ride map...</div>}>
      <RideContent />
    </Suspense>
  );
}
