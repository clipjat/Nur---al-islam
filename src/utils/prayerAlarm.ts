import {AlarmSoundType} from '../types/islamic';
import {getCustomAlarmAudioBlob} from './alarmAudioStore';

export type FardPrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export const FARD_PRAYER_NAMES_BN: Record<FardPrayerKey, string> = {
  fajr: 'ফজর',
  dhuhr: 'যোহর',
  asr: 'আসর',
  maghrib: 'মাগরিব',
  isha: 'ইশা',
};

export const FARD_PRAYER_POSSESSIVE_BN: Record<FardPrayerKey, string> = {
  fajr: 'ফজরের',
  dhuhr: 'যোহরের',
  asr: 'আসরের',
  maghrib: 'মাগরিবের',
  isha: 'ইশার',
};

let sharedAudioCtx: AudioContext | null = null;
let activeHtmlAudio: HTMLAudioElement | null = null;
let activeObjectUrl: string | null = null;
let activeOscillators: OscillatorNode[] = [];

function getOrCreateAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
}

/**
 * Unlocks Web Audio API on first user gesture so background prayer alarms play reliably.
 */
export async function unlockAlarmAudio(): Promise<void> {
  try {
    const ctx = getOrCreateAudioContext();
    if (ctx && ctx.state === 'suspended') {
      await ctx.resume();
    }
  } catch {
    // ignore
  }
}

export function stopPrayerAlarmSound(): void {
  if (activeHtmlAudio) {
    try {
      activeHtmlAudio.pause();
      activeHtmlAudio.currentTime = 0;
    } catch {
      // ignore
    }
    activeHtmlAudio = null;
  }
  if (activeObjectUrl) {
    URL.revokeObjectURL(activeObjectUrl);
    activeObjectUrl = null;
  }
  if (activeOscillators.length > 0) {
    for (const osc of activeOscillators) {
      try {
        osc.stop();
      } catch {
        // ignore
      }
    }
    activeOscillators = [];
  }
}

async function playSynthChime(kind: 'azan-chime' | 'gentle-bell'): Promise<boolean> {
  try {
    const ctx = getOrCreateAudioContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    const now = ctx.currentTime;

    const notes =
      kind === 'azan-chime'
        ? [
            {freq: 392.0, start: 0.0, dur: 0.48},
            {freq: 415.3, start: 0.44, dur: 0.48},
            {freq: 493.88, start: 0.88, dur: 0.55},
            {freq: 523.25, start: 1.4, dur: 0.8},
            {freq: 493.88, start: 2.15, dur: 0.55},
            {freq: 392.0, start: 2.68, dur: 0.95},
          ]
        : [
            {freq: 523.25, start: 0.0, dur: 0.38},
            {freq: 659.25, start: 0.34, dur: 0.42},
            {freq: 783.99, start: 0.72, dur: 0.75},
          ];

    const created: OscillatorNode[] = [];
    notes.forEach(({freq, start, dur}) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = kind === 'azan-chime' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + start);

      gain.gain.setValueAtTime(0.001, now + start);
      gain.gain.exponentialRampToValueAtTime(0.24, now + start + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + start + dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.05);
      created.push(osc);
    });
    activeOscillators = created;
    return true;
  } catch {
    return false;
  }
}

export async function playPrayerAlarmSound(soundType: AlarmSoundType): Promise<boolean> {
  stopPrayerAlarmSound();

  if (typeof navigator !== 'undefined' && navigator.vibrate) {
    navigator.vibrate([260, 120, 260, 120, 360]);
  }

  if (soundType === 'silent') return true;

  if (soundType.startsWith('custom:')) {
    const soundId = soundType.slice('custom:'.length);
    try {
      const blob = await getCustomAlarmAudioBlob(soundId);
      if (blob) {
        const url = URL.createObjectURL(blob);
        activeObjectUrl = url;
        const audio = new Audio(url);
        activeHtmlAudio = audio;
        audio.onended = () => {
          if (activeObjectUrl === url) {
            URL.revokeObjectURL(url);
            activeObjectUrl = null;
          }
          if (activeHtmlAudio === audio) {
            activeHtmlAudio = null;
          }
        };
        await audio.play();
        return true;
      }
    } catch {
      // Fallback to built-in chime if browser blocks playback or file missing
    }
    return playSynthChime('azan-chime');
  }

  return playSynthChime(soundType === 'gentle-bell' ? 'gentle-bell' : 'azan-chime');
}

export function showBrowserPrayerNotification(
  title: string,
  body: string,
  targetTab: 'prayers' | 'ramadan' = 'prayers'
): void {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  const navData = {targetTab};
  const showFallback = () => {
    try {
      const notif = new Notification(title, {
        body,
        icon: '/pwa-192x192.png',
        badge: '/pwa-notif-badge.png',
        tag: `noor-${targetTab}-alarm`,
      });
      notif.onclick = () => {
        try {
          window.focus();
          window.dispatchEvent(
            new CustomEvent('noor-web-notif-navigate', {detail: navData})
          );
          notif.close();
        } catch {
          // ignore
        }
      };
    } catch {
      // Ignore notification errors in restricted contexts
    }
  };

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker
      .getRegistration()
      .then((reg) => {
        if (reg?.showNotification) {
          return reg.showNotification(title, {
            body,
            icon: '/pwa-192x192.png',
            badge: '/pwa-notif-badge.png',
            tag: `noor-${targetTab}-alarm`,
            data: navData,
          });
        }
        showFallback();
        return undefined;
      })
      .catch(() => {
        showFallback();
      });
    return;
  }

  showFallback();
}
