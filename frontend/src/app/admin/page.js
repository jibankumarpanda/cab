'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { BarChart3, Car, Users, IndianRupee, Plus, Trash2, Search, Pencil } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

export default function AdminPage() {
  const { user, loading: authLoading } = useAuth();
  const [tab, setTab] = useState('reports');
  const [report, setReport] = useState(null);
  const [cabs, setCabs] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [users, setUsers] = useState([]);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [driverQuery, setDriverQuery] = useState('');
  const [error, setError] = useState('');

  const [newCab, setNewCab] = useState({
    vehicleNumber: '',
    cabType: 'GO',
    model: '',
    seatingCapacity: 4,
    baseFare: 50,
    perKmRate: 14,
  });
  const [editingCab, setEditingCab] = useState(null);

  const [newDriver, setNewDriver] = useState({
    name: '',
    phone: '',
    licenseNumber: '',
    cabId: '',
  });
  const [editingDriver, setEditingDriver] = useState(null);

  const loadAll = useCallback(async () => {
    if (!user || user.role !== 'ADMIN') return;
    setError('');
    try {
      const qs = new URLSearchParams();
      if (fromDate) qs.set('fromDate', fromDate);
      if (toDate) qs.set('toDate', toDate);

      const drvQs = driverQuery.trim() ? `?q=${encodeURIComponent(driverQuery.trim())}` : '';

      const [repData, cabData, drvData, usrData] = await Promise.all([
        apiRequest(`/api/admin/reports?${qs.toString()}`),
        apiRequest('/api/cabs'),
        apiRequest(`/api/drivers${drvQs}`),
        apiRequest('/api/admin/users'),
      ]);

      setReport(repData);
      setCabs(cabData.cabs || []);
      setDrivers(drvData.drivers || []);
      setUsers(usrData.users || []);
    } catch (err) {
      setError(err.message);
    }
  }, [user, fromDate, toDate, driverQuery]);

  useEffect(() => {
    if (!authLoading && user?.role === 'ADMIN') {
      loadAll();
    }
  }, [authLoading, user, loadAll]);

  const handleSaveCab = async (e) => {
    e.preventDefault();
    try {
      if (editingCab) {
        await apiRequest(`/api/cabs/${editingCab}`, {
          method: 'PATCH',
          body: JSON.stringify(newCab),
        });
        setEditingCab(null);
      } else {
        await apiRequest('/api/cabs', {
          method: 'POST',
          body: JSON.stringify(newCab),
        });
      }
      setNewCab({ vehicleNumber: '', cabType: 'GO', model: '', seatingCapacity: 4, baseFare: 50, perKmRate: 14 });
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCabStatusChange = async (cabId, availabilityStatus) => {
    try {
      await apiRequest(`/api/cabs/${cabId}`, {
        method: 'PATCH',
        body: JSON.stringify({ availabilityStatus }),
      });
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteCab = async (id) => {
    try {
      await apiRequest(`/api/cabs/${id}`, { method: 'DELETE' });
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSaveDriver = async (e) => {
    e.preventDefault();
    try {
      if (editingDriver) {
        await apiRequest(`/api/drivers/${editingDriver}`, {
          method: 'PATCH',
          body: JSON.stringify(newDriver),
        });
        setEditingDriver(null);
      } else {
        await apiRequest('/api/drivers', {
          method: 'POST',
          body: JSON.stringify(newDriver),
        });
      }
      setNewDriver({ name: '', phone: '', licenseNumber: '', cabId: '' });
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDriverUpdate = async (driverId, patch) => {
    try {
      await apiRequest(`/api/drivers/${driverId}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteDriver = async (id) => {
    try {
      await apiRequest(`/api/drivers/${id}`, { method: 'DELETE' });
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAssignDriver = async (bookingId, driverId) => {
    if (!driverId) return;
    try {
      await apiRequest(`/api/bookings/${bookingId}/assign-driver`, {
        method: 'POST',
        body: JSON.stringify({ driverId }),
      });
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggleUserStatus = async (u) => {
    try {
      await apiRequest(`/api/admin/users/${u.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          accountStatus: u.accountStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE',
        }),
      });
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  if (authLoading) {
    return <div className="max-w-[1280px] mx-auto px-6 py-12 text-sm">Loading...</div>;
  }

  if (!user || user.role !== 'ADMIN') {
    return (
      <div className="max-w-[1280px] mx-auto px-6 py-16 text-center space-y-4">
        <h1 className="text-3xl font-bold">Administrator Access Required</h1>
        <p className="text-sm text-uber-gray600">
          Log in with an Admin account (e.g., admin@uberclone.com / admin123) to access fleet management and reports.
        </p>
        <Link href="/login" className="uber-btn-primary inline-block">
          Go to Login
        </Link>
      </div>
    );
  }

  const summary = report?.summary || {};
  const availableDrivers = drivers.filter((d) => d.availabilityStatus === 'AVAILABLE');

  return (
    <div className="max-w-[1280px] mx-auto px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard &amp; Reports</h1>
          <p className="text-sm text-uber-gray600">Manage cabs, drivers, assignments, users, and revenue analytics.</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'reports', label: 'Reports & Bookings' },
            { id: 'cabs', label: 'Cabs' },
            { id: 'drivers', label: 'Drivers' },
            { id: 'users', label: 'Users' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
                tab === item.id ? 'bg-black text-white' : 'bg-uber-gray100 text-black hover:bg-uber-gray200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-uber-red text-sm rounded-xl px-4 py-3">
          {error}
        </div>
      )}

      {/* KPI CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-uber-gray100 rounded-2xl p-5">
          <div className="flex items-center justify-between text-uber-gray600 text-xs font-medium">
            <span>Total Revenue</span>
            <IndianRupee className="w-4 h-4 text-black" />
          </div>
          <p className="text-2xl font-bold mt-2">₹{summary.totalRevenue ?? 0}</p>
        </div>

        <div className="bg-uber-gray100 rounded-2xl p-5">
          <div className="flex items-center justify-between text-uber-gray600 text-xs font-medium">
            <span>Total Bookings</span>
            <BarChart3 className="w-4 h-4 text-black" />
          </div>
          <p className="text-2xl font-bold mt-2">{summary.totalBookings ?? 0}</p>
          <p className="text-[11px] text-uber-gray500 mt-1">
            {summary.completedBookings ?? 0} completed · {summary.cancelledBookings ?? 0} cancelled
          </p>
        </div>

        <div className="bg-uber-gray100 rounded-2xl p-5">
          <div className="flex items-center justify-between text-uber-gray600 text-xs font-medium">
            <span>Vehicle Utilization</span>
            <Car className="w-4 h-4 text-black" />
          </div>
          <p className="text-2xl font-bold mt-2">{summary.vehicleUtilizationPct ?? 0}%</p>
          <p className="text-[11px] text-uber-gray500 mt-1">
            {summary.busyCabs ?? 0} of {summary.totalCabs ?? 0} cabs active
          </p>
        </div>

        <div className="bg-uber-gray100 rounded-2xl p-5">
          <div className="flex items-center justify-between text-uber-gray600 text-xs font-medium">
            <span>Registered Riders &amp; Drivers</span>
            <Users className="w-4 h-4 text-black" />
          </div>
          <p className="text-2xl font-bold mt-2">
            {summary.totalUsers ?? 0} / {summary.totalDrivers ?? 0}
          </p>
        </div>
      </div>

      {/* TAB: REPORTS & BOOKINGS (with Manual Driver Assignment) */}
      {tab === 'reports' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="font-semibold">Filter report by date:</span>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="bg-uber-gray100 px-3 py-2 rounded-lg"
            />
            <span>to</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="bg-uber-gray100 px-3 py-2 rounded-lg"
            />
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-uber-gray100 text-uber-gray600 uppercase">
                <tr>
                  <th className="p-3.5">Booking</th>
                  <th className="p-3.5">Rider</th>
                  <th className="p-3.5">Route</th>
                  <th className="p-3.5">Cab / Driver</th>
                  <th className="p-3.5">Assign Driver</th>
                  <th className="p-3.5">Fare</th>
                  <th className="p-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(report?.bookings || []).map((b) => (
                  <tr key={b.id}>
                    <td className="p-3.5 font-mono">#{b.id.slice(-6).toUpperCase()}</td>
                    <td className="p-3.5">
                      <p className="font-semibold">{b.user?.name}</p>
                      <p className="text-uber-gray500">{b.user?.phone}</p>
                    </td>
                    <td className="p-3.5 max-w-xs">
                      <p className="truncate">{b.pickupLocation}</p>
                      <p className="text-uber-gray500 truncate">→ {b.dropLocation}</p>
                    </td>
                    <td className="p-3.5">
                      <p className="font-medium">{b.cab?.vehicleNumber}</p>
                      <p className="text-uber-gray500">{b.driver?.name || 'Unassigned'}</p>
                    </td>
                    <td className="p-3.5">
                      {!['COMPLETED', 'CANCELLED'].includes(b.status) ? (
                        <select
                          value=""
                          onChange={(e) => handleAssignDriver(b.id, e.target.value)}
                          className="bg-uber-gray100 px-2.5 py-1.5 rounded-lg text-xs font-medium"
                        >
                          <option value="">
                            {b.driver ? 'Reassign...' : 'Assign driver...'}
                          </option>
                          {availableDrivers.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name} ({d.ratingAvg.toFixed(1)}★)
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-uber-gray500">—</span>
                      )}
                    </td>
                    <td className="p-3.5 font-bold">₹{b.finalFare ?? b.estimatedFare}</td>
                    <td className="p-3.5">
                      <span className="px-2.5 py-1 rounded-full bg-uber-gray100 font-semibold">
                        {b.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: CABS MANAGEMENT (Add, Edit, Status Toggle, Remove) */}
      {tab === 'cabs' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveCab}
            className="lg:col-span-4 bg-uber-gray100 rounded-2xl p-5 space-y-3 h-fit"
          >
            <h2 className="font-bold text-base flex items-center gap-2">
              {editingCab ? <Pencil className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              {editingCab ? 'Edit Cab' : 'Add New Cab'}
            </h2>
            <input
              required
              placeholder="Vehicle Number (e.g. WB-02-AB-1234)"
              value={newCab.vehicleNumber}
              onChange={(e) => setNewCab({ ...newCab, vehicleNumber: e.target.value })}
              className="uber-input bg-white"
            />
            <select
              value={newCab.cabType}
              onChange={(e) => setNewCab({ ...newCab, cabType: e.target.value })}
              className="uber-input bg-white"
            >
              <option value="MOTO">CAB Moto</option>
              <option value="AUTO">CAB Auto</option>
              <option value="GO">CAB Go</option>
              <option value="PREMIER">Premier</option>
              <option value="XL">CAB XL</option>
            </select>
            <input
              required
              placeholder="Model (e.g. Hyundai Sonata)"
              value={newCab.model}
              onChange={(e) => setNewCab({ ...newCab, model: e.target.value })}
              className="uber-input bg-white"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                required
                placeholder="Seats"
                value={newCab.seatingCapacity}
                onChange={(e) => setNewCab({ ...newCab, seatingCapacity: Number(e.target.value) })}
                className="uber-input bg-white"
              />
              <input
                type="number"
                required
                placeholder="Base ₹"
                value={newCab.baseFare}
                onChange={(e) => setNewCab({ ...newCab, baseFare: Number(e.target.value) })}
                className="uber-input bg-white"
              />
              <input
                type="number"
                required
                placeholder="₹/km"
                value={newCab.perKmRate}
                onChange={(e) => setNewCab({ ...newCab, perKmRate: Number(e.target.value) })}
                className="uber-input bg-white"
              />
            </div>
            <div className="flex gap-2">
              <button type="submit" className="uber-btn-primary flex-1">
                {editingCab ? 'Update Cab' : 'Save Cab'}
              </button>
              {editingCab && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCab(null);
                    setNewCab({ vehicleNumber: '', cabType: 'GO', model: '', seatingCapacity: 4, baseFare: 50, perKmRate: 14 });
                  }}
                  className="px-4 py-2 rounded-lg bg-white text-xs font-semibold"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-8 bg-white border border-gray-200 rounded-2xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-uber-gray100 text-uber-gray600 uppercase">
                <tr>
                  <th className="p-3.5">Vehicle</th>
                  <th className="p-3.5">Type</th>
                  <th className="p-3.5">Seats</th>
                  <th className="p-3.5">Rates</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {cabs.map((c) => (
                  <tr key={c.id}>
                    <td className="p-3.5">
                      <p className="font-bold">{c.model}</p>
                      <p className="text-uber-gray500">{c.vehicleNumber}</p>
                    </td>
                    <td className="p-3.5 font-semibold">{c.cabType}</td>
                    <td className="p-3.5">{c.seatingCapacity}</td>
                    <td className="p-3.5">₹{c.baseFare} + ₹{c.perKmRate}/km</td>
                    <td className="p-3.5">
                      <select
                        value={c.availabilityStatus}
                        onChange={(e) => handleCabStatusChange(c.id, e.target.value)}
                        className="bg-uber-gray100 px-2.5 py-1 rounded-full font-semibold"
                      >
                        <option value="AVAILABLE">AVAILABLE</option>
                        <option value="BUSY">BUSY</option>
                        <option value="MAINTENANCE">MAINTENANCE</option>
                      </select>
                    </td>
                    <td className="p-3.5 flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCab(c.id);
                          setNewCab({
                            vehicleNumber: c.vehicleNumber,
                            cabType: c.cabType,
                            model: c.model,
                            seatingCapacity: c.seatingCapacity,
                            baseFare: c.baseFare,
                            perKmRate: c.perKmRate,
                          });
                        }}
                        className="text-black hover:underline flex items-center gap-1"
                      >
                        <Pencil className="w-3.5 h-3.5" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCab(c.id)}
                        className="text-uber-red hover:underline flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: DRIVERS MANAGEMENT (Search, Add, Edit, Status/Cab Assignment, Remove) */}
      {tab === 'drivers' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2.5 bg-uber-gray100 rounded-xl px-3.5 py-2.5 max-w-md">
            <Search className="w-4 h-4 text-uber-gray600 shrink-0" />
            <input
              type="text"
              value={driverQuery}
              onChange={(e) => setDriverQuery(e.target.value)}
              placeholder="Search drivers by name, phone, or license..."
              className="w-full bg-transparent text-xs font-medium outline-none"
            />
          </div>

          <div className="grid lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleSaveDriver}
              className="lg:col-span-4 bg-uber-gray100 rounded-2xl p-5 space-y-3 h-fit"
            >
              <h2 className="font-bold text-base flex items-center gap-2">
                {editingDriver ? <Pencil className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                {editingDriver ? 'Edit Driver' : 'Add New Driver'}
              </h2>
              <input
                required
                placeholder="Driver Name"
                value={newDriver.name}
                onChange={(e) => setNewDriver({ ...newDriver, name: e.target.value })}
                className="uber-input bg-white"
              />
              <input
                required
                placeholder="Phone Number"
                value={newDriver.phone}
                onChange={(e) => setNewDriver({ ...newDriver, phone: e.target.value })}
                className="uber-input bg-white"
              />
              <input
                required
                placeholder="License Number"
                value={newDriver.licenseNumber}
                onChange={(e) => setNewDriver({ ...newDriver, licenseNumber: e.target.value })}
                className="uber-input bg-white"
              />
              <select
                value={newDriver.cabId}
                onChange={(e) => setNewDriver({ ...newDriver, cabId: e.target.value })}
                className="uber-input bg-white"
              >
                <option value="">Assign Cab (Optional)</option>
                {cabs.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.model} ({c.vehicleNumber})
                  </option>
                ))}
              </select>
              <div className="flex gap-2">
                <button type="submit" className="uber-btn-primary flex-1">
                  {editingDriver ? 'Update Driver' : 'Save Driver'}
                </button>
                {editingDriver && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingDriver(null);
                      setNewDriver({ name: '', phone: '', licenseNumber: '', cabId: '' });
                    }}
                    className="px-4 py-2 rounded-lg bg-white text-xs font-semibold"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="lg:col-span-8 bg-white border border-gray-200 rounded-2xl overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-uber-gray100 text-uber-gray600 uppercase">
                  <tr>
                    <th className="p-3.5">Driver</th>
                    <th className="p-3.5">License</th>
                    <th className="p-3.5">Assigned Cab</th>
                    <th className="p-3.5">Rating</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {drivers.map((d) => (
                    <tr key={d.id}>
                      <td className="p-3.5">
                        <p className="font-bold">{d.name}</p>
                        <p className="text-uber-gray500">{d.phone}</p>
                      </td>
                      <td className="p-3.5 font-mono">{d.licenseNumber}</td>
                      <td className="p-3.5">
                        <select
                          value={d.cabId || ''}
                          onChange={(e) => handleDriverUpdate(d.id, { cabId: e.target.value || null })}
                          className="bg-uber-gray100 px-2 py-1 rounded-lg font-medium"
                        >
                          <option value="">None</option>
                          {cabs.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.vehicleNumber}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="p-3.5 font-semibold">{d.ratingAvg.toFixed(1)} ★</td>
                      <td className="p-3.5">
                        <select
                          value={d.availabilityStatus}
                          onChange={(e) =>
                            handleDriverUpdate(d.id, { availabilityStatus: e.target.value })
                          }
                          className="bg-uber-gray100 px-2.5 py-1 rounded-full font-semibold"
                        >
                          <option value="AVAILABLE">AVAILABLE</option>
                          <option value="ON_TRIP">ON_TRIP</option>
                          <option value="OFFLINE">OFFLINE</option>
                        </select>
                      </td>
                      <td className="p-3.5 flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingDriver(d.id);
                            setNewDriver({
                              name: d.name,
                              phone: d.phone,
                              licenseNumber: d.licenseNumber,
                              cabId: d.cabId || '',
                            });
                          }}
                          className="text-black hover:underline flex items-center gap-1"
                        >
                          <Pencil className="w-3.5 h-3.5" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteDriver(d.id)}
                          className="text-uber-red hover:underline flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: USERS MANAGEMENT */}
      {tab === 'users' && (
        <div className="bg-white border border-gray-200 rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-uber-gray100 text-uber-gray600 uppercase">
              <tr>
                <th className="p-3.5">Name</th>
                <th className="p-3.5">Contact</th>
                <th className="p-3.5">Role</th>
                <th className="p-3.5">Trips</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="p-3.5 font-bold">{u.name}</td>
                  <td className="p-3.5">
                    <p>{u.email}</p>
                    <p className="text-uber-gray500">{u.phone}</p>
                  </td>
                  <td className="p-3.5">{u.role}</td>
                  <td className="p-3.5">{u._count?.bookings ?? 0}</td>
                  <td className="p-3.5 font-semibold">{u.accountStatus}</td>
                  <td className="p-3.5">
                    {u.role !== 'ADMIN' && (
                      <button
                        type="button"
                        onClick={() => handleToggleUserStatus(u)}
                        className="px-3 py-1.5 rounded-lg bg-uber-gray100 hover:bg-uber-gray200 font-medium"
                      >
                        {u.accountStatus === 'ACTIVE' ? 'Suspend' : 'Activate'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
