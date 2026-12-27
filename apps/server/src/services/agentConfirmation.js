function isExplicitOrderConfirmation(message) {
  if (typeof message !== 'string') return false;
  const normalized = message.trim().toLowerCase().replace(/[.!?]+$/g, '').replace(/\s+/g, ' ');
  return /^(yes|y|yep|yeah|sure|confirm|confirmed|go ahead|do it|place it|place the order|yes,? please|yes,? place it|yes,? place the order)$/.test(normalized);
}

function wasConfirmationIdShown(confirmationId, history) {
  return typeof confirmationId === 'string'
    && Array.isArray(history)
    && history.some(entry => entry && entry.role === 'assistant'
      && typeof entry.content === 'string' && entry.content.includes(confirmationId));
}

module.exports = { isExplicitOrderConfirmation, wasConfirmationIdShown };
