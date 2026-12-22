import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

// Shared server-side Gemini client using Interactions API
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

// Simple in-memory sliding-window rate limiter per IP (25 requests / minute)
const rateBuckets = new Map<string, number[]>();
function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const windowMs = 60_000;
  const maxReqs = 25;
  const prev = (rateBuckets.get(ip) ?? []).filter((ts) => now - ts < windowMs);
  if (prev.length >= maxReqs) {
    rateBuckets.set(ip, prev);
    return true;
  }
  prev.push(now);
  rateBuckets.set(ip, prev);
  if (rateBuckets.size > 5000) {
    const cutoff = now - windowMs;
    for (const [k, arr] of rateBuckets) {
      if (arr.every((t) => t < cutoff)) rateBuckets.delete(k);
    }
  }
  return false;
}

function safeStr(v: unknown, maxLen: number): string {
  return typeof v === 'string' ? v.trim().slice(0, maxLen) : '';
}

function formatApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 503,
      message: 'AI Coach key is not configured yet. Please check Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'AI Coach rate limit reached. Please wait a moment and try again.',
    };
  }
  return {
    status: 502,
    message: 'AI Coach could not respond right now. Please try again in a few seconds.',
  };
}

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  // Lightweight health check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, aiConfigured: Boolean(process.env.GEMINI_API_KEY) });
  });

  // POST /api/coach/hint — concise hint or Hinglish/English step-by-step doubt explanation
  app.post('/api/coach/hint', async (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (isRateLimited(ip)) {
      res.status(429).json({ error: 'Too many requests. Please wait a minute and retry.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'AI Coach is unavailable because GEMINI_API_KEY is not configured in Settings > Secrets.',
      });
      return;
    }

    const mode = req.body?.mode === 'explain' ? 'explain' : 'hint';
    const lang = req.body?.lang === 'hi' ? 'hi' : 'en';
    const question = safeStr(req.body?.question, 900);
    const chapter = safeStr(req.body?.chapter, 80);
    const box = safeStr(req.body?.box, 100);
    const correctAnswer = safeStr(req.body?.correctAnswer, 300);
    const studentPick = safeStr(req.body?.studentPick, 300);
    const explanation = safeStr(req.body?.explanation, 1000);
    const options = Array.isArray(req.body?.options)
      ? req.body.options.slice(0, 4).map((o: unknown) => safeStr(o, 250))
      : [];

    if (!question) {
      res.status(400).json({ error: 'Question text is required.' });
      return;
    }

    const languageRule =
      lang === 'hi'
        ? 'Write in warm, clear Hinglish (mix of everyday Hindi written in Roman script and standard English chemistry terms like ΔG, slope, Arrhenius, molarity).'
        : 'Write in crisp, warm, exam-focused English.';

    const systemInstruction =
      mode === 'hint'
        ? `You are a supportive JEE/NEET Physical Chemistry mentor. Give ONE concise nudge (max 2 short sentences) that points the student toward the right equation, sign convention, or graph feature WITHOUT revealing the final answer or option letter. ${languageRule} Format math equations with LaTeX ($...$) and chemical reactions with \\ce{...} (no markdown bold or headings).`
        : `You are a supportive JEE/NEET Physical Chemistry mentor. Explain clearly why the correct answer works in 3 short lines: (1) Key formula/concept, (2) Why the trap/mistake happened if studentPick is provided, (3) A one-line memory hook. ${languageRule} Format math equations with LaTeX ($...$) and chemical reactions with \\ce{...} (no markdown bold or headings).`;

    const prompt = [
      chapter ? `Chapter: ${chapter}` : '',
      box ? `Topic: ${box}` : '',
      `Question: ${question}`,
      options.length > 0 ? `Options:\n${options.map((o: string, i: number) => `${String.fromCharCode(65 + i)}) ${o}`).join('\n')}` : '',
      mode === 'explain' && studentPick ? `Student picked: ${studentPick}` : '',
      mode === 'explain' && correctAnswer ? `Correct answer: ${correctAnswer}` : '',
      mode === 'explain' && explanation ? `Reference note: ${explanation}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'minimal' },
        store: false,
      });
      const text = interaction.output_text?.trim();
      if (!text) {
        res.status(502).json({ error: 'AI Coach returned an empty response. Please retry.' });
        return;
      }
      res.json({ text, mode, lang });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // POST /api/coach/lookalike — generates a fresh lookalike trap MCQ targeting the same concept
  app.post('/api/coach/lookalike', async (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (isRateLimited(ip)) {
      res.status(429).json({ error: 'Too many requests. Please wait a minute and retry.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'AI Coach is unavailable because GEMINI_API_KEY is not configured in Settings > Secrets.',
      });
      return;
    }

    const lang = req.body?.lang === 'hi' ? 'hi' : 'en';
    const question = safeStr(req.body?.question, 900);
    const chapter = safeStr(req.body?.chapter, 80);
    const box = safeStr(req.body?.box, 100);
    const redPen = safeStr(req.body?.redPen, 350);

    if (!question) {
      res.status(400).json({ error: 'Source question text is required.' });
      return;
    }

    const prompt = [
      `Create ONE brand-new JEE/NEET Physical Chemistry lookalike MCQ testing the exact same concept and common mistake trap as the question below, but with different numbers, phrasing, or scenario so it cannot be memorized.`,
      chapter ? `Chapter: ${chapter}` : '',
      box ? `Topic: ${box}` : '',
      `Original question: ${question}`,
      redPen ? `Core trap rule: ${redPen}` : '',
      lang === 'hi'
        ? 'Write the explanation and redPen takeaway in crisp Hinglish (Roman script).'
        : 'Write the question, options, explanation, and redPen takeaway in crisp English.',
      'Ensure mathematically verified calculations, exactly 4 distinct options, and ans equal to the 0-based index (0, 1, 2, or 3) of the single unambiguously correct option.',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction:
          'You are a careful Physical Chemistry exam question writer. Double-check every arithmetic step before answering.',
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              q: { type: 'string', description: 'The lookalike MCQ stem.' },
              opts: {
                type: 'array',
                items: { type: 'string' },
                description: 'Exactly 4 distinct short options without A/B/C/D prefix.',
              },
              ans: {
                type: 'integer',
                description: '0-based index of the correct option (0, 1, 2, or 3).',
              },
              exp: { type: 'string', description: 'Concise verified solution.' },
              redPen: { type: 'string', description: 'One-line trap takeaway.' },
            },
            required: ['q', 'opts', 'ans', 'exp', 'redPen'],
          },
        },
      });

      const rawJson = interaction.output_text?.trim() || '';
      const parsed = JSON.parse(rawJson) as {
        q?: unknown;
        opts?: unknown;
        ans?: unknown;
        exp?: unknown;
        redPen?: unknown;
      };

      const opts = Array.isArray(parsed.opts)
        ? parsed.opts.slice(0, 4).map((o) => safeStr(o, 220)).filter(Boolean)
        : [];
      const ans = Math.round(Number(parsed.ans));
      const qText = safeStr(parsed.q, 700);
      if (!qText || opts.length !== 4 || ans < 0 || ans > 3) {
        res.status(502).json({ error: 'Generated question was incomplete. Please try again.' });
        return;
      }

      res.json({
        q: qText,
        opts,
        ans,
        exp: safeStr(parsed.exp, 800),
        redPen: safeStr(parsed.redPen, 280),
      });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (!isProd) {
    // Express middlewareMode has no Vite WebSocket upgrade server attached;
    // ensure vite.config.ts also resolves hmr/watch to disabled to prevent client WS errors.
    process.env.DISABLE_HMR = 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: null,
      },
      appType: 'spa',
    });
    // Vite 8 still injects /@vite/client with a ws://localhost:24678 connection even
    // when hmr: false and ws: false in middlewareMode. Keep all /@vite/client exports
    // intact while disabling the dead socket that triggers console errors.
    app.get('/@vite/client', async (_req: Request, res: Response, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result?.code) {
          next();
          return;
        }
        const patched = result.code.replace(
          'const createWebSocketModuleRunnerTransport = (options) => {',
          'const createWebSocketModuleRunnerTransport = () => ({ connect: async () => {}, disconnect: async () => {}, send: () => {} }); const _disabledViteWsTransport = (options) => {'
        );
        res.setHeader('Content-Type', 'application/javascript');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(patched);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found.' });
        return;
      }
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GRIT server listening on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
