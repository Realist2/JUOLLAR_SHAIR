import React, { useState } from 'react';
import { Check, Copy, ExternalLink, MessageCircle, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatWhatsappUrl, isWhatsappConfigured } from '../utils/whatsapp';
import { calculateVariantPrice } from '../data/demoData';
import { Link } from 'react-router-dom';

export const WhatsAppModal: React.FC = () => {
  const { whatsappModal, closeWhatsAppModal, settings } = useStore();
  const [messageText, setMessageText] = useState('');
  const [copied, setCopied] = useState(false);

  React.useEffect(() => {
    setMessageText(whatsappModal.message);
    setCopied(false);
  }, [whatsappModal.message, whatsappModal.isOpen]);

  if (!whatsappModal.isOpen) return null;

  const configured = isWhatsappConfigured(settings.whatsappNumber);
  const waUrl = formatWhatsappUrl(settings.whatsappNumber, messageText);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(messageText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-xs"
        onClick={closeWhatsAppModal}
      />
      <div className="relative z-10 w-full max-w-lg bg-[#FAF7F2] border border-[#D5C3B0] p-6 sm:p-8 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-4 border-b border-[#E6DCD0] pb-4">
          <div>
            <span className="text-[11px] uppercase tracking-widest text-[#7A5C43]">
              {whatsappModal.contextLabel || 'Juollarshair WhatsApp Concierge'}
            </span>
            <h3 className="font-serif text-2xl text-[#231B16] mt-0.5">
              {whatsappModal.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={closeWhatsAppModal}
            aria-label="Close modal"
            className="p-1.5 text-[#54463C] hover:text-[#231B16]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!configured && (
          <div className="p-3.5 bg-[#EFE8DF] border border-[#D5C3B0] text-xs text-[#54463C] space-y-1">
            <p className="font-semibold text-[#231B16]">
              Setup Notice: WhatsApp Number Placeholder ({settings.whatsappNumber})
            </p>
            <p>
              The owner can set the live UK WhatsApp number inside{' '}
              <Link
                to="/admin"
                onClick={closeWhatsAppModal}
                className="underline font-medium text-[#231B16]"
              >
                Admin &rarr; Website Settings
              </Link>
              . Your contextual message is ready below to copy or open in WhatsApp.
            </p>
          </div>
        )}

        <div className="space-y-2">
          <label className="block text-xs uppercase tracking-wider text-[#54463C]">
            Pre-filled Concierge Message (Editable)
          </label>
          <textarea
            rows={6}
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
            className="w-full bg-white border border-[#D5C3B0] p-3.5 text-sm text-[#231B16] focus:outline-none focus:border-[#231B16]"
          />
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={handleCopy}
            className="py-3 px-4 border border-[#231B16] text-[#231B16] text-xs uppercase tracking-widest font-medium flex items-center justify-center gap-2 hover:bg-[#EFE8DF]"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Message Copied' : 'Copy Message'}</span>
          </button>

          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={closeWhatsAppModal}
            className="py-3 px-6 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-widest font-medium flex items-center justify-center gap-2 hover:bg-[#3A2E25]"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Open WhatsApp</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
};

export const QuickViewModal: React.FC = () => {
  const {
    quickViewProduct,
    setQuickViewProduct,
    addToCart,
    openWhatsAppModal,
  } = useStore();

  const [length, setLength] = useState('');
  const [density, setDensity] = useState('');
  const [laceType, setLaceType] = useState('');
  const [colour, setColour] = useState('');
  const [capSize, setCapSize] = useState('');

  React.useEffect(() => {
    if (quickViewProduct) {
      setLength(quickViewProduct.lengths[0] || '20"');
      setDensity(quickViewProduct.densities[0] || '180%');
      setLaceType(quickViewProduct.laceTypes[0] || 'HD Lace');
      setColour(quickViewProduct.colours[0] || 'Natural Black');
      setCapSize(quickViewProduct.capSizes[0] || 'Medium');
    }
  }, [quickViewProduct]);

  if (!quickViewProduct) return null;

  const basePrice = quickViewProduct.salePrice ?? quickViewProduct.price;
  const dynamicPrice = calculateVariantPrice(basePrice, length, density, laceType);
  const selectedVariants = { length, density, laceType, colour, capSize };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-xs"
        onClick={() => setQuickViewProduct(null)}
      />
      <div className="relative z-10 w-full max-w-3xl bg-[#FAF7F2] border border-[#D5C3B0] grid grid-cols-1 md:grid-cols-2 overflow-hidden shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="bg-[#EFE8DF] aspect-[3/4] md:aspect-auto">
          <img
            src={quickViewProduct.images[0]}
            alt={quickViewProduct.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="p-6 sm:p-8 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-widest text-[#7A5C43]">
                {quickViewProduct.category} · {quickViewProduct.texture}
              </span>
              <button
                type="button"
                onClick={() => setQuickViewProduct(null)}
                aria-label="Close quick view"
                className="p-1 text-[#54463C] hover:text-[#231B16]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <h3 className="font-serif text-2xl sm:text-3xl text-[#231B16]">
              {quickViewProduct.name}
            </h3>
            <div className="font-mono text-xl tabular-nums font-medium text-[#231B16]">
              £{dynamicPrice.toFixed(2)}
            </div>
            <p className="text-xs text-[#54463C] leading-relaxed line-clamp-3">
              {quickViewProduct.description}
            </p>

            {/* Variant Selectors */}
            <div className="space-y-3 pt-2">
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#54463C] mb-1">
                  Length
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {quickViewProduct.lengths.map((l) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => setLength(l)}
                      className={`px-2.5 py-1 text-xs border transition-colors ${
                        length === l
                          ? 'bg-[#231B16] text-[#FAF7F2] border-[#231B16]'
                          : 'bg-white text-[#231B16] border-[#D5C3B0]'
                      }`}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#54463C] mb-1">
                  Density
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {quickViewProduct.densities.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDensity(d)}
                      className={`px-2.5 py-1 text-xs border transition-colors ${
                        density === d
                          ? 'bg-[#231B16] text-[#FAF7F2] border-[#231B16]'
                          : 'bg-white text-[#231B16] border-[#D5C3B0]'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#54463C] mb-1">
                    Lace
                  </label>
                  <select
                    value={laceType}
                    onChange={(e) => setLaceType(e.target.value)}
                    className="w-full bg-white border border-[#D5C3B0] px-2.5 py-1.5 text-xs text-[#231B16]"
                  >
                    {quickViewProduct.laceTypes.map((lt) => (
                      <option key={lt} value={lt}>
                        {lt}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#54463C] mb-1">
                    Cap Size
                  </label>
                  <select
                    value={capSize}
                    onChange={(e) => setCapSize(e.target.value)}
                    className="w-full bg-white border border-[#D5C3B0] px-2.5 py-1.5 text-xs text-[#231B16]"
                  >
                    {quickViewProduct.capSizes.map((cs) => (
                      <option key={cs} value={cs}>
                        {cs}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-4 border-t border-[#E6DCD0]">
            <button
              type="button"
              disabled={quickViewProduct.stock <= 0}
              onClick={() => {
                addToCart(quickViewProduct, selectedVariants, dynamicPrice, 1);
                setQuickViewProduct(null);
              }}
              className="w-full py-3 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-widest font-medium hover:bg-[#3A2E25] disabled:opacity-50"
            >
              Add to Bag — £{dynamicPrice.toFixed(2)}
            </button>
            <div className="flex gap-2">
              <Link
                to={`/product/${quickViewProduct.slug}`}
                onClick={() => setQuickViewProduct(null)}
                className="flex-1 py-2.5 border border-[#231B16] text-[#231B16] text-xs uppercase tracking-widest font-medium text-center hover:bg-[#EFE8DF]"
              >
                Full Details
              </Link>
              <button
                type="button"
                onClick={() => {
                  const prod = quickViewProduct;
                  setQuickViewProduct(null);
                  openWhatsAppModal(
                    `Ask on WhatsApp: ${prod.name}`,
                    `Hi Juollarshair, I'm interested in the ${prod.name}, ${length} length, ${density} density, ${laceType} (£${dynamicPrice.toFixed(2)}). I'd like to know more about availability.`
                  );
                }}
                className="flex-1 py-2.5 border border-[#8B6D52] text-[#231B16] text-xs uppercase tracking-widest font-medium text-center hover:bg-[#EFE8DF]"
              >
                Ask on WhatsApp
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useStore();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-20 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto p-4 border shadow-lg flex items-start justify-between gap-3 ${
            t.type === 'error'
              ? 'bg-[#FFF5F5] border-[#9E2A2B] text-[#231B16]'
              : 'bg-[#FAF7F2] border-[#231B16] text-[#231B16]'
          }`}
        >
          <div className="space-y-0.5">
            <p className="text-xs font-semibold uppercase tracking-wider">{t.title}</p>
            {t.description && <p className="text-xs text-[#54463C]">{t.description}</p>}
          </div>
          <button
            type="button"
            onClick={() => removeToast(t.id)}
            aria-label="Dismiss notification"
            className="text-[#8C7A6B] hover:text-[#231B16]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};
