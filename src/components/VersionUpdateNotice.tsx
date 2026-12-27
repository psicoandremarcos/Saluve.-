import { useEffect, useState } from 'react';

interface VersionResponse {
  version?: string;
  buildId?: string;
}

export function VersionUpdateNotice() {
  const [availableBuild, setAvailableBuild] = useState<string | null>(null);
  const [dismissedBuild, setDismissedBuild] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    const checkVersion = async () => {
      try {
        const response = await fetch('/version.json', { cache: 'no-store' });
        if (!response.ok) return;
        const remote = await response.json() as VersionResponse;
        if (!live || typeof remote.buildId !== 'string') return;
        setAvailableBuild(
          remote.buildId !== __SALUVE_BUILD_ID__ && remote.buildId !== dismissedBuild
            ? remote.buildId
            : null,
        );
      } catch {
        // The update hint is optional and must not affect the current session.
      }
    };

    void checkVersion();
    const interval = window.setInterval(() => void checkVersion(), 60_000);
    document.addEventListener('visibilitychange', checkVersion);
    return () => {
      live = false;
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', checkVersion);
    };
  }, [dismissedBuild]);

  if (!availableBuild) return null;

  return <aside
    role="status"
    aria-live="polite"
    className="fixed bottom-4 right-4 z-[100] flex max-w-sm items-center gap-3 rounded-2xl border border-[#B8DCD6] bg-white/95 p-3 text-sm text-[#123F46] shadow-xl backdrop-blur"
  >
    <span className="flex-1 font-semibold">Nova versão disponível</span>
    <button
      type="button"
      onClick={() => window.location.reload()}
      className="min-h-10 rounded-xl bg-[#155B52] px-3 text-xs font-bold text-white"
    >
      Atualizar
    </button>
    <button
      type="button"
      aria-label="Dispensar aviso de atualização"
      onClick={() => {
        setDismissedBuild(availableBuild);
        setAvailableBuild(null);
      }}
      className="min-h-10 min-w-10 rounded-xl border border-[#C6D5D2] text-lg"
    >
      ×
    </button>
    <span className="sr-only">A atualização só será aplicada se você escolher atualizar.</span>
  </aside>;
}
