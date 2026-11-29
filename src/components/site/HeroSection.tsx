import type { MouseEvent } from "react";
import { Link } from "@tanstack/react-router";
import { useEditorial } from "@/lib/editorial";
import { Button } from "@/components/ui/button";
import { ConsultationForm } from "./ConsultationForm";

// Izzy asked (2026-11-29) to hide the consultation form at the top of the homepage, so visitors
// see the studio before being asked for details. The same form stays in the consultation
// section at the bottom of every page. Set to true to bring the hero form back.
const SHOW_HERO_FORM = false;

// Lazy images and the reviews widget grow while the page scrolls down to the form, so a plain
// #consultation jump stops short. Scroll, then re-aim until the form stays put.
function goToConsultation(event: MouseEvent<HTMLAnchorElement>) {
  const form = document.getElementById("consultation");
  if (!form) return;
  event.preventDefault();
  history.replaceState(null, "", "#consultation");
  const aim = () => form.scrollIntoView({ behavior: "smooth", block: "start" });
  aim();
  let tries = 0;
  const check = window.setInterval(() => {
    const off = Math.abs(form.getBoundingClientRect().top - 96);
    if (off > 40) aim();
    if (++tries >= 8 || off <= 40) {
      window.clearInterval(check);
      form.querySelector<HTMLInputElement>("input:not([type=hidden])")?.focus({ preventScroll: true });
    }
  }, 450);
}

export function HeroSection() {
  const editorial = useEditorial();
  return <section id="hero" className="site-hero px-5 py-10 md:px-6 md:py-14">
    <div className={`mx-auto grid max-w-7xl items-center gap-8 md:gap-12 ${SHOW_HERO_FORM ? "md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]" : ""}`}>
      <div>
        <p className="text-sm text-primary">{editorial.hero.eyebrow}</p>
        <h1 className="mt-5 max-w-2xl">{editorial.hero.headline}</h1>
        <p className="mt-5 max-w-xl text-lg text-muted-foreground">{editorial.hero.subheadline}</p>
        {!SHOW_HERO_FORM && (
          <div className="mt-7 flex flex-wrap gap-3">
            <Button asChild size="lg" className="rounded-lg"><Link to="/book-a-session">Book a Session</Link></Button>
            <Button asChild size="lg" variant="outline" className="rounded-lg"><a href="#consultation" onClick={goToConsultation}>Request a free consultation</a></Button>
          </div>
        )}
        <a href="#reviews" className="mt-6 inline-block text-sm text-muted-foreground">{editorial.hero.reviews}</a>
      </div>
      {SHOW_HERO_FORM && (
        <div id="hero-consultation" className="consultation-panel card-surface scroll-mt-24 p-5 md:p-6">
          <h2 className="mb-2">{editorial.consultation.panelTitle}</h2>
          <p className="mb-5 text-muted-foreground">{editorial.consultation.panelSubtitle}</p>
          <ConsultationForm />
          <Link to="/book-a-session" className="mt-5 inline-block text-sm font-semibold text-primary underline-offset-4 hover:underline">Or book a session directly →</Link>
        </div>
      )}
    </div>
  </section>;
}
