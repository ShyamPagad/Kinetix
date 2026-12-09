import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const SESSION_INSTALLED_KEY = 'kinetix_session_installed';

function detectInstalledContext(): boolean {
  if (typeof window === 'undefined') return false;

  // Never hide APK download link when viewed inside the Studio preview iframe
  let isInIframe = false;
  try {
    isInIframe = window.self !== window.top;
  } catch {
    isInIframe = true;
  }
  if (isInIframe) {
    return false;
  }

  // 1. Explicit query flag passed by installed APK / PWA start_url (?installed=1 or ?source=apk)
  const params = new URLSearchParams(window.location.search);
  const queryInstalled =
    params.get('installed') === '1' ||
    params.get('installed') === 'true' ||
    params.get('source') === 'apk';

  if (queryInstalled) {
    try {
      sessionStorage.setItem(SESSION_INSTALLED_KEY, 'true');
    } catch {
      // ignore storage errors
    }
  }

  let sessionInstalled = false;
  try {
    sessionInstalled = sessionStorage.getItem(SESSION_INSTALLED_KEY) === 'true';
  } catch {
    sessionInstalled = false;
  }

  // 2. Installed PWA / WebAPK display-mode: standalone
  const isStandaloneMedia = window.matchMedia('(display-mode: standalone)').matches;

  // 3. iOS Safari Home Screen Web App
  const isIOSStandalone =
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;

  // 4. Dedicated Kinetix APK native bridge or Android WebView file:///android_asset launch
  const hasNativeBridge =
    typeof (window as unknown as { KinetixNativeApp?: unknown }).KinetixNativeApp !== 'undefined';
  const isNativeAssetOrigin = window.location.protocol === 'file:';

  return (
    queryInstalled ||
    sessionInstalled ||
    isStandaloneMedia ||
    isIOSStandalone ||
    hasNativeBridge ||
    isNativeAssetOrigin
  );
}

export function useAppInstallation() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalledOnDevice, setIsInstalledOnDevice] = useState<boolean>(() =>
    detectInstalledContext()
  );
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    setIsInstalledOnDevice(detectInstalledContext());

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const mediaQuery = window.matchMedia('(display-mode: standalone)');
    const handleMediaChange = () => {
      setIsInstalledOnDevice(detectInstalledContext());
    };

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      try {
        sessionStorage.setItem(SESSION_INSTALLED_KEY, 'true');
      } catch {
        // ignore
      }
      setIsInstalledOnDevice(true);
      setDeferredPrompt(null);
    };

    mediaQuery.addEventListener('change', handleMediaChange);
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      mediaQuery.removeEventListener('change', handleMediaChange);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const triggerPWAInstall = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      try {
        sessionStorage.setItem(SESSION_INSTALLED_KEY, 'true');
      } catch {
        // ignore
      }
      setIsInstalledOnDevice(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstalledOnDevice,
    canPromptPWAInstall: !!deferredPrompt,
    isIOS,
    triggerPWAInstall,
  };
}
