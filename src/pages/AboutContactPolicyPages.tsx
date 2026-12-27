import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  Globe,
  HelpCircle,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  ShieldAlert,
  Truck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { HERO_IMAGE_PATH, IMG_SALON_SERVICE } from '../data/demoData';

const formatSocialHref = (platform: 'instagram' | 'facebook' | 'tiktok' | 'twitter', value?: string) => {
  if (!value) return '#';
  const trimmed = value.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
  const handle = trimmed.replace(/^@/, '').replace(/^(instagram\.com\/|facebook\.com\/|tiktok\.com\/@?|twitter\.com\/|x\.com\/)/i, '');
  if (platform === 'instagram') return `https://instagram.com/${handle}`;
  if (platform === 'facebook') return `https://facebook.com/${handle}`;
  if (platform === 'tiktok') return `https://tiktok.com/@${handle}`;
  return `https://twitter.com/${handle}`;
};

export const AboutPage: React.FC = () => {
  const { settings, openWhatsAppModal } = useStore();

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12 sm:py-20 space-y-20">
      {/* Editorial Hero */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center border-b border-[#E6DCD0] pb-16">
        <div className="lg:col-span-6 space-y-6">
          <span className="text-xs uppercase tracking-[0.2em] text-[#7A5C43]">
            About {settings.businessName} · Beauty &amp; Style
          </span>
          <h1 className="font-serif text-4xl sm:text-6xl text-[#231B16] leading-tight">
            Welcome to {settings.businessName}
          </h1>
          <p className="font-serif italic text-xl sm:text-2xl text-[#7A5C43]">
            “{settings.tagline}”
          </p>
          <p className="text-sm sm:text-base text-[#54463C] leading-relaxed">
            {settings.businessName} is your ultimate destination for elegant hairstyles and flawless beauty in the United Kingdom. From classic cornrows and intricate goddess braids to natural-looking HD lace wig installs with secure, comfortable fits and sleek, luxurious weaves that blend seamlessly with your natural hair.
          </p>
          <p className="text-sm sm:text-base text-[#54463C] leading-relaxed">
            Explore our wide range of professional hairstyling services tailored to give you a unique, elegant look — including vibrant custom hair coloring, gentle natural hair care treatments, timeless bridal styling for your special day, and curated hair accessories.
          </p>
          <div className="flex flex-wrap gap-4 pt-2">
            <Link
              to="/shop"
              className="px-7 py-3.5 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-widest font-semibold"
            >
              Explore Collection
            </Link>
            <Link
              to="/services"
              className="px-7 py-3.5 border border-[#231B16] text-[#231B16] text-xs uppercase tracking-widest font-medium"
            >
              Book an Appointment
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6 grid grid-cols-2 gap-4">
          <div className="aspect-[3/4] bg-[#EFE8DF] border border-[#D5C3B0] overflow-hidden">
            <img
              src={HERO_IMAGE_PATH}
              alt="Juollarshair Editorial"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="aspect-[3/4] bg-[#EFE8DF] border border-[#D5C3B0] overflow-hidden mt-8">
            <img
              src={IMG_SALON_SERVICE}
              alt="Juollarshair Studio"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* Why Juollarshair Values */}
      <div className="space-y-8">
        <div className="space-y-2">
          <span className="text-xs uppercase tracking-[0.2em] text-[#7A5C43]">
            Our Specialties &amp; Services
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#231B16]">
            Why {settings.businessName}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6">
          {(settings.whyValues || []).map((val, idx) => (
            <div
              key={idx}
              className="p-6 bg-[#F7F2EB] border border-[#E6DCD0] space-y-3"
            >
              <span className="font-mono text-xs text-[#8B6D52]">0{idx + 1}</span>
              <h3 className="font-serif text-2xl text-[#231B16]">{val.title}</h3>
              <p className="text-xs text-[#54463C] leading-relaxed">
                {val.description}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Bespoke Concierge Banner */}
      <div className="p-8 sm:p-12 bg-[#231B16] text-[#FAF7F2] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <h2 className="font-serif text-3xl">Speak With Our UK Team</h2>
          <p className="text-xs sm:text-sm text-[#D5C3B0]">
            Have questions about custom cap sizing, braiding, wig installs, weaves, or bridal bookings? Connect with us directly on WhatsApp.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            openWhatsAppModal(
              'Connect with Juollarshair',
              `Hi Juollarshair, I'd love to learn more about your bespoke wigs and UK appointments.`,
              'About Page CTA'
            )
          }
          className="px-7 py-4 bg-[#FAF7F2] text-[#231B16] text-xs uppercase tracking-widest font-semibold flex items-center gap-2 whitespace-nowrap"
        >
          <MessageCircle className="w-4 h-4" />
          <span>Message on WhatsApp</span>
        </button>
      </div>
    </div>
  );
};

export const ContactPage: React.FC = () => {
  const { settings, openWhatsAppModal, addToast } = useStore();
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [messageSent, setMessageSent] = useState(false);

  const handleSendGetInTouch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !contactEmail.trim() || !contactMessage.trim()) return;
    setMessageSent(true);
    addToast(
      'Message Prepared',
      'Thank you for getting in touch with Juollarshair! You can also send your message directly via WhatsApp.',
      'success'
    );
  };

  const faqs = [
    {
      q: 'How do I place an order on Juollarshair?',
      a: 'Select your preferred wig, bundle, or frontal, choose your length, density, lace type, and cap size, add to bag, and complete checkout using either WhatsApp Order Concierge or Cash payment.',
    },
    {
      q: 'What hairstyling services do you offer?',
      a: 'We specialize in Elegant Braids (classic cornrows to goddess braids), Flawless Wig Installs with a natural lace melt, Luxurious Weaves, Hair Coloring, Natural Hair Care, and Bridal Styling.',
    },
    {
      q: 'Do you ship outside the United Kingdom?',
      a: 'Juollarshair operates within the United Kingdom (England, Scotland, Wales, and Northern Ireland) with all prices in GBP (£).',
    },
    {
      q: 'How do I book an installation, braiding, or bridal appointment?',
      a: 'Visit our Services page, choose your treatment, select an available date and time slot, and confirm your booking request.',
    },
  ];

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12 sm:py-16 space-y-16">
      <div className="border-b border-[#E6DCD0] pb-8 space-y-2">
        <span className="text-xs uppercase tracking-[0.2em] text-[#7A5C43]">
          Get in Touch · Client Concierge &amp; Social Connect
        </span>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#231B16]">
          Contact {settings.businessName}
        </h1>
        <p className="text-sm text-[#54463C] max-w-2xl">
          Reach us via WhatsApp, Instagram, Facebook, email, or phone for order assistance, bespoke wig consultations, braiding &amp; bridal bookings, and UK delivery enquiries.
        </p>
      </div>

      {/* Contact Channels Grid: WhatsApp, Email, Phone, Studio Address */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="p-6 bg-[#F7F2EB] border border-[#E6DCD0] space-y-3 flex flex-col justify-between">
          <div className="space-y-2">
            <MessageCircle className="w-5 h-5 text-[#8B6D52]" />
            <h2 className="font-serif text-2xl text-[#231B16]">WhatsApp Concierge</h2>
            <p className="text-xs font-mono text-[#54463C]">{settings.whatsappNumber}</p>
            <p className="text-xs text-[#7A5C43]">
              Fastest response for availability, custom units, orders, and booking help.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              openWhatsAppModal(
                'General Client Enquiry',
                `Hi Juollarshair, I need assistance with an enquiry from your Contact page.`,
                'Contact Page'
              )
            }
            className="w-full py-2.5 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-widest font-medium"
          >
            Chat on WhatsApp
          </button>
        </div>

        <div className="p-6 bg-[#F7F2EB] border border-[#E6DCD0] space-y-2">
          <Mail className="w-5 h-5 text-[#8B6D52]" />
          <h2 className="font-serif text-2xl text-[#231B16]">Email Address</h2>
          <a
            href={`mailto:${settings.businessEmail}`}
            className="text-xs font-mono text-[#231B16] underline break-all block"
          >
            {settings.businessEmail}
          </a>
          <p className="text-xs text-[#7A5C43] pt-1">
            Direct email for order enquiries, bridal styling quotes, and client support.
          </p>
        </div>

        <div className="p-6 bg-[#F7F2EB] border border-[#E6DCD0] space-y-2">
          <Phone className="w-5 h-5 text-[#8B6D52]" />
          <h2 className="font-serif text-2xl text-[#231B16]">Telephone</h2>
          <a
            href={`tel:${settings.businessPhone}`}
            className="text-xs font-mono text-[#231B16] underline block"
          >
            {settings.businessPhone}
          </a>
          <p className="text-xs text-[#7A5C43] pt-1">{settings.businessHours}</p>
        </div>

        <div className="p-6 bg-[#F7F2EB] border border-[#E6DCD0] space-y-2">
          <MapPin className="w-5 h-5 text-[#8B6D52]" />
          <h2 className="font-serif text-2xl text-[#231B16]">UK Studio Address</h2>
          <p className="text-xs text-[#231B16] font-medium">{settings.businessAddress}</p>
          <p className="text-xs text-[#7A5C43] pt-1">
            United Kingdom · Appointments by prior reservation.
          </p>
        </div>
      </div>

      {/* Social Media Directory (Instagram, Facebook, TikTok, Twitter/X) & Get in Touch Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Get in Touch Form (from Juollarshair HTML template) */}
        <div className="lg:col-span-7 p-6 sm:p-10 bg-[#F7F2EB] border border-[#E6DCD0] space-y-6">
          <div className="space-y-1.5">
            <span className="text-xs uppercase tracking-[0.2em] text-[#7A5C43]">
              Direct Enquiry
            </span>
            <h2 className="font-serif text-3xl text-[#231B16]">Get in Touch</h2>
            <p className="text-xs sm:text-sm text-[#54463C]">
              Send us a message with your questions about braids, wig installations, weaves, bridal hair, or orders.
            </p>
          </div>

          {messageSent ? (
            <div className="p-6 bg-white border border-[#231B16] space-y-4">
              <div className="flex items-center gap-2 text-[#231B16]">
                <CheckCircle2 className="w-5 h-5 text-[#8B6D52]" />
                <h3 className="font-serif text-2xl">Thank you, {contactName}!</h3>
              </div>
              <p className="text-xs sm:text-sm text-[#54463C]">
                Your enquiry has been prepared. Click below to send it directly to our UK team on WhatsApp or via email for an immediate reply.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    openWhatsAppModal(
                      'Get in Touch Message',
                      `Hi Juollarshair,\nName: ${contactName}\nEmail: ${contactEmail}\nMessage: ${contactMessage}`,
                      'Contact Form'
                    )
                  }
                  className="px-5 py-2.5 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-widest font-semibold flex items-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Send via WhatsApp</span>
                </button>
                <a
                  href={`mailto:${settings.businessEmail}?subject=${encodeURIComponent(
                    `Juollarshair Enquiry from ${contactName}`
                  )}&body=${encodeURIComponent(
                    `Name: ${contactName}\nEmail: ${contactEmail}\n\n${contactMessage}`
                  )}`}
                  className="px-5 py-2.5 border border-[#231B16] text-[#231B16] text-xs uppercase tracking-widest font-medium"
                >
                  Send via Email
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setMessageSent(false);
                    setContactMessage('');
                  }}
                  className="px-4 py-2.5 text-xs uppercase tracking-wider underline text-[#7A5C43]"
                >
                  New Message
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSendGetInTouch} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#54463C] mb-1">
                    Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full bg-white border border-[#D5C3B0] px-3.5 py-2.5 text-sm text-[#231B16]"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#54463C] mb-1">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full bg-white border border-[#D5C3B0] px-3.5 py-2.5 text-sm text-[#231B16]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#54463C] mb-1">
                  Message *
                </label>
                <textarea
                  rows={4}
                  required
                  value={contactMessage}
                  onChange={(e) => setContactMessage(e.target.value)}
                  placeholder="How can Juollarshair help you today?"
                  className="w-full bg-white border border-[#D5C3B0] p-3.5 text-sm text-[#231B16]"
                />
              </div>
              <button
                type="submit"
                className="px-7 py-3.5 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-widest font-semibold inline-flex items-center gap-2 hover:bg-[#3A2E25]"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send Message</span>
              </button>
            </form>
          )}
        </div>

        {/* Right: Official Social Media & Address Directory */}
        <div className="lg:col-span-5 p-6 sm:p-10 bg-[#231B16] text-[#FAF7F2] space-y-6">
          <div className="space-y-1.5">
            <span className="text-xs uppercase tracking-[0.2em] text-[#D5C3B0]">
              Connect Online
            </span>
            <h2 className="font-serif text-3xl text-[#FAF7F2]">
              Official Social Channels &amp; Studio Info
            </h2>
            <p className="text-xs text-[#C4B5A5] leading-relaxed">
              Follow {settings.businessName} on Instagram, Facebook, and TikTok for daily transformations, braid inspiration, lace melts, and new wig drops.
            </p>
          </div>

          <div className="space-y-3.5 text-xs border-t border-[#3D3027] pt-5">
            <div className="flex items-center justify-between py-2 border-b border-[#332720]">
              <span className="uppercase tracking-wider text-[#D5C3B0] flex items-center gap-2">
                <Globe className="w-3.5 h-3.5" />
                <span>Instagram</span>
              </span>
              <a
                href={formatSocialHref('instagram', settings.instagramUsername)}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-[#FAF7F2] underline hover:text-[#D5C3B0]"
              >
                {settings.instagramUsername}
              </a>
            </div>

            <div className="flex items-center justify-between py-2 border-b border-[#332720]">
              <span className="uppercase tracking-wider text-[#D5C3B0] flex items-center gap-2">
                <Globe className="w-3.5 h-3.5" />
                <span>Facebook</span>
              </span>
              <a
                href={formatSocialHref('facebook', settings.facebookUsername)}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-[#FAF7F2] underline hover:text-[#D5C3B0]"
              >
                {settings.facebookUsername}
              </a>
            </div>

            <div className="flex items-center justify-between py-2 border-b border-[#332720]">
              <span className="uppercase tracking-wider text-[#D5C3B0] flex items-center gap-2">
                <Globe className="w-3.5 h-3.5" />
                <span>TikTok</span>
              </span>
              <a
                href={formatSocialHref('tiktok', settings.tiktokUsername)}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-[#FAF7F2] underline hover:text-[#D5C3B0]"
              >
                {settings.tiktokUsername}
              </a>
            </div>

            {settings.twitterUsername && (
              <div className="flex items-center justify-between py-2 border-b border-[#332720]">
                <span className="uppercase tracking-wider text-[#D5C3B0] flex items-center gap-2">
                  <Globe className="w-3.5 h-3.5" />
                  <span>Twitter / X</span>
                </span>
                <a
                  href={formatSocialHref('twitter', settings.twitterUsername)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-[#FAF7F2] underline hover:text-[#D5C3B0]"
                >
                  {settings.twitterUsername}
                </a>
              </div>
            )}

            <div className="pt-2 space-y-1.5 text-[#C4B5A5]">
              <p>
                <strong className="text-[#FAF7F2] uppercase tracking-wider">Address: </strong>
                {settings.businessAddress}
              </p>
              <p>
                <strong className="text-[#FAF7F2] uppercase tracking-wider">Phone: </strong>
                {settings.businessPhone}
              </p>
              <p>
                <strong className="text-[#FAF7F2] uppercase tracking-wider">Email: </strong>
                {settings.businessEmail}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Dedicated Help Actions: Order Help, Booking Help, Delivery & Returns */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 bg-[#EFE8DF] border border-[#D5C3B0] space-y-3">
          <h3 className="font-serif text-2xl text-[#231B16]">Order Help</h3>
          <p className="text-xs text-[#54463C] leading-relaxed">
            Need to update your UK delivery notes, check dispatch progress, or arrange Cash/WhatsApp payment for an existing order?
          </p>
          <button
            type="button"
            onClick={() =>
              openWhatsAppModal(
                'Order Support Request',
                `Hi Juollarshair, I need help with my order. My Order Number is JH-`,
                'Order Help'
              )
            }
            className="px-4 py-2.5 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-wider"
          >
            Request Order Help
          </button>
        </div>

        <div className="p-6 bg-[#EFE8DF] border border-[#D5C3B0] space-y-3">
          <h3 className="font-serif text-2xl text-[#231B16]">Booking Help</h3>
          <p className="text-xs text-[#54463C] leading-relaxed">
            Need to reschedule an installation, drop off your wig prior to your slot, or ask about studio preparation?
          </p>
          <button
            type="button"
            onClick={() =>
              openWhatsAppModal(
                'Appointment Booking Support',
                `Hi Juollarshair, I need assistance with my studio appointment booking.`,
                'Booking Help'
              )
            }
            className="px-4 py-2.5 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-wider"
          >
            Request Booking Help
          </button>
        </div>

        <div className="p-6 bg-[#EFE8DF] border border-[#D5C3B0] space-y-3">
          <div className="flex items-center gap-2">
            <Truck className="w-4 h-4 text-[#7A5C43]" />
            <h3 className="font-serif text-2xl text-[#231B16]">
              UK Delivery &amp; Returns
            </h3>
          </div>
          <p className="text-xs text-[#54463C] leading-relaxed">
            Standard: {settings.standardDeliveryEstimate}. Free UK delivery threshold: £
            {settings.freeDeliveryThreshold}.
          </p>
          <div className="flex gap-3 pt-1">
            <Link
              to="/policies/delivery"
              className="text-xs uppercase tracking-wider underline text-[#231B16]"
            >
              Delivery Policy
            </Link>
            <Link
              to="/policies/returns"
              className="text-xs uppercase tracking-wider underline text-[#231B16]"
            >
              Returns Policy
            </Link>
          </div>
        </div>
      </div>

      {/* FAQs */}
      <div className="space-y-6">
        <div className="flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-[#7A5C43]" />
          <h2 className="font-serif text-3xl text-[#231B16]">
            Frequently Asked Questions
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {faqs.map((faq, i) => (
            <div
              key={i}
              className="p-6 bg-[#F7F2EB] border border-[#E6DCD0] space-y-2"
            >
              <h3 className="font-serif text-xl text-[#231B16]">{faq.q}</h3>
              <p className="text-xs sm:text-sm text-[#54463C] leading-relaxed">
                {faq.a}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const PolicyPage: React.FC = () => {
  const { type } = useParams<{ type: string }>();
  const { settings } = useStore();

  const policyContent: Record<
    string,
    { title: string; subtitle: string; sections: { heading: string; body: string }[] }
  > = {
    privacy: {
      title: 'Privacy Policy',
      subtitle: 'UK GDPR & Data Protection Architecture (Placeholder Legal Draft)',
      sections: [
        {
          heading: '1. Data We Collect',
          body: `${settings.businessName} collects only the minimum personal information necessary to fulfil orders, book appointments, and provide customer support in the United Kingdom: Name, Email, UK Phone/WhatsApp number, and UK Delivery Address.`,
        },
        {
          heading: '2. How Your Data Is Protected',
          body: 'Customer Personally Identifiable Information (PII) is isolated in private database records accessible only to the authenticated account holder and authorised Juollarshair administrators.',
        },
        {
          heading: '3. Newsletter & Marketing Consent',
          body: 'We only subscribe your email to "The Juollarshair Edit" when you explicitly check the consent box. You may request removal at any time.',
        },
      ],
    },
    cookies: {
      title: 'Cookie Policy',
      subtitle: 'Essential Session & Shopping Bag Storage (Placeholder Legal Draft)',
      sections: [
        {
          heading: '1. Essential Storage',
          body: 'We use essential browser storage (localStorage and Firebase authentication tokens) to keep your shopping bag, guest wishlist, and sign-in session active while browsing.',
        },
        {
          heading: '2. Third-Party Tracking',
          body: 'No invasive third-party advertising trackers are enabled by default.',
        },
      ],
    },
    terms: {
      title: 'Terms & Conditions',
      subtitle: 'Terms of Sale & UK Service Appointments (Placeholder Legal Draft)',
      sections: [
        {
          heading: '1. United Kingdom Market',
          body: `All products and services listed on ${settings.businessName} are offered for clients within the United Kingdom and priced in Pounds Sterling (GBP £).`,
        },
        {
          heading: '2. Bespoke Specifications & Variants',
          body: 'Please verify your selected length, density, lace type, colour, and cap size prior to placing an order via Cash or WhatsApp.',
        },
        {
          heading: '3. Appointment Bookings',
          body: 'Appointments are subject to availability. Please contact us on WhatsApp if you need to reschedule your reserved time slot.',
        },
      ],
    },
    returns: {
      title: 'Returns & Refund Policy',
      subtitle: 'Hygiene Standards & Bespoke Hair Units (Placeholder Legal Draft)',
      sections: [
        {
          heading: '1. Hygiene & Lace Integrity',
          body: 'Due to UK health and hygiene regulations for human hair extensions and wigs, items must remain unworn, uncut (lace intact), and in original packaging to qualify for return review.',
        },
        {
          heading: '2. Customised Units',
          body: 'Bespoke coloured or custom-measured units cannot be exchanged unless a manufacturing defect is verified.',
        },
      ],
    },
    delivery: {
      title: 'UK Delivery Policy',
      subtitle: 'United Kingdom Fulfilment & Dispatch (Placeholder Legal Draft)',
      sections: [
        {
          heading: '1. Standard UK Delivery',
          body: `${settings.standardDeliveryName}: £${settings.standardDeliveryPrice.toFixed(2)} (${settings.standardDeliveryEstimate}).`,
        },
        {
          heading: '2. Express UK Delivery',
          body: `${settings.expressDeliveryName}: £${settings.expressDeliveryPrice.toFixed(2)} (${settings.expressDeliveryEstimate}).`,
        },
        {
          heading: '3. Complimentary Delivery Threshold',
          body: `Orders over £${settings.freeDeliveryThreshold.toFixed(2)} qualify for complimentary standard UK tracked delivery.`,
        },
      ],
    },
  };

  const current = policyContent[type || 'privacy'] || policyContent.privacy;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-12 sm:py-20 space-y-10">
      <div className="p-4 bg-[#EFE8DF] border border-[#D5C3B0] flex items-start gap-3 text-xs text-[#54463C]">
        <ShieldAlert className="w-5 h-5 text-[#8B6D52] shrink-0 mt-0.5" />
        <div>
          <strong className="text-[#231B16] uppercase tracking-wider block">
            Placeholder / Legal-Draft Content Notice
          </strong>
          This policy page contains structured placeholder text for {settings.businessName}. It is not professional legal advice and should be reviewed and replaced with the business owner’s final legal terms before public launch.
        </div>
      </div>

      <div className="border-b border-[#E6DCD0] pb-6 space-y-2">
        <span className="text-xs uppercase tracking-[0.2em] text-[#7A5C43]">
          {current.subtitle}
        </span>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#231B16]">
          {current.title}
        </h1>
      </div>

      <div className="space-y-8">
        {current.sections.map((sec, i) => (
          <div
            key={i}
            className="p-6 bg-[#F7F2EB] border border-[#E6DCD0] space-y-2"
          >
            <h2 className="font-serif text-2xl text-[#231B16]">{sec.heading}</h2>
            <p className="text-sm text-[#54463C] leading-relaxed">{sec.body}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-4 pt-4 border-t border-[#E6DCD0] text-xs uppercase tracking-wider">
        <Link to="/policies/privacy" className="underline text-[#7A5C43] hover:text-[#231B16]">
          Privacy Policy
        </Link>
        <Link to="/policies/cookies" className="underline text-[#7A5C43] hover:text-[#231B16]">
          Cookie Policy
        </Link>
        <Link to="/policies/terms" className="underline text-[#7A5C43] hover:text-[#231B16]">
          Terms &amp; Conditions
        </Link>
        <Link to="/policies/returns" className="underline text-[#7A5C43] hover:text-[#231B16]">
          Returns Policy
        </Link>
        <Link to="/policies/delivery" className="underline text-[#7A5C43] hover:text-[#231B16]">
          Delivery Policy
        </Link>
      </div>
    </div>
  );
};
