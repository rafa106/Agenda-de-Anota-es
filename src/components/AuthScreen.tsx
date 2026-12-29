import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import { Bell, CalendarCheck, ShieldCheck } from 'lucide-react';

type AuthMode = 'login' | 'signup' | 'reset';

function mapAuthError(code: string): string {
  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'O acesso com Google foi cancelado antes de concluir.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'E-mail ou senha incorretos.';
    case 'auth/email-already-in-use':
      return 'Este e-mail já está cadastrado. Tente entrar na sua conta.';
    case 'auth/weak-password':
      return 'Use uma senha com pelo menos 6 caracteres.';
    case 'auth/operation-not-allowed':
      return 'O login por e-mail/senha precisa ser ativado no painel do Firebase Authentication. Você já pode entrar com Google imediatamente.';
    case 'auth/invalid-email':
      return 'Digite um endereço de e-mail válido.';
    default:
      return 'Não foi possível concluir o acesso agora. Tente novamente.';
  }
}

export const AuthScreen: React.FC<{ needsVerification?: boolean; onResendDone?: () => void }> = ({
  needsVerification,
}) => {
  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const handleGoogleSignIn = async () => {
    setError('');
    setInfo('');
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string }).code || '';
      setError(mapAuthError(code));
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      } else if (mode === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (name.trim()) {
          await updateProfile(cred.user, { displayName: name.trim().slice(0, 100) });
        }
        await sendEmailVerification(cred.user);
        setInfo('Conta criada. Enviamos um link de confirmação para o seu e-mail.');
      } else {
        await sendPasswordResetEmail(auth, email.trim());
        setInfo('Se este e-mail estiver cadastrado, enviaremos instruções para redefinir sua senha.');
      }
    } catch (err) {
      const code = (err as { code?: string }).code || '';
      setError(mapAuthError(code));
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!auth.currentUser) return;
    setError('');
    setInfo('');
    setLoading(true);
    try {
      await sendEmailVerification(auth.currentUser);
      setInfo('Link de verificação reenviado. Confira sua caixa de entrada e clique em "Já confirmei".');
    } catch {
      setError('Não foi possível reenviar agora. Aguarde alguns instantes e tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F9F8] dark:bg-[#0E1514] grid grid-cols-1 lg:grid-cols-12 items-stretch">
      <div className="relative hidden lg:flex lg:col-span-6 xl:col-span-7 overflow-hidden bg-[#14211E]">
        <img
          src="/src/assets/images/hero_morning_routine_1798570788675.jpg"
          alt="Mesa iluminada pela manhã com agenda aberta e copo de água"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0E1514]/88 via-[#0E1514]/35 to-[#0E1514]/10" />
        <div className="relative z-10 mt-auto p-12 xl:p-16 text-white max-w-2xl">
          <p className="text-sm font-medium text-teal-200">Minha Rotina+</p>
          <h1 className="mt-3 text-4xl xl:text-5xl font-semibold leading-tight tracking-tight [text-wrap:balance]">
            Sua vida organizada, todos os dias.
          </h1>
          <p className="mt-4 text-base text-slate-200 leading-relaxed max-w-xl">
            Reúna compromissos, tarefas, hábitos, hidratação, finanças e lembretes confiáveis de medicação em um espaço tranquilo e fácil de usar.
          </p>
          <div className="mt-8 grid grid-cols-3 gap-6 pt-6 border-t border-white/15">
            <div>
              <Bell className="h-5 w-5 text-teal-300" />
              <p className="mt-2 text-sm font-medium">Alarmes claros</p>
              <p className="mt-0.5 text-xs text-slate-300">Com histórico e adiamento</p>
            </div>
            <div>
              <CalendarCheck className="h-5 w-5 text-teal-300" />
              <p className="mt-2 text-sm font-medium">Agenda integrada</p>
              <p className="mt-0.5 text-xs text-slate-300">Dia, semana e mês</p>
            </div>
            <div>
              <ShieldCheck className="h-5 w-5 text-teal-300" />
              <p className="mt-2 text-sm font-medium">Privacidade LGPD</p>
              <p className="mt-0.5 text-xs text-slate-300">Dados só seus</p>
            </div>
          </div>
        </div>
      </div>

      <div className="lg:col-span-6 xl:col-span-5 flex items-center justify-center p-6 sm:p-10 lg:p-14">
        <div className="w-full max-w-md">
          <div className="flex items-center gap-3">
            <img
              src="/icon.svg"
              alt="Logo Minha Rotina+"
              className="h-10 w-10 rounded-xl shrink-0"
            />
            <div>
              <p className="text-xl font-bold tracking-tight text-[#14211E] dark:text-[#ECF2F0]">
                Minha Rotina+
              </p>
              <p className="text-xs text-[#526460] dark:text-[#93ABA6]">
                Sua vida organizada, todos os dias.
              </p>
            </div>
          </div>

          {needsVerification ? (
            <div className="mt-8 bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] rounded-2xl p-6 space-y-4">
              <h2 className="text-xl font-semibold text-[#14211E] dark:text-[#ECF2F0]">
                Confirme seu e-mail
              </h2>
              <p className="text-sm text-[#526460] dark:text-[#93ABA6] leading-relaxed">
                Para proteger seus dados pessoais e de medicação, precisamos confirmar seu endereço de e-mail antes de liberar o painel.
              </p>
              {info && <p className="text-sm text-teal-700 dark:text-teal-300">{info}</p>}
              {error && <p className="text-sm text-rose-700 dark:text-rose-300">{error}</p>}
              <div className="flex flex-col gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="h-12 rounded-xl bg-[#0F766E] text-white font-medium hover:bg-[#0D645D] transition-colors"
                >
                  Já confirmei meu e-mail
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleResendVerification}
                  className="h-11 rounded-xl border border-[#E2E8E5] dark:border-[#233330] text-sm font-medium text-[#14211E] dark:text-[#ECF2F0]"
                >
                  Reenviar link de verificação
                </button>
                <button
                  type="button"
                  onClick={() => void auth.signOut()}
                  className="h-10 text-sm text-[#526460] dark:text-[#93ABA6]"
                >
                  Sair da conta
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-8">
              <h2 className="text-2xl font-semibold text-[#14211E] dark:text-[#ECF2F0]">
                {mode === 'login'
                  ? 'Bem-vindo de volta'
                  : mode === 'signup'
                    ? 'Criar minha conta'
                    : 'Recuperar senha'}
              </h2>
              <p className="mt-1.5 text-sm text-[#526460] dark:text-[#93ABA6]">
                {mode === 'login'
                  ? 'Acesse sua agenda, tarefas e lembretes sincronizados.'
                  : mode === 'signup'
                    ? 'Seus registros ficam protegidos e sincronizados entre seus dispositivos.'
                    : 'Informe seu e-mail para receber o link de redefinição.'}
              </p>

              <button
                type="button"
                disabled={loading}
                onClick={handleGoogleSignIn}
                className="mt-6 w-full h-12 rounded-xl bg-[#0F766E] hover:bg-[#0D645D] text-white font-medium text-sm flex items-center justify-center gap-2.5 transition-colors disabled:opacity-60"
              >
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-white text-[#0F766E] text-xs font-bold">
                  G
                </span>
                Continuar com Google
              </button>

              <div className="my-6 flex items-center gap-3">
                <div className="h-px flex-1 bg-[#E2E8E5] dark:bg-[#233330]" />
                <span className="text-xs text-[#526460] dark:text-[#93ABA6]">ou use e-mail</span>
                <div className="h-px flex-1 bg-[#E2E8E5] dark:bg-[#233330]" />
              </div>

              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#EAEFED] dark:bg-[#15201E] mb-5">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                    setInfo('');
                  }}
                  className={`h-9 rounded-lg text-xs font-medium transition-colors ${
                    mode === 'login'
                      ? 'bg-white dark:bg-[#0E1514] text-[#14211E] dark:text-[#ECF2F0] shadow-xs'
                      : 'text-[#526460] dark:text-[#93ABA6]'
                  }`}
                >
                  Entrar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setError('');
                    setInfo('');
                  }}
                  className={`h-9 rounded-lg text-xs font-medium transition-colors ${
                    mode === 'signup'
                      ? 'bg-white dark:bg-[#0E1514] text-[#14211E] dark:text-[#ECF2F0] shadow-xs'
                      : 'text-[#526460] dark:text-[#93ABA6]'
                  }`}
                >
                  Cadastrar
                </button>
              </div>

              <form onSubmit={handleEmailSubmit} className="space-y-4">
                {mode === 'signup' && (
                  <div>
                    <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1.5" htmlFor="auth-name">
                      Seu nome
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      required
                      maxLength={100}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Como prefere ser chamado?"
                      className="w-full h-12 px-3.5 rounded-xl bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] text-sm text-[#14211E] dark:text-[#ECF2F0] focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1.5" htmlFor="auth-email">
                    E-mail
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="voce@exemplo.com"
                    className="w-full h-12 px-3.5 rounded-xl bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] text-sm text-[#14211E] dark:text-[#ECF2F0] focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                  />
                </div>

                {mode !== 'reset' && (
                  <div>
                    <label className="block text-xs font-medium text-[#526460] dark:text-[#93ABA6] mb-1.5" htmlFor="auth-password">
                      Senha
                    </label>
                    <input
                      id="auth-password"
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mínimo de 6 caracteres"
                      className="w-full h-12 px-3.5 rounded-xl bg-white dark:bg-[#15201E] border border-[#E2E8E5] dark:border-[#233330] text-sm text-[#14211E] dark:text-[#ECF2F0] focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                    />
                  </div>
                )}

                {error && (
                  <p className="text-xs text-rose-700 dark:text-rose-300 leading-relaxed">{error}</p>
                )}
                {info && (
                  <p className="text-xs text-teal-700 dark:text-teal-300 leading-relaxed">{info}</p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 rounded-xl border border-[#E2E8E5] dark:border-[#233330] bg-white dark:bg-[#15201E] hover:bg-[#EAEFED] dark:hover:bg-[#1E2C29] text-sm font-medium text-[#14211E] dark:text-[#ECF2F0] transition-colors disabled:opacity-60"
                >
                  {mode === 'login'
                    ? 'Entrar com e-mail'
                    : mode === 'signup'
                      ? 'Criar conta'
                      : 'Enviar link de recuperação'}
                </button>
              </form>

              <div className="mt-4 flex justify-center">
                {mode === 'reset' ? (
                  <button
                    type="button"
                    onClick={() => setMode('login')}
                    className="text-xs text-[#0F766E] dark:text-teal-300 hover:underline"
                  >
                    Voltar para entrar
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('reset');
                      setError('');
                      setInfo('');
                    }}
                    className="text-xs text-[#526460] dark:text-[#93ABA6] hover:text-[#14211E] dark:hover:text-[#ECF2F0]"
                  >
                    Esqueci minha senha
                  </button>
                )}
              </div>

              <p className="mt-8 text-xs text-center text-[#526460] dark:text-[#93ABA6] leading-relaxed">
                Respeitamos sua privacidade conforme a LGPD. Suas informações e registros de medicação nunca são compartilhados com terceiros.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
