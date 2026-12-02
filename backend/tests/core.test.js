const test = require('node:test');
const assert = require('node:assert/strict');
const { haversineDistanceKm, calculateFare } = require('../src/utils/fare');
const { signToken } = require('../src/middleware/auth');

test('haversineDistanceKm computes realistic Kolkata route distance and clamps minimum', () => {
  // Park Street to NSCBI Airport (~14-16 km straight line)
  const dist = haversineDistanceKm(22.5513, 88.3526, 22.6547, 88.4467);
  assert.ok(dist >= 12 && dist <= 18, `Expected 12..18 km, got ${dist}`);

  // Same point clamps to 1.2 km minimum
  const minDist = haversineDistanceKm(22.5513, 88.3526, 22.5513, 88.3526);
  assert.equal(minDist, 1.2);
});

test('calculateFare computes base + distance + platform fee accurately', () => {
  const goCab = { cabType: 'GO', baseFare: 50, perKmRate: 14 };
  const fare = calculateFare(goCab, 10);
  assert.equal(fare.baseFare, 50);
  assert.equal(fare.distanceCharge, 140);
  assert.equal(fare.platformFee, 20);
  assert.equal(fare.totalFare, 210);
});

test('calculateFare throws on invalid distance or missing cab', () => {
  assert.throws(() => calculateFare(null, 5), /Valid cab and positive distance/);
  assert.throws(() => calculateFare({ cabType: 'GO', baseFare: 50, perKmRate: 14 }, 0), /Valid cab and positive distance/);
  assert.throws(() => calculateFare({ cabType: 'GO', baseFare: 50, perKmRate: 14 }, -3), /Valid cab and positive distance/);
});

test('signToken produces a 3-part JWT string', () => {
  const token = signToken({ id: 'u1', email: 'test@cab.com', role: 'USER' });
  assert.equal(token.split('.').length, 3);
});
