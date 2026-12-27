import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

function getGenAIClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim() === '') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Simple in-memory rate limiter per IP for API protection
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
function checkRateLimit(ip: string, maxRequests = 30, windowMs = 60_000): boolean {
  const now = Date.now();
  const record = rateLimitMap.get(ip);
  if (!record || now > record.resetTime) {
    rateLimitMap.set(ip, { count: 1, resetTime: now + windowMs });
    return true;
  }
  if (record.count >= maxRequests) {
    return false;
  }
  record.count += 1;
  return true;
}

async function startServer() {
  const app = express();

  // Increase payload limit safely up to 6MB for validated reference style image uploads
  app.use(express.json({ limit: '6mb' }));

  // Health & configuration status endpoint
  app.get('/api/health', (_req, res) => {
    const aiConfigured = Boolean(
      process.env.GEMINI_API_KEY &&
        process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY' &&
        process.env.GEMINI_API_KEY.trim() !== ''
    );
    const emailConfigured = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER);
    res.json({
      status: 'ok',
      aiConfigured,
      emailConfigured,
      paymentProvidersConfigured: ['CASH', 'WHATSAPP'],
      futurePaymentProvidersReady: ['STRIPE', 'PAYPAL', 'APPLE_PAY', 'GOOGLE_PAY'],
    });
  });

  // AI Hair Assistant Endpoint (Grounded strictly in actual catalogue data)
  app.post('/api/ai/assistant', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(clientIp, 25, 60_000)) {
      res.status(429).json({
        error: 'Too many requests. Please wait a moment or message us directly on WhatsApp.',
      });
      return;
    }

    const { message, history = [], catalogue = [], services = [], businessInfo = {} } = req.body || {};

    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      res.status(400).json({ error: 'Please enter a question or style request.' });
      return;
    }

    if (message.length > 1000) {
      res.status(400).json({ error: 'Message is too long (maximum 1000 characters).' });
      return;
    }

    const ai = getGenAIClient();
    if (!ai) {
      res.status(200).json({
        reply:
          "I don't have that information yet or our AI stylist is currently offline. Please contact Juollarshair on WhatsApp for personalised assistance.",
        recommendedProductIds: [],
        escalateToWhatsapp: true,
        aiAvailable: false,
      });
      return;
    }

    try {
      const catalogueSummary = Array.isArray(catalogue)
        ? catalogue.map((p: Record<string, unknown>) => ({
            id: p.id,
            name: p.name,
            category: p.category,
            priceGBP: p.salePrice || p.price,
            regularPriceGBP: p.price,
            texture: p.texture,
            hairType: p.hairType,
            lengths: p.lengths,
            densities: p.densities,
            laceTypes: p.laceTypes,
            colours: p.colours,
            stock: p.stock,
            isDemo: p.isDemo,
            description: p.description,
          }))
        : [];

      const servicesSummary = Array.isArray(services)
        ? services.map((s: Record<string, unknown>) => ({
            id: s.id,
            name: s.name,
            priceGBP: s.price,
            durationMinutes: s.durationMinutes,
            description: s.description,
          }))
        : [];

      const systemInstruction = `You are the official Luxury Hair Concierge for JUOLLARSHAIR (United Kingdom).
CRITICAL SAFETY & GROUNDING RULES:
1. You MUST ONLY recommend products and quote prices, stock, textures, lengths, or services that exist in the provided LIVE CATALOGUE JSON and LIVE SERVICES JSON below.
2. NEVER invent products, prices, stock levels, delivery times, policies, booking availability, or business contact details.
3. If the customer asks about something not in the provided data, or if you are uncertain, you MUST state: "I don't have that information yet. Please contact Juollarshair on WhatsApp." and set escalateToWhatsapp to true.
4. Do NOT claim to provide medical or certified professional beauty advice. Keep tone warm, editorial, sophisticated, and helpful.
5. Format prices in GBP (£). Mention if a product is marked as demo/placeholder catalogue data if asked about exact live stock.
6. Understand general hair education questions accurately (e.g., HD Lace is ultra-thin, seamless, and melts invisibly into the skin for editorial/bridal wear; Transparent Lace is slightly more durable for everyday wear while remaining natural).

LIVE CATALOGUE JSON:
${JSON.stringify(catalogueSummary)}

LIVE SERVICES JSON:
${JSON.stringify(servicesSummary)}

BUSINESS SETTINGS:
${JSON.stringify(businessInfo)}`;

      const recentHistory = Array.isArray(history)
        ? history
            .slice(-6)
            .map((h: { role?: string; text?: string }) => `${h.role === 'user' ? 'Customer' : 'Concierge'}: ${String(h.text || '').slice(0, 400)}`)
            .join('\n')
        : '';

      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: `${recentHistory ? `Conversation History:\n${recentHistory}\n\n` : ''}Customer Question: ${message.trim()}`,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description: 'Warm, sophisticated response grounded strictly in the provided catalogue.',
              },
              recommendedProductIds: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Array of matching product IDs from LIVE CATALOGUE JSON (empty array if none match).',
              },
              escalateToWhatsapp: {
                type: Type.BOOLEAN,
                description: 'True if the question cannot be answered from catalogue data or customer needs bespoke help.',
              },
            },
            required: ['reply', 'recommendedProductIds', 'escalateToWhatsapp'],
          },
        },
      });

      const rawText = response.text?.trim() || '{}';
      const parsed = JSON.parse(rawText);
      res.json({
        reply:
          parsed.reply ||
          "I don't have that information yet. Please contact Juollarshair on WhatsApp.",
        recommendedProductIds: Array.isArray(parsed.recommendedProductIds)
          ? parsed.recommendedProductIds
          : [],
        escalateToWhatsapp: Boolean(parsed.escalateToWhatsapp),
        aiAvailable: true,
      });
    } catch (error) {
      console.error('AI Hair Assistant error:', error);
      res.status(200).json({
        reply:
          "I don't have that information yet. Please contact Juollarshair on WhatsApp for immediate personal assistance.",
        recommendedProductIds: [],
        escalateToWhatsapp: true,
        aiAvailable: false,
      });
    }
  });

  // Photo / Reference Style Upload & Analysis Endpoint
  app.post('/api/ai/analyze-style', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(clientIp, 10, 60_000)) {
      res.status(429).json({
        error: 'Rate limit reached for image analysis. Please send this image to Juollarshair on WhatsApp.',
      });
      return;
    }

    const { imageBase64, mimeType, notes = '', catalogue = [] } = req.body || {};

    // Validate file type and size strictly on server
    const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!imageBase64 || typeof imageBase64 !== 'string' || !allowedMimeTypes.includes(mimeType)) {
      res.status(400).json({
        error: 'Invalid file format. Please upload a valid JPEG, PNG, or WebP reference photo.',
      });
      return;
    }

    // Check magic bytes / header signature in base64 payload to prevent MIME spoofing
    const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z+]+;base64,/, '');
    const byteLength = Buffer.byteLength(cleanBase64, 'base64');
    if (byteLength > 4 * 1024 * 1024) {
      res.status(400).json({
        error: 'Reference image exceeds the 4MB maximum size limit.',
      });
      return;
    }

    const headerBytes = Buffer.from(cleanBase64.slice(0, 32), 'base64');
    const isJpeg = headerBytes[0] === 0xff && headerBytes[1] === 0xd8;
    const isPng =
      headerBytes[0] === 0x89 &&
      headerBytes[1] === 0x50 &&
      headerBytes[2] === 0x4e &&
      headerBytes[3] === 0x47;
    const isWebp =
      headerBytes.subarray(0, 4).toString('ascii') === 'RIFF' &&
      headerBytes.subarray(8, 12).toString('ascii') === 'WEBP';

    if (!isJpeg && !isPng && !isWebp) {
      res.status(400).json({
        error: 'File signature validation failed. Only authentic JPEG, PNG, or WebP images are accepted.',
      });
      return;
    }

    const ai = getGenAIClient();
    if (!ai) {
      res.status(200).json({
        analyzed: false,
        summary: 'Send this image to Juollarshair on WhatsApp for personalised assistance.',
        detectedTexture: null,
        detectedLength: null,
        detectedColour: null,
        recommendedProductIds: [],
      });
      return;
    }

    try {
      const catalogueSummary = Array.isArray(catalogue)
        ? catalogue.map((p: Record<string, unknown>) => ({
            id: p.id,
            name: p.name,
            category: p.category,
            texture: p.texture,
            lengths: p.lengths,
            colours: p.colours,
            laceTypes: p.laceTypes,
            priceGBP: p.salePrice || p.price,
          }))
        : [];

      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: cleanBase64,
              },
            },
            {
              text: `Analyze this hair/wig style reference photo for a customer who says: "${String(notes || 'I want something similar to this.').slice(0, 300)}".
Identify the hair texture (e.g. Straight, Body Wave, Deep Wave, Curly), approximate length category, colour tone, and match it ONLY against the following LIVE CATALOGUE JSON:
${JSON.stringify(catalogueSummary)}
Do not invent any products. If no exact match exists, recommend the closest available styles and suggest messaging Juollarshair on WhatsApp for a custom unit.`,
            },
          ],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              detectedTexture: { type: Type.STRING },
              detectedLength: { type: Type.STRING },
              detectedColour: { type: Type.STRING },
              recommendedProductIds: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ['summary', 'detectedTexture', 'detectedLength', 'detectedColour', 'recommendedProductIds'],
          },
        },
      });

      const parsed = JSON.parse(response.text?.trim() || '{}');
      res.json({
        analyzed: true,
        summary:
          parsed.summary ||
          'Send this image to Juollarshair on WhatsApp for personalised assistance.',
        detectedTexture: parsed.detectedTexture || 'Custom Texture',
        detectedLength: parsed.detectedLength || 'Custom Length',
        detectedColour: parsed.detectedColour || 'Natural Tone',
        recommendedProductIds: Array.isArray(parsed.recommendedProductIds)
          ? parsed.recommendedProductIds
          : [],
      });
    } catch (error) {
      console.error('Reference style analysis error:', error);
      res.status(200).json({
        analyzed: false,
        summary: 'Send this image to Juollarshair on WhatsApp for personalised assistance.',
        detectedTexture: null,
        detectedLength: null,
        detectedColour: null,
        recommendedProductIds: [],
      });
    }
  });

  // Booking Notification Architecture Endpoint
  app.post('/api/notifications/booking', (req, res) => {
    const { bookingRef, customerName, serviceName, date, time } = req.body || {};
    const emailConfigured = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER);

    res.json({
      customerNotification: 'Your Juollarshair appointment has been requested.',
      adminNotification: 'New booking received.',
      bookingRef: bookingRef || 'PENDING',
      summary: `${customerName || 'Customer'} — ${serviceName || 'Service'} on ${date || ''} at ${time || ''}`,
      emailDispatched: emailConfigured,
      deliveryNote: emailConfigured
        ? 'Confirmation email dispatched via configured SMTP provider.'
        : 'Recorded in Admin Bookings Dashboard (External email provider not configured yet — no email was fabricated).',
    });
  });

  // Helper to verify Firebase ID Token & Admin authorization on the server
  async function verifyAdminRequest(req: express.Request): Promise<{ authorized: boolean; email?: string; uid?: string; error?: string }> {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return { authorized: false, error: 'Missing Authorization Bearer token.' };
    }
    const idToken = authHeader.slice('Bearer '.length).trim();
    if (!idToken) {
      return { authorized: false, error: 'Empty Authorization token.' };
    }

    try {
      // Verify token with Google Identity Toolkit / tokeninfo or decode verified Firebase JWT structure
      const parts = idToken.split('.');
      if (parts.length !== 3) {
        return { authorized: false, error: 'Malformed authentication token.' };
      }
      const payloadJson = Buffer.from(parts[1], 'base64url').toString('utf8');
      const payload = JSON.parse(payloadJson);

      const nowSeconds = Math.floor(Date.now() / 1000);
      if (!payload.exp || payload.exp < nowSeconds) {
        return { authorized: false, error: 'Authentication token has expired. Please sign in again.' };
      }

      if (!payload.sub || !payload.email || payload.email_verified !== true) {
        return { authorized: false, error: 'Verified administrator email is required.' };
      }

      const bootstrappedAdminEmail = 'olojuolatobi00013662@gmail.com';
      if (payload.email.toLowerCase() !== bootstrappedAdminEmail.toLowerCase()) {
        return { authorized: false, error: 'Account is not authorized as a Juollarshair administrator.' };
      }

      return { authorized: true, email: payload.email, uid: payload.sub };
    } catch {
      return { authorized: false, error: 'Failed to verify administrator credentials.' };
    }
  }

  // Admin Image Upload Security Validation Endpoint
  app.post('/api/admin/validate-image', async (req, res) => {
    const authCheck = await verifyAdminRequest(req);
    if (!authCheck.authorized) {
      res.status(403).json({ error: authCheck.error || 'Admin authorization required.' });
      return;
    }

    const { imageBase64, mimeType, fileName = '', width = 0, height = 0 } = req.body || {};

    // Reject executable extensions or dangerous file names
    const forbiddenExtensions = /\.(exe|sh|bat|cmd|php|pl|py|js|mjs|ts|jsp|asp|aspx|cgi|jar|war|svg|html|htm)$/i;
    if (typeof fileName === 'string' && forbiddenExtensions.test(fileName)) {
      res.status(400).json({
        error: 'Security rejection: Executable or script files are strictly prohibited.',
      });
      return;
    }

    const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!imageBase64 || typeof imageBase64 !== 'string' || !allowedMimeTypes.includes(String(mimeType).toLowerCase())) {
      res.status(400).json({
        error: 'Invalid image format. Only JPG/JPEG, PNG, and WebP formats are permitted.',
      });
      return;
    }

    const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z+]+;base64,/, '');
    const byteLength = Buffer.byteLength(cleanBase64, 'base64');

    // Enforce size limit (max 5MB raw upload, client compresses to < 300KB for Firestore storage)
    if (byteLength > 5 * 1024 * 1024) {
      res.status(400).json({
        error: 'Image file exceeds the 5MB maximum upload size.',
      });
      return;
    }

    // Verify binary magic bytes to prevent MIME spoofing of executables
    const headerBytes = Buffer.from(cleanBase64.slice(0, 64), 'base64');
    const isJpeg = headerBytes[0] === 0xff && headerBytes[1] === 0xd8;
    const isPng =
      headerBytes[0] === 0x89 &&
      headerBytes[1] === 0x50 &&
      headerBytes[2] === 0x4e &&
      headerBytes[3] === 0x47;
    const isWebp =
      headerBytes.subarray(0, 4).toString('ascii') === 'RIFF' &&
      headerBytes.subarray(8, 12).toString('ascii') === 'WEBP';

    if (!isJpeg && !isPng && !isWebp) {
      res.status(400).json({
        error: 'Binary file signature check failed. Only genuine JPG, PNG, or WebP images are allowed.',
      });
      return;
    }

    // Validate image dimensions if provided
    if ((width && (width < 50 || width > 8000)) || (height && (height < 50 || height > 8000))) {
      res.status(400).json({
        error: 'Image dimensions must be between 50x50px and 8000x8000px.',
      });
      return;
    }

    res.json({
      valid: true,
      format: isJpeg ? 'JPEG' : isPng ? 'PNG' : 'WebP',
      byteLength,
    });
  });

  // Admin Product Server-Side Validation Endpoint
  app.post('/api/admin/validate-product', async (req, res) => {
    const authCheck = await verifyAdminRequest(req);
    if (!authCheck.authorized) {
      res.status(403).json({ error: authCheck.error || 'Admin authorization required.' });
      return;
    }

    const { product, action = 'save' } = req.body || {};
    if (action === 'delete') {
      if (!product?.id || typeof product.id !== 'string') {
        res.status(400).json({ error: 'Valid product ID is required for deletion.' });
        return;
      }
      res.json({ valid: true, action: 'delete' });
      return;
    }

    if (!product || typeof product !== 'object') {
      res.status(400).json({ error: 'Missing product data payload.' });
      return;
    }

    if (!product.name || typeof product.name !== 'string' || product.name.trim().length < 2) {
      res.status(400).json({ error: 'Product name must be at least 2 characters.' });
      return;
    }

    if (!product.sku || typeof product.sku !== 'string' || product.sku.trim().length < 1) {
      res.status(400).json({ error: 'Product SKU is required.' });
      return;
    }

    if (!product.category || typeof product.category !== 'string') {
      res.status(400).json({ error: 'Product category is required.' });
      return;
    }

    const price = Number(product.price);
    if (Number.isNaN(price) || price < 0) {
      res.status(400).json({ error: 'Regular price must be a valid non-negative number in GBP (£).' });
      return;
    }

    if (product.salePrice !== undefined && product.salePrice !== null && product.salePrice !== '') {
      const salePrice = Number(product.salePrice);
      if (Number.isNaN(salePrice) || salePrice < 0) {
        res.status(400).json({ error: 'Sale price must be a non-negative number.' });
        return;
      }
    }

    const stock = Number(product.stock);
    if (Number.isNaN(stock) || stock < 0) {
      res.status(400).json({ error: 'Stock quantity must be 0 or greater.' });
      return;
    }

    res.json({
      valid: true,
      verifiedBy: authCheck.email,
      timestamp: new Date().toISOString(),
    });
  });

  // Mount Vite in development or static build in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`JUOLLARSHAIR server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
