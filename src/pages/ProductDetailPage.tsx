import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Check,
  Heart,
  MessageCircle,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  ZoomIn,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { calculateVariantPrice } from '../data/demoData';
import { buildProductWhatsappMessage } from '../utils/whatsapp';
import { ProductCard } from '../components/ProductCard';
import { sanitizeRichDescriptionHtml } from '../utils/productHelpers';
import { ProductVariantOption } from '../types';

export const ProductDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const {
    products,
    allProducts,
    isAdmin,
    addToCart,
    toggleWishlist,
    isInWishlist,
    openWhatsAppModal,
    approvedReviews,
    submitReview,
    currentUser,
    settings,
  } = useStore();

  const sourceList = isAdmin ? allProducts : products;
  const product = sourceList.find((p) => p.slug === slug) || products[0];

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [customVariantImage, setCustomVariantImage] = useState<string | null>(null);
  const [zoomed, setZoomed] = useState(false);

  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [length, setLength] = useState(product?.lengths[0] || '20"');
  const [density, setDensity] = useState(product?.densities[0] || '180%');
  const [laceType, setLaceType] = useState(product?.laceTypes[0] || 'HD Lace');
  const [colour, setColour] = useState(product?.colours[0] || 'Natural Black');
  const [capSize, setCapSize] = useState(product?.capSizes[0] || 'Medium');
  const [quantity, setQuantity] = useState(1);

  // Review form state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  React.useEffect(() => {
    if (product) {
      setActiveImageIdx(0);
      setCustomVariantImage(null);
      if (product.variants && product.variants.length > 0) {
        const firstVar = product.variants[0];
        setSelectedVariantId(firstVar.id);
        setLength(firstVar.length || product.lengths[0] || '20"');
        setDensity(firstVar.density || product.densities[0] || '180%');
        setLaceType(firstVar.laceType || product.laceTypes[0] || 'HD Lace');
        setColour(firstVar.colour || product.colours[0] || 'Natural Black');
        setCapSize(firstVar.capSize || product.capSizes[0] || 'Medium');
        if (firstVar.image) setCustomVariantImage(firstVar.image);
      } else {
        setSelectedVariantId('');
        setLength(product.lengths[0] || '20"');
        setDensity(product.densities[0] || '180%');
        setLaceType(product.laceTypes[0] || 'HD Lace');
        setColour(product.colours[0] || 'Natural Black');
        setCapSize(product.capSizes[0] || 'Medium');
      }
      setQuantity(1);
    }
  }, [product]);

  if (!product) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-serif text-3xl">Product Not Found</h1>
        <Link to="/shop" className="underline text-sm">
          Return to Shop
        </Link>
      </div>
    );
  }

  // Find matching admin-configured variant if available
  const activeVariant: ProductVariantOption | undefined =
    product.variants && product.variants.length > 0
      ? product.variants.find((v) => v.id === selectedVariantId) ||
        product.variants.find(
          (v) =>
            v.length === length &&
            (!v.density || v.density === density) &&
            (!v.laceType || v.laceType === laceType) &&
            (!v.colour || v.colour === colour)
        )
      : undefined;

  const basePrice = product.salePrice ?? product.price;
  const dynamicPrice = activeVariant
    ? activeVariant.salePrice ??
      activeVariant.price ??
      basePrice + (activeVariant.priceDelta || 0)
    : calculateVariantPrice(basePrice, length, density, laceType);

  const regularComparePrice = activeVariant
    ? activeVariant.salePrice && activeVariant.price
      ? activeVariant.price
      : product.salePrice
      ? (activeVariant.price ?? product.price) + (activeVariant.priceDelta || 0)
      : undefined
    : product.salePrice
    ? calculateVariantPrice(product.price, length, density, laceType)
    : undefined;

  const effectiveSku = activeVariant?.sku || product.sku;
  const effectiveStock =
    product.status === 'Out of Stock'
      ? 0
      : activeVariant
      ? activeVariant.stock
      : product.stock;
  const lowThreshold = product.lowStockThreshold ?? 3;
  const isOutOfStock = product.status === 'Out of Stock' || effectiveStock <= 0;

  const selectedVariants = { length, density, laceType, colour, capSize };
  const saved = isInWishlist(product.id);

  const handleSelectConfiguredVariant = (v: ProductVariantOption) => {
    setSelectedVariantId(v.id);
    if (v.length) setLength(v.length);
    if (v.density) setDensity(v.density);
    if (v.laceType) setLaceType(v.laceType);
    if (v.colour) setColour(v.colour);
    if (v.capSize) setCapSize(v.capSize);
    if (v.image) {
      setCustomVariantImage(v.image);
    } else {
      setCustomVariantImage(null);
    }
  };

  const productReviews = approvedReviews.filter((r) => r.productId === product.id);
  const relatedProducts = products
    .filter((p) => p.id !== product.id && p.category === product.category)
    .slice(0, 3);

  const handleBuyNow = () => {
    addToCart(product, selectedVariants, dynamicPrice, quantity);
    navigate('/checkout');
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setSubmittingReview(true);
    try {
      await submitReview(product.id, product.name, rating, comment, photoUrl);
      setComment('');
      setPhotoUrl('');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10 sm:py-16 space-y-20">
      {/* Structured Data for SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: product.name,
            sku: product.sku,
            description: product.description,
            image: product.images,
            offers: {
              '@type': 'Offer',
              priceCurrency: 'GBP',
              price: dynamicPrice,
              availability:
                product.stock > 0
                  ? 'https://schema.org/InStock'
                  : 'https://schema.org/OutOfStock',
            },
          }),
        }}
      />

      {/* Breadcrumbs */}
      <nav className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#7A5C43]">
        <Link to="/" className="hover:text-[#231B16]">
          Home
        </Link>
        <span>/</span>
        <Link to="/shop" className="hover:text-[#231B16]">
          Shop
        </Link>
        <span>/</span>
        <span className="text-[#231B16] truncate">{product.name}</span>
      </nav>

      {/* Main Contiguous Purchase Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Left: Sticky Gallery */}
        <div className="lg:col-span-6 lg:sticky lg:top-28 space-y-4">
          <div
            onClick={() => setZoomed((z) => !z)}
            className="relative aspect-[3/4] w-full bg-[#EFE8DF] border border-[#E6DCD0] overflow-hidden cursor-zoom-in"
          >
            <img
              src={customVariantImage || product.images[activeImageIdx] || product.images[0]}
              alt={product.name}
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover transition-transform duration-300 ${
                zoomed ? 'scale-125' : 'scale-100'
              }`}
            />
            {isOutOfStock && (
              <div className="absolute top-4 left-4 px-3 py-1.5 bg-[#9E2A2B] text-white text-xs uppercase tracking-widest font-semibold">
                Out of Stock
              </div>
            )}
            <button
              type="button"
              aria-label="Toggle image zoom"
              className="absolute bottom-4 right-4 p-2.5 bg-[#FAF7F2]/90 text-[#231B16] text-xs flex items-center gap-1.5"
            >
              <ZoomIn className="w-4 h-4" />
              <span>{zoomed ? 'Reset' : 'Zoom'}</span>
            </button>
          </div>

          {product.images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {product.images.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    setCustomVariantImage(null);
                    setActiveImageIdx(i);
                    setZoomed(false);
                  }}
                  className={`w-20 h-24 border overflow-hidden shrink-0 ${
                    !customVariantImage && activeImageIdx === i
                      ? 'border-[#231B16] ring-1 ring-[#231B16]'
                      : 'border-[#D5C3B0] opacity-70'
                  }`}
                >
                  <img
                    src={img}
                    alt={`${product.name} view ${i + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Purchase & Variant Configuration */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-2 border-b border-[#E6DCD0] pb-6">
            <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-widest text-[#7A5C43]">
              <span>{product.category}</span>
              <span>·</span>
              <span>SKU: {effectiveSku}</span>
              <span>·</span>
              <span
                className={
                  isOutOfStock
                    ? 'text-[#9E2A2B] font-semibold'
                    : effectiveStock <= lowThreshold
                    ? 'text-[#8B6D52] font-semibold'
                    : 'text-[#231B16]'
                }
              >
                {isOutOfStock
                  ? 'Out of Stock'
                  : effectiveStock > lowThreshold
                  ? `In Stock (${effectiveStock} available)`
                  : `Low Stock (${effectiveStock} left)`}
              </span>
            </div>

            <h1 className="font-serif text-3xl sm:text-5xl text-[#231B16]">
              {product.name}
            </h1>

            <div className="pt-2 flex flex-wrap items-baseline gap-3">
              <span className="font-mono text-2xl sm:text-3xl tabular-nums font-medium text-[#231B16]">
                £{dynamicPrice.toFixed(2)}
              </span>
              {regularComparePrice && regularComparePrice > dynamicPrice && (
                <span className="font-mono text-base tabular-nums text-[#8C7A6B] line-through">
                  £{regularComparePrice.toFixed(2)}
                </span>
              )}
              <span className="text-xs text-[#7A5C43]">
                ({product.currency || 'GBP'} · Prices dynamically adjusted for selected specifications)
              </span>
            </div>

            {product.shortDescription && (
              <p className="pt-2 text-sm text-[#231B16] font-medium leading-relaxed">
                {product.shortDescription}
              </p>
            )}
          </div>

          {/* Rich-Text Product Description */}
          <div
            className="text-sm sm:text-base text-[#54463C] leading-relaxed space-y-3 [&_h2]:font-serif [&_h2]:text-2xl [&_h2]:text-[#231B16] [&_h2]:pt-2 [&_h3]:font-serif [&_h3]:text-xl [&_h3]:text-[#231B16] [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:underline [&_a]:text-[#231B16]"
            dangerouslySetInnerHTML={{
              __html: sanitizeRichDescriptionHtml(product.description),
            }}
          />

          {/* Admin-Configured Specific Variants Matrix (if configured on product) */}
          {product.variants && product.variants.length > 0 && (
            <div className="p-4 bg-[#F7F2EB] border border-[#E6DCD0] space-y-2.5">
              <div className="flex justify-between items-center text-xs uppercase tracking-wider text-[#54463C]">
                <span>Select Configured Option</span>
                {activeVariant?.sku && (
                  <span className="font-mono text-[11px] text-[#7A5C43]">
                    Variant SKU: {activeVariant.sku}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {product.variants.map((v) => {
                  const vPrice =
                    v.salePrice ??
                    v.price ??
                    (product.salePrice ?? product.price) + (v.priceDelta || 0);
                  const isSelected = activeVariant?.id === v.id;
                  const vTitle =
                    v.label ||
                    [v.length, v.density, v.laceType, v.colour, v.customOption]
                      .filter(Boolean)
                      .join(' · ');
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => handleSelectConfiguredVariant(v)}
                      className={`p-2.5 text-left border text-xs transition-colors flex items-center justify-between gap-2 ${
                        isSelected
                          ? 'bg-[#231B16] text-[#FAF7F2] border-[#231B16]'
                          : 'bg-white text-[#231B16] border-[#D5C3B0] hover:border-[#231B16]'
                      }`}
                    >
                      <span className="truncate font-medium">{vTitle}</span>
                      <span className="font-mono shrink-0">
                        £{vPrice.toFixed(2)}
                        {v.stock <= 0 ? ' (Out)' : ''}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Selectable Variants */}
          <div className="space-y-5 pt-2">
            {/* Length */}
            <div>
              <div className="flex justify-between text-xs uppercase tracking-wider text-[#54463C] mb-2">
                <span>Select Length</span>
                <span className="font-semibold text-[#231B16]">{length}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.lengths.map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setLength(l)}
                    className={`px-4 py-2 text-xs font-mono border transition-colors ${
                      length === l
                        ? 'bg-[#231B16] text-[#FAF7F2] border-[#231B16]'
                        : 'bg-white text-[#231B16] border-[#D5C3B0] hover:border-[#231B16]'
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>

            {/* Density */}
            <div>
              <div className="flex justify-between text-xs uppercase tracking-wider text-[#54463C] mb-2">
                <span>Select Density</span>
                <span className="font-semibold text-[#231B16]">{density}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.densities.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDensity(d)}
                    className={`px-4 py-2 text-xs font-mono border transition-colors ${
                      density === d
                        ? 'bg-[#231B16] text-[#FAF7F2] border-[#231B16]'
                        : 'bg-white text-[#231B16] border-[#D5C3B0] hover:border-[#231B16]'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            {/* Lace Type */}
            <div>
              <div className="flex justify-between text-xs uppercase tracking-wider text-[#54463C] mb-2">
                <span>Lace System</span>
                <span className="font-semibold text-[#231B16]">{laceType}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.laceTypes.map((lt) => (
                  <button
                    key={lt}
                    type="button"
                    onClick={() => setLaceType(lt)}
                    className={`px-4 py-2 text-xs border transition-colors ${
                      laceType === lt
                        ? 'bg-[#231B16] text-[#FAF7F2] border-[#231B16]'
                        : 'bg-white text-[#231B16] border-[#D5C3B0] hover:border-[#231B16]'
                    }`}
                  >
                    {lt}
                  </button>
                ))}
              </div>
            </div>

            {/* Colour & Cap Size */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#54463C] mb-2">
                  Colour
                </label>
                <select
                  value={colour}
                  onChange={(e) => setColour(e.target.value)}
                  className="w-full bg-white border border-[#D5C3B0] px-3.5 py-2.5 text-xs text-[#231B16]"
                >
                  {product.colours.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#54463C] mb-2">
                  Cap Size
                </label>
                <select
                  value={capSize}
                  onChange={(e) => setCapSize(e.target.value)}
                  className="w-full bg-white border border-[#D5C3B0] px-3.5 py-2.5 text-xs text-[#231B16]"
                >
                  {product.capSizes.map((cs) => (
                    <option key={cs} value={cs}>
                      {cs}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Primary Action Buttons: ADD TO BAG, BUY NOW, ASK ON WHATSAPP */}
          <div className="pt-4 space-y-3">
            <div className="flex gap-3">
              <button
                type="button"
                disabled={isOutOfStock}
                onClick={() => addToCart(product, selectedVariants, dynamicPrice, quantity)}
                className="flex-1 py-4 px-6 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-[0.2em] font-semibold hover:bg-[#3A2E25] disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{isOutOfStock ? 'Out of Stock' : 'Add to Bag'}</span>
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label="Save to Wishlist"
                className="px-4 border border-[#231B16] text-[#231B16] hover:bg-[#EFE8DF] flex items-center justify-center"
              >
                <Heart className={`w-5 h-5 ${saved ? 'fill-current text-[#8B6D52]' : ''}`} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={isOutOfStock}
                onClick={handleBuyNow}
                className="py-3.5 px-6 bg-[#8B6D52] text-white text-xs uppercase tracking-[0.2em] font-medium hover:bg-[#7A5C43] disabled:opacity-50"
              >
                Buy Now
              </button>

              <button
                type="button"
                onClick={() =>
                  openWhatsAppModal(
                    `Enquire: ${product.name}`,
                    buildProductWhatsappMessage(product, selectedVariants, dynamicPrice),
                    `SKU: ${product.sku}`
                  )
                }
                className="py-3.5 px-6 border border-[#231B16] text-[#231B16] text-xs uppercase tracking-[0.18em] font-medium hover:bg-[#EFE8DF] flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Ask on WhatsApp</span>
              </button>
            </div>
          </div>

          {/* Technical Specifications & UK Delivery Info */}
          <div className="pt-6 border-t border-[#E6DCD0] space-y-4 text-xs text-[#54463C]">
            <div className="grid grid-cols-2 gap-3 bg-[#F7F2EB] p-4 border border-[#E6DCD0]">
              <div>
                <span className="text-[#8C7A6B] block">Hair Grade</span>
                <span className="font-medium text-[#231B16]">{product.hairType}</span>
              </div>
              <div>
                <span className="text-[#8C7A6B] block">Texture</span>
                <span className="font-medium text-[#231B16]">{product.texture}</span>
              </div>
              <div>
                <span className="text-[#8C7A6B] block">Selected Spec</span>
                <span className="font-medium text-[#231B16]">
                  {length} · {density} · {laceType}
                </span>
              </div>
              <div>
                <span className="text-[#8C7A6B] block">Colour / Cap</span>
                <span className="font-medium text-[#231B16]">
                  {colour} · {capSize}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Truck className="w-4 h-4 text-[#7A5C43] shrink-0 mt-0.5" />
              <span>
                <strong>UK Fulfilment:</strong> {settings.standardDeliveryEstimate}. Free UK tracked delivery on orders over £{settings.freeDeliveryThreshold}.
              </span>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-4 h-4 text-[#7A5C43] shrink-0 mt-0.5" />
              <span>
                <strong>Flexible Checkout:</strong> Complete your order via Cash or direct WhatsApp Concierge confirmation.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Reviews & Moderation Section */}
      <section className="border-t border-[#E6DCD0] pt-16 grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5 space-y-4">
          <span className="text-xs uppercase tracking-[0.2em] text-[#7A5C43]">
            Client Feedback
          </span>
          <h2 className="font-serif text-3xl text-[#231B16]">
            Reviews for {product.name}
          </h2>
          <p className="text-xs text-[#54463C] leading-relaxed">
            Every submitted review is verified by our team before becoming public.
          </p>

          <form
            onSubmit={handleReviewSubmit}
            className="p-6 bg-[#F7F2EB] border border-[#E6DCD0] space-y-4"
          >
            <h3 className="font-serif text-xl text-[#231B16]">Leave a Review</h3>
            {!currentUser && (
              <p className="text-xs text-[#7A5C43]">
                Please{' '}
                <Link to="/account" className="underline text-[#231B16] font-medium">
                  sign in to your account
                </Link>{' '}
                to submit a verified review.
              </p>
            )}
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#54463C] mb-1">
                Star Rating
              </label>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setRating(num)}
                    className="p-1 text-[#8B6D52]"
                  >
                    <Star
                      className={`w-5 h-5 ${num <= rating ? 'fill-current' : 'opacity-30'}`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[#54463C] mb-1">
                Your Review
              </label>
              <textarea
                rows={3}
                required
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your experience with the texture, lace melt, and longevity..."
                className="w-full bg-white border border-[#D5C3B0] p-3 text-xs text-[#231B16]"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[#54463C] mb-1">
                Optional Photo URL
              </label>
              <input
                type="url"
                value={photoUrl}
                onChange={(e) => setPhotoUrl(e.target.value)}
                placeholder="https://..."
                className="w-full bg-white border border-[#D5C3B0] px-3 py-2 text-xs text-[#231B16]"
              />
            </div>

            <button
              type="submit"
              disabled={!currentUser || submittingReview}
              className="w-full py-3 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-widest font-medium disabled:opacity-50"
            >
              {submittingReview ? 'Submitting...' : 'Submit Review for Approval'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-4">
          {productReviews.length === 0 ? (
            <div className="p-8 bg-[#F7F2EB] border border-[#E6DCD0] text-center space-y-2">
              <p className="font-serif text-2xl text-[#231B16]">
                No Approved Reviews Yet
              </p>
              <p className="text-xs text-[#7A5C43]">
                Be the first verified client to review the {product.name}.
              </p>
            </div>
          ) : (
            productReviews.map((rev) => (
              <div
                key={rev.id}
                className="p-6 bg-[#F7F2EB] border border-[#E6DCD0] space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1 text-[#8B6D52]">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                  <span className="text-xs text-[#7A5C43] inline-flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> Verified Client
                  </span>
                </div>
                <p className="text-sm text-[#231B16] leading-relaxed">{rev.comment}</p>
                {rev.photoUrl && (
                  <img
                    src={rev.photoUrl}
                    alt="Client review"
                    referrerPolicy="no-referrer"
                    className="w-24 h-24 object-cover border border-[#D5C3B0]"
                  />
                )}
                <p className="text-xs text-[#7A5C43] pt-2 border-t border-[#E6DCD0]">
                  {rev.authorName} · {new Date(rev.createdIso).toLocaleDateString('en-GB')}
                </p>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Related Pieces */}
      {relatedProducts.length > 0 && (
        <section className="border-t border-[#E6DCD0] pt-16 space-y-8">
          <h2 className="font-serif text-3xl text-[#231B16]">You May Also Adore</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {relatedProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
