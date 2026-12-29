import React, { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import type { UserProfile } from '../../types/routine';

interface PlansViewProps {
  profile: UserProfile | null;
}

interface PaymentConfig {
  configured: boolean;
  providers: { stripe: boolean; mercadoPago: boolean };
}

export const PlansView: React.FC<PlansViewProps> = ({ profile }) => {
  const [cycle, setCycle] = useState<'monthly' | 'annual'>('monthly');
  const [config, setConfig] = useState<PaymentConfig | null>(null);
  const [feedback, setFeedback] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    void fetch('/api/payments/config')
      .then((r) => r.json())
      .then((d: PaymentConfig) => setConfig(d))
      .catch(() => setConfig(null));
  }, []);

  const handleCheckout = async () => {
    setFeedback('');
    setLoading(true);
    try {
      const res = await fetch('/api/payments/create-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cycle, userEmail: profile?.email }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      setFeedback(data.message || data.error || 'Status da assinatura verificado.');
    } catch {
      setFeedback('Não foi possível verificar o gateway de pagamento agora.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 animate-soft-enter max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-semibold">Planos e Assinatura</h2>
          <p className="mt-1.5 text-sm text-[#526460] dark:text-[#93ABA6]">
            Comece gratuitamente e evolua quando precisar de recursos ilimitados.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-[#EAEFED] dark:bg-[#15201E] gap-1 self-start">
          <button
            type="button"
            onClick={() => setCycle('monthly')}
            className={`h-9 px-4 rounded-lg text-xs font-medium ${
              cycle === 'monthly' ? 'bg-white dark:bg-[#0E1514] shadow-xs' : 'text-[#526460]'
            }`}
          >
            Mensal
          </button>
          <button
            type="button"
            onClick={() => setCycle('annual')}
            className={`h-9 px-4 rounded-lg text-xs font-medium ${
              cycle === 'annual' ? 'bg-white dark:bg-[#0E1514] shadow-xs' : 'text-[#526460]'
            }`}
          >
            Anual (economia)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
        <article className="bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-[#526460] dark:text-[#93ABA6]">
              Para começar a se organizar
            </p>
            <h3 className="mt-1 text-xl font-semibold">Plano Gratuito</h3>
            <p className="mt-4 text-3xl font-mono-tabular font-semibold">R$ 0,00</p>
            <p className="text-xs text-[#526460] dark:text-[#93ABA6]">Sem cartão de crédito</p>
            <ul className="mt-6 space-y-3 text-sm">
              {[
                'Agenda básica (dia, semana e mês)',
                'Até 5 tarefas recorrentes',
                'Até 3 medicações cadastradas',
                'Lembretes básicos com alarme',
                'Anotações rápidas e listas',
              ].map((feat) => (
                <li key={feat} className="flex items-start gap-2.5">
                  <Check className="h-4 w-4 text-[#0F766E] dark:text-teal-300 shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>
          <p className="mt-8 text-xs font-medium text-[#526460] dark:text-[#93ABA6]">
            {profile?.plan === 'premium' ? 'Plano anterior' : 'Seu plano atual'}
          </p>
        </article>

        <article className="bg-white dark:bg-[#15201E] border-2 border-[#0F766E] rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-[#0F766E] dark:text-teal-300">
              Para rotina completa sem limites
            </p>
            <h3 className="mt-1 text-xl font-semibold">Plano Premium</h3>
            <p className="mt-4 text-3xl font-mono-tabular font-semibold">
              {cycle === 'monthly' ? 'R$ 14,90' : 'R$ 119,90'}
            </p>
            <p className="text-xs text-[#526460] dark:text-[#93ABA6]">
              {cycle === 'monthly' ? 'por mês' : 'por ano (equivale a R$ 9,99/mês)'}
            </p>
            <ul className="mt-6 space-y-3 text-sm">
              {[
                'Agenda e tarefas recorrentes ilimitadas',
                'Medicações ilimitadas com programação própria',
                'Lembretes e sons personalizados',
                'Histórico completo e relatórios em PDF/CSV',
                'Sincronização em nuvem e backup',
                'Assistente de organização por IA',
              ].map((feat) => (
                <li key={feat} className="flex items-start gap-2.5">
                  <Check className="h-4 w-4 text-[#0F766E] dark:text-teal-300 shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-8 space-y-2.5">
            <button
              type="button"
              disabled={loading}
              onClick={() => void handleCheckout()}
              className="w-full h-12 rounded-xl bg-[#0F766E] hover:bg-[#0D645D] text-white text-sm font-medium transition-colors disabled:opacity-60"
            >
              {loading ? 'Verificando gateway...' : `Assinar ${cycle === 'monthly' ? 'mensal' : 'anual'}`}
            </button>
            {feedback && (
              <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                {feedback}
              </p>
            )}
          </div>
        </article>
      </div>

      <p className="text-xs text-[#526460] dark:text-[#93ABA6] leading-relaxed">
        Status do gateway de pagamento:{' '}
        {config?.configured
          ? 'Credenciais detectadas no servidor.'
          : 'Aguardando configuração de credenciais (STRIPE_SECRET_KEY ou MERCADO_PAGO_ACCESS_TOKEN). Nenhuma cobrança real é realizada antes dessa configuração e dos testes.'}
      </p>
    </div>
  );
};
