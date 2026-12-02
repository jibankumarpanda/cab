'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Calendar, CreditCard, MapPin, Star, XCircle, CheckCircle2, Play } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

export default function TripsPage() {
  const { user, loading: authLoading, refreshNotifications } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [error, setError] = useState('');
  const [ratingModal, setRatingModal] = useState(null);
  const [ratingValue, setRatingValue] = useState(5);
  const [comments, setComments] = useState('');

  const loadBookings = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams();
      if (fromDate) qs.set('fromDate', fromDate);
      if (toDate) qs.set('toDate', toDate);
      const data = await apiRequest(`/api/bookings/my?${qs.toString()}`);
      setBookings(data.bookings || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user, fromDate, toDate]);

  useEffect(() => {
    if (!authLoading && user) {
      loadBookings();
    } else if (!authLoading && !user) {
      setLoading(false);
    }
  }, [authLoading, user, loadBookings]);

  const handleCancel = async (id) => {
    try {
      await apiRequest(`/api/bookings/${id}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason: 'Cancelled by user from My Trips' }),
      });
      await loadBookings();
      await refreshNotifications();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUpdateStatus = async (id, status) => {
    try {
      await apiRequest(`/api/bookings/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await loadBookings();
      await refreshNotifications();
    } catch (err) {
      setError(err.message);
    }
  };

  const handlePay = async (booking) => {
    try {
      await apiRequest('/api/payments', {
        method: 'POST',
        body: JSON.stringify({
          bookingId: booking.id,
          paymentMethod: 'UPI',
          amount: booking.finalFare ?? booking.estimatedFare,
          transactionDetails: 'UPI instant trip settlement',
        }),
      });
      await loadBookings();
      await refreshNotifications();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSubmitFeedback = async (e) => {
    e.preventDefault();
    if (!ratingModal) return;
    try {
      await apiRequest('/api/feedback', {
        method: 'POST',
        body: JSON.stringify({
          bookingId: ratingModal.id,
          rating: ratingValue,
          comments,
        }),
      });
      setRatingModal(null);
      setComments('');
      setRatingValue(5);
      await loadBookings();
    } catch (err) {
      setError(err.message);
    }
  };

  if (authLoading) {
    return <div className="max-w-[1000px] mx-auto px-6 py-12 text-sm">Loading...</div>;
  }

  if (!user) {
    return (
      <div className="max-w-[1000px] mx-auto px-6 py-16 text-center space-y-4">
        <h1 className="text-3xl font-bold">Sign in to view your trips</h1>
        <p className="text-sm text-uber-gray600">Access booking history, receipts, cancellations, and ratings.</p>
        <Link href="/login" className="uber-btn-primary inline-block">
          Log in
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1040px] mx-auto px-6 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">My Trips</h1>
          <p className="text-sm text-uber-gray600">Track active rides, pay fares, cancel, or rate completed trips.</p>
        </div>

        {/* Date Range Filter (Requirement 11) */}
        <div className="flex items-center gap-2 text-xs">
          <div className="flex items-center gap-1.5 bg-uber-gray100 px-3 py-2 rounded-lg">
            <Calendar className="w-3.5 h-3.5" />
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="bg-transparent outline-none"
            />
          </div>
          <span className="text-uber-gray500">to</span>
          <div className="flex items-center gap-1.5 bg-uber-gray100 px-3 py-2 rounded-lg">
            <Calendar className="w-3.5 h-3.5" />
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="bg-transparent outline-none"
            />
          </div>
          {(fromDate || toDate) && (
            <button
              type="button"
              onClick={() => {
                setFromDate('');
                setToDate('');
              }}
              className="px-2.5 py-2 rounded-lg bg-black text-white font-medium"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-uber-red text-sm rounded-xl px-4 py-3">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-uber-gray500 py-8">Loading your trips...</p>
      ) : bookings.length === 0 ? (
        <div className="bg-uber-gray100 rounded-2xl p-10 text-center space-y-3">
          <p className="font-semibold">No trips found</p>
          <p className="text-sm text-uber-gray600">Book your first ride to see it here.</p>
          <Link href="/ride" className="uber-btn-primary inline-block">
            Request a ride
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <div
              key={b.id}
              className="bg-white border border-gray-200 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-sm"
            >
              <div className="space-y-2 flex-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-xs font-mono bg-uber-gray100 px-2.5 py-1 rounded-full">
                    #{b.id.slice(-6).toUpperCase()}
                  </span>
                  <span
                    className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                      b.status === 'COMPLETED'
                        ? 'bg-emerald-100 text-uber-green'
                        : b.status === 'CANCELLED'
                        ? 'bg-red-100 text-uber-red'
                        : 'bg-black text-white'
                    }`}
                  >
                    {b.status.replace('_', ' ')}
                  </span>
                  <span className="text-xs text-uber-gray500">
                    {b.travelDate} · {b.bookingTime}
                  </span>
                </div>

                <div className="space-y-1 text-sm">
                  <p className="font-semibold flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-black shrink-0" />
                    <span className="line-clamp-1">{b.pickupLocation}</span>
                  </p>
                  <p className="text-uber-gray600 flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-uber-gray500 shrink-0" />
                    <span className="line-clamp-1">{b.dropLocation}</span>
                  </p>
                </div>

                <div className="text-xs text-uber-gray600 flex flex-wrap gap-4 pt-1">
                  <span>
                    Cab: <strong className="text-black">{b.cab?.model}</strong> ({b.cab?.vehicleNumber})
                  </span>
                  {b.driver && (
                    <span>
                      Driver: <strong className="text-black">{b.driver.name}</strong> ({b.driver.phone})
                    </span>
                  )}
                  <span>Distance: {b.distanceKm} km</span>
                </div>
              </div>

              <div className="flex flex-col items-start md:items-end gap-2.5 shrink-0">
                <div className="text-right">
                  <p className="text-xl font-bold">₹{b.finalFare ?? b.estimatedFare}</p>
                  {b.payment ? (
                    <span className="text-xs font-medium text-uber-green">
                      Paid ({b.payment.paymentMethod} · {b.payment.transactionId})
                    </span>
                  ) : (
                    b.status !== 'CANCELLED' && (
                      <span className="text-xs text-uber-gray500">Payment pending</span>
                    )
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {!b.payment && b.status !== 'CANCELLED' && (
                    <button
                      type="button"
                      onClick={() => handlePay(b)}
                      className="px-3.5 py-2 rounded-lg bg-black text-white text-xs font-medium flex items-center gap-1.5 hover:bg-uber-gray800"
                    >
                      <CreditCard className="w-3.5 h-3.5" /> Pay Now
                    </button>
                  )}

                  {['CONFIRMED', 'DRIVER_ASSIGNED'].includes(b.status) && (
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus(b.id, 'IN_PROGRESS')}
                      className="px-3.5 py-2 rounded-lg bg-uber-gray100 hover:bg-uber-gray200 text-xs font-medium flex items-center gap-1"
                    >
                      <Play className="w-3.5 h-3.5" /> Start Trip
                    </button>
                  )}

                  {b.status === 'IN_PROGRESS' && (
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus(b.id, 'COMPLETED')}
                      className="px-3.5 py-2 rounded-lg bg-uber-green text-white text-xs font-medium flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Complete Trip
                    </button>
                  )}

                  {!['COMPLETED', 'CANCELLED'].includes(b.status) && (
                    <button
                      type="button"
                      onClick={() => handleCancel(b.id)}
                      className="px-3.5 py-2 rounded-lg border border-red-200 text-uber-red hover:bg-red-50 text-xs font-medium flex items-center gap-1"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Cancel
                    </button>
                  )}

                  {b.status === 'COMPLETED' && !b.feedback && (
                    <button
                      type="button"
                      onClick={() => setRatingModal(b)}
                      className="px-3.5 py-2 rounded-lg bg-uber-gray100 hover:bg-uber-gray200 text-xs font-semibold flex items-center gap-1"
                    >
                      <Star className="w-3.5 h-3.5" /> Rate Driver
                    </button>
                  )}

                  {b.feedback && (
                    <span className="px-3 py-1.5 rounded-lg bg-uber-gray100 text-xs font-medium flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-black" /> {b.feedback.rating}/5 Rated
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* FEEDBACK & RATING MODAL */}
      {ratingModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-[1100]">
          <form
            onSubmit={handleSubmitFeedback}
            className="bg-white rounded-2xl p-6 w-full max-w-md space-y-4 shadow-2xl"
          >
            <h2 className="text-xl font-bold">Rate your trip</h2>
            <p className="text-xs text-uber-gray600">
              Driver: {ratingModal.driver?.name || 'Assigned Driver'}
            </p>

            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRatingValue(n)}
                  className={`p-2.5 rounded-lg border ${
                    ratingValue >= n ? 'bg-black text-white border-black' : 'bg-white text-gray-400 border-gray-200'
                  }`}
                >
                  <Star className="w-5 h-5 fill-current" />
                </button>
              ))}
            </div>

            <textarea
              rows={3}
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              placeholder="Share feedback about your ride..."
              className="uber-input"
            />

            <div className="flex gap-2">
              <button type="submit" className="uber-btn-primary flex-1">
                Submit Rating
              </button>
              <button
                type="button"
                onClick={() => setRatingModal(null)}
                className="px-4 py-3 rounded-lg bg-uber-gray100 text-sm font-medium"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
