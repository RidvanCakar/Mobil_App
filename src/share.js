// Sonuç paylaşma: telefonda sistemin paylaşım penceresi, yoksa panoya kopyalama
import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';
import { toast } from './ui/toast.js';
import { T } from './i18n.js';

export async function shareText(text) {
  try {
    if (Capacitor.isNativePlatform()) return void (await Share.share({ text }));
    if (navigator.share) return void (await navigator.share({ text }));
  } catch {
    return; // oyuncu pencereyi kapattı
  }
  try {
    await navigator.clipboard.writeText(text);
    toast(T('Kopyalandı, istediğin yere yapıştır'));
  } catch {
    toast(T('Paylaşım bu cihazda desteklenmiyor'));
  }
}
