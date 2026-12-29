import type { AlarmSoundId } from '../types/routine';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  volume: number,
  type: OscillatorType = 'sine',
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);
  gain.gain.setValueAtTime(0.0001, ctx.currentTime + startOffset);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume), ctx.currentTime + startOffset + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startOffset + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + startOffset);
  osc.stop(ctx.currentTime + startOffset + duration + 0.05);
}

export function playAlarmSound(sound: AlarmSoundId, volume = 0.7) {
  const ctx = getAudioContext();
  if (!ctx) return;
  const v = Math.min(1, Math.max(0.05, volume)) * 0.28;

  if (sound === 'sereno') {
    playTone(ctx, 523.25, 0, 0.7, v, 'sine');
    playTone(ctx, 659.25, 0.22, 0.8, v * 0.9, 'sine');
    playTone(ctx, 783.99, 0.46, 1.1, v * 0.8, 'sine');
  } else if (sound === 'brisa') {
    playTone(ctx, 392.0, 0, 0.45, v * 0.85, 'triangle');
    playTone(ctx, 493.88, 0.18, 0.45, v * 0.85, 'triangle');
    playTone(ctx, 587.33, 0.36, 0.5, v * 0.9, 'triangle');
    playTone(ctx, 783.99, 0.54, 0.9, v, 'sine');
  } else if (sound === 'pulso') {
    playTone(ctx, 660, 0, 0.22, v, 'sine');
    playTone(ctx, 660, 0.28, 0.22, v, 'sine');
    playTone(ctx, 880, 0.62, 0.45, v * 0.9, 'sine');
  } else {
    playTone(ctx, 440, 0, 1.1, v * 0.7, 'sine');
    playTone(ctx, 554.37, 0.05, 1.05, v * 0.6, 'sine');
    playTone(ctx, 659.25, 0.1, 1.0, v * 0.6, 'sine');
  }
}

export function isWithinQuietHours(
  currentTime: string,
  enabled: boolean,
  start: string,
  end: string,
): boolean {
  if (!enabled || !start || !end) return false;
  if (start === end) return false;
  if (start < end) {
    return currentTime >= start && currentTime < end;
  }
  // Overnight window (e.g., 22:00 to 07:00)
  return currentTime >= start || currentTime < end;
}

export async function showSystemNotification(
  title: string,
  body: string,
  tag?: string,
): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && 'showNotification' in reg) {
        await reg.showNotification(title, {
          body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          tag: tag || 'minha-rotina-lembrete',
          requireInteraction: true,
        });
        return true;
      }
    }
    new Notification(title, {
      body,
      icon: '/pwa-192x192.png',
      tag: tag || 'minha-rotina-lembrete',
    });
    return true;
  } catch {
    return false;
  }
}

export function getNotificationSupportStatus(): {
  supported: boolean;
  permission: NotificationPermission | 'unsupported';
} {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return { supported: false, permission: 'unsupported' };
  }
  return { supported: true, permission: Notification.permission };
}
