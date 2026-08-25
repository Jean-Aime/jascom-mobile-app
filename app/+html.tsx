import { type ReactNode } from 'react';

// This file provides the HTML shell for the Expo Router web app.
// It injects an inline script before any JS bundle runs to suppress
// React Native Web shadow deprecation warnings that fire during
// NativeWind module initialization (before React mounts).

export default function Root({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#2563EB" />

        {/* Suppress RNW shadow deprecation warnings before any bundle JS runs */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
(function(){
  var _ow = console.warn.bind(console);
  console.warn = function() {
    var m = typeof arguments[0] === 'string' ? arguments[0] : '';
    if (
      (m.indexOf('shadow') !== -1 && m.indexOf('deprecated') !== -1) ||
      m.indexOf('boxShadow') !== -1 ||
      m.indexOf('"shadowColor"') !== -1 ||
      m.indexOf('"shadowOffset"') !== -1 ||
      m.indexOf('"shadowOpacity"') !== -1 ||
      m.indexOf('"shadowRadius"') !== -1
    ) { return; }
    return _ow.apply(console, arguments);
  };
})();
`,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
