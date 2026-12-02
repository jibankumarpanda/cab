const express = require('express');
const prisma = require('../lib/prisma');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth, requireAdmin);

// 14. Admin Dashboard and Report Generation
router.get('/reports', async (req, res) => {
  try {
    const { fromDate, toDate } = req.query;
    const dateFilter = {};
    if (fromDate || toDate) {
      dateFilter.createdAt = {};
      if (fromDate) dateFilter.createdAt.gte = new Date(fromDate);
      if (toDate) {
        const end = new Date(toDate);
        end.setHours(23, 59, 59, 999);
        dateFilter.createdAt.lte = end;
      }
    }

    const [
      totalUsers,
      totalDrivers,
      totalCabs,
      busyCabs,
      bookings,
      payments,
      feedbacks,
    ] = await Promise.all([
      prisma.user.count({ where: { role: 'USER' } }),
      prisma.driver.count(),
      prisma.cab.count(),
      prisma.cab.count({ where: { availabilityStatus: 'BUSY' } }),
      prisma.booking.findMany({
        where: dateFilter,
        include: {
          user: { select: { id: true, name: true, email: true, phone: true } },
          cab: true,
          driver: true,
          payment: true,
          feedback: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.payment.findMany({
        where: { ...dateFilter, paymentStatus: 'SUCCESS' },
      }),
      prisma.feedback.findMany({
        where: dateFilter,
        include: {
          user: { select: { name: true } },
          driver: { select: { name: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
    ]);

    const totalBookings = bookings.length;
    const cancelledBookings = bookings.filter((b) => b.status === 'CANCELLED').length;
    const completedBookings = bookings.filter((b) => b.status === 'COMPLETED').length;
    const totalRevenue = payments.reduce((sum, p) => sum + p.amount, 0);
    const vehicleUtilizationPct = totalCabs > 0 ? Math.round((busyCabs / totalCabs) * 100) : 0;

    return res.json({
      summary: {
        totalUsers,
        totalDrivers,
        totalCabs,
        busyCabs,
        vehicleUtilizationPct,
        totalBookings,
        completedBookings,
        cancelledBookings,
        totalRevenue,
      },
      bookings,
      feedbacks,
    });
  } catch (err) {
    console.error('Admin reports error:', err);
    return res.status(500).json({ error: 'Failed to generate admin report' });
  }
});

router.get('/users', async (_req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        accountStatus: true,
        createdAt: true,
        _count: { select: { bookings: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return res.json({ users });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch users' });
  }
});

router.patch('/users/:id/status', async (req, res) => {
  try {
    const { accountStatus } = req.body;
    if (!['ACTIVE', 'SUSPENDED'].includes(accountStatus)) {
      return res.status(400).json({ error: 'Invalid accountStatus' });
    }
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: { accountStatus },
      select: { id: true, name: true, email: true, accountStatus: true },
    });
    return res.json({ user });
  } catch (err) {
    return res.status(400).json({ error: 'Failed to update user status' });
  }
});

module.exports = router;
