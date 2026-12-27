import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext';

const formatSocialUrl = (platform: 'instagram' | 'facebook' | 'tiktok' | 'twitter', value?: string) => {
  if (!value) return '#';
  const trimmed = value.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
  const handle = trimmed.replace(/^@/, '').replace(/^(instagram\.com\/|facebook\.com\/|tiktok\.com\/@?|twitter\.com\/|x\.com\/)/i, '');
  if (platform === 'instagram') return `https://instagram.com/${handle}`;
  if (platform === 'facebook') return `https://facebook.com/${handle}`;
  if (platform === 'tiktok') return `https://tiktok.com/@${handle}`;
  return `https://twitter.com/${handle}`;
};

export const Footer: React.FC = () => {
  const { settings, openWhatsAppModal } = useStore();

  return (
    <footer className="bg-[#1C1511] text-[#E6DCD0] border-t border-[#332720]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-16 sm:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-14 border-b border-[#332720]">
          {/* Column 1: Brand Statement & Address/Contact */}
          <div className="lg:col-span-2 space-y-4">
            <Link
              to="/"
              className="font-serif text-3xl tracking-[0.16em] text-[#FAF7F2] block"
            >
              {settings.businessName}
            </Link>
            <p className="text-sm text-[#C4B5A5] max-w-sm leading-relaxed">
              {settings.tagline} — Elegant braids, flawless wig installs, luxurious weaves, custom hair coloring, natural hair care, bridal styling, and luxury hair accessories.
            </p>
            <div className="text-xs text-[#C4B5A5] space-y-2 pt-2">
              <div className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#D5C3B0] shrink-0 mt-0.5" />
                <span>{settings.businessAddress}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[#D5C3B0] shrink-0" />
                <a href={`tel:${settings.businessPhone}`} className="hover:text-white transition-colors">
                  {settings.businessPhone}
                </a>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#D5C3B0] shrink-0" />
                <a href={`mailto:${settings.businessEmail}`} className="hover:text-white transition-colors">
                  {settings.businessEmail}
                </a>
              </div>
              <p className="text-[#A89684] pt-1">Hours: {settings.businessHours}</p>
            </div>
          </div>

          {/* Column 2: Collections */}
          <div className="space-y-3">
            <h3 className="font-serif text-lg text-[#FAF7F2] tracking-wide">
              Collections
            </h3>
            <ul className="space-y-2.5 text-sm text-[#C4B5A5]">
              <li>
                <Link to="/shop" className="hover:text-white transition-colors">
                  All Luxury Hair
                </Link>
              </li>
              <li>
                <Link to="/shop/wigs" className="hover:text-white transition-colors">
                  HD &amp; Glueless Wigs
                </Link>
              </li>
              <li>
                <Link to="/shop/bundles" className="hover:text-white transition-colors">
                  Luxurious Weaves &amp; Bundles
                </Link>
              </li>
              <li>
                <Link to="/shop/frontals" className="hover:text-white transition-colors">
                  Frontals &amp; Closures
                </Link>
              </li>
              <li>
                <Link to="/shop/accessories" className="hover:text-white transition-colors">
                  Hair Accessories
                </Link>
              </li>
              <li>
                <Link to="/find-your-wig" className="hover:text-white transition-colors">
                  Find Your Perfect Wig
                </Link>
              </li>
              <li>
                <Link to="/lookbook" className="hover:text-white transition-colors">
                  Editorial Lookbook
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Atelier & Services */}
          <div className="space-y-3">
            <h3 className="font-serif text-lg text-[#FAF7F2] tracking-wide">
              Our Services &amp; Care
            </h3>
            <ul className="space-y-2.5 text-sm text-[#C4B5A5]">
              <li>
                <Link to="/services" className="hover:text-white transition-colors">
                  Flawless Wig Installs
                </Link>
              </li>
              <li>
                <Link to="/services" className="hover:text-white transition-colors">
                  Elegant Braids &amp; Weaves
                </Link>
              </li>
              <li>
                <Link to="/services" className="hover:text-white transition-colors">
                  Hair Coloring &amp; Natural Care
                </Link>
              </li>
              <li>
                <Link to="/services" className="hover:text-white transition-colors">
                  Bridal Styling Appointments
                </Link>
              </li>
              <li>
                <Link to="/ai-assistant" className="hover:text-white transition-colors">
                  AI Hair Concierge
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-white transition-colors">
                  About Juollarshair
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white transition-colors">
                  Get in Touch &amp; Help
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Policies & Social */}
          <div className="space-y-3">
            <h3 className="font-serif text-lg text-[#FAF7F2] tracking-wide">
              Social &amp; Legal
            </h3>
            <div className="space-y-2 text-xs text-[#C4B5A5] pb-3 border-b border-[#332720]">
              <p>
                <span className="text-[#A89684] uppercase tracking-wider">Instagram: </span>
                <a
                  href={formatSocialUrl('instagram', settings.instagramUsername)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#FAF7F2] hover:underline"
                >
                  {settings.instagramUsername}
                </a>
              </p>
              <p>
                <span className="text-[#A89684] uppercase tracking-wider">Facebook: </span>
                <a
                  href={formatSocialUrl('facebook', settings.facebookUsername)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#FAF7F2] hover:underline"
                >
                  {settings.facebookUsername}
                </a>
              </p>
              <p>
                <span className="text-[#A89684] uppercase tracking-wider">TikTok: </span>
                <a
                  href={formatSocialUrl('tiktok', settings.tiktokUsername)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#FAF7F2] hover:underline"
                >
                  {settings.tiktokUsername}
                </a>
              </p>
              {settings.twitterUsername && (
                <p>
                  <span className="text-[#A89684] uppercase tracking-wider">Twitter / X: </span>
                  <a
                    href={formatSocialUrl('twitter', settings.twitterUsername)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#FAF7F2] hover:underline"
                  >
                    {settings.twitterUsername}
                  </a>
                </p>
              )}
              <p>
                <span className="text-[#A89684] uppercase tracking-wider">WhatsApp: </span>
                <span className="text-[#FAF7F2]">{settings.whatsappNumber}</span>
              </p>
            </div>

            <ul className="space-y-1.5 text-xs text-[#C4B5A5] pt-1">
              <li>
                <Link to="/policies/delivery" className="hover:text-white transition-colors">
                  UK Delivery Policy
                </Link>
              </li>
              <li>
                <Link to="/policies/returns" className="hover:text-white transition-colors">
                  Returns &amp; Refund Policy
                </Link>
              </li>
              <li>
                <Link to="/policies/privacy" className="hover:text-white transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/policies/terms" className="hover:text-white transition-colors">
                  Terms &amp; Conditions
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#9C8B7A]">
          <p>
            &copy; {new Date().getFullYear()} {settings.businessName}. United Kingdom. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <span>Payments Accepted: Cash &amp; WhatsApp Concierge</span>
            <Link to="/admin" className="hover:text-[#FAF7F2] underline">
              Owner Admin Portal
            </Link>
          </div>
        </div>
      </div>

      {/* Floating Thumb-Friendly WhatsApp Button */}
      <button
        type="button"
        onClick={() =>
          openWhatsAppModal(
            'Juollarshair WhatsApp Concierge',
            `Hi Juollarshair, I have a question regarding your hair collection and UK services.`,
            'Floating Concierge Button'
          )
        }
        aria-label="Chat with Juollarshair on WhatsApp"
        className="fixed bottom-5 right-5 z-30 flex items-center gap-2 bg-[#231B16] text-[#FAF7F2] border border-[#8B6D52] px-4 py-3 shadow-lg hover:bg-[#3A2E25] transition-transform duration-150 hover:-translate-y-0.5"
      >
        <MessageCircle className="w-4 h-4 text-[#D5C3B0]" />
        <span className="text-xs font-medium tracking-wider uppercase">WhatsApp</span>
      </button>
    </footer>
  );
};
