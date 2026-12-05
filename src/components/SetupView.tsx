import { useState } from 'react';
import { Check, Copy, RotateCcw } from 'lucide-react';
import type { SalesBotConfig, SalesTone } from '../types/sales';

interface SetupViewProps {
  config: SalesBotConfig;
  onChangeConfig: (next: SalesBotConfig) => void;
  onResetDefaults: () => void;
}

type CodeTab = 'server' | 'client' | 'qualify';

export function SetupView({
  config,
  onChangeConfig,
  onResetDefaults,
}: SetupViewProps) {
  const [activeCodeTab, setActiveCodeTab] = useState<CodeTab>('server');
  const [copiedCode, setCopiedCode] = useState(false);

  const serverSnippet = `import express from 'express';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const app = express();
app.use(express.json());

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

app.post('/api/chat', async (req, res) => {
  const { messages } = req.body;
  const last = messages[messages.length - 1];
  const prior = messages.slice(0, -1).map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');

  const chat = ai.chats.create({
    model: 'gemini-4-hydrogen',
    history: prior,
    config: {
      systemInstruction: \`You are ${config.agentName}, ${config.agentTitle} at ${config.companyName}. Tone: ${config.tone}. Goal: ${config.qualificationGoal}\`,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });

  const stream = await chat.sendMessageStream({ message: last.content });
  for await (const chunk of stream) {
    if (chunk.text) res.write(\`data: \${JSON.stringify({ text: chunk.text })}\\n\\n\`);
  }
  res.write('data: [DONE]\\n\\n');
  res.end();
});`;

  const clientSnippet = `async function sendSalesMessage(messages, onChunk) {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages }),
  });

  if (!response.ok || !response.body) {
    throw new Error('Failed to connect to sales chatbot endpoint.');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const events = buffer.split('\\n\\n');
    buffer = events.pop() ?? '';

    for (const chunk of events) {
      const line = chunk.split('\\n').find((l) => l.startsWith('data: '));
      if (!line || line === 'data: [DONE]') continue;
      const { text } = JSON.parse(line.slice(6));
      if (text) onChunk(text);
    }
  }
}`;

  const qualifySnippet = `import { Type } from '@google/genai';

const result = await ai.models.generateContent({
  model: 'gemini-4-hydrogen',
  contents: \`Extract BANT lead data from transcript:\\n\${transcript}\`,
  config: {
    responseMimeType: 'application/json',
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        contactName: { type: Type.STRING },
        company: { type: Type.STRING },
        stage: { type: Type.STRING },
        recommendedPlan: { type: Type.STRING },
        estimatedAcv: { type: Type.NUMBER },
        nextBestAction: { type: Type.STRING },
      },
      required: ['contactName', 'company', 'stage', 'recommendedPlan', 'estimatedAcv', 'nextBestAction'],
    },
  },
});

const lead = JSON.parse(result.text ?? '{}');`;

  const displayedCode =
    activeCodeTab === 'server'
      ? serverSnippet
      : activeCodeTab === 'client'
        ? clientSnippet
        : qualifySnippet;

  function handleCopyCode() {
    navigator.clipboard.writeText(displayedCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  }

  return (
    <div className="h-full overflow-y-auto bg-slate-50 px-6 py-8">
      <div className="mx-auto max-w-4xl space-y-8">
        {/* Persona & Behavior Form */}
        <section
          aria-labelledby="persona-config-heading"
          className="rounded-xl border border-slate-200 bg-white"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
            <div>
              <h2
                id="persona-config-heading"
                className="text-base font-semibold text-slate-900"
              >
                Sales Advisor Persona
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Customize identity, tone, and booking link used by the AI Sales Chatbot.
              </p>
            </div>
            <button
              type="button"
              onClick={onResetDefaults}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Defaults
            </button>
          </div>

          <div className="grid grid-cols-1 gap-5 p-6 sm:grid-cols-2">
            <div>
              <label
                htmlFor="cfg-company"
                className="block text-xs font-medium text-slate-700"
              >
                Company Name
              </label>
              <input
                id="cfg-company"
                type="text"
                value={config.companyName}
                onChange={(e) =>
                  onChangeConfig({ ...config, companyName: e.target.value })
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="cfg-agent"
                className="block text-xs font-medium text-slate-700"
              >
                Advisor Name
              </label>
              <input
                id="cfg-agent"
                type="text"
                value={config.agentName}
                onChange={(e) =>
                  onChangeConfig({ ...config, agentName: e.target.value })
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="cfg-title"
                className="block text-xs font-medium text-slate-700"
              >
                Advisor Title
              </label>
              <input
                id="cfg-title"
                type="text"
                value={config.agentTitle}
                onChange={(e) =>
                  onChangeConfig({ ...config, agentTitle: e.target.value })
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="cfg-tone"
                className="block text-xs font-medium text-slate-700"
              >
                Conversation Tone
              </label>
              <select
                id="cfg-tone"
                value={config.tone}
                onChange={(e) =>
                  onChangeConfig({ ...config, tone: e.target.value as SalesTone })
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
              >
                <option value="Consultative">Consultative</option>
                <option value="Direct & Concise">Direct & Concise</option>
                <option value="Executive">Executive</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="cfg-booking"
                className="block text-xs font-medium text-slate-700"
              >
                Calendar Booking URL
              </label>
              <input
                id="cfg-booking"
                type="url"
                value={config.bookingUrl}
                onChange={(e) =>
                  onChangeConfig({ ...config, bookingUrl: e.target.value })
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 font-mono text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="cfg-goal"
                className="block text-xs font-medium text-slate-700"
              >
                Qualification Objective
              </label>
              <input
                id="cfg-goal"
                type="text"
                value={config.qualificationGoal}
                onChange={(e) =>
                  onChangeConfig({ ...config, qualificationGoal: e.target.value })
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="cfg-greeting"
                className="block text-xs font-medium text-slate-700"
              >
                Opening Greeting
              </label>
              <textarea
                id="cfg-greeting"
                rows={2}
                value={config.greeting}
                onChange={(e) =>
                  onChangeConfig({ ...config, greeting: e.target.value })
                }
                className="mt-1.5 w-full resize-none rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </section>

        {/* Developer Reference Code */}
        <section
          aria-labelledby="dev-code-heading"
          className="rounded-xl border border-slate-200 bg-white"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
            <div>
              <h2
                id="dev-code-heading"
                className="text-base font-semibold text-slate-900"
              >
                Full-Stack Integration Reference
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Production Express + Gemini API + SSE client snippets reflecting your
                current configuration.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              {copiedCode ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Snippet
                </>
              )}
            </button>
          </div>

          <div className="border-b border-slate-200 bg-slate-50 px-6 py-2.5">
            <div className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
              <button
                type="button"
                onClick={() => setActiveCodeTab('server')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  activeCodeTab === 'server'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Express SSE Route
              </button>
              <button
                type="button"
                onClick={() => setActiveCodeTab('client')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  activeCodeTab === 'client'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Frontend Stream Client
              </button>
              <button
                type="button"
                onClick={() => setActiveCodeTab('qualify')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  activeCodeTab === 'qualify'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Lead Extraction Schema
              </button>
            </div>
          </div>

          <div className="overflow-x-auto bg-slate-950 p-6 rounded-b-xl">
            <pre className="font-mono text-xs leading-relaxed text-slate-200">
              <code>{displayedCode}</code>
            </pre>
          </div>
        </section>
      </div>
    </div>
  );
}
