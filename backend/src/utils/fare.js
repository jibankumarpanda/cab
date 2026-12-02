/**
 * Calculates distance using Haversine formula when road distance isn't provided,
 * and computes fare breakdown per cab category.
 */
function haversineDistanceKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.max(1.2, Math.round(R * c * 10) / 10);
}

const CAB_TIER_META = {
  MOTO: {
    label: 'CAB Moto',
    tagline: 'Affordable, quick bike rides',
    etaMin: 2,
    platformFee: 10,
  },
  AUTO: {
    label: 'CAB Auto',
    tagline: 'No bargaining, doorstep pickup',
    etaMin: 3,
    platformFee: 15,
  },
  GO: {
    label: 'CAB Go',
    tagline: 'Affordable compact rides',
    etaMin: 4,
    platformFee: 20,
  },
  PREMIER: {
    label: 'Premier',
    tagline: 'Comfortable sedans, top-rated drivers',
    etaMin: 5,
    platformFee: 30,
  },
  XL: {
    label: 'CAB XL',
    tagline: 'Spacious SUVs for groups up to 6',
    etaMin: 6,
    platformFee: 40,
  },
};

function calculateFare(cab, distanceKm, surgeMultiplier = 1) {
  if (!cab || !Number.isFinite(distanceKm) || distanceKm <= 0) {
    throw new Error('Valid cab and positive distance are required for fare calculation');
  }
  const meta = CAB_TIER_META[cab.cabType] || { platformFee: 20 };
  const distanceCharge = distanceKm * cab.perKmRate;
  const subtotal = (cab.baseFare + distanceCharge) * surgeMultiplier;
  const total = Math.round(subtotal + meta.platformFee);

  return {
    baseFare: cab.baseFare,
    distanceCharge: Math.round(distanceCharge),
    platformFee: meta.platformFee,
    surgeMultiplier,
    totalFare: total,
  };
}

module.exports = { haversineDistanceKm, calculateFare, CAB_TIER_META };
