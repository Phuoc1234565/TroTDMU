import type { Metadata } from "next";
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
import "./globals.css";
import { Footer, Header } from "@/components/shell";
import { CompareProvider } from "@/features/compare/compare-context";
import { CompareTray } from "@/features/compare/compare-ui";

export const metadata: Metadata = {
  title: {
    default: "TrọTDMU · Tìm phòng trọ quanh trường",
    template: "%s · TrọTDMU",
  },
  description: "Sổ tay tìm trọ dành cho sinh viên TDMU.",
  robots: { index: false, follow: false },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi">
      <body>
        <CompareProvider>
          <a href="#main" className="skip">
            Đến nội dung chính
          </a>
          <Header />
          <main id="main">{children}</main>
          <Footer />
          <CompareTray />
        </CompareProvider>
      </body>
    </html>
  );
}
