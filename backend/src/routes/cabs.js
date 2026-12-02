const express = require('express');
const prisma = require('../lib/prisma');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { haversineDistanceKm, calculateFare, CAB_TIER_META } = require('../utils/fare');

const router = express.Router();

// 3. Cab Search & 5. Fare Calculation
router.get('/search', async (req, res) => {
  try {
    const {
      pickupLat,
      pickupLng,
      dropLat,
      dropLng,
      distanceKm,
      cabType,
    } = req.query;

    let computedDistance = Number(distanceKm);
    if (!Number.isFinite(computedDistance) || computedDistance <= 0) {
      const pLat = Number(pickupLat);
      const pLng = Number(pickupLng);
      const dLat = Number(dropLat);
      const dLng = Number(dropLng);
      if ([pLat, pLng, dLat, dLng].every(Number.isFinite)) {
        computedDistance = haversineDistanceKm(pLat, pLng, dLat, dLng);
      } else {
        computedDistance = 5.0;
      }
    }

    const where = {
      availabilityStatus: 'AVAILABLE',
    };
    if (cabType && cabType !== 'ALL') {
      where.cabType = cabType;
    }

    const cabs = await prisma.cab.findMany({
      where,
      include: {
        drivers: {
          where: { availabilityStatus: 'AVAILABLE' },
          select: { id: true, name: true, phone: true, ratingAvg: true },
          take: 1,
        },
      },
      orderBy: { baseFare: 'asc' },
    });

    const results = cabs.map((cab) => {
      const fare = calculateFare(cab, computedDistance);
      const meta = CAB_TIER_META[cab.cabType] || {};
      return {
        ...cab,
        tierLabel: meta.label || cab.cabType,
        tagline: meta.tagline || '',
        etaMin: meta.etaMin || 4,
        distanceKm: computedDistance,
        fareBreakdown: fare,
        estimatedFare: fare.totalFare,
        availableDriver: cab.drivers[0] || null,
      };
    });

    return res.json({
      distanceKm: computedDistance,
      durationMin: Math.max(5, Math.round(computedDistance * 2.5)),
      cabs: results,
    });
  } catch (err) {
    console.error('Cab search error:', err);
    return res.status(500).json({ error: 'Failed to search cabs' });
  }
});

// List all cabs (Admin / overview)
router.get('/', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const cabs = await prisma.cab.findMany({
      include: { drivers: true },
      orderBy: { createdAt: 'desc' },
    });
    return res.json({ cabs });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch cabs' });
  }
});

// 7. Cab Management (Admin)
router.post('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { vehicleNumber, cabType, model, seatingCapacity, baseFare, perKmRate, availabilityStatus } = req.body;
    if (!vehicleNumber || !cabType || !model || !seatingCapacity || !baseFare || !perKmRate) {
      return res.status(400).json({ error: 'All cab fields are required' });
    }

    const existing = await prisma.cab.findUnique({ where: { vehicleNumber: vehicleNumber.trim().toUpperCase() } });
    if (existing) {
      return res.status(409).json({ error: 'Vehicle number already exists' });
    }

    const cab = await prisma.cab.create({
      data: {
        vehicleNumber: vehicleNumber.trim().toUpperCase(),
        cabType,
        model: model.trim(),
        seatingCapacity: Number(seatingCapacity),
        baseFare: Number(baseFare),
        perKmRate: Number(perKmRate),
        availabilityStatus: availabilityStatus || 'AVAILABLE',
      },
    });
    return res.status(201).json({ cab });
  } catch (err) {
    console.error('Create cab error:', err);
    return res.status(500).json({ error: 'Failed to create cab' });
  }
});

router.patch('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { vehicleNumber, cabType, model, seatingCapacity, baseFare, perKmRate, availabilityStatus } = req.body;
    const cab = await prisma.cab.update({
      where: { id: req.params.id },
      data: {
        ...(vehicleNumber && { vehicleNumber: vehicleNumber.trim().toUpperCase() }),
        ...(cabType && { cabType }),
        ...(model && { model: model.trim() }),
        ...(seatingCapacity !== undefined && { seatingCapacity: Number(seatingCapacity) }),
        ...(baseFare !== undefined && { baseFare: Number(baseFare) }),
        ...(perKmRate !== undefined && { perKmRate: Number(perKmRate) }),
        ...(availabilityStatus && { availabilityStatus }),
      },
    });
    return res.json({ cab });
  } catch (err) {
    return res.status(400).json({ error: 'Failed to update cab' });
  }
});

router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    await prisma.cab.delete({ where: { id: req.params.id } });
    return res.json({ message: 'Cab removed successfully' });
  } catch (err) {
    return res.status(400).json({ error: 'Cannot delete cab with active bookings' });
  }
});

module.exports = router;
