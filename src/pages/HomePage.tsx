import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  MessageCircle,
  Sparkles,
  Star,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import {
  HERO_IMAGE_PATH,
  IMG_BODY_WAVE,
  IMG_BONE_STRAIGHT,
  IMG_DEEP_WAVE,
  IMG_SALON_SERVICE,
} from '../data/demoData';

const formatSocialLink = (platform: 'instagram' | 'facebook' | 'tiktok' | 'twitter', value?: string) => {
  if (!value) return '#';
  const trimmed = value.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
  const handle = trimmed.replace(/^@/, '').replace(/^(instagram\.com\/|facebook\.com\/|tiktok\.com\/@?|twitter\.com\/|x\.com\/)/i, '');
  if (platform === 'instagram') return `https://instagram.com/${handle}`;
  if (platform === 'facebook') return `https://facebook.com/${handle}`;
  if (platform === 'tiktok') return `https://tiktok.com/@${handle}`;
  return `https://twitter.com/${handle}`;
};

export const HomePage: React.FC = () => {
  const {
    settings,
    products,
    categories,
    services,
    lookbook,
    gallery,
    approvedReviews,
    subscribeNewsletter,
    openWhatsAppModal,
  } = useStore();

  const [activeCollectionTab, setActiveCollectionTab] = useState<
    'featured' | 'new' | 'bestsellers'
  >('featured');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterConsent, setNewsletterConsent] = useState(false);
  const [submittingNews, setSubmittingNews] = useState(false);

  const displayedProducts = React.useMemo(() => {
    if (activeCollectionTab === 'new') {
      return products.filter((p) => p.newArrival || p.isNewArrival).slice(0, 6);
    }
    if (activeCollectionTab === 'bestsellers') {
      return [...products]
        .filter((p) => p.bestSeller || p.isBestSeller || (p.soldCount || 0) > 0)
        .sort((a, b) => {
          const aManual = a.bestSeller || a.isBestSeller ? 1 : 0;
          const bManual = b.bestSeller || b.isBestSeller ? 1 : 0;
          if (bManual !== aManual) return bManual - aManual;
          return (b.soldCount || 0) - (a.soldCount || 0);
        })
        .slice(0, 6);
    }
    return products.filter((p) => p.featured || p.isFeatured).slice(0, 6);
  }, [products, activeCollectionTab]);

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterConsent) return;
    setSubmittingNews(true);
    try {
      await subscribeNewsletter(newsletterEmail);
      setNewsletterEmail('');
      setNewsletterConsent(false);
    } finally {
      setSubmittingNews(false);
    }
  };

  return (
    <div className="space-y-24 sm:space-y-32 pb-20">
      {/* 1. LUXURY FULL-SCREEN HERO */}
      <section className="relative min-h-[88vh] w-full flex items-end sm:items-center overflow-hidden bg-[#1C1511]">
        <img
          src={settings.heroImage}
          alt={`${settings.businessName} editorial campaign`}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-85"
        />
        {/* Measured contrast scrim */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/25 sm:bg-gradient-to-r sm:from-black/80 sm:via-black/45 sm:to-transparent" />

        <div className="relative z-10 max-w-[1440px] mx-auto w-full px-4 sm:px-8 py-16 sm:py-24">
          <div className="max-w-2xl space-y-6 text-[#FAF7F2]">
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-[#D5C3B0]">
              <span>United Kingdom Atelier</span>
              <span aria-hidden="true">·</span>
              <span>{settings.tagline}</span>
            </div>

            <h1 className="font-serif text-4xl sm:text-6xl lg:text-7xl font-normal tracking-wide leading-[1.08] text-[#FAF7F2]">
              {settings.businessName}
            </h1>

            <p className="font-serif italic text-2xl sm:text-3xl text-[#E6DCD0]">
              “{settings.tagline}”
            </p>

            <p className="text-sm sm:text-base text-[#E6DCD0]/90 leading-relaxed max-w-xl">
              {settings.heroDescription}
            </p>

            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
              <Link
                to="/shop"
                className="px-8 py-4 bg-[#FAF7F2] text-[#231B16] text-xs uppercase tracking-[0.2em] font-semibold hover:bg-[#E6DCD0] transition-colors text-center whitespace-nowrap"
              >
                Shop Collection
              </Link>
              <Link
                to="/services"
                className="px-8 py-4 border border-[#FAF7F2] text-[#FAF7F2] text-xs uppercase tracking-[0.2em] font-medium hover:bg-[#FAF7F2]/10 transition-colors text-center whitespace-nowrap"
              >
                Book an Appointment
              </Link>
              <button
                type="button"
                onClick={() =>
                  openWhatsAppModal(
                    'Enquire with Juollarshair',
                    `Hi Juollarshair, I'd love personal guidance on your hair collection and UK services.`,
                    'Hero Concierge CTA'
                  )
                }
                className="px-6 py-4 bg-[#231B16]/80 border border-[#8B6D52] text-[#E6DCD0] text-xs uppercase tracking-[0.18em] font-medium hover:bg-[#231B16] transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 text-[#D5C3B0]" />
                <span>WhatsApp</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2 & 4. FEATURED COLLECTIONS & BEST SELLING PRODUCTS */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-8 space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#E6DCD0] pb-6">
          <div className="space-y-2">
            <span className="text-xs uppercase tracking-[0.2em] text-[#7A5C43]">
              01. Curated Edit
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#231B16]">
              Signature Hair &amp; Bespoke Units
            </h2>
          </div>

          {/* Interactive Filter Controls */}
          <div className="flex items-center gap-1 p-1 bg-[#EFE8DF] border border-[#E6DCD0] self-start">
            <button
              type="button"
              onClick={() => setActiveCollectionTab('featured')}
              className={`px-4 py-2 text-xs uppercase tracking-widest font-medium transition-colors whitespace-nowrap ${
                activeCollectionTab === 'featured'
                  ? 'bg-[#231B16] text-[#FAF7F2]'
                  : 'text-[#54463C] hover:text-[#231B16]'
              }`}
            >
              Signature Collection
            </button>
            <button
              type="button"
              onClick={() => setActiveCollectionTab('new')}
              className={`px-4 py-2 text-xs uppercase tracking-widest font-medium transition-colors whitespace-nowrap ${
                activeCollectionTab === 'new'
                  ? 'bg-[#231B16] text-[#FAF7F2]'
                  : 'text-[#54463C] hover:text-[#231B16]'
              }`}
            >
              New Arrivals
            </button>
            <button
              type="button"
              onClick={() => setActiveCollectionTab('bestsellers')}
              className={`px-4 py-2 text-xs uppercase tracking-widest font-medium transition-colors whitespace-nowrap ${
                activeCollectionTab === 'bestsellers'
                  ? 'bg-[#231B16] text-[#FAF7F2]'
                  : 'text-[#54463C] hover:text-[#231B16]'
              }`}
            >
              Best Sellers
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {displayedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        <div className="pt-4 flex justify-center">
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 px-8 py-3.5 border border-[#231B16] text-[#231B16] text-xs uppercase tracking-[0.2em] font-medium hover:bg-[#231B16] hover:text-[#FAF7F2] transition-colors"
          >
            <span>Explore Full Catalogue</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* 3. SHOP BY CATEGORY */}
      <section className="bg-[#F3ECE2] py-20 border-y border-[#E6DCD0]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <span className="text-xs uppercase tracking-[0.2em] text-[#7A5C43]">
                02. Departments
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl text-[#231B16]">
                Shop by Category
              </h2>
            </div>
            <Link
              to="/collections"
              className="text-xs uppercase tracking-widest text-[#231B16] underline hover:text-[#7A5C43]"
            >
              View All Categories
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/shop/${cat.slug}`}
                className="group bg-[#FAF7F2] border border-[#E6DCD0] overflow-hidden flex flex-col justify-between transition-transform duration-150 hover:-translate-y-0.5"
              >
                <div className="aspect-[4/5] w-full bg-[#EFE8DF] overflow-hidden">
                  {cat.image && (
                    <img
                      src={cat.image}
                      alt={cat.name}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-103"
                    />
                  )}
                </div>
                <div className="p-4 space-y-1">
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-2xl text-[#231B16]">{cat.name}</h3>
                    <ArrowRight className="w-4 h-4 text-[#7A5C43] transition-transform group-hover:translate-x-1" />
                  </div>
                  {cat.description && (
                    <p className="text-xs text-[#6E5D4F] line-clamp-2">{cat.description}</p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 5. "FIND YOUR PERFECT WIG" & AI CONCIERGE BANNER */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-8">
        <div className="bg-[#231B16] text-[#FAF7F2] p-8 sm:p-14 lg:p-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#D5C3B0]">
              <Sparkles className="w-4 h-4" />
              <span>03. Personalised Style Discovery</span>
            </div>
            <h2 className="font-serif text-3xl sm:text-5xl text-[#FAF7F2] leading-tight">
              Unsure Which Lace, Texture, or Density Suits Your Occasion?
            </h2>
            <p className="text-sm sm:text-base text-[#D5C3B0] max-w-xl leading-relaxed">
              Answer five quick questions in our interactive style consultation or upload a reference hairstyle photo to match against our UK catalogue.
            </p>
            <div className="pt-2 flex flex-wrap gap-4">
              <Link
                to="/find-your-wig"
                className="px-7 py-3.5 bg-[#FAF7F2] text-[#231B16] text-xs uppercase tracking-[0.2em] font-semibold hover:bg-[#E6DCD0] transition-colors whitespace-nowrap"
              >
                Find Your Perfect Wig
              </Link>
              <Link
                to="/ai-assistant"
                className="px-7 py-3.5 border border-[#D5C3B0] text-[#FAF7F2] text-xs uppercase tracking-[0.2em] font-medium hover:bg-[#3A2E25] transition-colors whitespace-nowrap"
              >
                Ask AI Hair Concierge
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-[#3D3027] pt-8 lg:pt-0 lg:pl-10 space-y-4">
            <h3 className="font-serif text-2xl text-[#E6DCD0]">
              Tailored to Your Preferences
            </h3>
            <ul className="space-y-3 text-xs sm:text-sm text-[#D5C3B0]">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#C7B299] shrink-0" />
                <span>Everyday wear, Bridal, Glam, or Natural looks</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#C7B299] shrink-0" />
                <span>HD Swiss Lace vs. Transparent Lace guidance</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#C7B299] shrink-0" />
                <span>Budget filtering in GBP (£) with transparent specs</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#C7B299] shrink-0" />
                <span>Reference photo upload &amp; direct WhatsApp handoff</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* 6 & 8. ABOUT JUOLLARSHAIR & WHY JUOLLARSHAIR */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-8 space-y-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-5">
            <span className="text-xs uppercase tracking-[0.2em] text-[#7A5C43]">
              04. The House of {settings.businessName}
            </span>
            <h2 className="font-serif text-3xl sm:text-5xl text-[#231B16] leading-tight">
              Crafted for Confidence. Rooted in Effortless Luxury.
            </h2>
            <p className="text-sm sm:text-base text-[#54463C] leading-relaxed">
              {settings.businessName} was founded to bring editorial-grade hair artistry and trustworthy personal care to clients across the United Kingdom. Whether selecting a glueless everyday closure unit or booking a bespoke bridal installation, every detail is handled with warmth and precision.
            </p>
            <div className="pt-2">
              <Link
                to="/about"
                className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] font-semibold text-[#231B16] border-b border-[#231B16] pb-1 hover:text-[#7A5C43]"
              >
                <span>Read Our Story</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {(settings.whyValues || []).map((val, idx) => (
              <div
                key={idx}
                className="p-6 bg-[#F7F2EB] border border-[#E6DCD0] space-y-2"
              >
                <span className="font-mono text-xs text-[#8B6D52]">0{idx + 1}</span>
                <h3 className="font-serif text-2xl text-[#231B16]">{val.title}</h3>
                <p className="text-xs sm:text-sm text-[#54463C] leading-relaxed">
                  {val.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. SIGNATURE SPOTLIGHTS & OUR SERVICES (FROM JUOLLARSHAIR SITE) */}
      <section className="bg-[#F3ECE2] py-20 border-y border-[#E6DCD0] space-y-16">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 space-y-12">
          {/* Three Signature Spotlights: Elegant Braids, Flawless Wig Installs, Luxurious Weaves */}
          <div className="space-y-3 text-center max-w-2xl mx-auto">
            <span className="text-xs uppercase tracking-[0.2em] text-[#7A5C43]">
              05. Signature Specialties
            </span>
            <h2 className="font-serif text-3xl sm:text-5xl text-[#231B16]">
              Welcome to Juollarshair
            </h2>
            <p className="text-sm sm:text-base text-[#54463C]">
              Your ultimate destination for elegant hairstyles and flawless beauty. Explore our wide range of professional hairstyling services tailored to give you a unique, elegant look.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-[#FAF7F2] border border-[#D5C3B0] overflow-hidden flex flex-col">
              <div className="aspect-[4/3] bg-[#EFE8DF] overflow-hidden">
                <img
                  src={IMG_DEEP_WAVE}
                  alt="Elegant Braids"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 space-y-2.5 flex-1 flex flex-col justify-between">
                <div className="space-y-2">
                  <span className="text-[11px] uppercase tracking-widest text-[#8B6D52] font-semibold">
                    Spotlight 01
                  </span>
                  <h3 className="font-serif text-2xl text-[#231B16]">Elegant Braids</h3>
                  <p className="text-xs sm:text-sm text-[#54463C] leading-relaxed">
                    From classic cornrows to intricate goddess braids, Juollarshair brings creativity to every plait.
                  </p>
                </div>
                <Link
                  to="/services?service=srv_elegant_braids"
                  className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest font-semibold text-[#231B16] pt-2 hover:text-[#7A5C43]"
                >
                  <span>Book Braiding</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="bg-[#FAF7F2] border border-[#D5C3B0] overflow-hidden flex flex-col">
              <div className="aspect-[4/3] bg-[#EFE8DF] overflow-hidden">
                <img
                  src={HERO_IMAGE_PATH}
                  alt="Flawless Wig Installs"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 space-y-2.5 flex-1 flex flex-col justify-between">
                <div className="space-y-2">
                  <span className="text-[11px] uppercase tracking-widest text-[#8B6D52] font-semibold">
                    Spotlight 02
                  </span>
                  <h3 className="font-serif text-2xl text-[#231B16]">Flawless Wig Installs</h3>
                  <p className="text-xs sm:text-sm text-[#54463C] leading-relaxed">
                    Get the perfect lace melt. We specialize in natural-looking wigs with secure, comfortable fits.
                  </p>
                </div>
                <Link
                  to="/services?service=srv_wig_install"
                  className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest font-semibold text-[#231B16] pt-2 hover:text-[#7A5C43]"
                >
                  <span>Book Wig Install</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="bg-[#FAF7F2] border border-[#D5C3B0] overflow-hidden flex flex-col">
              <div className="aspect-[4/3] bg-[#EFE8DF] overflow-hidden">
                <img
                  src={IMG_BONE_STRAIGHT}
                  alt="Luxurious Weaves"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 space-y-2.5 flex-1 flex flex-col justify-between">
                <div className="space-y-2">
                  <span className="text-[11px] uppercase tracking-widest text-[#8B6D52] font-semibold">
                    Spotlight 03
                  </span>
                  <h3 className="font-serif text-2xl text-[#231B16]">Luxurious Weaves</h3>
                  <p className="text-xs sm:text-sm text-[#54463C] leading-relaxed">
                    Boost your confidence with sleek, silky weaves that blend seamlessly with your natural hair.
                  </p>
                </div>
                <Link
                  to="/services?service=srv_luxurious_weaves"
                  className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest font-semibold text-[#231B16] pt-2 hover:text-[#7A5C43]"
                >
                  <span>Book Weave Service</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>

          {/* Four Additional Service Pillars: Hair Coloring, Natural Hair Care, Bridal Styling, Hair Accessories */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="p-6 bg-[#FAF7F2] border border-[#E6DCD0] space-y-2">
              <h3 className="font-serif text-xl text-[#231B16]">Hair Coloring</h3>
              <p className="text-xs text-[#54463C] leading-relaxed">
                Vibrant colors, soft hues, or bold transformations — we do it all with precision and care.
              </p>
            </div>
            <div className="p-6 bg-[#FAF7F2] border border-[#E6DCD0] space-y-2">
              <h3 className="font-serif text-xl text-[#231B16]">Natural Hair Care</h3>
              <p className="text-xs text-[#54463C] leading-relaxed">
                Gentle treatments and protective styles that celebrate and nourish your natural texture.
              </p>
            </div>
            <div className="p-6 bg-[#FAF7F2] border border-[#E6DCD0] space-y-2">
              <h3 className="font-serif text-xl text-[#231B16]">Bridal Styling</h3>
              <p className="text-xs text-[#54463C] leading-relaxed">
                Get wedding-ready with timeless, elegant looks crafted just for your special day.
              </p>
            </div>
            <div className="p-6 bg-[#FAF7F2] border border-[#E6DCD0] space-y-2">
              <h3 className="font-serif text-xl text-[#231B16]">Hair Accessories</h3>
              <p className="text-xs text-[#54463C] leading-relaxed">
                Complete your look with our curated collection of luxury clips, silk wraps, and hair care essentials.
              </p>
            </div>
          </div>
        </div>

        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center pt-6 border-t border-[#D5C3B0]">
          <div className="lg:col-span-5">
            <div className="aspect-[4/3] bg-[#EFE8DF] border border-[#D5C3B0] overflow-hidden">
              <img
                src={IMG_SALON_SERVICE}
                alt="Juollarshair UK Salon Atelier"
                referrerPolicy="no-referrer"
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-2">
              <span className="text-xs uppercase tracking-[0.2em] text-[#7A5C43]">
                Online Booking Menu
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl text-[#231B16]">
                Book Your Appointment Online
              </h2>
              <p className="text-sm text-[#54463C] max-w-2xl">
                Reserve your private appointment slot online. Choose your service, date, and available time with real-time double-booking protection.
              </p>
            </div>

            <div className="divide-y divide-[#D5C3B0] border-y border-[#D5C3B0]">
              {services.slice(0, 5).map((srv) => (
                <div
                  key={srv.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-serif text-xl text-[#231B16]">{srv.name}</h3>
                      <span className="text-xs text-[#7A5C43]">
                        · {srv.durationMinutes} mins
                      </span>
                    </div>
                    <p className="text-xs text-[#54463C] line-clamp-1 mt-0.5">
                      {srv.description}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <span className="font-mono text-sm tabular-nums font-medium text-[#231B16]">
                      £{srv.price.toFixed(2)}
                    </span>
                    <Link
                      to={`/services?service=${srv.id}`}
                      className="px-4 py-2 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-widest hover:bg-[#3A2E25] whitespace-nowrap"
                    >
                      Book
                    </Link>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-4 pt-2">
              <Link
                to="/services"
                className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-[0.2em] font-medium hover:bg-[#3A2E25]"
              >
                <Calendar className="w-4 h-4" />
                <span>View Full Service Menu &amp; Book</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 9. LOOKBOOK PREVIEW */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-8 space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E6DCD0] pb-6">
          <div className="space-y-2">
            <span className="text-xs uppercase tracking-[0.2em] text-[#7A5C43]">
              06. Editorial Archive
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#231B16]">
              The Lookbook
            </h2>
          </div>
          <Link
            to="/lookbook"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-[#231B16] hover:text-[#7A5C43]"
          >
            <span>Explore Full Lookbook</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {lookbook.slice(0, 2).map((item) => (
            <div
              key={item.id}
              className="group bg-[#F7F2EB] border border-[#E6DCD0] overflow-hidden flex flex-col"
            >
              <div className="aspect-[16/10] bg-[#EFE8DF] overflow-hidden">
                <img
                  src={item.image}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-103"
                />
              </div>
              <div className="p-6 sm:p-8 space-y-3">
                <span className="text-xs uppercase tracking-widest text-[#7A5C43]">
                  {item.category}
                </span>
                <h3 className="font-serif text-2xl sm:text-3xl text-[#231B16]">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#54463C] leading-relaxed">
                  {item.description}
                </p>
                <div className="pt-2">
                  <Link
                    to="/lookbook"
                    className="inline-flex items-center gap-2 text-xs uppercase tracking-widest font-semibold text-[#231B16] border-b border-[#231B16] pb-1 hover:text-[#7A5C43]"
                  >
                    <span>Shop This Look</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 11. CUSTOMER TESTIMONIALS / MODERATED REVIEWS */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-8 space-y-8">
        <div className="border-b border-[#E6DCD0] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <span className="text-xs uppercase tracking-[0.2em] text-[#7A5C43]">
              07. Client Reflections
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#231B16]">
              Verified Client Reviews
            </h2>
          </div>
          <span className="text-xs text-[#7A5C43]">
            Moderated for authenticity · Only approved client reviews are published
          </span>
        </div>

        {approvedReviews.length === 0 ? (
          <div className="p-8 sm:p-10 bg-[#F7F2EB] border border-[#E6DCD0] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-xl">
              <h3 className="font-serif text-2xl text-[#231B16]">
                Authentic Client Reviews Only
              </h3>
              <p className="text-xs sm:text-sm text-[#54463C] leading-relaxed">
                We never display fabricated testimonials. Purchased a unit or visited our UK studio? Select any product to leave your review for admin moderation.
              </p>
            </div>
            <Link
              to="/shop"
              className="px-6 py-3 border border-[#231B16] text-[#231B16] text-xs uppercase tracking-widest font-medium hover:bg-[#231B16] hover:text-[#FAF7F2] whitespace-nowrap"
            >
              Review a Product
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {approvedReviews.slice(0, 3).map((rev) => (
              <div
                key={rev.id}
                className="p-6 bg-[#F7F2EB] border border-[#E6DCD0] flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-1 text-[#8B6D52]">
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-current" />
                    ))}
                  </div>
                  <p className="text-sm text-[#231B16] leading-relaxed">
                    “{rev.comment}”
                  </p>
                </div>
                <div className="pt-3 border-t border-[#E6DCD0] text-xs text-[#7A5C43]">
                  <span className="font-semibold text-[#231B16]">{rev.authorName}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{rev.productName}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 10. INSTAGRAM / SOCIAL GALLERY */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs uppercase tracking-[0.2em] text-[#7A5C43]">
              08. Follow Us on Social Media
            </span>
            <h2 className="font-serif text-3xl text-[#231B16]">
              <a
                href={formatSocialLink('instagram', settings.instagramUsername)}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline"
              >
                Instagram: {settings.instagramUsername}
              </a>
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-[#7A5C43]">
            <a
              href={formatSocialLink('facebook', settings.facebookUsername)}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#231B16] underline"
            >
              Facebook: {settings.facebookUsername}
            </a>
            <span>·</span>
            <a
              href={formatSocialLink('tiktok', settings.tiktokUsername)}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#231B16] underline"
            >
              TikTok: {settings.tiktokUsername}
            </a>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {gallery.slice(0, 5).map((item) => (
            <div
              key={item.id}
              className="group relative aspect-square bg-[#EFE8DF] border border-[#E6DCD0] overflow-hidden"
            >
              <img
                src={item.image}
                alt={item.caption}
                referrerPolicy="no-referrer"
                loading="lazy"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity p-4 flex flex-col justify-end text-[#FAF7F2]">
                <span className="text-[10px] uppercase tracking-widest text-[#D5C3B0]">
                  {item.platform || 'Instagram'}
                </span>
                <p className="text-xs line-clamp-2 mt-1">{item.caption}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 12, 13 & 14. NEWSLETTER ("THE JUOLLARSHAIR EDIT") & LARGE WHATSAPP CTA */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 border border-[#D5C3B0] bg-[#F5EFE6]">
          {/* Newsletter */}
          <div className="p-8 sm:p-12 lg:p-16 space-y-5 border-b lg:border-b-0 lg:border-r border-[#D5C3B0]">
            <span className="text-xs uppercase tracking-[0.2em] text-[#7A5C43]">
              Private List
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#231B16]">
              The Juollarshair Edit
            </h2>
            <p className="text-sm text-[#54463C] leading-relaxed">
              Receive priority access to new arrivals, seasonal promotions, lookbook releases, and bespoke UK hair care rituals.
            </p>

            <form onSubmit={handleNewsletterSubmit} className="space-y-3 pt-2">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="flex-1 bg-white border border-[#D5C3B0] px-4 py-3 text-sm text-[#231B16] focus:outline-none focus:border-[#231B16]"
                />
                <button
                  type="submit"
                  disabled={submittingNews || !newsletterConsent}
                  className="px-7 py-3 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-widest font-medium hover:bg-[#3A2E25] disabled:opacity-50 whitespace-nowrap"
                >
                  {submittingNews ? 'Joining...' : 'Subscribe'}
                </button>
              </div>
              <label className="flex items-start gap-2 text-xs text-[#6E5D4F] cursor-pointer">
                <input
                  type="checkbox"
                  checked={newsletterConsent}
                  onChange={(e) => setNewsletterConsent(e.target.checked)}
                  className="mt-0.5 accent-[#231B16]"
                />
                <span>
                  I agree to receive marketing updates from {settings.businessName} in accordance with the{' '}
                  <Link to="/policies/privacy" className="underline">
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>
            </form>
          </div>

          {/* Large WhatsApp CTA */}
          <div className="p-8 sm:p-12 lg:p-16 flex flex-col justify-between space-y-6 bg-[#EFE8DF]">
            <div className="space-y-3">
              <span className="text-xs uppercase tracking-[0.2em] text-[#7A5C43]">
                Direct Personal Concierge
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl text-[#231B16]">
                Order, Customise, or Enquire via WhatsApp
              </h2>
              <p className="text-sm text-[#54463C] leading-relaxed">
                Prefer speaking directly with a specialist? Message us on WhatsApp for custom cap measurements, bespoke colour matching, availability checks, or instant order placement.
              </p>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() =>
                  openWhatsAppModal(
                    'Speak with Juollarshair Concierge',
                    `Hi Juollarshair, I'd like personal assistance with placing an order or booking a UK appointment.`,
                    'Homepage WhatsApp CTA'
                  )
                }
                className="inline-flex items-center gap-3 px-8 py-4 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-[0.2em] font-semibold hover:bg-[#3A2E25] transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-[#D5C3B0]" />
                <span>Start WhatsApp Conversation</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
