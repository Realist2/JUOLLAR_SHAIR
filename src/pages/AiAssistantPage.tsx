import React, { useState } from 'react';
import {
  Camera,
  MessageCircle,
  Send,
  Sparkles,
  Upload,
  CheckCircle2,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  recommendedProductIds?: string[];
  escalateToWhatsapp?: boolean;
}

interface StyleAnalysisResult {
  analyzed: boolean;
  summary: string;
  detectedTexture: string | null;
  detectedLength: string | null;
  detectedColour: string | null;
  recommendedProductIds: string[];
}

export const AiAssistantPage: React.FC = () => {
  const { products, services, settings, openWhatsAppModal, addToast } = useStore();

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: `Welcome to the ${settings.businessName} AI Hair Concierge. I can help you explore our UK catalogue, compare HD lace and transparent lace, filter by budget, or match a reference hairstyle photo. How may I assist you today?`,
      recommendedProductIds: [],
    },
  ]);
  const [input, setInput] = useState('');
  const [loadingChat, setLoadingChat] = useState(false);

  // Reference Photo Upload State
  const [selectedFileDataUrl, setSelectedFileDataUrl] = useState<string | null>(null);
  const [selectedFileMime, setSelectedFileMime] = useState<string>('');
  const [referenceNotes, setReferenceNotes] = useState('I want something similar to this.');
  const [analyzingPhoto, setAnalyzingPhoto] = useState(false);
  const [photoResult, setPhotoResult] = useState<StyleAnalysisResult | null>(null);

  const quickPrompts = [
    'I need a wig for a wedding.',
    'I want something natural for everyday wear.',
    'I have a £300 budget.',
    'What is the difference between HD lace and transparent lace?',
    'Which products are curly?',
  ];

  const sendPrompt = async (promptText: string) => {
    const clean = promptText.trim();
    if (!clean || loadingChat) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: clean,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoadingChat(true);

    try {
      const response = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: clean,
          history: messages.map((m) => ({ role: m.role, text: m.text })),
          catalogue: products,
          services,
          businessInfo: {
            businessName: settings.businessName,
            tagline: settings.tagline,
            freeDeliveryThreshold: settings.freeDeliveryThreshold,
            businessHours: settings.businessHours,
          },
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Assistant temporarily unavailable.');
      }

      const assistantMsg: ChatMessage = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        text:
          data.reply ||
          "I don't have that information yet. Please contact Juollarshair on WhatsApp.",
        recommendedProductIds: Array.isArray(data.recommendedProductIds)
          ? data.recommendedProductIds
          : [],
        escalateToWhatsapp: Boolean(data.escalateToWhatsapp),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'assistant',
          text: "I don't have that information yet. Please contact Juollarshair on WhatsApp.",
          recommendedProductIds: [],
          escalateToWhatsapp: true,
        },
      ]);
    } finally {
      setLoadingChat(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      addToast(
        'Unsupported File Type',
        'Please select a valid JPEG, PNG, or WebP reference image.',
        'error'
      );
      return;
    }

    if (file.size > 4 * 1024 * 1024) {
      addToast('File Too Large', 'Maximum reference image size is 4MB.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSelectedFileDataUrl(reader.result);
        setSelectedFileMime(file.type);
        setPhotoResult(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyzeReferencePhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFileDataUrl || !selectedFileMime) return;

    setAnalyzingPhoto(true);
    try {
      const response = await fetch('/api/ai/analyze-style', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: selectedFileDataUrl,
          mimeType: selectedFileMime,
          notes: referenceNotes,
          catalogue: products,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        addToast('Upload Validation Error', data.error || 'Could not process image.', 'error');
        return;
      }
      setPhotoResult(data);
    } catch {
      setPhotoResult({
        analyzed: false,
        summary: 'Send this image to Juollarshair on WhatsApp for personalised assistance.',
        detectedTexture: null,
        detectedLength: null,
        detectedColour: null,
        recommendedProductIds: [],
      });
    } finally {
      setAnalyzingPhoto(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12 sm:py-16 space-y-16">
      {/* Header */}
      <div className="border-b border-[#E6DCD0] pb-8 space-y-2">
        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#7A5C43]">
          <Sparkles className="w-4 h-4" />
          <span>Catalogue-Grounded AI Concierge &amp; Reference Style Matcher</span>
        </div>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#231B16]">
          Juollarshair AI Hair Assistant
        </h1>
        <p className="text-sm text-[#54463C] max-w-2xl">
          Ask questions about our wigs, lace systems, budgets, or upload a hairstyle inspiration photo. Grounded strictly in actual Juollarshair catalogue data.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left 7 Cols: Conversational AI Hair Assistant */}
        <div className="lg:col-span-7 bg-[#F7F2EB] border border-[#E6DCD0] flex flex-col h-[680px]">
          <div className="p-4 sm:p-5 border-b border-[#E6DCD0] bg-[#F3ECE2] flex items-center justify-between">
            <div>
              <h2 className="font-serif text-2xl text-[#231B16]">
                Interactive Catalogue Concierge
              </h2>
              <p className="text-xs text-[#7A5C43]">
                Recommends real catalogue items · Never invents stock or policies
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                openWhatsAppModal(
                  'Escalate to Human Stylist',
                  `Hi Juollarshair, I was chatting with the AI Hair Concierge and would love to speak with a specialist directly.`,
                  'AI Assistant Escalation'
                )
              }
              className="px-3.5 py-2 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-wider flex items-center gap-1.5"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </button>
          </div>

          {/* Quick Prompt Starters */}
          <div className="px-4 py-3 border-b border-[#E6DCD0] flex items-center gap-2 overflow-x-auto bg-[#FAF7F2]">
            {quickPrompts.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendPrompt(q)}
                className="px-3 py-1.5 text-xs bg-[#EFE8DF] border border-[#D5C3B0] text-[#231B16] hover:bg-[#231B16] hover:text-[#FAF7F2] transition-colors whitespace-nowrap shrink-0"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Messages Feed */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
            {messages.map((msg) => {
              const matchedProducts = products.filter((p) =>
                msg.recommendedProductIds?.includes(p.id)
              );
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  } space-y-3`}
                >
                  <div
                    className={`max-w-xl p-4 text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-[#231B16] text-[#FAF7F2]'
                        : 'bg-white border border-[#D5C3B0] text-[#231B16]'
                    }`}
                  >
                    <p className="whitespace-pre-line">{msg.text}</p>

                    {msg.escalateToWhatsapp && (
                      <div className="mt-3 pt-3 border-t border-[#E6DCD0]">
                        <button
                          type="button"
                          onClick={() =>
                            openWhatsAppModal(
                              'Ask Juollarshair on WhatsApp',
                              `Hi Juollarshair, I asked the AI Assistant: "${
                                messages[messages.length - 2]?.text || 'a question'
                              }" and would love personal assistance.`,
                              'AI Concierge Handoff'
                            )
                          }
                          className="inline-flex items-center gap-2 px-4 py-2 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-widest"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>Continue on WhatsApp</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Embedded Product Recommendation Cards */}
                  {matchedProducts.length > 0 && (
                    <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                      {matchedProducts.map((prod) => (
                        <ProductCard key={prod.id} product={prod} />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {loadingChat && (
              <div className="p-4 bg-white border border-[#D5C3B0] text-xs text-[#7A5C43] max-w-xs">
                Searching the Juollarshair catalogue...
              </div>
            )}
          </div>

          {/* Chat Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(input);
            }}
            className="p-4 bg-[#F3ECE2] border-t border-[#E6DCD0] flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about wedding wigs, HD lace, curly units, or your budget..."
              className="flex-1 bg-white border border-[#D5C3B0] px-4 py-3 text-sm text-[#231B16] focus:outline-none focus:border-[#231B16]"
            />
            <button
              type="submit"
              disabled={loadingChat || !input.trim()}
              className="px-6 py-3 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-widest font-medium hover:bg-[#3A2E25] disabled:opacity-50 flex items-center gap-2"
            >
              <span>Send</span>
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>

        {/* Right 5 Cols: Photo / Reference Style Feature */}
        <div className="lg:col-span-5 bg-[#F7F2EB] border border-[#E6DCD0] p-6 sm:p-8 space-y-6">
          <div className="space-y-2 border-b border-[#E6DCD0] pb-4">
            <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#7A5C43]">
              <Camera className="w-4 h-4" />
              <span>Photo / Reference Style Feature</span>
            </div>
            <h2 className="font-serif text-3xl text-[#231B16]">
              “I Want Something Similar to This”
            </h2>
            <p className="text-xs text-[#54463C] leading-relaxed">
              Upload a reference hairstyle photo (JPEG, PNG, or WebP up to 4MB). We will match its texture and length to our catalogue or prepare a direct WhatsApp bespoke inquiry.
            </p>
          </div>

          <form onSubmit={handleAnalyzeReferencePhoto} className="space-y-4">
            <label className="block border-2 border-dashed border-[#C7B299] bg-white p-6 text-center cursor-pointer hover:border-[#231B16] transition-colors">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />
              {selectedFileDataUrl ? (
                <div className="space-y-3">
                  <img
                    src={selectedFileDataUrl}
                    alt="Uploaded hairstyle reference"
                    className="w-40 h-48 object-cover mx-auto border border-[#D5C3B0]"
                  />
                  <span className="text-xs text-[#7A5C43] underline block">
                    Click to replace reference photo
                  </span>
                </div>
              ) : (
                <div className="space-y-2 py-4">
                  <Upload className="w-7 h-7 text-[#8B6D52] mx-auto" />
                  <p className="text-xs font-medium uppercase tracking-wider text-[#231B16]">
                    Upload Hairstyle Reference Photo
                  </p>
                  <p className="text-[11px] text-[#8C7A6B]">
                    Validated JPEG, PNG, or WebP · Max 4MB
                  </p>
                </div>
              )}
            </label>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[#54463C] mb-1">
                Your Note / Request
              </label>
              <input
                type="text"
                value={referenceNotes}
                onChange={(e) => setReferenceNotes(e.target.value)}
                className="w-full bg-white border border-[#D5C3B0] px-3.5 py-2.5 text-xs text-[#231B16]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="submit"
                disabled={!selectedFileDataUrl || analyzingPhoto}
                className="py-3 px-4 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-widest font-medium hover:bg-[#3A2E25] disabled:opacity-50"
              >
                {analyzingPhoto ? 'Matching Style...' : 'Match Catalogue Styles'}
              </button>

              <button
                type="button"
                onClick={() =>
                  openWhatsAppModal(
                    'Reference Style Consultation',
                    `Hi Juollarshair, ${referenceNotes} I have a reference hairstyle photo I'd like to share with you on WhatsApp for a custom recommendation.`,
                    'Reference Photo Handoff'
                  )
                }
                className="py-3 px-4 border border-[#231B16] text-[#231B16] text-xs uppercase tracking-widest font-medium hover:bg-[#EFE8DF] flex items-center justify-center gap-1.5"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Send via WhatsApp</span>
              </button>
            </div>
          </form>

          {/* Analysis Result or Graceful Fallback */}
          {photoResult && (
            <div className="p-5 bg-white border border-[#D5C3B0] space-y-4">
              <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-[#7A5C43]">
                <CheckCircle2 className="w-4 h-4 text-[#8B6D52]" />
                <span>
                  {photoResult.analyzed
                    ? 'AI Reference Style Match Complete'
                    : 'Personalised WhatsApp Assistance'}
                </span>
              </div>

              <p className="text-xs sm:text-sm text-[#231B16] leading-relaxed">
                {photoResult.summary}
              </p>

              {photoResult.analyzed && (
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#E6DCD0] text-xs">
                  <div>
                    <span className="text-[#8C7A6B] block">Texture</span>
                    <span className="font-medium text-[#231B16]">
                      {photoResult.detectedTexture}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#8C7A6B] block">Length</span>
                    <span className="font-medium text-[#231B16]">
                      {photoResult.detectedLength}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#8C7A6B] block">Tone</span>
                    <span className="font-medium text-[#231B16]">
                      {photoResult.detectedColour}
                    </span>
                  </div>
                </div>
              )}

              {photoResult.recommendedProductIds.length > 0 && (
                <div className="space-y-3 pt-2">
                  <span className="text-xs uppercase tracking-wider font-semibold text-[#231B16] block">
                    Closest Styles in Catalogue:
                  </span>
                  <div className="grid grid-cols-1 gap-4">
                    {products
                      .filter((p) => photoResult.recommendedProductIds.includes(p.id))
                      .map((prod) => (
                        <ProductCard key={prod.id} product={prod} />
                      ))}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() =>
                  openWhatsAppModal(
                    'Send Reference Image on WhatsApp',
                    `Hi Juollarshair, I uploaded a reference hairstyle photo ("${referenceNotes}"). ${
                      photoResult.detectedTexture
                        ? `Detected style: ${photoResult.detectedTexture}, ${photoResult.detectedLength}, ${photoResult.detectedColour}.`
                        : ''
                    } I'd love personalised assistance with this look.`,
                    'Reference Style Result'
                  )
                }
                className="w-full py-3 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-widest font-medium flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Send This Style to Juollarshair on WhatsApp</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
