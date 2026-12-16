import { Suspense } from "react";
import { Toaster } from "react-hot-toast";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import "./globals.css";

export const metadata = {
  title: { default: "GearShed", template: "%s | GearShed" },
  description: "Rent equipment or list your own on GearShed.",
};

const themeInit = `try {
  if (localStorage.getItem('gearshed-theme') === 'gearsheddark') {
    document.documentElement.dataset.theme = 'gearsheddark';
  }
} catch {}`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="gearshed" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body className="flex min-h-dvh flex-col bg-base-200 text-base-content antialiased">
        <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:m-2 focus:rounded-field focus:bg-base-100 focus:p-3">
          Skip to content
        </a>
        <Suspense fallback={<div className="h-16 border-b border-base-300 bg-base-100" aria-hidden="true" />}>
          <Navbar />
        </Suspense>
        <main id="main-content" tabIndex={-1} className="flex-1">
          {children}
        </main>
        <Footer />
        <Toaster
          position="top-center"
          toastOptions={{
            style: {
              background: "var(--color-base-100)",
              color: "var(--color-base-content)",
              border: "1px solid var(--color-base-300)",
            },
          }}
        />
      </body>
    </html>
  );
}
