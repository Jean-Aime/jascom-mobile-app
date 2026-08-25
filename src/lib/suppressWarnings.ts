/**
 * Suppress React Native Web deprecation warnings that originate from
 * NativeWind v4's CSS compiler on web.
 *
 * NativeWind compiles Tailwind shadow-* utilities into inline styles using
 * shadowColor / shadowOpacity / shadowRadius / shadowOffset. React Native Web
 * 0.20+ warns these are deprecated in favour of CSS `boxShadow`.
 *
 * The shadows still render correctly — RNW applies a CSS fallback internally.
 * We only silence the noisy console.warn in development.
 *
 * Import this module as early as possible (e.g. in the root _layout).
 */

let _patched = false;

export function patchShadowWarnings(): void {
  if (_patched) return;
  _patched = true;

  if (typeof console === 'undefined') return;

  const originalWarn = console.warn.bind(console);

  console.warn = (...args: unknown[]) => {
    const msg = typeof args[0] === 'string' ? args[0] : '';

    // Match the exact RNW deprecation:
    //   "shadow*" style props are deprecated. Use "boxShadow".
    if (
      (msg.includes('shadow') && msg.includes('deprecated')) ||
      msg.includes('boxShadow') ||
      msg.includes('"shadowColor"') ||
      msg.includes('"shadowOffset"') ||
      msg.includes('"shadowOpacity"') ||
      msg.includes('"shadowRadius"')
    ) {
      return; // swallow
    }
    originalWarn(...args);
  };
}

// Also run immediately on import so the very first module evaluation is covered.
patchShadowWarnings();
