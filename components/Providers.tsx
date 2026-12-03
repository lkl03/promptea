"use client";

import { ThemeProvider } from "next-themes";
import { ACTIVE_THEME, THEMES } from "@/lib/themes";

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      // Both a class (for Tailwind's dark variant) and data-theme (for the
      // token blocks in app/styles/tokens.css and Glisse's portals, which copy
      // the nearest data-theme onto the layers they render in <body>).
      attribute={["class", "data-theme"]}
      themes={[...THEMES]}
      // v2.0.0: one theme. `forcedTheme` makes next-themes apply it whatever
      // is stored; app/[lang]/layout.tsx renders the same class/attribute on
      // <html> server-side, so first paint and hydration agree.
      // Traps (next-themes 0.4.6): no `value` map — a map without a
      // "pureglass" key makes the provider strip the class and attribute;
      // no system mapping (enableSystem off); `resolvedTheme`/`theme` still
      // report the STORED value under forcedTheme, so read `forcedTheme`.
      forcedTheme={ACTIVE_THEME}
      defaultTheme={ACTIVE_THEME}
      enableSystem={false}
      // color-scheme comes from CSS (`color-scheme: dark` in the token block);
      // next-themes would only set it for the names "light"/"dark" anyway.
      enableColorScheme={false}
      disableTransitionOnChange
    >
      {children}
    </ThemeProvider>
  );
}
