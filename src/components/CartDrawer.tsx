import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2, X, ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const CartDrawer: React.FC = () => {
  const {
    cart,
    isCartOpen,
    setIsCartOpen,
    removeFromCart,
    updateCartQuantity,
    cartSubtotal,
    appliedDiscount,
    discountAmount,
    applyPromoCode,
    removePromoCode,
    settings,
  } = useStore();
  const [promoInput, setPromoInput] = useState('');
  const navigate = useNavigate();

  if (!isCartOpen) return null;

  const isFreeDeliveryEligible =
    settings.freeDeliveryThreshold > 0 && cartSubtotal >= settings.freeDeliveryThreshold;
  const estimatedDelivery = isFreeDeliveryEligible ? 0 : settings.standardDeliveryPrice;
  const finalTotal = Math.max(0, cartSubtotal - discountAmount + estimatedDelivery);

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    if (promoInput.trim()) {
      const ok = applyPromoCode(promoInput);
      if (ok) setPromoInput('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs"
        onClick={() => setIsCartOpen(false)}
      />
      <div className="relative z-10 w-full max-w-md bg-[#FAF7F2] h-full flex flex-col justify-between border-l border-[#E6DCD0] shadow-2xl">
        {/* Drawer Header */}
        <div className="px-6 py-5 border-b border-[#E6DCD0] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#231B16]" />
            <h2 className="font-serif text-2xl text-[#231B16]">Your Shopping Bag</h2>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            aria-label="Close bag"
            className="p-2 text-[#54463C] hover:text-[#231B16]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free UK Delivery Progress Bar */}
        {settings.freeDeliveryThreshold > 0 && (
          <div className="px-6 py-2.5 bg-[#EFE8DF] text-xs text-[#54463C] border-b border-[#E6DCD0]">
            {cartSubtotal >= settings.freeDeliveryThreshold ? (
              <span>Complimentary UK Tracked Delivery unlocked on your bag.</span>
            ) : (
              <span>
                Add{' '}
                <strong className="font-mono tabular-nums text-[#231B16]">
                  £{(settings.freeDeliveryThreshold - cartSubtotal).toFixed(2)}
                </strong>{' '}
                more for complimentary UK delivery.
              </span>
            )}
          </div>
        )}

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
              <ShoppingBag className="w-10 h-10 text-[#C7B299] stroke-1" />
              <div className="space-y-1">
                <p className="font-serif text-2xl text-[#231B16]">Your bag is empty</p>
                <p className="text-xs text-[#7A5C43] max-w-xs">
                  Explore our bespoke HD lace wigs, raw bundles, or book a private UK salon appointment.
                </p>
              </div>
              <Link
                to="/shop"
                onClick={() => setIsCartOpen(false)}
                className="px-6 py-3 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-widest font-medium hover:bg-[#3A2E25]"
              >
                Explore Collection
              </Link>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.cartItemId}
                className="flex gap-4 pb-5 border-b border-[#E6DCD0]"
              >
                <img
                  src={item.image}
                  alt={item.name}
                  referrerPolicy="no-referrer"
                  className="w-20 h-24 object-cover bg-[#EFE8DF] shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/product/${item.slug}`}
                      onClick={() => setIsCartOpen(false)}
                      className="font-serif text-lg text-[#231B16] hover:text-[#7A5C43] truncate"
                    >
                      {item.name}
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.cartItemId)}
                      aria-label={`Remove ${item.name}`}
                      className="text-[#8C7A6B] hover:text-[#9E2A2B] p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-xs text-[#7A5C43] mt-0.5">
                    {item.variants.length} · {item.variants.density} · {item.variants.laceType} ·{' '}
                    {item.variants.colour} · Cap: {item.variants.capSize}
                  </p>

                  <div className="mt-3 flex items-center justify-between">
                    <div className="inline-flex items-center border border-[#D5C3B0] bg-white">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.cartItemId, item.quantity - 1)}
                        aria-label="Decrease quantity"
                        className="p-1.5 text-[#231B16] hover:bg-[#EFE8DF]"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-3 text-xs font-mono tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.cartItemId, item.quantity + 1)}
                        aria-label="Increase quantity"
                        className="p-1.5 text-[#231B16] hover:bg-[#EFE8DF]"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <span className="font-mono text-sm tabular-nums font-medium text-[#231B16]">
                      £{(item.unitPrice * item.quantity).toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Drawer Footer */}
        {cart.length > 0 && (
          <div className="p-6 bg-[#F5EFE6] border-t border-[#E6DCD0] space-y-4">
            {/* Promo Code Input */}
            {appliedDiscount ? (
              <div className="flex items-center justify-between text-xs bg-[#FAF7F2] px-3 py-2 border border-[#D5C3B0]">
                <span>
                  Code <strong>{appliedDiscount.code}</strong> applied (-£
                  {discountAmount.toFixed(2)})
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
              <form onSubmit={handleApplyPromo} className="flex gap-2">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="Promotional code"
                  className="flex-1 bg-white border border-[#D5C3B0] px-3 py-2 text-xs text-[#231B16] focus:outline-none focus:border-[#231B16]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#EFE8DF] border border-[#D5C3B0] text-xs font-medium text-[#231B16] hover:bg-[#E6DCD0]"
                >
                  Apply
                </button>
              </form>
            )}

            <div className="space-y-1.5 text-xs text-[#54463C]">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">£{cartSubtotal.toFixed(2)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-[#7A5C43]">
                  <span>Discount</span>
                  <span className="font-mono tabular-nums">-£{discountAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Estimated UK Delivery</span>
                <span className="font-mono tabular-nums">
                  {estimatedDelivery === 0 ? '£0.00' : `£${estimatedDelivery.toFixed(2)}`}
                </span>
              </div>
              <div className="pt-2 border-t border-[#D5C3B0] flex justify-between text-sm font-semibold text-[#231B16]">
                <span>Total (GBP)</span>
                <span className="font-mono tabular-nums">£{finalTotal.toFixed(2)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <Link
                to="/cart"
                onClick={() => setIsCartOpen(false)}
                className="py-3 px-4 border border-[#231B16] text-[#231B16] text-xs uppercase tracking-widest font-medium text-center hover:bg-[#EFE8DF]"
              >
                View Bag
              </Link>
              <button
                type="button"
                onClick={() => {
                  setIsCartOpen(false);
                  navigate('/checkout');
                }}
                className="py-3 px-4 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-widest font-medium flex items-center justify-center gap-1.5 hover:bg-[#3A2E25]"
              >
                <span>Checkout</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
