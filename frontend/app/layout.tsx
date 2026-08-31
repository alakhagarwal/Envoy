import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import MobileBottomNav from "@/components/MobileBottomNav";
import Toast from "@/components/Toast";
import { ToastProvider } from "@/lib/toast";

export const metadata: Metadata = {
  title: "Envoy — Premier Event Management",
  description: "Discover, register, and manage extraordinary events with Envoy.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,600;0,700;1,700&family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <script src="https://checkout.razorpay.com/v1/checkout.js" async />
      </head>
      <body className="min-h-screen flex flex-col">
        <ToastProvider>
          <Navbar />
          <main className="flex-1 min-w-0 mobile-safe-bottom">{children}</main>
          <footer className="border-t border-navy/10 bg-white/60 hidden md:block">
            <div className="mx-auto max-w-7xl px-6 py-8 flex flex-col md:flex-row justify-between gap-4 text-sm text-navy/60">
              <div className="font-display text-navy text-lg">Envoy</div>
              <div>© {new Date().getFullYear()} Envoy. All rights reserved.</div>
            </div>
          </footer>
          <MobileBottomNav />
          <Toast />
        </ToastProvider>
      </body>
    </html>
  );
}
