import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, MessageCircle, RotateCcw, Sparkles } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';

export const WigFinderPage: React.FC = () => {
  const { products, openWhatsAppModal } = useStore();

  const [occasion, setOccasion] = useState<string>('Everyday');
  const [texture, setTexture] = useState<string>('Body Wave');
  const [lengthPref, setLengthPref] = useState<string>('Medium');
  const [budget, setBudget] = useState<string>('£200–£400');
  const [lacePref, setLacePref] = useState<string>('HD');
  const [submitted, setSubmitted] = useState<boolean>(false);

  const recommendations = useMemo(() => {
    const scored = products.map((product) => {
      let score = 0;
      const reasons: string[] = [];
      const effectivePrice = product.salePrice ?? product.price;

      // 1. Occasion match
      if (
        product.occasions?.some((o) => o.toLowerCase() === occasion.toLowerCase()) ||
        product.description.toLowerCase().includes(occasion.toLowerCase())
      ) {
        score += 3;
        reasons.push(`Suited for ${occasion.toLowerCase()} wear`);
      }

      // 2. Texture match
      if (product.texture.toLowerCase() === texture.toLowerCase()) {
        score += 4;
        reasons.push(`Matches your preferred ${texture} texture`);
      }

      // 3. Length match
      const hasShort = product.lengths.some((l) => parseInt(l, 10) <= 16);
      const hasMedium = product.lengths.some((l) => {
        const n = parseInt(l, 10);
        return n >= 18 && n <= 20;
      });
      const hasLong = product.lengths.some((l) => parseInt(l, 10) >= 22);

      if (
        (lengthPref === 'Short' && hasShort) ||
        (lengthPref === 'Medium' && hasMedium) ||
        (lengthPref === 'Long' && hasLong)
      ) {
        score += 2;
        reasons.push(`Available in ${lengthPref.toLowerCase()} lengths`);
      }

      // 4. Budget match
      if (budget === 'Under £200' && effectivePrice < 200) {
        score += 3;
        reasons.push(`Within your under £200 budget (£${effectivePrice})`);
      } else if (budget === '£200–£400' && effectivePrice >= 200 && effectivePrice <= 400) {
        score += 3;
        reasons.push(`Fits your £200–£400 investment range (£${effectivePrice})`);
      } else if (budget === '£400+' && effectivePrice >= 350) {
        score += 3;
        reasons.push(`Signature luxury tier specification`);
      }

      // 5. Lace match
      if (
        lacePref !== 'Not sure' &&
        product.laceTypes.some((lt) => lt.toLowerCase().includes(lacePref.toLowerCase()))
      ) {
        score += 2;
        reasons.push(`Features ${lacePref} Lace construction`);
      } else if (lacePref === 'Not sure') {
        reasons.push(`Versatile ${product.laceTypes[0] || 'HD Lace'} system`);
      }

      return { product, score, reasons };
    });

    return scored
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);
  }, [products, occasion, texture, lengthPref, budget, lacePref]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 py-12 sm:py-20 space-y-12">
      {/* Header */}
      <div className="text-center space-y-3 max-w-2xl mx-auto">
        <span className="text-xs uppercase tracking-[0.2em] text-[#7A5C43]">
          Interactive Style Consultation
        </span>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#231B16]">
          Find Your Perfect Wig
        </h1>
        <p className="text-sm text-[#54463C] leading-relaxed">
          Select your preferences across occasion, texture, length, budget, and lace finish to discover matching pieces from the Juollarshair UK catalogue.
        </p>
      </div>

      {/* Questionnaire Card */}
      <div className="bg-[#F7F2EB] border border-[#E6DCD0] p-6 sm:p-10 space-y-8">
        {/* Q1 */}
        <div className="space-y-3">
          <label className="block font-serif text-2xl text-[#231B16]">
            1. What are you shopping for?
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {['Everyday', 'Work', 'Wedding', 'Glam', 'Special occasion', 'Natural look'].map(
              (item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setOccasion(item)}
                  className={`py-3 px-4 text-xs uppercase tracking-wider border text-left transition-colors ${
                    occasion === item
                      ? 'bg-[#231B16] text-[#FAF7F2] border-[#231B16]'
                      : 'bg-white text-[#231B16] border-[#D5C3B0] hover:border-[#231B16]'
                  }`}
                >
                  {item}
                </button>
              )
            )}
          </div>
        </div>

        {/* Q2 */}
        <div className="space-y-3">
          <label className="block font-serif text-2xl text-[#231B16]">
            2. Preferred texture?
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {['Straight', 'Body Wave', 'Deep Wave', 'Curly', 'Other'].map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setTexture(item)}
                className={`py-3 px-4 text-xs uppercase tracking-wider border text-center transition-colors ${
                  texture === item
                    ? 'bg-[#231B16] text-[#FAF7F2] border-[#231B16]'
                    : 'bg-white text-[#231B16] border-[#D5C3B0] hover:border-[#231B16]'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {/* Q3 */}
        <div className="space-y-3">
          <label className="block font-serif text-2xl text-[#231B16]">
            3. Preferred length?
          </label>
          <div className="grid grid-cols-3 gap-2.5">
            {[
              { label: 'Short', sub: '14" – 16"' },
              { label: 'Medium', sub: '18" – 20"' },
              { label: 'Long', sub: '22" – 26"+' },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => setLengthPref(item.label)}
                className={`py-3 px-4 border text-center transition-colors ${
                  lengthPref === item.label
                    ? 'bg-[#231B16] text-[#FAF7F2] border-[#231B16]'
                    : 'bg-white text-[#231B16] border-[#D5C3B0] hover:border-[#231B16]'
                }`}
              >
                <div className="text-xs uppercase tracking-wider font-medium">
                  {item.label}
                </div>
                <div className="text-[11px] opacity-75 mt-0.5">{item.sub}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Q4 */}
        <div className="space-y-3">
          <label className="block font-serif text-2xl text-[#231B16]">
            4. Budget (GBP)?
          </label>
          <div className="grid grid-cols-3 gap-2.5">
            {['Under £200', '£200–£400', '£400+'].map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setBudget(item)}
                className={`py-3 px-4 text-xs font-mono border text-center transition-colors ${
                  budget === item
                    ? 'bg-[#231B16] text-[#FAF7F2] border-[#231B16]'
                    : 'bg-white text-[#231B16] border-[#D5C3B0] hover:border-[#231B16]'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {/* Q5 */}
        <div className="space-y-3">
          <label className="block font-serif text-2xl text-[#231B16]">
            5. Lace preference?
          </label>
          <div className="grid grid-cols-3 gap-2.5">
            {[
              { label: 'HD', desc: 'Ultra-thin invisible melt' },
              { label: 'Transparent', desc: 'Durable everyday lace' },
              { label: 'Not sure', desc: 'Show me suitable options' },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => setLacePref(item.label)}
                className={`py-3 px-4 border text-center transition-colors ${
                  lacePref === item.label
                    ? 'bg-[#231B16] text-[#FAF7F2] border-[#231B16]'
                    : 'bg-white text-[#231B16] border-[#D5C3B0] hover:border-[#231B16]'
                }`}
              >
                <div className="text-xs uppercase tracking-wider font-medium">
                  {item.label}
                </div>
                <div className="text-[11px] opacity-75 mt-0.5">{item.desc}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="pt-4 flex flex-wrap items-center justify-between gap-4 border-t border-[#E6DCD0]">
          <p className="text-xs text-[#7A5C43]">
            Note: Automated catalogue matching based on product attributes, not certified beauty advice.
          </p>
          <button
            type="button"
            onClick={() => setSubmitted(true)}
            className="px-8 py-4 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-[0.2em] font-semibold hover:bg-[#3A2E25] flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4 text-[#D5C3B0]" />
            <span>Reveal My Recommended Styles</span>
          </button>
        </div>
      </div>

      {/* Results Section */}
      {submitted && (
        <div className="space-y-8 pt-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E6DCD0] pb-4">
            <div>
              <span className="text-xs uppercase tracking-[0.2em] text-[#7A5C43]">
                Curated For Your Profile
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl text-[#231B16]">
                Your Recommended Juollarshair Styles
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setSubmitted(false)}
              className="text-xs uppercase tracking-wider text-[#7A5C43] hover:text-[#231B16] inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Adjust Answers</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {recommendations.map(({ product, reasons }) => (
              <div key={product.id} className="flex flex-col space-y-3">
                <ProductCard product={product} />
                <div className="p-4 bg-[#F5EFE6] border border-[#E6DCD0] space-y-1.5">
                  <span className="text-[11px] uppercase tracking-widest font-semibold text-[#231B16]">
                    Why We Recommended This Style:
                  </span>
                  <ul className="space-y-1 text-xs text-[#54463C]">
                    {reasons.map((r, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#8B6D52] shrink-0 mt-0.5" />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>

          <div className="p-6 bg-[#EFE8DF] border border-[#D5C3B0] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="font-serif text-2xl text-[#231B16]">
                Want a 1-to-1 Specialist Opinion?
              </h3>
              <p className="text-xs text-[#54463C]">
                Share your quiz answers with our UK team on WhatsApp or try our AI Hair Concierge.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() =>
                  openWhatsAppModal(
                    'My Wig Finder Profile',
                    `Hi Juollarshair, I used the Find Your Perfect Wig tool. My preferences: Occasion: ${occasion}, Texture: ${texture}, Length: ${lengthPref}, Budget: ${budget}, Lace: ${lacePref}. Could you advise me on the best unit?`,
                    'Wig Finder Result'
                  )
                }
                className="px-5 py-3 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-widest font-medium inline-flex items-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Send Profile on WhatsApp</span>
              </button>
              <Link
                to="/ai-assistant"
                className="px-5 py-3 border border-[#231B16] text-[#231B16] text-xs uppercase tracking-widest font-medium"
              >
                Open AI Hair Assistant
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
