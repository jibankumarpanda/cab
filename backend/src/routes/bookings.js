const express = require('express');
const prisma = require('../lib/prisma');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { haversineDistanceKm, calculateFare } = require('../utils/fare');
const { createNotification } = require('../utils/notifications');

const router = express.Router();

// 4. Cab Booking & Automatic 8. Driver Assignment
router.post('/', requireAuth, async (req, res) => {
  try {
    const {
      cabId,
      pickupLocation,
      pickupLat,
      pickupLng,
      dropLocation,
      dropLat,
      dropLng,
      distanceKm,
      durationMin,
      travelDate,
      bookingTime,
    } = req.body;

    if (!cabId || !pickupLocation || !dropLocation || !travelDate || !bookingTime) {
      return res.status(400).json({ error: 'Pickup, dropoff, cab, travel date, and booking time are required' });
    }

    const pLat = Number.isFinite(Number(pickupLat)) ? Number(pickupLat) : 22.5513;
    const pLng = Number.isFinite(Number(pickupLng)) ? Number(pickupLng) : 88.3526;
    const dLat = Number.isFinite(Number(dropLat)) ? Number(dropLat) : 22.6547;
    const dLng = Number.isFinite(Number(dropLng)) ? Number(dropLng) : 88.4467;
    const minDist = haversineDistanceKm(pLat, pLng, dLat, dLng);
    const dist = Number(distanceKm) >= minDist ? Number(distanceKm) : minDist;
    const dur = Number(durationMin) > 0 ? Math.round(Number(durationMin)) : Math.max(5, Math.round(dist * 2.5));

    const result = await prisma.$transaction(
      async (tx) => {
        const claimed = await tx.cab.updateMany({
          where: { id: cabId, availabilityStatus: 'AVAILABLE' },
          data: { availabilityStatus: 'BUSY' },
        });
        if (claimed.count !== 1) {
          throw new Error('CAB_UNAVAILABLE');
        }

        const cab = await tx.cab.findUnique({ where: { id: cabId } });

        // Find an available driver (prefer driver linked to this cab, else any available driver)
        let driver = await tx.driver.findFirst({
          where: { cabId: cab.id, availabilityStatus: 'AVAILABLE' },
        });
        if (!driver) {
          driver = await tx.driver.findFirst({
            where: { availabilityStatus: 'AVAILABLE' },
          });
        }

        if (driver) {
          const driverClaim = await tx.driver.updateMany({
            where: { id: driver.id, availabilityStatus: 'AVAILABLE' },
            data: { availabilityStatus: 'ON_TRIP' },
          });
          if (driverClaim.count !== 1) {
            driver = null;
          }
        }

        const fare = calculateFare(cab, dist);
        const status = driver ? 'DRIVER_ASSIGNED' : 'CONFIRMED';

        return tx.booking.create({
          data: {
            userId: req.user.id,
            cabId: cab.id,
            driverId: driver ? driver.id : null,
            pickupLocation: pickupLocation.trim(),
            pickupLat: pLat,
            pickupLng: pLng,
            dropLocation: dropLocation.trim(),
            dropLat: dLat,
            dropLng: dLng,
            distanceKm: dist,
            durationMin: dur,
            travelDate,
            bookingTime,
            estimatedFare: fare.totalFare,
            finalFare: fare.totalFare,
            status,
          },
          include: {
            cab: true,
            driver: true,
            payment: true,
            feedback: true,
          },
        });
      },
      { maxWait: 15000, timeout: 20000 }
    );

    await createNotification({
      userId: req.user.id,
      bookingId: result.id,
      type: 'BOOKING_CONFIRMED',
      title: 'Ride Confirmed',
      message: result.driver
        ? `${result.driver.name} (${result.cab.model} · ${result.cab.vehicleNumber}) is assigned to your ride.`
        : `Your ${result.cab.model} booking is confirmed.`,
    });

    return res.status(201).json({
      message: 'Booking confirmed successfully',
      booking: result,
    });
  } catch (err) {
    if (err.message === 'CAB_UNAVAILABLE') {
      return res.status(409).json({ error: 'Selected cab is no longer available' });
    }
    console.error('Create booking error:', err);
    return res.status(500).json({
      error: 'Failed to create booking',
      details: process.env.NODE_ENV !== 'production' ? err.message : undefined,
    });
  }
});

// 11. Booking History (with optional date range)
router.get('/my', requireAuth, async (req, res) => {
  try {
    const { fromDate, toDate } = req.query;
    const where = { userId: req.user.id };

    if (fromDate || toDate) {
      where.createdAt = {};
      if (fromDate) where.createdAt.gte = new Date(fromDate);
      if (toDate) {
        const end = new Date(toDate);
        end.setHours(23, 59, 59, 999);
        where.createdAt.lte = end;
      }
    }

    const bookings = await prisma.booking.findMany({
      where,
      include: {
        cab: true,
        driver: true,
        payment: true,
        feedback: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    return res.json({ bookings });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load booking history' });
  }
});

// 9. Booking Cancellation (restores cab and driver availability)
router.post('/:id/cancel', requireAuth, async (req, res) => {
  try {
    const { reason } = req.body;
    const booking = await prisma.booking.findUnique({ where: { id: req.params.id } });

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    if (booking.userId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Booking does not belong to you' });
    }
    if (['COMPLETED', 'CANCELLED'].includes(booking.status)) {
      return res.status(400).json({ error: `Cannot cancel a ${booking.status.toLowerCase()} booking` });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const cancelled = await tx.booking.update({
        where: { id: booking.id },
        data: {
          status: 'CANCELLED',
          cancellationReason: reason || 'Cancelled by rider',
        },
        include: { cab: true, driver: true, payment: true, feedback: true },
      });

      await tx.cab.update({
        where: { id: booking.cabId },
        data: { availabilityStatus: 'AVAILABLE' },
      });

      if (booking.driverId) {
        await tx.driver.update({
          where: { id: booking.driverId },
          data: { availabilityStatus: 'AVAILABLE' },
        });
      }

      return cancelled;
    });

    await createNotification({
      userId: booking.userId,
      bookingId: booking.id,
      type: 'BOOKING_CANCELLED',
      title: 'Ride Cancelled',
      message: `Booking ${booking.id.slice(-6).toUpperCase()} has been cancelled.`,
    });

    return res.json({ message: 'Booking cancelled successfully', booking: updated });
  } catch (err) {
    console.error('Cancel booking error:', err);
    return res.status(500).json({ error: 'Failed to cancel booking' });
  }
});

// Update trip status (e.g. start / complete journey; frees cab & driver on completion)
router.patch('/:id/status', requireAuth, async (req, res) => {
  try {
    const { status } = req.body;
    const allowed = ['CONFIRMED', 'DRIVER_ASSIGNED', 'IN_PROGRESS', 'COMPLETED'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ error: 'Invalid booking status' });
    }

    const booking = await prisma.booking.findUnique({ where: { id: req.params.id } });
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    if (booking.userId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const nextBooking = await tx.booking.update({
        where: { id: booking.id },
        data: { status },
        include: { cab: true, driver: true, payment: true, feedback: true },
      });

      if (status === 'COMPLETED') {
        await tx.cab.update({
          where: { id: booking.cabId },
          data: { availabilityStatus: 'AVAILABLE' },
        });
        if (booking.driverId) {
          await tx.driver.update({
            where: { id: booking.driverId },
            data: { availabilityStatus: 'AVAILABLE' },
          });
        }
      }
      return nextBooking;
    });

    await createNotification({
      userId: booking.userId,
      bookingId: booking.id,
      type: 'JOURNEY_UPDATE',
      title: `Trip ${status.replace('_', ' ')}`,
      message: `Your trip status is now ${status.replace('_', ' ').toLowerCase()}.`,
    });

    return res.json({ booking: updated });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to update trip status' });
  }
});

// 8. Manual Driver Assignment (Admin)
router.post('/:id/assign-driver', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { driverId } = req.body;
    if (!driverId) {
      return res.status(400).json({ error: 'driverId is required' });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({ where: { id: req.params.id } });
      if (!booking) throw new Error('BOOKING_NOT_FOUND');

      const driver = await tx.driver.findUnique({ where: { id: driverId } });
      if (!driver || driver.availabilityStatus !== 'AVAILABLE') {
        throw new Error('DRIVER_UNAVAILABLE');
      }

      if (booking.driverId && booking.driverId !== driverId) {
        await tx.driver.update({
          where: { id: booking.driverId },
          data: { availabilityStatus: 'AVAILABLE' },
        });
      }

      await tx.driver.update({
        where: { id: driver.id },
        data: { availabilityStatus: 'ON_TRIP' },
      });

      return tx.booking.update({
        where: { id: booking.id },
        data: { driverId: driver.id, status: 'DRIVER_ASSIGNED' },
        include: { cab: true, driver: true, payment: true, feedback: true },
      });
    });

    await createNotification({
      userId: updated.userId,
      bookingId: updated.id,
      type: 'DRIVER_ASSIGNED',
      title: 'Driver Assigned',
      message: `${updated.driver.name} has been assigned to your ride.`,
    });

    return res.json({ booking: updated });
  } catch (err) {
    if (err.message === 'BOOKING_NOT_FOUND') return res.status(404).json({ error: 'Booking not found' });
    if (err.message === 'DRIVER_UNAVAILABLE') return res.status(409).json({ error: 'Driver is not available' });
    return res.status(500).json({ error: 'Failed to assign driver' });
  }
});

module.exports = router;
