import { Booking, Order, Product, SelectedVariants } from '../types';

export function isWhatsappConfigured(whatsappNumber: string): boolean {
  if (!whatsappNumber) return false;
  const trimmed = whatsappNumber.trim();
  if (
    trimmed === '' ||
    trimmed === 'WHATSAPP_NUMBER_HERE' ||
    trimmed.includes('HERE') ||
    trimmed.replace(/[^0-9]/g, '').length < 7
  ) {
    return false;
  }
  return true;
}

export function formatWhatsappUrl(whatsappNumber: string, message: string): string {
  const cleanDigits = whatsappNumber.replace(/[^0-9]/g, '');
  const encoded = encodeURIComponent(message);
  if (!isWhatsappConfigured(whatsappNumber)) {
    return `https://wa.me/?text=${encoded}`;
  }
  return `https://wa.me/${cleanDigits}?text=${encoded}`;
}

export function buildProductWhatsappMessage(
  product: Product,
  variants: SelectedVariants,
  calculatedPrice: number,
  intent = "I'd like to know more about availability."
): string {
  return `Hi Juollarshair, I'm interested in the ${product.name}, ${variants.length} length, ${variants.density} density, ${variants.laceType}, ${variants.colour} (${variants.capSize} cap) — £${calculatedPrice.toFixed(2)}. ${intent}`;
}

export function buildOrderWhatsappMessage(order: Order): string {
  const lines = order.items.map(
    (item) =>
      `• ${item.name} (${item.variants.length}, ${item.variants.density}, ${item.variants.laceType}, ${item.variants.colour}, Cap: ${item.variants.capSize}) × ${item.quantity} — £${(item.unitPrice * item.quantity).toFixed(2)}`
  );

  return [
    `Hi Juollarshair, I have placed an order on your website.`,
    ``,
    `Order Number: ${order.orderNumber}`,
    `Customer: ${order.customerName}`,
    `Phone: ${order.customerPhone}`,
    `UK Delivery: ${order.shippingAddress.addressLine1}, ${order.shippingAddress.city}, ${order.shippingAddress.postcode}`,
    ``,
    `Items:`,
    ...lines,
    ``,
    `Subtotal: £${order.subtotal.toFixed(2)}`,
    order.discountAmount ? `Discount: -£${order.discountAmount.toFixed(2)}` : null,
    `Delivery: £${order.deliveryFee.toFixed(2)}`,
    `Total: £${order.total.toFixed(2)}`,
    `Payment Method: ${order.paymentMethod}`,
    order.notes ? `Notes: ${order.notes}` : null,
    ``,
    `Please confirm next steps for my order.`,
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildBookingWhatsappMessage(booking: Booking): string {
  return [
    `Hi Juollarshair, I have requested an appointment booking.`,
    ``,
    `Booking Reference: ${booking.bookingRef}`,
    `Service: ${booking.serviceName}${booking.servicePrice ? ` (£${booking.servicePrice.toFixed(2)})` : ''}`,
    `Preferred Date: ${booking.date}`,
    `Preferred Time: ${booking.time}`,
    `Customer Name: ${booking.customerName}`,
    `Phone: ${booking.customerPhone}`,
    booking.notes ? `Notes: ${booking.notes}` : null,
    ``,
    `Please let me know once my slot is confirmed.`,
  ]
    .filter(Boolean)
    .join('\n');
}
