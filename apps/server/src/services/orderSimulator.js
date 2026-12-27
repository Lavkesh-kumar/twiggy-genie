const CANCELLABLE_STATUSES = ['PLACED', 'ACCEPTED'];

function simulateStatus(createdAt, etaMinutes) {
  const elapsed = (Date.now() - new Date(createdAt).getTime()) / 60_000;
  if (elapsed < 2)                return 'PLACED';
  if (elapsed < 5)                return 'ACCEPTED';
  if (elapsed < etaMinutes - 5)   return 'PREPARING';
  if (elapsed < etaMinutes)       return 'OUT_FOR_DELIVERY';
  return 'DELIVERED';
}

module.exports = { simulateStatus, CANCELLABLE_STATUSES };
