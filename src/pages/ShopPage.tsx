import React, { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Filter, MessageCircle, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';

export const ShopPage: React.FC = () => {
  const { category: routeCategory } = useParams<{ category?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { products, categories, openWhatsAppModal } = useStore();

  const initialQuery = searchParams.get('q') || '';
  const [searchText, setSearchText] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState<string>(
    routeCategory ? routeCategory.toLowerCase() : 'all'
  );
  const [selectedTexture, setSelectedTexture] = useState<string>('all');
  const [selectedLace, setSelectedLace] = useState<string>('all');
  const [selectedLength, setSelectedLength] = useState<string>('all');
  const [selectedColour, setSelectedColour] = useState<string>('all');
  const [maxPrice, setMaxPrice] = useState<number>(600);
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<
    'featured' | 'newest' | 'bestselling' | 'price-asc' | 'price-desc'
  >('featured');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  React.useEffect(() => {
    if (routeCategory) {
      setSelectedCategory(routeCategory.toLowerCase());
    }
  }, [routeCategory]);

  React.useEffect(() => {
    const q = searchParams.get('q');
    if (q !== null) setSearchText(q);
  }, [searchParams]);

  // Smart natural-language search parser (handles "20 inch body wave", "wig under £300", "HD lace", etc.)
  const filteredProducts = useMemo(() => {
    const rawQuery = searchText.trim().toLowerCase();
    let priceLimitFromQuery: number | null = null;
    const underMatch = rawQuery.match(/under\s*£?\s*(\d+)/i);
    if (underMatch) {
      priceLimitFromQuery = parseInt(underMatch[1], 10);
    }

    const searchTokens = rawQuery
      .replace(/under\s*£?\s*\d+/gi, '')
      .replace(/inch(es)?/gi, '"')
      .split(/\s+/)
      .filter((t) => t.length > 1);

    const list = products.filter((p) => {
      const effectivePrice = p.salePrice ?? p.price;

      // Category check
      if (selectedCategory !== 'all') {
        const catMatch =
          p.category.toLowerCase() === selectedCategory ||
          p.category.toLowerCase().replace(/\s+/g, '-') === selectedCategory;
        if (!catMatch) return false;
      }

      // Texture check
      if (
        selectedTexture !== 'all' &&
        p.texture.toLowerCase() !== selectedTexture.toLowerCase()
      ) {
        return false;
      }

      // Lace check
      if (
        selectedLace !== 'all' &&
        !p.laceTypes.some((l) => l.toLowerCase().includes(selectedLace.toLowerCase()))
      ) {
        return false;
      }

      // Length check
      if (selectedLength !== 'all' && !p.lengths.includes(selectedLength)) {
        return false;
      }

      // Colour check
      if (
        selectedColour !== 'all' &&
        !p.colours.some((c) => c.toLowerCase().includes(selectedColour.toLowerCase()))
      ) {
        return false;
      }

      // Max price slider
      if (effectivePrice > maxPrice) return false;

      // Query "under £X"
      if (priceLimitFromQuery !== null && effectivePrice > priceLimitFromQuery) {
        return false;
      }

      // Stock check
      if (inStockOnly && p.stock <= 0) return false;

      // Natural language tokens match
      if (searchTokens.length > 0) {
        const searchableBlob = [
          p.name,
          p.category,
          p.description,
          p.texture,
          p.hairType,
          p.sku,
          ...(p.lengths || []),
          ...(p.densities || []),
          ...(p.laceTypes || []),
          ...(p.colours || []),
          p.lengths.some((l) => parseInt(l, 10) >= 22) ? 'long' : 'short medium',
        ]
          .join(' ')
          .toLowerCase();

        const allMatched = searchTokens.every((tok) => {
          const cleanTok = tok.replace('"', '');
          return searchableBlob.includes(tok) || searchableBlob.includes(cleanTok);
        });
        if (!allMatched) return false;
      }

      return true;
    });

    // Sorting
    return [...list].sort((a, b) => {
      const priceA = a.salePrice ?? a.price;
      const priceB = b.salePrice ?? b.price;
      if (sortBy === 'price-asc') return priceA - priceB;
      if (sortBy === 'price-desc') return priceB - priceA;
      if (sortBy === 'newest') return (b.isNewArrival ? 1 : 0) - (a.isNewArrival ? 1 : 0);
      if (sortBy === 'bestselling') return (b.soldCount || 0) - (a.soldCount || 0);
      return (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0);
    });
  }, [
    products,
    searchText,
    selectedCategory,
    selectedTexture,
    selectedLace,
    selectedLength,
    selectedColour,
    maxPrice,
    inStockOnly,
    sortBy,
  ]);

  const resetAllFilters = () => {
    setSearchText('');
    setSearchParams({});
    setSelectedCategory('all');
    setSelectedTexture('all');
    setSelectedLace('all');
    setSelectedLength('all');
    setSelectedColour('all');
    setMaxPrice(600);
    setInStockOnly(false);
    setSortBy('featured');
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12 sm:py-16 space-y-10">
      {/* Page Header */}
      <div className="border-b border-[#E6DCD0] pb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#7A5C43]">
            <Link to="/" className="hover:text-[#231B16]">
              Home
            </Link>
            <span>/</span>
            <span>Catalogue</span>
          </div>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#231B16]">
            {selectedCategory === 'all'
              ? 'The Luxury Hair Collection'
              : categories.find((c) => c.slug === selectedCategory)?.name ||
                selectedCategory.toUpperCase()}
          </h1>
          <p className="text-sm text-[#54463C] max-w-2xl">
            Bespoke HD lace wigs, raw single-donor bundles, closures, and frontals crafted for effortless elegance in the United Kingdom.
          </p>
        </div>

        {/* Search Input */}
        <div className="w-full lg:w-96">
          <div className="flex items-center bg-white border border-[#D5C3B0] px-3.5 py-2.5">
            <Search className="w-4 h-4 text-[#7A5C43] mr-2.5 shrink-0" />
            <input
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder='Try "20 inch body wave" or "wig under £350"...'
              className="w-full text-sm text-[#231B16] placeholder-[#8C7A6B] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Category Bar + Sort Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 md:pb-0">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-4 py-2 text-xs uppercase tracking-widest font-medium border transition-colors whitespace-nowrap ${
              selectedCategory === 'all'
                ? 'bg-[#231B16] text-[#FAF7F2] border-[#231B16]'
                : 'bg-[#F7F2EB] text-[#54463C] border-[#E6DCD0] hover:text-[#231B16]'
            }`}
          >
            All Pieces
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              className={`px-4 py-2 text-xs uppercase tracking-widest font-medium border transition-colors whitespace-nowrap ${
                selectedCategory === cat.slug
                  ? 'bg-[#231B16] text-[#FAF7F2] border-[#231B16]'
                  : 'bg-[#F7F2EB] text-[#54463C] border-[#E6DCD0] hover:text-[#231B16]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 self-end md:self-auto">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center gap-2 px-4 py-2 bg-[#F7F2EB] border border-[#D5C3B0] text-xs uppercase tracking-wider text-[#231B16]"
          >
            <Filter className="w-3.5 h-3.5" />
            <span>Filters</span>
          </button>

          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#7A5C43]" />
            <select
              aria-label="Sort products"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="bg-white border border-[#D5C3B0] px-3 py-2 text-xs text-[#231B16] focus:outline-none"
            >
              <option value="featured">Sort: Featured</option>
              <option value="newest">Sort: Newest Arrivals</option>
              <option value="bestselling">Sort: Best Selling</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Content Grid: Sidebar Filters + Product Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar Filters */}
        <aside
          className={`lg:col-span-3 bg-[#F7F2EB] border border-[#E6DCD0] p-6 space-y-6 ${
            mobileFiltersOpen ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="flex items-center justify-between border-b border-[#E6DCD0] pb-3">
            <h2 className="font-serif text-xl text-[#231B16]">Refine Selection</h2>
            <button
              type="button"
              onClick={resetAllFilters}
              className="text-xs text-[#7A5C43] hover:text-[#231B16] inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          </div>

          {/* Max Price */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="uppercase tracking-wider text-[#54463C]">Max Price</span>
              <span className="font-mono tabular-nums font-medium text-[#231B16]">
                Up to £{maxPrice}
              </span>
            </div>
            <input
              type="range"
              min={50}
              max={600}
              step={25}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-[#231B16]"
            />
          </div>

          {/* Texture */}
          <div className="space-y-2">
            <label className="block text-xs uppercase tracking-wider text-[#54463C]">
              Texture
            </label>
            <select
              value={selectedTexture}
              onChange={(e) => setSelectedTexture(e.target.value)}
              className="w-full bg-white border border-[#D5C3B0] px-3 py-2 text-xs text-[#231B16]"
            >
              <option value="all">All Textures</option>
              <option value="Body Wave">Body Wave</option>
              <option value="Straight">Straight</option>
              <option value="Deep Wave">Deep Wave</option>
              <option value="Curly">Curly</option>
            </select>
          </div>

          {/* Lace Type */}
          <div className="space-y-2">
            <label className="block text-xs uppercase tracking-wider text-[#54463C]">
              Lace System
            </label>
            <select
              value={selectedLace}
              onChange={(e) => setSelectedLace(e.target.value)}
              className="w-full bg-white border border-[#D5C3B0] px-3 py-2 text-xs text-[#231B16]"
            >
              <option value="all">All Lace Types</option>
              <option value="HD Lace">Swiss HD Lace</option>
              <option value="Transparent Lace">Transparent Lace</option>
            </select>
          </div>

          {/* Length */}
          <div className="space-y-2">
            <label className="block text-xs uppercase tracking-wider text-[#54463C]">
              Length
            </label>
            <div className="flex flex-wrap gap-1.5">
              {['all', '16"', '18"', '20"', '22"', '24"', '26"'].map((len) => (
                <button
                  key={len}
                  type="button"
                  onClick={() => setSelectedLength(len)}
                  className={`px-2.5 py-1 text-xs border ${
                    selectedLength === len
                      ? 'bg-[#231B16] text-[#FAF7F2] border-[#231B16]'
                      : 'bg-white text-[#231B16] border-[#D5C3B0]'
                  }`}
                >
                  {len === 'all' ? 'Any' : len}
                </button>
              ))}
            </div>
          </div>

          {/* Colour */}
          <div className="space-y-2">
            <label className="block text-xs uppercase tracking-wider text-[#54463C]">
              Colour Tone
            </label>
            <select
              value={selectedColour}
              onChange={(e) => setSelectedColour(e.target.value)}
              className="w-full bg-white border border-[#D5C3B0] px-3 py-2 text-xs text-[#231B16]"
            >
              <option value="all">All Colours</option>
              <option value="Natural Black">Natural Black</option>
              <option value="Brown">Espresso / Brown</option>
              <option value="Custom">Custom Colour</option>
            </select>
          </div>

          {/* Availability */}
          <label className="flex items-center gap-2 text-xs text-[#231B16] cursor-pointer pt-2 border-t border-[#E6DCD0]">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="accent-[#231B16]"
            />
            <span>In Stock Only</span>
          </label>
        </aside>

        {/* Product Results */}
        <div className="lg:col-span-9 space-y-6">
          <div className="flex items-center justify-between text-xs text-[#7A5C43]">
            <span>
              Showing <strong className="font-mono text-[#231B16]">{filteredProducts.length}</strong>{' '}
              {filteredProducts.length === 1 ? 'piece' : 'pieces'}
            </span>
            {searchText && (
              <span>
                Search query: <strong className="text-[#231B16]">“{searchText}”</strong>
              </span>
            )}
          </div>

          {filteredProducts.length === 0 ? (
            <div className="p-12 bg-[#F7F2EB] border border-[#E6DCD0] text-center space-y-5">
              <h3 className="font-serif text-3xl text-[#231B16]">
                No Matching Pieces Found
              </h3>
              <p className="text-sm text-[#54463C] max-w-md mx-auto">
                We couldn’t find an exact match for your current filters. Reset your filters or message our UK WhatsApp concierge for a bespoke unit.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="px-6 py-3 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-widest font-medium"
                >
                  Reset All Filters
                </button>
                <button
                  type="button"
                  onClick={() =>
                    openWhatsAppModal(
                      'Request Custom Specification',
                      `Hi Juollarshair, I searched for "${searchText || 'a specific hair unit'}" and would love to enquire about custom availability.`,
                      'Shop Empty State'
                    )
                  }
                  className="px-6 py-3 border border-[#231B16] text-[#231B16] text-xs uppercase tracking-widest font-medium inline-flex items-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Ask on WhatsApp</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
