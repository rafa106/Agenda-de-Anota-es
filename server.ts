import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import * as webpush from 'web-push';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '256kb' }));

// Configure Web Push if VAPID keys are supplied in environment
const vapidPublicKey = process.env.VAPID_PUBLIC_KEY?.trim() || '';
const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY?.trim() || '';
const vapidSubject = process.env.VAPID_SUBJECT?.trim() || 'mailto:contato@minharotina.app';
const pushConfigured = Boolean(vapidPublicKey && vapidPrivateKey);

if (pushConfigured) {
  try {
    webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);
  } catch (err) {
    console.warn('Web Push VAPID configuration failed:', err instanceof Error ? err.message : err);
  }
}

// Gemini client initialized strictly on the server
const geminiApiKey = process.env.GEMINI_API_KEY?.trim() || '';
const ai = geminiApiKey
  ? new GoogleGenAI({
      apiKey: geminiApiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

const assistantRequestSchema = z.object({
  message: z.string().trim().min(1).max(1000),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().max(1500),
      }),
    )
    .max(12)
    .optional(),
  routineContext: z
    .object({
      userName: z.string().max(100).optional(),
      todayDate: z.string().max(20).optional(),
      currentTime: z.string().max(10).optional(),
      eventsToday: z.array(z.string().max(180)).max(30).optional(),
      eventsTomorrow: z.array(z.string().max(180)).max(30).optional(),
      upcomingEvents: z.array(z.string().max(180)).max(40).optional(),
      pendingTasks: z.array(z.string().max(180)).max(40).optional(),
      completedTasksCount: z.number().min(0).max(1000).optional(),
      totalTasksToday: z.number().min(0).max(1000).optional(),
      medicationsSummary: z.array(z.string().max(180)).max(30).optional(),
      habitsSummary: z.array(z.string().max(180)).max(30).optional(),
      waterProgress: z.string().max(120).optional(),
      monthlyBalanceSummary: z.string().max(160).optional(),
    })
    .optional(),
});

const ASSISTANT_SYSTEM_INSTRUCTION = `Você é o assistente de organização pessoal do aplicativo "Minha Rotina+".
Responda sempre em português do Brasil, de forma clara, acolhedora, objetiva e fácil de entender até mesmo por pessoas com pouca experiência em tecnologia.

Suas funções permitidas:
- Ajudar o usuário a consultar compromissos de hoje, de amanhã e da semana com base no contexto fornecido.
- Resumir tarefas pendentes, hábitos do dia, próximo lembrete programado e organização semanal.
- Sugerir organização prática de agenda, prioridades e pausas cotidianas.

Regras rígidas de segurança (nunca viole):
- NUNCA prescreva medicamentos, vitaminas ou tratamentos.
- NUNCA recomende alterar dosagens, horários ou suspender medicamentos.
- NUNCA sugira tomar doses extras em caso de esquecimento.
- Se o usuário perguntar sobre sintomas, doses, interações ou o que fazer ao esquecer um remédio, oriente gentilmente a consultar o médico ou farmacêutico responsável.
- NUNCA invente compromissos ou medicações que não estejam no contexto fornecido. Se não houver registros, diga claramente que ainda não há itens cadastrados.
- Seja conciso (até 2 a 4 parágrafos curtos ou lista objetiva).`;

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'minha-rotina-plus' });
});

app.get('/api/push/config', (_req, res) => {
  res.json({
    configured: pushConfigured,
    publicKey: pushConfigured ? vapidPublicKey : null,
  });
});

const pushTestSchema = z.object({
  subscription: z.object({
    endpoint: z.string().url().max(1000),
    keys: z.object({
      p256dh: z.string().min(1).max(300),
      auth: z.string().min(1).max(200),
    }),
  }),
  title: z.string().min(1).max(80).default('Minha Rotina+'),
  body: z.string().min(1).max(160).default('Notificação de teste recebida com sucesso.'),
});

app.post('/api/push/test', async (req, res) => {
  if (!pushConfigured) {
    res.status(503).json({
      configured: false,
      error:
        'Notificações Push em segundo plano aguardam a configuração das chaves VAPID_PUBLIC_KEY e VAPID_PRIVATE_KEY no servidor. Enquanto isso, as notificações locais do navegador permanecem ativas.',
    });
    return;
  }

  const parsed = pushTestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Dados de assinatura push inválidos.' });
    return;
  }

  try {
    await webpush.sendNotification(
      parsed.data.subscription,
      JSON.stringify({
        title: parsed.data.title,
        body: parsed.data.body,
        icon: '/pwa-192x192.png',
        badge: '/pwa-192x192.png',
      }),
    );
    res.json({ sent: true });
  } catch (err) {
    res.status(502).json({
      error:
        err instanceof Error
          ? `Não foi possível entregar a notificação push: ${err.message}`
          : 'Erro ao enviar notificação push.',
    });
  }
});

app.get('/api/payments/config', (_req, res) => {
  const stripeReady = Boolean(process.env.STRIPE_SECRET_KEY?.trim());
  const mpReady = Boolean(process.env.MERCADO_PAGO_ACCESS_TOKEN?.trim());
  res.json({
    configured: stripeReady || mpReady,
    providers: {
      stripe: stripeReady,
      mercadoPago: mpReady,
    },
    plans: {
      monthly: { id: 'monthly', label: 'Plano Mensal', priceBrl: 14.9 },
      annual: { id: 'annual', label: 'Plano Anual', priceBrl: 119.9 },
    },
  });
});

const checkoutSchema = z.object({
  cycle: z.enum(['monthly', 'annual']),
  userEmail: z.string().email().max(160).optional(),
});

app.post('/api/payments/create-checkout', (req, res) => {
  const parsed = checkoutSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Plano selecionado inválido.' });
    return;
  }

  const stripeReady = Boolean(process.env.STRIPE_SECRET_KEY?.trim());
  const mpReady = Boolean(process.env.MERCADO_PAGO_ACCESS_TOKEN?.trim());

  if (!stripeReady && !mpReady) {
    res.status(503).json({
      configured: false,
      message:
        'O gateway de pagamento ainda não está conectado. Configure STRIPE_SECRET_KEY ou MERCADO_PAGO_ACCESS_TOKEN nas variáveis de ambiente para ativar cobranças reais.',
      selectedPlan: parsed.data.cycle === 'annual' ? 'Anual — R$ 119,90/ano' : 'Mensal — R$ 14,90/mês',
    });
    return;
  }

  res.status(501).json({
    configured: true,
    message:
      'Credenciais detectadas. Finalize o webhook do provedor selecionado antes de habilitar cobranças em produção.',
  });
});

app.post('/api/assistant/chat', async (req, res) => {
  if (!ai) {
    res.status(503).json({
      error:
        'O assistente de IA está indisponível porque GEMINI_API_KEY não está configurada no servidor.',
    });
    return;
  }

  const parsed = assistantRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Mensagem inválida. Tente escrever uma pergunta mais curta.' });
    return;
  }

  const { message, history = [], routineContext } = parsed.data;

  const contextBlock = routineContext
    ? `Contexto atual da rotina do usuário (somente dados informados pelo próprio usuário):\n` +
      `- Usuário: ${routineContext.userName || 'Usuário'}\n` +
      `- Data de hoje: ${routineContext.todayDate || 'Não informada'} | Horário local: ${routineContext.currentTime || '--:--'}\n` +
      `- Compromissos de hoje: ${(routineContext.eventsToday || []).join('; ') || 'Nenhum compromisso cadastrado hoje.'}\n` +
      `- Compromissos de amanhã: ${(routineContext.eventsTomorrow || []).join('; ') || 'Nenhum compromisso cadastrado para amanhã.'}\n` +
      `- Próximos compromissos da semana: ${(routineContext.upcomingEvents || []).join('; ') || 'Nenhum próximo compromisso.'}\n` +
      `- Tarefas pendentes: ${(routineContext.pendingTasks || []).join('; ') || 'Nenhuma tarefa pendente.'}\n` +
      `- Progresso de tarefas hoje: ${routineContext.completedTasksCount ?? 0} de ${routineContext.totalTasksToday ?? 0} concluídas.\n` +
      `- Medicações programadas (horários informados pelo usuário): ${(routineContext.medicationsSummary || []).join('; ') || 'Nenhuma medicação cadastrada.'}\n` +
      `- Hábitos do dia: ${(routineContext.habitsSummary || []).join('; ') || 'Nenhum hábito cadastrado.'}\n` +
      `- Hidratação hoje: ${routineContext.waterProgress || 'Sem registro ainda.'}\n` +
      `- Resumo financeiro do mês: ${routineContext.monthlyBalanceSummary || 'Sem lançamentos no mês.'}`
    : 'Nenhum contexto de rotina fornecido.';

  const conversationLines = history
    .slice(-8)
    .map((h) => `${h.role === 'user' ? 'Usuário' : 'Assistente'}: ${h.text}`)
    .join('\n');

  const composedInput =
    `${contextBlock}\n\n` +
    (conversationLines ? `Histórico recente da conversa:\n${conversationLines}\n\n` : '') +
    `Pergunta atual do usuário:\n${message}`;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: composedInput,
      system_instruction: ASSISTANT_SYSTEM_INSTRUCTION,
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const reply = interaction.output_text?.trim();
    if (!reply) {
      res.status(502).json({ error: 'Não foi possível gerar uma resposta agora. Tente novamente.' });
      return;
    }

    res.json({ reply });
  } catch (err) {
    console.error('Assistant API error:', err);
    res.status(502).json({
      error:
        'Não foi possível conectar ao assistente de organização no momento. Tente novamente em instantes.',
    });
  }
});

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Minha Rotina+ server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
