const express = require('express');
const prisma = require('../lib/prisma');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// 12. Feedback and Rating
router.post('/', requireAuth, async (req, res) => {
  try {
    const { bookingId, rating, comments } = req.body;
    const numericRating = Number(rating);

    if (!bookingId || !Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ error: 'Booking ID and an integer rating between 1 and 5 are required' });
    }

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { feedback: true },
    });

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    if (booking.userId !== req.user.id) {
      return res.status(403).json({ error: 'You can only rate your own booking' });
    }
    if (booking.status !== 'COMPLETED') {
      return res.status(400).json({ error: 'Feedback can only be submitted after journey completion' });
    }
    if (booking.feedback) {
      return res.status(409).json({ error: 'Feedback already submitted for this booking' });
    }

    const feedback = await prisma.$transaction(async (tx) => {
      const created = await tx.feedback.create({
        data: {
          userId: req.user.id,
          bookingId: booking.id,
          driverId: booking.driverId,
          rating: numericRating,
          comments: comments ? String(comments).trim() : null,
        },
      });

      if (booking.driverId) {
        const agg = await tx.feedback.aggregate({
          where: { driverId: booking.driverId },
          _avg: { rating: true },
        });
        if (agg._avg.rating) {
          await tx.driver.update({
            where: { id: booking.driverId },
            data: { ratingAvg: Math.round(agg._avg.rating * 10) / 10 },
          });
        }
      }

      return created;
    });

    return res.status(201).json({ message: 'Thank you for your feedback', feedback });
  } catch (err) {
    console.error('Feedback error:', err);
    return res.status(500).json({ error: 'Failed to submit feedback' });
  }
});

module.exports = router;
