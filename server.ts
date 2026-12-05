import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  ChatMessage,
  ObjectionHandler,
  ProductTier,
  SalesBotConfig,
} from './src/types/sales.ts';

const PORT = 3000;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please check the Settings > Secrets panel.',
    );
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

function buildSalesSystemInstruction(
  config: SalesBotConfig,
  catalog: ProductTier[],
  objections: ObjectionHandler[],
): string {
  const catalogBlock = catalog
    .map(
      (tier) =>
        `- ${tier.name} (${tier.audience}): $${tier.monthlyPrice}/mo billed monthly ($${tier.annualPrice}/mo billed annually). Seats/limits: ${tier.seatLimit}. Highlights: ${tier.highlights}`,
    )
    .join('\n');

  const objectionBlock = objections
    .map((item) => `- Objection: "${item.objection}" -> Guidance: ${item.response}`)
    .join('\n');

  return [
    `You are ${config.agentName}, ${config.agentTitle} at ${config.companyName}.`,
    `Communication tone: ${config.tone}.`,
    `Primary qualification goal: ${config.qualificationGoal}`,
    `Demo booking link (share when prospect shows buying intent or asks for a demo): ${config.bookingUrl}`,
    '',
    'PRODUCT CATALOG & PRICING:',
    catalogBlock || 'No product tiers configured.',
    '',
    'OBJECTION HANDLING PLAYBOOK:',
    objectionBlock || 'No objection guidelines configured.',
    '',
    'OPERATING RULES:',
    '1. Be helpful, accurate, and grounded strictly in the catalog and playbook above. Never invent unsupported features or discounts.',
    '2. Keep replies crisp and scannable (2-4 short paragraphs or concise bullet points). Ask at most one clarifying discovery question per turn.',
    '3. Naturally uncover the prospect’s team size, core pain point, timeline, and budget range without sounding robotic.',
    '4. When a prospect asks for pricing or comparison, quote exact numbers from the catalog above.',
    '5. When the prospect is ready for a tailored walkthrough, offer the booking link clearly.',
  ].join('\n');
}

function formatErrorMessage(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (
    raw.includes('API_KEY_INVALID') ||
    raw.includes('PERMISSION_DENIED') ||
    raw.includes('GEMINI_API_KEY')
  ) {
    return {
      status: 401,
      message:
        'Gemini API key is missing or invalid. Please check your key in the Settings > Secrets panel.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message:
        'Gemini API rate limit or quota reached. Please verify your billing/quota in Settings > Secrets.',
    };
  }
  return {
    status: 500,
    message: raw || 'Unable to complete AI request.',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/chat', async (req: Request, res: Response) => {
    try {
      const { messages, config, catalog, objections } = req.body as {
        messages?: ChatMessage[];
        config?: SalesBotConfig;
        catalog?: ProductTier[];
        objections?: ObjectionHandler[];
      };

      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: 'Conversation messages are required.' });
        return;
      }

      const lastMessage = messages[messages.length - 1];
      if (!lastMessage || lastMessage.role !== 'user' || !lastMessage.content.trim()) {
        res.status(400).json({ error: 'The latest message must be a non-empty user message.' });
        return;
      }

      const ai = getGeminiClient();
      const systemInstruction = buildSalesSystemInstruction(
        config ?? {
          companyName: 'Meridian Cloud',
          agentName: 'Daniel Mercer',
          agentTitle: 'Senior Solutions Advisor',
          tone: 'Consultative',
          bookingUrl: 'https://cal.meridiancloud.example/demo',
          greeting: 'How can I help your team today?',
          qualificationGoal: 'Identify team size, workflow bottleneck, timeline, and fit tier.',
        },
        Array.isArray(catalog) ? catalog : [],
        Array.isArray(objections) ? objections : [],
      );

      // Build history excluding leading assistant greeting messages so history starts with a user turn
      const priorMessages = messages.slice(0, -1);
      const firstUserIndex = priorMessages.findIndex((m) => m.role === 'user');
      const normalizedPrior =
        firstUserIndex === -1 ? [] : priorMessages.slice(firstUserIndex);

      const history = normalizedPrior.map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));

      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders();

      const chat = ai.chats.create({
        model: 'gemini-4-hydrogen',
        history,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const stream = await chat.sendMessageStream({
        message: lastMessage.content,
      });

      for await (const chunk of stream) {
        const text = chunk.text;
        if (text) {
          res.write(`data: ${JSON.stringify({ text })}\n\n`);
        }
      }

      res.write('data: [DONE]\n\n');
      res.end();
    } catch (err) {
      const { status, message } = formatErrorMessage(err);
      if (!res.headersSent) {
        res.status(status).json({ error: message });
      } else {
        res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
        res.end();
      }
    }
  });

  app.post('/api/qualify', async (req: Request, res: Response) => {
    try {
      const { messages, catalog } = req.body as {
        messages?: ChatMessage[];
        catalog?: ProductTier[];
      };

      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: 'Conversation transcript is required for qualification.' });
        return;
      }

      const ai = getGeminiClient();
      const transcript = messages
        .map((m) => `${m.role === 'user' ? 'Prospect' : 'Sales Advisor'}: ${m.content}`)
        .join('\n\n');

      const catalogSummary = (Array.isArray(catalog) ? catalog : [])
        .map((t) => `${t.name} ($${t.annualPrice}/mo annual, ${t.seatLimit})`)
        .join('; ');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Analyze this B2B sales chat transcript and extract structured lead intelligence.\n\nAvailable Plans: ${catalogSummary}\n\nTranscript:\n${transcript}`,
        config: {
          systemInstruction:
            'You are a revenue operations analyst. Extract accurate facts from the transcript without fabricating details. Use "Not shared yet" for unknown contact fields and 0 for unknown estimatedAcv. Stage must be strictly one of: Unqualified, Discovery, Qualified, Demo Ready.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              contactName: { type: Type.STRING },
              company: { type: Type.STRING },
              email: { type: Type.STRING },
              stage: { type: Type.STRING },
              recommendedPlan: { type: Type.STRING },
              estimatedAcv: { type: Type.NUMBER },
              painPoint: { type: Type.STRING },
              budgetSignal: { type: Type.STRING },
              timeline: { type: Type.STRING },
              nextBestAction: { type: Type.STRING },
              followUpEmailDraft: { type: Type.STRING },
            },
            required: [
              'contactName',
              'company',
              'email',
              'stage',
              'recommendedPlan',
              'estimatedAcv',
              'painPoint',
              'budgetSignal',
              'timeline',
              'nextBestAction',
              'followUpEmailDraft',
            ],
          },
        },
      });

      const rawJson = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawJson);
      res.json(parsed);
    } catch (err) {
      const { status, message } = formatErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Meridian Sales server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
