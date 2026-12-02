import React, {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useRef,
} from 'react';

interface MobileChromeContextValue {
  /** Increment/decrement open overlay count. Prefer useReportOverlayOpen. */
  reportOverlay: (open: boolean) => void;
}

const MobileChromeContext = createContext<MobileChromeContextValue | null>(null);

export const MobileChromeProvider = MobileChromeContext.Provider;

export function useMobileChrome() {
  return useContext(MobileChromeContext);
}

/**
 * Hide the floating bottom navbar while any sheet/modal/overlay is open.
 * Uses layout effect so the dock hides before paint.
 */
export function useReportOverlayOpen(open: boolean) {
  const ctx = useContext(MobileChromeContext);
  const wasOpenRef = useRef(false);

  const reportOverlay = ctx?.reportOverlay;

  useLayoutEffect(() => {
    if (!reportOverlay) return;

    if (open && !wasOpenRef.current) {
      reportOverlay(true);
      wasOpenRef.current = true;
    } else if (!open && wasOpenRef.current) {
      reportOverlay(false);
      wasOpenRef.current = false;
    }

    return () => {
      if (wasOpenRef.current) {
        reportOverlay(false);
        wasOpenRef.current = false;
      }
    };
  }, [open, reportOverlay]);
}

/** Build the chrome API used by MobileShell. */
export function useOverlayChromeController(setOverlayOpen: (open: boolean) => void) {
  const countRef = useRef(0);

  const reportOverlay = useCallback(
    (open: boolean) => {
      if (open) {
        countRef.current += 1;
      } else {
        countRef.current = Math.max(0, countRef.current - 1);
      }
      setOverlayOpen(countRef.current > 0);
    },
    [setOverlayOpen]
  );

  const resetOverlays = useCallback(() => {
    countRef.current = 0;
    setOverlayOpen(false);
  }, [setOverlayOpen]);

  return { reportOverlay, resetOverlays };
}
