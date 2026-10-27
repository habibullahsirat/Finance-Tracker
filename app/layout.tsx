import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "FinTrack — A clearer way to money",
    template: "%s | FinTrack",
  },
  description:
    "A thoughtful workspace for understanding your spending, planning your budget, and making room for what matters.",
  applicationName: "FinTrack",
  openGraph: {
    title: "FinTrack — A clearer way to money",
    description:
      "A thoughtful workspace for understanding your spending and planning what matters next.",
    siteName: "FinTrack",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased" data-scroll-behavior="smooth">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
