import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Order, OrderStatus, PaymentMethodType } from '../types';
import { buildOrderWhatsappMessage } from '../utils/whatsapp';

export const ORDER_STEPS: OrderStatus[] = [
  'ORDER RECEIVED',
  'PROCESSING',
  'READY',
  'DISPATCHED',
  'DELIVERED',
];

export const OrderTracker: React.FC<{ status: OrderStatus }> = ({ status }) => {
  if (status === 'CANCELLED') {
    return (
      <div className="p-4 bg-[#FFF5F5] border border-[#9E2A2B] text-xs font-medium text-[#9E2A2B] uppercase tracking-widest">
        Order Status: CANCELLED
      </div>
    );
  }

  const currentIdx = ORDER_STEPS.indexOf(status);

  return (
    <div className="py-4">
      <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
        {ORDER_STEPS.map((step, idx) => {
          const completed = idx <= currentIdx;
          const isCurrent = idx === currentIdx;
          return (
            <div
              key={step}
              className={`p-3 border flex sm:flex-col items-center sm:items-start justify-between gap-2 ${
                isCurrent
                  ? 'bg-[#231B16] text-[#FAF7F2] border-[#231B16]'
                  : completed
                  ? 'bg-[#EFE8DF] text-[#231B16] border-[#8B6D52]'
                  : 'bg-white text-[#8C7A6B] border-[#E6DCD0]'
              }`}
            >
              <span className="font-mono text-[11px]">0{idx + 1}</span>
              <span className="text-[11px] uppercase tracking-wider font-semibold">
                {step}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const CartPage: React.FC = () => {
  const {
    cart,
    removeFromCart,
    updateCartQuantity,
    cartSubtotal,
    appliedDiscount,
    discountAmount,
    applyPromoCode,
    removePromoCode,
    settings,
  } = useStore();
  const [promoCode, setPromoCode] = useState('');

  const isFreeDelivery =
    settings.freeDeliveryThreshold > 0 && cartSubtotal >= settings.freeDeliveryThreshold;
  const deliveryFee = isFreeDelivery ? 0 : settings.standardDeliveryPrice;
  const total = Math.max(0, cartSubtotal - discountAmount + deliveryFee);

  if (cart.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center space-y-6">
        <ShoppingBag className="w-12 h-12 text-[#C7B299] mx-auto stroke-1" />
        <h1 className="font-serif text-4xl text-[#231B16]">Your Shopping Bag is Empty</h1>
        <p className="text-sm text-[#54463C] max-w-md mx-auto">
          Discover our bespoke HD lace wigs, single-donor bundles, or use our interactive Wig Finder to find your signature look.
        </p>
        <div className="flex flex-wrap justify-center gap-4 pt-2">
          <Link
            to="/shop"
            className="px-8 py-4 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-widest font-semibold"
          >
            Shop Collection
          </Link>
          <Link
            to="/find-your-wig"
            className="px-8 py-4 border border-[#231B16] text-[#231B16] text-xs uppercase tracking-widest font-medium"
          >
            Find Your Perfect Wig
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12 sm:py-16 space-y-10">
      <div className="border-b border-[#E6DCD0] pb-6">
        <span className="text-xs uppercase tracking-[0.2em] text-[#7A5C43]">
          Your Selection
        </span>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#231B16]">Shopping Bag</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-8 space-y-4">
          {cart.map((item) => (
            <div
              key={item.cartItemId}
              className="p-5 bg-[#F7F2EB] border border-[#E6DCD0] flex flex-col sm:flex-row gap-5 items-start sm:items-center justify-between"
            >
              <div className="flex gap-4 items-center">
                <img
                  src={item.image}
                  alt={item.name}
                  referrerPolicy="no-referrer"
                  className="w-24 h-28 object-cover bg-[#EFE8DF] border border-[#D5C3B0] shrink-0"
                />
                <div className="space-y-1">
                  <Link
                    to={`/product/${item.slug}`}
                    className="font-serif text-2xl text-[#231B16] hover:text-[#7A5C43]"
                  >
                    {item.name}
                  </Link>
                  <p className="text-xs text-[#7A5C43]">
                    Length: {item.variants.length} · Density: {item.variants.density} ·{' '}
                    {item.variants.laceType}
                  </p>
                  <p className="text-xs text-[#7A5C43]">
                    Colour: {item.variants.colour} · Cap Size: {item.variants.capSize}
                  </p>
                  <p className="font-mono text-xs tabular-nums text-[#54463C]">
                    Unit Price: £{item.unitPrice.toFixed(2)}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-6 border-t sm:border-t-0 pt-3 sm:pt-0 border-[#E6DCD0]">
                <div className="inline-flex items-center bg-white border border-[#D5C3B0]">
                  <button
                    type="button"
                    onClick={() => updateCartQuantity(item.cartItemId, item.quantity - 1)}
                    className="p-2 text-[#231B16] hover:bg-[#EFE8DF]"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-4 text-xs font-mono tabular-nums">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateCartQuantity(item.cartItemId, item.quantity + 1)}
                    className="p-2 text-[#231B16] hover:bg-[#EFE8DF]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <span className="font-mono text-base tabular-nums font-semibold text-[#231B16]">
                  £{(item.unitPrice * item.quantity).toFixed(2)}
                </span>

                <button
                  type="button"
                  onClick={() => removeFromCart(item.cartItemId)}
                  aria-label="Remove item"
                  className="text-[#8C7A6B] hover:text-[#9E2A2B] p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Summary Box */}
        <div className="lg:col-span-4 bg-[#F7F2EB] border border-[#E6DCD0] p-6 sm:p-8 space-y-6">
          <h2 className="font-serif text-2xl text-[#231B16] border-b border-[#E6DCD0] pb-3">
            Order Summary
          </h2>

          {appliedDiscount ? (
            <div className="p-3 bg-white border border-[#D5C3B0] flex justify-between items-center text-xs">
              <span>
                Promo <strong>{appliedDiscount.code}</strong> (-£{discountAmount.toFixed(2)})
              </span>
              <button
                type="button"
                onClick={removePromoCode}
                className="text-[#9E2A2B] underline"
              >
                Remove
              </button>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (promoCode.trim()) applyPromoCode(promoCode);
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
                placeholder="Promotional code"
                className="flex-1 bg-white border border-[#D5C3B0] px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-wider"
              >
                Apply
              </button>
            </form>
          )}

          <div className="space-y-2.5 text-sm text-[#54463C]">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">£{cartSubtotal.toFixed(2)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-[#7A5C43]">
                <span>Promotion Discount</span>
                <span className="font-mono tabular-nums">-£{discountAmount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Estimated UK Delivery</span>
              <span className="font-mono tabular-nums">£{deliveryFee.toFixed(2)}</span>
            </div>
            <div className="pt-3 border-t border-[#D5C3B0] flex justify-between text-base font-semibold text-[#231B16]">
              <span>Total (GBP)</span>
              <span className="font-mono tabular-nums">£{total.toFixed(2)}</span>
            </div>
          </div>

          <Link
            to="/checkout"
            className="w-full py-4 px-6 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-[0.2em] font-semibold flex items-center justify-center gap-2 hover:bg-[#3A2E25]"
          >
            <span>Proceed to UK Checkout</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
};

export const CheckoutPage: React.FC = () => {
  const {
    cart,
    cartSubtotal,
    discountAmount,
    appliedDiscount,
    settings,
    currentUser,
    userPublic,
    userPrivate,
    createOrder,
    openWhatsAppModal,
  } = useStore();

  const [customerName, setCustomerName] = useState(
    userPublic?.displayName || currentUser?.displayName || ''
  );
  const [customerEmail, setCustomerEmail] = useState(
    userPrivate?.email || currentUser?.email || ''
  );
  const [customerPhone, setCustomerPhone] = useState(userPrivate?.phone || '');
  const [customerWhatsapp, setCustomerWhatsapp] = useState(userPrivate?.whatsapp || '');

  const defaultAddr = userPrivate?.savedAddresses?.[0];
  const [addressLine1, setAddressLine1] = useState(defaultAddr?.addressLine1 || '');
  const [city, setCity] = useState(defaultAddr?.city || '');
  const [postcode, setPostcode] = useState(defaultAddr?.postcode || '');
  const [region, setRegion] = useState(defaultAddr?.region || 'England');
  const [notes, setNotes] = useState('');

  const [deliveryChoice, setDeliveryChoice] = useState<'standard' | 'express'>('standard');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>('WHATSAPP');
  const [submitting, setSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);

  const isFreeStandard =
    settings.freeDeliveryThreshold > 0 && cartSubtotal >= settings.freeDeliveryThreshold;

  const deliveryFee =
    deliveryChoice === 'express'
      ? settings.expressDeliveryPrice
      : isFreeStandard
      ? 0
      : settings.standardDeliveryPrice;

  const deliveryOptionName =
    deliveryChoice === 'express'
      ? settings.expressDeliveryName
      : settings.standardDeliveryName;

  const finalTotal = Math.max(0, cartSubtotal - discountAmount + deliveryFee);

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0 || submitting) return;

    setSubmitting(true);
    try {
      const order = await createOrder({
        userId: currentUser?.uid || 'guest',
        customerName,
        customerEmail,
        customerPhone,
        customerWhatsapp: customerWhatsapp || customerPhone,
        shippingAddress: {
          addressLine1,
          city,
          postcode,
          region,
        },
        items: cart,
        subtotal: cartSubtotal,
        deliveryFee,
        deliveryOptionName,
        discountAmount,
        discountCode: appliedDiscount?.code || '',
        total: finalTotal,
        paymentMethod,
        notes,
      });

      setPlacedOrder(order);

      if (paymentMethod === 'WHATSAPP') {
        openWhatsAppModal(
          `Order ${order.orderNumber} — Complete via WhatsApp`,
          buildOrderWhatsappMessage(order),
          `Order #${order.orderNumber}`
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (placedOrder) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-8 py-14 sm:py-20 space-y-10">
        <div className="bg-[#F7F2EB] border border-[#231B16] p-8 sm:p-12 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E6DCD0] pb-6">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-8 h-8 text-[#8B6D52] shrink-0 mt-1" />
              <div>
                <span className="text-xs uppercase tracking-widest text-[#7A5C43]">
                  Order Confirmed · Reference #{placedOrder.orderNumber}
                </span>
                <h1 className="font-serif text-3xl sm:text-4xl text-[#231B16]">
                  Thank You, {placedOrder.customerName}
                </h1>
              </div>
            </div>

            <span className="font-mono text-2xl tabular-nums font-semibold text-[#231B16]">
              £{placedOrder.total.toFixed(2)}
            </span>
          </div>

          <div className="space-y-2">
            <h2 className="text-xs uppercase tracking-widest text-[#7A5C43]">
              Live Order Progress Tracker
            </h2>
            <OrderTracker status={placedOrder.status} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white p-6 border border-[#E6DCD0] text-xs sm:text-sm text-[#54463C]">
            <div className="space-y-1.5">
              <span className="uppercase tracking-wider text-xs text-[#8C7A6B] block">
                UK Delivery Details
              </span>
              <p className="font-medium text-[#231B16]">{placedOrder.customerName}</p>
              <p>{placedOrder.shippingAddress.addressLine1}</p>
              <p>
                {placedOrder.shippingAddress.city}, {placedOrder.shippingAddress.postcode}
              </p>
              <p>{placedOrder.shippingAddress.region}, United Kingdom</p>
            </div>
            <div className="space-y-1.5">
              <span className="uppercase tracking-wider text-xs text-[#8C7A6B] block">
                Payment &amp; Fulfilment Method
              </span>
              <p className="font-medium text-[#231B16]">
                Method: {placedOrder.paymentMethod}
              </p>
              <p>Delivery: {placedOrder.deliveryOptionName}</p>
              <p>Email: {placedOrder.customerEmail}</p>
              <p>Phone: {placedOrder.customerPhone}</p>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="font-serif text-xl text-[#231B16]">Items Ordered</h3>
            <div className="divide-y divide-[#E6DCD0] border-y border-[#E6DCD0]">
              {placedOrder.items.map((item) => (
                <div
                  key={item.cartItemId}
                  className="py-3 flex items-center justify-between text-xs sm:text-sm"
                >
                  <div>
                    <span className="font-medium text-[#231B16]">{item.name}</span>
                    <span className="text-[#7A5C43] ml-2">
                      ({item.variants.length}, {item.variants.density}, {item.variants.laceType}) ×{' '}
                      {item.quantity}
                    </span>
                  </div>
                  <span className="font-mono tabular-nums text-[#231B16]">
                    £{(item.unitPrice * item.quantity).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-4 pt-2">
            <button
              type="button"
              onClick={() =>
                openWhatsAppModal(
                  `Order #${placedOrder.orderNumber} Summary`,
                  buildOrderWhatsappMessage(placedOrder),
                  `Order #${placedOrder.orderNumber}`
                )
              }
              className="px-7 py-4 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-widest font-semibold flex items-center gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Send Order Summary on WhatsApp</span>
            </button>

            <Link
              to="/account"
              className="px-7 py-4 border border-[#231B16] text-[#231B16] text-xs uppercase tracking-widest font-medium"
            >
              Track Order in My Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return <CartPage />;
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12 sm:py-16 space-y-10">
      <div className="border-b border-[#E6DCD0] pb-6">
        <span className="text-xs uppercase tracking-[0.2em] text-[#7A5C43]">
          United Kingdom Fulfilment
        </span>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#231B16]">Checkout</h1>
      </div>

      <form
        onSubmit={handlePlaceOrder}
        className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start"
      >
        {/* Left 7 Cols: Customer, UK Address, Delivery, Payment Method */}
        <div className="lg:col-span-7 space-y-8">
          {/* 1. Customer Information */}
          <div className="bg-[#F7F2EB] border border-[#E6DCD0] p-6 sm:p-8 space-y-5">
            <h2 className="font-serif text-2xl text-[#231B16]">
              1. Customer Information
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#54463C] mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full bg-white border border-[#D5C3B0] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#54463C] mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full bg-white border border-[#D5C3B0] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#54463C] mb-1">
                  Phone Number (UK) *
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+44 7..."
                  className="w-full bg-white border border-[#D5C3B0] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#54463C] mb-1">
                  WhatsApp Number (if different)
                </label>
                <input
                  type="tel"
                  value={customerWhatsapp}
                  onChange={(e) => setCustomerWhatsapp(e.target.value)}
                  placeholder="+44 7..."
                  className="w-full bg-white border border-[#D5C3B0] px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>
          </div>

          {/* 2. UK Delivery Information */}
          <div className="bg-[#F7F2EB] border border-[#E6DCD0] p-6 sm:p-8 space-y-5">
            <h2 className="font-serif text-2xl text-[#231B16]">
              2. UK Delivery Address
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#54463C] mb-1">
                  Street Address &amp; House Number *
                </label>
                <input
                  type="text"
                  required
                  value={addressLine1}
                  onChange={(e) => setAddressLine1(e.target.value)}
                  placeholder="e.g. 142 New Bond Street"
                  className="w-full bg-white border border-[#D5C3B0] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#54463C] mb-1">
                    Town / City *
                  </label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="London"
                    className="w-full bg-white border border-[#D5C3B0] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#54463C] mb-1">
                    UK Postcode *
                  </label>
                  <input
                    type="text"
                    required
                    value={postcode}
                    onChange={(e) => setPostcode(e.target.value)}
                    placeholder="W1S 2TR"
                    className="w-full bg-white border border-[#D5C3B0] px-3.5 py-2.5 text-sm uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#54463C] mb-1">
                    UK Nation / Region *
                  </label>
                  <select
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    className="w-full bg-white border border-[#D5C3B0] px-3.5 py-2.5 text-sm"
                  >
                    <option value="England">England</option>
                    <option value="Scotland">Scotland</option>
                    <option value="Wales">Wales</option>
                    <option value="Northern Ireland">Northern Ireland</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[#54463C] mb-1">
                  Delivery / Customisation Notes
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Safe place instructions, hairline preferences, or preferred collection date..."
                  className="w-full bg-white border border-[#D5C3B0] p-3 text-sm"
                />
              </div>
            </div>

            {/* UK Shipping Options */}
            <div className="pt-4 border-t border-[#E6DCD0] space-y-3">
              <span className="block text-xs uppercase tracking-wider text-[#54463C]">
                Select UK Shipping Option
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setDeliveryChoice('standard')}
                  className={`p-4 border text-left transition-colors ${
                    deliveryChoice === 'standard'
                      ? 'bg-[#231B16] text-[#FAF7F2] border-[#231B16]'
                      : 'bg-white text-[#231B16] border-[#D5C3B0]'
                  }`}
                >
                  <div className="flex justify-between items-center text-xs font-semibold uppercase">
                    <span>Standard UK Delivery</span>
                    <span className="font-mono">
                      {isFreeStandard ? 'FREE' : `£${settings.standardDeliveryPrice.toFixed(2)}`}
                    </span>
                  </div>
                  <p className="text-[11px] opacity-80 mt-1">
                    {settings.standardDeliveryEstimate}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setDeliveryChoice('express')}
                  className={`p-4 border text-left transition-colors ${
                    deliveryChoice === 'express'
                      ? 'bg-[#231B16] text-[#FAF7F2] border-[#231B16]'
                      : 'bg-white text-[#231B16] border-[#D5C3B0]'
                  }`}
                >
                  <div className="flex justify-between items-center text-xs font-semibold uppercase">
                    <span>Express UK Delivery</span>
                    <span className="font-mono">
                      £{settings.expressDeliveryPrice.toFixed(2)}
                    </span>
                  </div>
                  <p className="text-[11px] opacity-80 mt-1">
                    {settings.expressDeliveryEstimate}
                  </p>
                </button>
              </div>
            </div>
          </div>

          {/* 3. Payment & Contact Method (CASH or WHATSAPP) */}
          <div className="bg-[#F7F2EB] border border-[#E6DCD0] p-6 sm:p-8 space-y-5">
            <h2 className="font-serif text-2xl text-[#231B16]">
              3. Payment &amp; Order Completion Method
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setPaymentMethod('WHATSAPP')}
                className={`p-5 border text-left space-y-2 transition-colors ${
                  paymentMethod === 'WHATSAPP'
                    ? 'bg-[#231B16] text-[#FAF7F2] border-[#231B16]'
                    : 'bg-white text-[#231B16] border-[#D5C3B0]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase tracking-widest font-semibold">
                    WHATSAPP ORDER
                  </span>
                  <MessageCircle className="w-4 h-4" />
                </div>
                <p className="text-xs opacity-85 leading-relaxed">
                  Creates your official order record and opens WhatsApp with your pre-filled order number, variants, and total for direct payment/collection arrangement.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('CASH')}
                className={`p-5 border text-left space-y-2 transition-colors ${
                  paymentMethod === 'CASH'
                    ? 'bg-[#231B16] text-[#FAF7F2] border-[#231B16]'
                    : 'bg-white text-[#231B16] border-[#D5C3B0]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase tracking-widest font-semibold">
                    CASH PAYMENT
                  </span>
                  <Truck className="w-4 h-4" />
                </div>
                <p className="text-xs opacity-85 leading-relaxed">
                  Place your order now and pay in Cash upon UK studio collection or arranged hand-delivery.
                </p>
              </button>
            </div>

            {/* Future Payment Architecture Notice */}
            <div className="p-4 bg-[#EFE8DF] border border-[#D5C3B0] flex items-start gap-3 text-xs text-[#54463C]">
              <CreditCard className="w-4 h-4 text-[#7A5C43] shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-[#231B16]">
                  Payment Gateway Extension Layer Ready:
                </span>{' '}
                Online card payments are not required at this stage. Stripe, PayPal, Apple Pay, and Google Pay adapters are architected for future activation without modifying checkout flows.
              </div>
            </div>
          </div>
        </div>

        {/* Right 5 Cols: Order Summary & Submit */}
        <div className="lg:col-span-5 bg-[#F7F2EB] border border-[#E6DCD0] p-6 sm:p-8 space-y-6 lg:sticky lg:top-28">
          <h2 className="font-serif text-2xl text-[#231B16] border-b border-[#E6DCD0] pb-3">
            Your Order Summary
          </h2>

          <div className="space-y-4 max-h-80 overflow-y-auto pr-1">
            {cart.map((item) => (
              <div
                key={item.cartItemId}
                className="flex items-center justify-between gap-3 text-xs pb-3 border-b border-[#E6DCD0]"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={item.image}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className="w-14 h-16 object-cover bg-[#EFE8DF]"
                  />
                  <div>
                    <p className="font-serif text-base text-[#231B16]">{item.name}</p>
                    <p className="text-[#7A5C43]">
                      {item.variants.length} · {item.variants.density} · {item.variants.laceType}
                    </p>
                    <p className="text-[#7A5C43]">Qty: {item.quantity}</p>
                  </div>
                </div>
                <span className="font-mono tabular-nums font-medium text-[#231B16]">
                  £{(item.unitPrice * item.quantity).toFixed(2)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-2 text-xs sm:text-sm text-[#54463C]">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">£{cartSubtotal.toFixed(2)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-[#7A5C43]">
                <span>Discount ({appliedDiscount?.code})</span>
                <span className="font-mono tabular-nums">-£{discountAmount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>UK Delivery ({deliveryChoice})</span>
              <span className="font-mono tabular-nums">£{deliveryFee.toFixed(2)}</span>
            </div>
            <div className="pt-3 border-t border-[#D5C3B0] flex justify-between text-base font-semibold text-[#231B16]">
              <span>Total Payable (GBP)</span>
              <span className="font-mono tabular-nums">£{finalTotal.toFixed(2)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-4 px-6 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-[0.2em] font-semibold hover:bg-[#3A2E25] disabled:opacity-50"
          >
            {submitting
              ? 'Creating Order...'
              : paymentMethod === 'WHATSAPP'
              ? `Place Order & Open WhatsApp (£${finalTotal.toFixed(2)})`
              : `Place Cash Order (£${finalTotal.toFixed(2)})`}
          </button>
        </div>
      </form>
    </div>
  );
};
