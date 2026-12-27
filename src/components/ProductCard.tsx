import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Eye, MessageCircle, ShoppingBag } from 'lucide-react';
import { Product } from '../types';
import { useStore } from '../context/StoreContext';
import { buildProductWhatsappMessage } from '../utils/whatsapp';

export const ProductCard: React.FC<{ product: Product }> = ({ product }) => {
  const {
    addToCart,
    toggleWishlist,
    isInWishlist,
    setQuickViewProduct,
    openWhatsAppModal,
  } = useStore();
  const [imgError, setImgError] = useState(false);

  const saved = isInWishlist(product.id);
  const isOutOfStock = product.status === 'Out of Stock' || product.stock <= 0;
  const displayPrice = product.salePrice ?? product.price;
  const defaultVariants = {
    length: product.lengths[0] || '20"',
    density: product.densities[0] || '180%',
    laceType: product.laceTypes[0] || 'HD Lace',
    colour: product.colours[0] || 'Natural Black',
    capSize: product.capSizes[0] || 'Medium',
  };

  // Single subtle text status label (Zero-Pill discipline per frontend-design constitution)
  const statusKicker = isOutOfStock
    ? 'Out of Stock'
    : product.salePrice
    ? 'Seasonal Offer'
    : product.bestSeller || product.isBestSeller
    ? 'Best Seller'
    : product.newArrival || product.isNewArrival
    ? 'New Arrival'
    : product.category;

  return (
    <article className="group flex flex-col bg-[#F7F2EB] border border-[#E6DCD0] transition-transform duration-150 hover:-translate-y-0.5">
      {/* Image Container (70% height emphasis) */}
      <div className="relative aspect-[3/4] w-full bg-[#EFE8DF] overflow-hidden">
        {!imgError && product.images[0] ? (
          <Link to={`/product/${product.slug}`} className="block w-full h-full">
            <img
              src={product.images[0]}
              alt={product.name}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-103"
            />
          </Link>
        ) : (
          <Link
            to={`/product/${product.slug}`}
            className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-b from-[#EFE8DF] to-[#E3D6C6]"
          >
            <span className="font-serif text-xl text-[#231B16]">{product.name}</span>
            <span className="text-xs text-[#7A5C43] mt-1">
              {product.texture} · {product.hairType}
            </span>
          </Link>
        )}

        {/* Wishlist Icon Button */}
        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
          className="absolute top-3 right-3 w-9 h-9 bg-[#FAF7F2]/90 backdrop-blur-xs flex items-center justify-center text-[#231B16] hover:bg-[#231B16] hover:text-[#FAF7F2] transition-colors"
        >
          <Heart className={`w-4 h-4 ${saved ? 'fill-current text-[#8B6D52]' : ''}`} />
        </button>

        {/* Quick Actions Bar on Hover / Mobile */}
        <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/75 via-black/40 to-transparent opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-150 flex items-center gap-2">
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={() => addToCart(product, defaultVariants, displayPrice, 1)}
            className="flex-1 py-2 px-3 bg-[#FAF7F2] text-[#231B16] text-xs font-medium uppercase tracking-wider hover:bg-[#E6DCD0] disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{isOutOfStock ? 'Out of Stock' : 'Add to Bag'}</span>
          </button>
          <button
            type="button"
            onClick={() => setQuickViewProduct(product)}
            aria-label={`Quick view ${product.name}`}
            className="p-2 bg-[#231B16]/90 text-[#FAF7F2] hover:bg-[#231B16] transition-colors"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() =>
              openWhatsAppModal(
                `Enquire: ${product.name}`,
                buildProductWhatsappMessage(product, defaultVariants, displayPrice),
                product.sku
              )
            }
            aria-label={`Ask about ${product.name} on WhatsApp`}
            className="p-2 bg-[#231B16]/90 text-[#FAF7F2] hover:bg-[#231B16] transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Clean Unboxed Metadata & Title */}
      <div className="p-4 flex-1 flex flex-col justify-between space-y-2">
        <div>
          <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-widest text-[#7A5C43]">
            <span>{statusKicker}</span>
            <span aria-hidden="true">·</span>
            <span>{product.texture}</span>
            {product.isDemo && (
              <>
                <span aria-hidden="true">·</span>
                <span>Demo Item</span>
              </>
            )}
          </div>
          <Link
            to={`/product/${product.slug}`}
            className="mt-1 block font-serif text-xl font-medium text-[#231B16] hover:text-[#7A5C43] transition-colors line-clamp-1"
          >
            {product.name}
          </Link>
        </div>

        <div className="pt-1 flex items-baseline justify-between border-t border-[#E6DCD0]/70">
          <div className="flex items-baseline gap-2 font-mono text-sm tabular-nums">
            <span className="font-medium text-[#231B16]">
              £{displayPrice.toFixed(2)}
            </span>
            {product.salePrice && (
              <span className="text-xs text-[#8C7A6B] line-through">
                £{product.price.toFixed(2)}
              </span>
            )}
          </div>
          <span className="text-xs text-[#7A5C43]">
            {product.lengths[0]} – {product.lengths[product.lengths.length - 1]}
          </span>
        </div>
      </div>
    </article>
  );
};
