import { useWindowsRelease } from "./hooks/useWindowsRelease";
import { Nav } from "./components/Nav";
import { Hero } from "./sections/Hero";
import { Showcase } from "./sections/Showcase";
import { Features } from "./sections/Features";
import { HowItWorks } from "./sections/HowItWorks";
import { Privacy } from "./sections/Privacy";
import { DownloadSection } from "./sections/DownloadSection";
import { Footer } from "./sections/Footer";

export default function App() {
  const { state } = useWindowsRelease();

  return (
    <div className="min-h-screen bg-app">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2 focus:text-sm"
      >
        Skip to content
      </a>
      <Nav release={state} />
      <main id="main">
        <Hero release={state} />
        <Showcase />
        <Features />
        <HowItWorks />
        <Privacy />
        <DownloadSection release={state} />
      </main>
      <Footer />
    </div>
  );
}
