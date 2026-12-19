// Match OrderPricing.java. Work in whole paise and round each charge once.
export const offers = new Map([
  ['WELCOME50', '50% off up to ₹100'],
  ['QUICKEATS', 'Up to ₹50 off'],
  ['FREEDEL', 'Free delivery'],
]);

export function calculateOrder(items, code = '', tip = 0) {
  if (code && !offers.has(code)) throw new Error('Unknown coupon');
  if (!Number.isFinite(tip) || tip < 0) throw new Error('Invalid tip');
  const subtotal = items.reduce((sum, item) => {
    if (!Number.isFinite(item.price) || item.price <= 0 ||
        !Number.isSafeInteger(item.quantity) || item.quantity < 1) {
      throw new Error('Invalid cart item');
    }
    return sum + Math.round(item.price * 100) * item.quantity;
  }, 0);
  const discount = code === 'WELCOME50' ? Math.min(Math.round(subtotal / 2), 10000)
    : code === 'QUICKEATS' ? Math.min(subtotal, 5000) : 0;
  const delivery = !subtotal || subtotal >= 29900 || code === 'FREEDEL' ? 0 : 2900;
  const packaging = subtotal ? 1200 : 0;
  const tax = Math.round(subtotal / 20);
  const gratuity = subtotal ? Math.round(tip * 100) : 0;
  return {
    itemTotal: subtotal / 100,
    deliveryFee: delivery / 100,
    packagingCharge: packaging / 100,
    gstTax: tax / 100,
    tip: gratuity / 100,
    discount: discount / 100,
    grandTotal: (subtotal + delivery + packaging + tax + gratuity - discount) / 100,
  };
}
