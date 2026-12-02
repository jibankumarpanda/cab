const express = require('express');
const prisma = require('../lib/prisma');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// 6. Driver Management (Admin)
router.get('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { q } = req.query;
    const where = q
      ? {
          OR: [
            { name: { contains: String(q), mode: 'insensitive' } },
            { phone: { contains: String(q), mode: 'insensitive' } },
            { licenseNumber: { contains: String(q), mode: 'insensitive' } },
          ],
        }
      : {};

    const drivers = await prisma.driver.findMany({
      where,
      include: { cab: true },
      orderBy: { createdAt: 'desc' },
    });
    return res.json({ drivers });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch drivers' });
  }
});

router.post('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { name, phone, licenseNumber, cabId, availabilityStatus } = req.body;
    if (!name || !phone || !licenseNumber) {
      return res.status(400).json({ error: 'Driver name, phone, and license number are required' });
    }

    const existing = await prisma.driver.findFirst({
      where: {
        OR: [{ phone: phone.trim() }, { licenseNumber: licenseNumber.trim().toUpperCase() }],
      },
    });
    if (existing) {
      return res.status(409).json({ error: 'Driver phone or license number already exists' });
    }

    const driver = await prisma.driver.create({
      data: {
        name: name.trim(),
        phone: phone.trim(),
        licenseNumber: licenseNumber.trim().toUpperCase(),
        cabId: cabId || null,
        availabilityStatus: availabilityStatus || 'AVAILABLE',
      },
      include: { cab: true },
    });
    return res.status(201).json({ driver });
  } catch (err) {
    console.error('Create driver error:', err);
    return res.status(500).json({ error: 'Failed to create driver' });
  }
});

router.patch('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { name, phone, licenseNumber, cabId, availabilityStatus } = req.body;
    const driver = await prisma.driver.update({
      where: { id: req.params.id },
      data: {
        ...(name && { name: name.trim() }),
        ...(phone && { phone: phone.trim() }),
        ...(licenseNumber && { licenseNumber: licenseNumber.trim().toUpperCase() }),
        ...(cabId !== undefined && { cabId: cabId || null }),
        ...(availabilityStatus && { availabilityStatus }),
      },
      include: { cab: true },
    });
    return res.json({ driver });
  } catch (err) {
    return res.status(400).json({ error: 'Failed to update driver' });
  }
});

router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    await prisma.driver.delete({ where: { id: req.params.id } });
    return res.json({ message: 'Driver removed successfully' });
  } catch (err) {
    return res.status(400).json({ error: 'Failed to delete driver' });
  }
});

module.exports = router;
