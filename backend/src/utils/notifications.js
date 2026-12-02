const prisma = require('../lib/prisma');

async function createNotification({ userId, bookingId = null, type, title, message }) {
  try {
    return await prisma.notification.create({
      data: { userId, bookingId, type, title, message },
    });
  } catch (err) {
    console.error('Notification delivery failed:', err.message);
    return null;
  }
}

module.exports = { createNotification };
