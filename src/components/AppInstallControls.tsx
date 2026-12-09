import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileArchive,
  FileText,
  Image as ImageIcon,
  Loader2,
  Package,
  Share,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { useAppInstallation } from '../hooks/useAppInstallation';

export const APK_DOWNLOAD_PATH = '/Kinetix-Calisthenics.apk';
export const APK_FILENAME = 'Kinetix-Calisthenics.apk';
export const AAB_DOWNLOAD_PATH = '/Kinetix-Calisthenics-release.aab';
export const AAB_FILENAME = 'Kinetix-Calisthenics-release.aab';
export const PLAY_KIT_DOWNLOAD_PATH = '/Kinetix-Play-Store-Submission-Kit.zip';
export const PLAY_KIT_FILENAME = 'Kinetix-Play-Store-Submission-Kit.zip';
export const PLAY_ICON_PATH = '/downloads/play-store/kinetix-play-icon-512x512.png';
export const FEATURE_GRAPHIC_PATH = '/downloads/play-store/kinetix-feature-graphic-1024x500.png';
export const PLAY_METADATA_PATH = '/downloads/play-store/play-console-metadata.txt';
export const PRIVACY_POLICY_PATH = '/privacy-policy';

type BinaryKind = 'zip' | 'png' | 'text';

/**
 * Fetches a release asset inside the authenticated browser context, verifies its binary
 * magic bytes (preventing HTML fallback pages from saving as corrupted .apk/.aab/.zip/.png),
 * and triggers a Blob download.
 */
export async function downloadReleaseAsset(
  path: string,
  filename: string,
  mimeType: string,
  kind: BinaryKind = 'zip',
): Promise<{ ok: boolean; error?: string }> {
  try {
    const response = await fetch(path, {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
    });

    if (!response.ok) {
      return { ok: false, error: `Download failed (${response.status}).` };
    }

    const buffer = await response.arrayBuffer();
    const bytes = new Uint8Array(buffer);

    if (kind === 'zip') {
      const isZip =
        bytes.length > 512 &&
        bytes[0] === 0x50 &&
        bytes[1] === 0x4b &&
        bytes[2] === 0x03 &&
        bytes[3] === 0x04;
      if (!isZip) {
        return {
          ok: false,
          error: `Server returned invalid package data for ${filename}. Open this app directly in your browser and try again.`,
        };
      }
    } else if (kind === 'png') {
      const isPng =
        bytes.length > 64 &&
        bytes[0] === 0x89 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x4e &&
        bytes[3] === 0x47;
      if (!isPng) {
        return { ok: false, error: `Server returned invalid PNG data for ${filename}.` };
      }
    }

    const blob = new Blob([buffer], { type: mimeType });
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 30000);
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: `Unable to download ${filename} right now. Check your connection and try again.`,
    };
  }
}

export async function downloadSignedApk(): Promise<{ ok: boolean; error?: string }> {
  return downloadReleaseAsset(
    APK_DOWNLOAD_PATH,
    APK_FILENAME,
    'application/vnd.android.package-archive',
    'zip',
  );
}

interface AppInstallBannerProps {
  variant?: 'card' | 'compact' | 'mobile-pill' | 'banner';
}

/**
 * Displays Android APK / Google Play Console App Bundle (.aab) download links and native
 * PWA install controls ONLY when running in the web studio / browser before device installation.
 * Completely hidden (returns null) once installed on the mobile device.
 */
export const AppInstallControls: React.FC<AppInstallBannerProps> = ({ variant = 'card' }) => {
  const { isInstalledOnDevice, canPromptPWAInstall, isIOS, triggerPWAInstall } =
    useAppInstallation();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  // CRITICAL: Never show download/submission links once installed on the mobile device
  if (isInstalledOnDevice) {
    return null;
  }

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const directApkUrl = `${origin}${APK_DOWNLOAD_PATH}`;
  const directAabUrl = `${origin}${AAB_DOWNLOAD_PATH}`;

  const handleCopyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const makeAssetClickHandler =
    (key: string, path: string, filename: string, mimeType: string, kind: BinaryKind = 'zip') =>
    async (e: React.MouseEvent<HTMLAnchorElement>) => {
      let inIframe = false;
      try {
        inIframe = window.self !== window.top;
      } catch {
        inIframe = true;
      }
      if (!inIframe) {
        return;
      }
      e.preventDefault();
      if (downloadingKey) return;
      setDownloadError(null);
      setDownloadingKey(key);
      const result = await downloadReleaseAsset(path, filename, mimeType, kind);
      setDownloadingKey(null);
      if (!result.ok && result.error) {
        setDownloadError(result.error);
      }
    };

  const handleApkDownloadClick = makeAssetClickHandler(
    'apk',
    APK_DOWNLOAD_PATH,
    APK_FILENAME,
    'application/vnd.android.package-archive',
    'zip',
  );
  const handleAabDownloadClick = makeAssetClickHandler(
    'aab',
    AAB_DOWNLOAD_PATH,
    AAB_FILENAME,
    'application/octet-stream',
    'zip',
  );
  const handlePlayKitDownloadClick = makeAssetClickHandler(
    'kit',
    PLAY_KIT_DOWNLOAD_PATH,
    PLAY_KIT_FILENAME,
    'application/zip',
    'zip',
  );
  const handleIconDownloadClick = makeAssetClickHandler(
    'icon',
    PLAY_ICON_PATH,
    'kinetix-play-icon-512x512.png',
    'image/png',
    'png',
  );
  const handleFeatureGraphicClick = makeAssetClickHandler(
    'feature',
    FEATURE_GRAPHIC_PATH,
    'kinetix-feature-graphic-1024x500.png',
    'image/png',
    'png',
  );
  const handleMetadataClick = makeAssetClickHandler(
    'metadata',
    PLAY_METADATA_PATH,
    'play-console-metadata.txt',
    'text/plain; charset=utf-8',
    'text',
  );

  if (variant === 'mobile-pill') {
    return (
      <a
        href={APK_DOWNLOAD_PATH}
        download={APK_FILENAME}
        onClick={handleApkDownloadClick}
        className="inline-flex items-center gap-1 rounded-lg border border-stone-300 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-800 px-2.5 py-1.5 text-xs font-semibold text-stone-800 dark:text-zinc-100 hover:bg-stone-100 dark:hover:bg-zinc-700 transition-colors whitespace-nowrap shrink-0 min-h-[36px]"
      >
        {downloadingKey === 'apk' ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin text-orange-600 dark:text-orange-400" />
        ) : (
          <Download className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
        )}
        <span>{downloadingKey === 'apk' ? 'Saving...' : 'APK'}</span>
      </a>
    );
  }

  if (variant === 'banner') {
    return (
      <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 py-3.5 space-y-2.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-stone-900 dark:text-zinc-100">
              Android Release Packages Ready — API 36 (v1.0.3 · Build 4)
            </div>
            <p className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">
              Upload the signed <span className="font-mono-tabular">.aab</span> to Google Play Console or install the <span className="font-mono-tabular">.apk</span> directly on Android.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href={AAB_DOWNLOAD_PATH}
              download={AAB_FILENAME}
              onClick={handleAabDownloadClick}
              className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 text-white px-3.5 py-2 text-xs font-semibold hover:bg-orange-700 min-h-[40px] whitespace-nowrap"
            >
              {downloadingKey === 'aab' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Package className="w-3.5 h-3.5" />
              )}
              <span>{downloadingKey === 'aab' ? 'Preparing .aab...' : 'Play Console .aab'}</span>
            </a>
            <a
              href={PLAY_KIT_DOWNLOAD_PATH}
              download={PLAY_KIT_FILENAME}
              onClick={handlePlayKitDownloadClick}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 dark:border-zinc-700 px-3 py-2 text-xs font-semibold text-stone-700 dark:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-800 min-h-[40px] whitespace-nowrap"
            >
              {downloadingKey === 'kit' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-orange-600" />
              ) : (
                <FileArchive className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
              )}
              <span>{downloadingKey === 'kit' ? 'Zipping...' : 'Full Play Kit (.zip)'}</span>
            </a>
            <a
              href={APK_DOWNLOAD_PATH}
              download={APK_FILENAME}
              onClick={handleApkDownloadClick}
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 dark:bg-zinc-100 text-white dark:text-zinc-900 px-3.5 py-2 text-xs font-semibold hover:bg-stone-800 dark:hover:bg-zinc-200 min-h-[40px] whitespace-nowrap"
            >
              {downloadingKey === 'apk' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-orange-400 dark:text-orange-600" />
              ) : (
                <Download className="w-3.5 h-3.5 text-orange-400 dark:text-orange-600" />
              )}
              <span>{downloadingKey === 'apk' ? 'Preparing .apk...' : 'Direct .apk'}</span>
            </a>
          </div>
        </div>
        {downloadError && (
          <p className="text-xs text-red-600 dark:text-red-400">{downloadError}</p>
        )}
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <div className="flex items-center gap-2">
        <a
          href={AAB_DOWNLOAD_PATH}
          download={AAB_FILENAME}
          onClick={handleAabDownloadClick}
          className="inline-flex items-center gap-1.5 rounded-lg border border-orange-300 dark:border-orange-700/60 bg-orange-50 dark:bg-orange-950/40 px-3 py-2 text-xs font-semibold text-orange-800 dark:text-orange-300 hover:bg-orange-100 dark:hover:bg-orange-950/70 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
        >
          {downloadingKey === 'aab' ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Package className="w-3.5 h-3.5" />
          )}
          <span>{downloadingKey === 'aab' ? 'Saving...' : 'Play .aab'}</span>
        </a>
        <a
          href={APK_DOWNLOAD_PATH}
          download={APK_FILENAME}
          onClick={handleApkDownloadClick}
          className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-xs font-semibold text-stone-800 dark:text-zinc-100 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
        >
          {downloadingKey === 'apk' ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-orange-600 dark:text-orange-400" />
          ) : (
            <Download className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
          )}
          <span>{downloadingKey === 'apk' ? 'Saving...' : 'APK'}</span>
        </a>
        {canPromptPWAInstall && (
          <button
            type="button"
            onClick={triggerPWAInstall}
            className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-3 py-2 text-xs font-semibold text-white hover:bg-orange-700 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Install App</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <>
      <section className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6 space-y-6">
        {/* Google Play Console Submission Bundles */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2 text-xs font-medium text-orange-600 dark:text-orange-400">
                <span>Google Play Console Release</span>
                <span aria-hidden="true">·</span>
                <span>API 36 · v1.0.3 (Build 4)</span>
              </div>
              <h3 className="text-base font-semibold text-stone-900 dark:text-zinc-50">
                Play Store App Bundle (.aab) &amp; Submission Kit
              </h3>
              <p className="text-sm text-stone-600 dark:text-zinc-400 max-w-xl">
                Signed with your persistent upload key for Google Play Console. Includes the API 36 Android App Bundle (with embedded ProGuard mapping), 512×512 app icon, 1024×500 feature graphic, store listing copy, privacy policy, and upload keystore.
              </p>
              <div className="pt-1 flex items-center gap-2">
                <a
                  href={AAB_DOWNLOAD_PATH}
                  download={AAB_FILENAME}
                  onClick={handleAabDownloadClick}
                  className="text-xs font-mono-tabular text-orange-600 hover:underline truncate"
                >
                  {directAabUrl}
                </a>
                <button
                  type="button"
                  onClick={() => handleCopyText('aab', directAabUrl)}
                  aria-label="Copy AAB download link"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-stone-600 dark:text-zinc-300 hover:text-stone-900 shrink-0 px-2 py-1 rounded-md bg-stone-100 dark:bg-zinc-800"
                >
                  {copiedKey === 'aab' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedKey === 'aab' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <a
                href={AAB_DOWNLOAD_PATH}
                download={AAB_FILENAME}
                onClick={handleAabDownloadClick}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 text-white px-4 py-2.5 text-sm font-semibold hover:bg-orange-700 transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
              >
                {downloadingKey === 'aab' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Package className="w-4 h-4" />
                )}
                <span>{downloadingKey === 'aab' ? 'Preparing .aab...' : 'Download .aab'}</span>
              </a>
              <a
                href={PLAY_KIT_DOWNLOAD_PATH}
                download={PLAY_KIT_FILENAME}
                onClick={handlePlayKitDownloadClick}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-stone-300 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-800 text-stone-900 dark:text-zinc-100 px-4 py-2.5 text-sm font-semibold hover:bg-stone-100 dark:hover:bg-zinc-700 transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
              >
                {downloadingKey === 'kit' ? (
                  <Loader2 className="w-4 h-4 animate-spin text-orange-600" />
                ) : (
                  <FileArchive className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                )}
                <span>{downloadingKey === 'kit' ? 'Preparing Kit...' : 'All Files (.zip)'}</span>
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <a
              href={PLAY_ICON_PATH}
              download="kinetix-play-icon-512x512.png"
              onClick={handleIconDownloadClick}
              className="flex items-center gap-2.5 rounded-xl border border-stone-200 dark:border-zinc-800 px-3 py-2.5 text-xs font-semibold text-stone-700 dark:text-zinc-200 hover:bg-stone-50 dark:hover:bg-zinc-800/70 transition-colors"
            >
              <ImageIcon className="w-4 h-4 text-orange-600 dark:text-orange-400 shrink-0" />
              <span className="truncate">App Icon (512×512)</span>
            </a>
            <a
              href={FEATURE_GRAPHIC_PATH}
              download="kinetix-feature-graphic-1024x500.png"
              onClick={handleFeatureGraphicClick}
              className="flex items-center gap-2.5 rounded-xl border border-stone-200 dark:border-zinc-800 px-3 py-2.5 text-xs font-semibold text-stone-700 dark:text-zinc-200 hover:bg-stone-50 dark:hover:bg-zinc-800/70 transition-colors"
            >
              <ImageIcon className="w-4 h-4 text-orange-600 dark:text-orange-400 shrink-0" />
              <span className="truncate">Feature Graphic (1024×500)</span>
            </a>
            <a
              href={PLAY_METADATA_PATH}
              download="play-console-metadata.txt"
              onClick={handleMetadataClick}
              className="flex items-center gap-2.5 rounded-xl border border-stone-200 dark:border-zinc-800 px-3 py-2.5 text-xs font-semibold text-stone-700 dark:text-zinc-200 hover:bg-stone-50 dark:hover:bg-zinc-800/70 transition-colors"
            >
              <FileText className="w-4 h-4 text-orange-600 dark:text-orange-400 shrink-0" />
              <span className="truncate">Store Listing Copy (.txt)</span>
            </a>
            <a
              href={PRIVACY_POLICY_PATH}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2.5 rounded-xl border border-stone-200 dark:border-zinc-800 px-3 py-2.5 text-xs font-semibold text-stone-700 dark:text-zinc-200 hover:bg-stone-50 dark:hover:bg-zinc-800/70 transition-colors"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="truncate">Privacy Policy Page</span>
            </a>
          </div>
        </div>

        {/* Direct Android APK Installer */}
        <div className="pt-5 border-t border-stone-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2 text-xs font-medium text-stone-500 dark:text-zinc-400">
              <span>Direct Device Install</span>
              <span aria-hidden="true">·</span>
              <span>Signed .apk Installer</span>
            </div>
            <h4 className="text-sm font-semibold text-stone-900 dark:text-zinc-50">
              Install Kinetix directly on your Android phone
            </h4>
            <div className="flex items-center gap-2">
              <a
                href={APK_DOWNLOAD_PATH}
                download={APK_FILENAME}
                onClick={handleApkDownloadClick}
                className="text-xs font-mono-tabular text-orange-600 hover:underline truncate"
              >
                {directApkUrl}
              </a>
              <button
                type="button"
                onClick={() => handleCopyText('apk', directApkUrl)}
                aria-label="Copy direct APK download link"
                className="inline-flex items-center gap-1 text-xs font-semibold text-stone-600 dark:text-zinc-300 hover:text-stone-900 shrink-0 px-2 py-1 rounded-md bg-stone-100 dark:bg-zinc-800"
              >
                {copiedKey === 'apk' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                <span>{copiedKey === 'apk' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            {downloadError && (
              <p className="text-xs text-red-600 dark:text-red-400 pt-1">{downloadError}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              href={APK_DOWNLOAD_PATH}
              download={APK_FILENAME}
              onClick={handleApkDownloadClick}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-stone-900 dark:bg-zinc-100 text-white dark:text-zinc-900 px-4 py-2.5 text-sm font-semibold hover:bg-stone-800 dark:hover:bg-zinc-200 transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
            >
              {downloadingKey === 'apk' ? (
                <Loader2 className="w-4 h-4 animate-spin text-orange-400 dark:text-orange-600" />
              ) : (
                <Download className="w-4 h-4 text-orange-400 dark:text-orange-600" />
              )}
              <span>{downloadingKey === 'apk' ? 'Preparing .apk...' : 'Download .apk'}</span>
            </a>

            {canPromptPWAInstall && (
              <button
                type="button"
                onClick={triggerPWAInstall}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-stone-300 dark:border-zinc-700 px-4 py-2.5 text-sm font-semibold text-stone-800 dark:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
              >
                <Smartphone className="w-4 h-4" />
                <span>Install Web App</span>
              </button>
            )}

            {!canPromptPWAInstall && isIOS && (
              <button
                type="button"
                onClick={() => setShowIOSGuide(true)}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-stone-300 dark:border-zinc-700 px-4 py-2.5 text-sm font-semibold text-stone-800 dark:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
              >
                <Share className="w-4 h-4" />
                <span>Add on iOS</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-stone-900 dark:text-zinc-50">
                Install on iPhone or iPad
              </h3>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Close instructions"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100 dark:hover:bg-zinc-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <ol className="mt-3 space-y-2 text-sm text-stone-600 dark:text-zinc-300 list-decimal list-inside">
              <li>Tap the <strong>Share</strong> icon in Safari’s toolbar.</li>
              <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
              <li>Launch Kinetix from your home screen for full-screen mode.</li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 w-full rounded-xl bg-stone-900 dark:bg-zinc-100 text-white dark:text-zinc-900 py-2.5 text-sm font-semibold min-h-[44px]"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
