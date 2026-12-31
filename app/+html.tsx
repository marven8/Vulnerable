import { ScrollViewStyleReset } from "expo-router/html";
import type { PropsWithChildren } from "react";

// Custom web document: keep React Native's scroll containers, but size
// their outer shell to the actually visible browser viewport.
export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <ScrollViewStyleReset />
        <style>{`
          html, body { margin: 0; width: 100%; height: 100%; overflow: hidden; }
          body, #root {
            height: 100%;
            height: 100dvh;
            height: var(--vulnerable-viewport-height, 100dvh);
            min-height: 0;
            overflow: hidden;
          }
        `}</style>
      </head>
      <body>{children}</body>
    </html>
  );
}
