import React, { useEffect, useState } from 'react';
import { Download, PlusSquare, Share, Smartphone, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'teebox_install_banner_dismissed_v1';

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    Boolean(nav.standalone)
  );
}

function detectIos(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

export const InstallGuideModal: React.FC<{
  open: boolean;
  onClose: () => void;
  deferredPrompt?: BeforeInstallPromptEvent | null;
  onPromptUsed?: () => void;
}> = ({ open, onClose, deferredPrompt, onPromptUsed }) => {
  const isIos = detectIos();

  if (!open) return null;

  const handleNativeInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    onPromptUsed?.();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-[#E2E8E4] bg-white shadow-2xl">
        <div className="flex items-center justify-between bg-[#164234] px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <img
              src="/apple-touch-icon.png"
              alt="TeeBox Icon"
              className="h-9 w-9 rounded-xl ring-1 ring-[#D4A359]/50"
            />
            <div>
              <h3 className="text-sm font-extrabold">Add TeeBox to Home Screen</h3>
              <p className="text-[11px] text-[#F2D399]">Launches full-screen like a native app</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-white/80 hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {deferredPrompt ? (
            <div className="space-y-3 text-center">
              <p className="text-xs leading-relaxed text-[#5A6B6E]">
                Install <strong>TeeBox</strong> on your device for instant 1-tap access at the 18th
                green and practice tee.
              </p>
              <button
                type="button"
                onClick={handleNativeInstall}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#164234] py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#1F5947]"
              >
                <Download className="h-4 w-4 text-[#D4A359]" />
                Install TeeBox App
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs leading-relaxed text-[#5A6B6E]">
                {isIos
                  ? 'On iPhone / iPad (open in Safari), add TeeBox in 3 quick taps:'
                  : 'Add TeeBox to your phone’s Home Screen in 3 quick taps:'}
              </p>

              <ol className="space-y-2.5 text-xs text-[#1E292B]">
                <li className="flex items-start gap-2.5 rounded-xl bg-[#F7F8F6] p-3">
                  <span className="font-mono-num flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#164234] text-[11px] font-bold text-[#D4A359]">
                    1
                  </span>
                  <div className="flex-1">
                    Tap the{' '}
                    <span className="inline-flex items-center gap-1 rounded bg-white px-1.5 py-0.5 font-bold text-[#164234] ring-1 ring-[#E2E8E4]">
                      <Share className="h-3 w-3" />
                      Share
                    </span>{' '}
                    button at the bottom of Safari (or browser menu <strong>⋮</strong> on Android).
                  </div>
                </li>

                <li className="flex items-start gap-2.5 rounded-xl bg-[#F7F8F6] p-3">
                  <span className="font-mono-num flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#164234] text-[11px] font-bold text-[#D4A359]">
                    2
                  </span>
                  <div className="flex-1">
                    Scroll down and tap{' '}
                    <span className="inline-flex items-center gap-1 rounded bg-white px-1.5 py-0.5 font-bold text-[#164234] ring-1 ring-[#E2E8E4]">
                      <PlusSquare className="h-3 w-3" />
                      Add to Home Screen
                    </span>
                    .
                  </div>
                </li>

                <li className="flex items-start gap-2.5 rounded-xl bg-[#F7F8F6] p-3">
                  <span className="font-mono-num flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#164234] text-[11px] font-bold text-[#D4A359]">
                    3
                  </span>
                  <div className="flex-1">
                    Tap <strong>Add</strong> in the top-right corner — the{' '}
                    <strong>TeeBox</strong> icon now lives on your Home Screen!
                  </div>
                </li>
              </ol>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl border border-[#E2E8E4] bg-[#F7F8F6] py-2 text-xs font-bold text-[#164234] hover:bg-[#EDF4F1]"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
};

export const InstallAppBanner: React.FC = () => {
  const [standalone, setStandalone] = useState(detectStandalone);
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);

  useEffect(() => {
    setStandalone(detectStandalone());
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (standalone || dismissed) {
    return (
      <InstallGuideModal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        deferredPrompt={deferredPrompt}
        onPromptUsed={() => setDeferredPrompt(null)}
      />
    );
  }

  const handleDismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // ignore
    }
  };

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      handleDismiss();
    } else {
      setGuideOpen(true);
    }
  };

  return (
    <>
      <div className="mx-auto max-w-7xl px-3 pt-3 sm:px-6 lg:hidden">
        <div className="flex items-center justify-between gap-2.5 rounded-2xl border border-[#D4A359]/50 bg-[#FBF6EC] px-3.5 py-2.5 shadow-2xs">
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              src="/apple-touch-icon.png"
              alt="TeeBox"
              className="h-9 w-9 shrink-0 rounded-xl shadow-xs"
            />
            <div className="min-w-0">
              <div className="truncate text-xs font-extrabold text-[#164234]">
                Add TeeBox to Home Screen
              </div>
              <p className="truncate text-[11px] text-[#7A5622]">
                1-tap clubhouse access — no App Store needed
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={handleInstallClick}
              className="inline-flex items-center gap-1 rounded-xl bg-[#164234] px-3 py-1.5 text-[11px] font-bold text-white shadow-xs hover:bg-[#1F5947]"
            >
              <Smartphone className="h-3.5 w-3.5 text-[#D4A359]" />
              {deferredPrompt ? 'Install' : 'How to Add'}
            </button>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss install banner"
              className="rounded-lg p-1 text-[#7A5622] hover:bg-white/60"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      <InstallGuideModal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        deferredPrompt={deferredPrompt}
        onPromptUsed={() => setDeferredPrompt(null)}
      />
    </>
  );
};
