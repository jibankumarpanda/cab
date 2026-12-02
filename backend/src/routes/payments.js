const express = require('express');
const crypto = require('crypto');
const prisma = require('../lib/prisma');
const { requireAuth } = require('../middleware/auth');
const { createNotification } = require('../utils/notifications');

const router = express.Router();

// 10. Payment Management
router.post('/', requireAuth, async (req, res) => {
  try {
    const { bookingId, paymentMethod, amount, transactionDetails } = req.body;
    if (!bookingId || !paymentMethod || amount === undefined) {
      return res.status(400).json({ error: 'bookingId, paymentMethod, and amount are required' });
    }

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { payment: true },
    });

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    if (booking.userId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Unauthorized payment attempt' });
    }
    if (booking.status === 'CANCELLED') {
      return res.status(400).json({ error: 'Cannot pay for a cancelled booking' });
    }
    if (booking.payment) {
      return res.status(409).json({ error: 'Payment has already been completed for this booking' });
    }

    const expectedFare = booking.finalFare ?? booking.estimatedFare;
    if (Math.round(Number(amount)) !== Math.round(expectedFare)) {
      return res.status(400).json({
        error: `Payment amount (${amount}) does not match booking fare (${expectedFare})`,
      });
    }

    const transactionId = `TXN-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;

    const payment = await prisma.payment.create({
      data: {
        bookingId: booking.id,
        userId: req.user.id,
        amount: expectedFare,
        paymentMethod,
        paymentStatus: 'SUCCESS',
        transactionId,
        transactionDetails: transactionDetails || `${paymentMethod} payment`,
      },
    });

    await createNotification({
      userId: req.user.id,
      bookingId: booking.id,
      type: 'PAYMENT_COMPLETED',
      title: 'Payment Successful',
      message: `Paid ₹${expectedFare} via ${paymentMethod}. Ref: ${transactionId}`,
    });

    return res.status(201).json({
      message: 'Payment processed successfully',
      payment,
    });
  } catch (err) {
    console.error('Payment error:', err);
    return res.status(500).json({ error: 'Payment processing failed' });
  }
});

router.get('/my', requireAuth, async (req, res) => {
  try {
    const payments = await prisma.payment.findMany({
      where: { userId: req.user.id },
      include: { booking: true },
      orderBy: { createdAt: 'desc' },
    });
    return res.json({ payments });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to load payment history' });
  }
});

module.exports = router;
