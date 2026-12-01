import { Navbar } from "@/components/navbar";
import { Hero } from "@/components/sections/hero";
import { Showcase } from "@/components/sections/showcase";
import { Features } from "@/components/sections/features";
import { Shortcuts } from "@/components/sections/shortcuts";
import { Installation } from "@/components/sections/installation";
import { CtaBanner } from "@/components/sections/cta-banner";
import { Footer } from "@/components/footer";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main>
        <Hero />
        <Showcase />
        <Features />
        <Shortcuts />
        <Installation />
        <CtaBanner />
      </main>
      <Footer />
    </div>
  );
}
