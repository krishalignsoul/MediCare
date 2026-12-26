import Footer from "@/app/LandingPanel/layout/Footer";
import Header from "@/app/LandingPanel/layout/Header";
import { headerContent } from "@/content/LandingPanel";

export default function LandingLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div id="top" className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="fixed left-4 top-3 z-50 -translate-y-20 rounded-full bg-foreground px-5 py-3 font-semibold text-white focus:translate-y-0"
      >
        {headerContent.skip}
      </a>
      <Header />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer />
    </div>
  );
}
