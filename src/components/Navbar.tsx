import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Heart,
  Menu,
  MessageCircle,
  Search,
  ShoppingBag,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const Navbar: React.FC = () => {
  const {
    settings,
    cart,
    setIsCartOpen,
    wishlistIds,
    isAdmin,
    openWhatsAppModal,
  } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  const totalBagItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/shop?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchOpen(false);
      setMobileMenuOpen(false);
    }
  };

  const navItems = [
    { label: 'Home', path: '/' },
    { label: 'Shop', path: '/shop' },
    { label: 'Collections', path: '/collections' },
    { label: 'Services', path: '/services' },
    { label: 'Lookbook', path: '/lookbook' },
    { label: 'About', path: '/about' },
    { label: 'Contact', path: '/contact' },
  ];

  return (
    <>
      {/* Editable Announcement Bar (<= 40px height) */}
      {settings.announcementEnabled && settings.announcementBanner && !bannerDismissed && (
        <div className="bg-[#231B16] text-[#F5EFE6] text-xs px-4 h-9 flex items-center justify-between border-b border-[#3A2E25]">
          <div className="w-6" aria-hidden="true" />
          <Link
            to="/shop"
            className="tracking-widest uppercase text-[11px] font-medium truncate hover:underline"
          >
            {settings.announcementBanner}
          </Link>
          <button
            type="button"
            onClick={() => setBannerDismissed(true)}
            aria-label="Dismiss announcement"
            className="text-[#D5C3B0] hover:text-white p-1"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Sticky Header — Strict 3-Zone Contract */}
      <header className="sticky top-0 z-40 bg-[#FAF7F2]/95 backdrop-blur-md border-b border-[#E6DCD0]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-16 sm:h-20 flex items-center justify-between gap-4">
          {/* Zone 1: Brand Wordmark (Single text element) */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-[#231B16] hover:text-[#7A5C43]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Link
              to="/"
              className="font-serif text-2xl sm:text-3xl font-semibold tracking-[0.14em] text-[#231B16] whitespace-nowrap"
            >
              {settings.businessName || 'JUOLLARSHAIR'}
            </Link>
          </div>

          {/* Zone 2: Clean Typography Navigation Links */}
          <nav
            aria-label="Main Navigation"
            className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#54463C]"
          >
            {navItems.slice(0, 5).map((item) => {
              const isActive =
                item.path === '/'
                  ? location.pathname === '/'
                  : location.pathname.startsWith(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`py-1 whitespace-nowrap transition-colors border-b ${
                    isActive
                      ? 'text-[#231B16] border-[#231B16]'
                      : 'border-transparent hover:text-[#231B16] hover:border-[#C7B299]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <div className="hidden xl:flex items-center gap-7">
              {navItems.slice(5).map((item) => {
                const isActive = location.pathname.startsWith(item.path);
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`py-1 whitespace-nowrap transition-colors border-b ${
                      isActive
                        ? 'text-[#231B16] border-[#231B16]'
                        : 'border-transparent hover:text-[#231B16] hover:border-[#C7B299]'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
            {isAdmin && (
              <Link
                to="/admin"
                className="py-1 whitespace-nowrap text-[#7A5C43] font-semibold hover:text-[#231B16] transition-colors"
              >
                Admin
              </Link>
            )}
          </nav>

          {/* Zone 3: Right-side Utilities */}
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="Search catalogue"
              className="p-2.5 text-[#231B16] hover:text-[#7A5C43] transition-colors"
            >
              <Search className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            <Link
              to="/ai-assistant"
              title="AI Hair Concierge"
              aria-label="AI Hair Concierge"
              className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#54463C] hover:text-[#231B16] transition-colors whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4 text-[#8B6D52]" />
              <span className="hidden md:inline">Concierge</span>
            </Link>

            <Link
              to="/wishlist"
              aria-label={`Wishlist (${wishlistIds.length} items)`}
              className="relative p-2.5 text-[#231B16] hover:text-[#7A5C43] transition-colors"
            >
              <Heart className="w-4 h-4 sm:w-5 sm:h-5" />
              {wishlistIds.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-[#8B6D52] text-white text-[10px] font-mono tabular-nums flex items-center justify-center rounded-full">
                  {wishlistIds.length}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              aria-label={`Shopping bag (${totalBagItems} items)`}
              className="relative p-2.5 text-[#231B16] hover:text-[#7A5C43] transition-colors"
            >
              <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5" />
              {totalBagItems > 0 && (
                <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-[#231B16] text-[#FAF7F2] text-[10px] font-mono tabular-nums flex items-center justify-center rounded-full">
                  {totalBagItems}
                </span>
              )}
            </button>

            <Link
              to="/account"
              aria-label="Customer account"
              className="p-2.5 text-[#231B16] hover:text-[#7A5C43] transition-colors"
            >
              <User className="w-4 h-4 sm:w-5 sm:h-5" />
            </Link>

            <button
              type="button"
              onClick={() =>
                openWhatsAppModal(
                  'Speak with Juollarshair Concierge',
                  `Hi Juollarshair, I'm browsing your website and would love personal assistance with your collection and UK services.`,
                  'Direct WhatsApp Concierge'
                )
              }
              aria-label="Contact on WhatsApp"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#231B16] text-[#FAF7F2] hover:bg-[#3A2E25] transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </button>
          </div>
        </div>

        {/* Expandable Search Bar */}
        {searchOpen && (
          <div className="border-t border-[#E6DCD0] bg-[#FAF7F2] px-4 sm:px-8 py-4">
            <form
              onSubmit={handleSearchSubmit}
              className="max-w-3xl mx-auto flex items-center gap-3"
            >
              <Search className="w-4 h-4 text-[#7A5C43] shrink-0" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder='Search e.g. "20 inch body wave", "curly wig", "wig under £300", "HD lace"...'
                autoFocus
                className="w-full bg-transparent text-sm text-[#231B16] placeholder-[#8C7A6B] focus:outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium bg-[#231B16] text-[#FAF7F2] hover:bg-[#3A2E25] whitespace-nowrap"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="p-2 text-[#8C7A6B] hover:text-[#231B16]"
              >
                <X className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-80 max-w-[85vw] bg-[#FAF7F2] h-full flex flex-col justify-between p-6 overflow-y-auto z-10 border-r border-[#E6DCD0]">
            <div>
              <div className="flex items-center justify-between pb-6 border-b border-[#E6DCD0]">
                <span className="font-serif text-2xl tracking-[0.14em] font-semibold text-[#231B16]">
                  {settings.businessName}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close menu"
                  className="p-2 text-[#231B16]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSearchSubmit} className="my-5">
                <div className="flex items-center border border-[#D5C3B0] bg-white px-3 py-2">
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search wigs, textures, lengths..."
                    className="w-full text-sm text-[#231B16] placeholder-[#8C7A6B] focus:outline-none"
                  />
                  <button type="submit" aria-label="Search" className="text-[#7A5C43]">
                    <Search className="w-4 h-4" />
                  </button>
                </div>
              </form>

              <nav className="flex flex-col space-y-1">
                {navItems.map((item) => (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-3 text-base font-medium text-[#231B16] border-b border-[#EFE8DF] hover:text-[#7A5C43]"
                  >
                    {item.label}
                  </Link>
                ))}
                <Link
                  to="/find-your-wig"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-3 text-base font-medium text-[#7A5C43] border-b border-[#EFE8DF]"
                >
                  Find Your Perfect Wig
                </Link>
                <Link
                  to="/ai-assistant"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-3 text-base font-medium text-[#7A5C43] border-b border-[#EFE8DF]"
                >
                  AI Hair Concierge &amp; Style Match
                </Link>
                {isAdmin && (
                  <Link
                    to="/admin"
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-3 text-base font-semibold text-[#231B16] border-b border-[#EFE8DF]"
                  >
                    Admin Dashboard
                  </Link>
                )}
              </nav>
            </div>

            <div className="pt-6 space-y-3">
              <Link
                to="/services"
                onClick={() => setMobileMenuOpen(false)}
                className="block w-full text-center py-3 px-4 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-widest font-medium"
              >
                Book an Appointment
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openWhatsAppModal(
                    'Speak with Juollarshair',
                    `Hi Juollarshair, I'd love assistance choosing the right hair unit or appointment.`,
                    'Mobile Concierge'
                  );
                }}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 border border-[#231B16] text-[#231B16] text-xs uppercase tracking-widest font-medium"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp Concierge</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
