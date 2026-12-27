import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, MessageCircle, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';

export const WishlistPage: React.FC = () => {
  const {
    products,
    wishlistIds,
    toggleWishlist,
    addToCart,
    currentUser,
    openWhatsAppModal,
  } = useStore();

  const savedProducts = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12 sm:py-16 space-y-10">
      <div className="border-b border-[#E6DCD0] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <span className="text-xs uppercase tracking-[0.2em] text-[#7A5C43]">
            Curated Favourites
          </span>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#231B16]">
            Your Wishlist
          </h1>
        </div>
        {!currentUser && (
          <div className="text-xs text-[#54463C] bg-[#F7F2EB] border border-[#D5C3B0] px-4 py-2.5">
            Viewing guest wishlist.{' '}
            <Link to="/account" className="underline font-semibold text-[#231B16]">
              Sign in or create an account
            </Link>{' '}
            to save your pieces across all devices.
          </div>
        )}
      </div>

      {savedProducts.length === 0 ? (
        <div className="p-14 bg-[#F7F2EB] border border-[#E6DCD0] text-center space-y-5">
          <Heart className="w-10 h-10 text-[#C7B299] mx-auto stroke-1" />
          <div className="space-y-1">
            <h2 className="font-serif text-3xl text-[#231B16]">
              No Saved Pieces Yet
            </h2>
            <p className="text-sm text-[#54463C] max-w-md mx-auto">
              Tap the heart icon on any wig, bundle, or frontal to curate your personal Juollarshair wishlist.
            </p>
          </div>
          <Link
            to="/shop"
            className="inline-block px-8 py-3.5 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-widest font-medium"
          >
            Explore Collection
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {savedProducts.map((product) => {
            const displayPrice = product.salePrice ?? product.price;
            const defaultVariants = {
              length: product.lengths[0] || '20"',
              density: product.densities[0] || '180%',
              laceType: product.laceTypes[0] || 'HD Lace',
              colour: product.colours[0] || 'Natural Black',
              capSize: product.capSizes[0] || 'Medium',
            };

            return (
              <div key={product.id} className="flex flex-col space-y-3">
                <ProductCard product={product} />
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => addToCart(product, defaultVariants, displayPrice, 1)}
                    className="py-2.5 px-3 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-wider font-medium flex items-center justify-center gap-1.5"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Move to Bag</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openWhatsAppModal(
                        `Wishlist Inquiry: ${product.name}`,
                        `Hi Juollarshair, I saved the ${product.name} (£${displayPrice.toFixed(2)}) in my wishlist and would like to ask about availability.`,
                        'Wishlist Concierge'
                      )
                    }
                    className="py-2.5 px-3 border border-[#231B16] text-[#231B16] text-xs uppercase tracking-wider font-medium flex items-center justify-center gap-1.5"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Ask on WhatsApp</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id)}
                  className="text-xs text-[#8C7A6B] hover:text-[#9E2A2B] underline self-start"
                >
                  Remove from Wishlist
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const LookbookPage: React.FC = () => {
  const { lookbook, products } = useStore();
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const categories = [
    'All',
    'Everyday',
    'Bridal',
    'Glam',
    'Natural',
    'Special Occasion',
    'New Season',
  ];

  const filteredLooks =
    selectedCategory === 'All'
      ? lookbook
      : lookbook.filter(
          (l) => l.category.toLowerCase() === selectedCategory.toLowerCase()
        );

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12 sm:py-16 space-y-12">
      <div className="border-b border-[#E6DCD0] pb-8 space-y-4">
        <span className="text-xs uppercase tracking-[0.2em] text-[#7A5C43]">
          Editorial Campaigns
        </span>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#231B16]">
          The Juollarshair Lookbook
        </h1>
        <p className="text-sm text-[#54463C] max-w-2xl">
          Explore our curated seasonal styling edits across Everyday, Bridal, Glam, and Special Occasion hair artistry.
        </p>

        <div className="flex items-center gap-2 overflow-x-auto pt-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 text-xs uppercase tracking-widest border whitespace-nowrap ${
                selectedCategory === cat
                  ? 'bg-[#231B16] text-[#FAF7F2] border-[#231B16]'
                  : 'bg-[#F7F2EB] text-[#54463C] border-[#E6DCD0] hover:text-[#231B16]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-16">
        {filteredLooks.map((look, index) => {
          const lookProducts = products.filter((p) => look.productIds?.includes(p.id));
          return (
            <section
              key={look.id}
              className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center bg-[#F7F2EB] border border-[#E6DCD0] p-6 sm:p-10"
            >
              <div
                className={`lg:col-span-6 ${
                  index % 2 === 1 ? 'lg:order-2' : ''
                }`}
              >
                <div className="aspect-[4/3] bg-[#EFE8DF] border border-[#D5C3B0] overflow-hidden">
                  <img
                    src={look.image}
                    alt={look.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              <div
                className={`lg:col-span-6 space-y-6 ${
                  index % 2 === 1 ? 'lg:order-1' : ''
                }`}
              >
                <div className="space-y-2">
                  <span className="text-xs uppercase tracking-[0.2em] text-[#7A5C43]">
                    0{index + 1} · {look.category}
                  </span>
                  <h2 className="font-serif text-3xl sm:text-4xl text-[#231B16]">
                    {look.title}
                  </h2>
                  <p className="text-sm text-[#54463C] leading-relaxed">
                    {look.description}
                  </p>
                </div>

                {lookProducts.length > 0 && (
                  <div className="space-y-3 pt-4 border-t border-[#E6DCD0]">
                    <span className="text-xs uppercase tracking-widest font-semibold text-[#231B16] block">
                      Shop This Look:
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {lookProducts.map((prod) => (
                        <ProductCard key={prod.id} product={prod} />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
