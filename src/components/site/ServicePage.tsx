import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEditorial } from "@/lib/editorial";
import { getLiveContent, useLiveContent } from "@/lib/live-content";
import { SITE_ORIGIN, breadcrumbSchema, faqSchema, jsonLd, pageHead } from "@/lib/site-seo";
import { servicePage, type ServiceBlock, type ServicePageKey } from "@/data/servicePages";
import { MAPS_URL } from "./brand";
import { FaqSection } from "./FaqSection";
import { goToConsultation } from "./HeroSection";

/** Route head for a service page: title, description, canonical, plus Service and FAQ schema. */
export function serviceHead(key: ServicePageKey) {
  const page = servicePage(key, getLiveContent().site);
  return {
    ...pageHead(page.path, page.title, page.description),
    scripts: [
      jsonLd({
        "@context": "https://schema.org",
        "@type": "Service",
        name: page.h1,
        serviceType: page.serviceType,
        description: page.description,
        url: `${SITE_ORIGIN}${page.path}`,
        image: `${SITE_ORIGIN}${page.image.src}`,
        provider: { "@id": `${SITE_ORIGIN}/#gym` },
        areaServed: { "@type": "Place", name: "Brooklyn, NY" },
      }),
      jsonLd(faqSchema(page.faqs)),
      jsonLd(breadcrumbSchema([{ name: page.h1, path: page.path }])),
    ],
  };
}

function Block({ block }: { block: ServiceBlock }) {
  return (
    <section className="border-t border-border px-6 py-16">
      <div className="mx-auto grid max-w-7xl gap-6 md:grid-cols-12 md:gap-10">
        <h2 className="service-h2 md:col-span-4">{block.heading}</h2>
        <div className="min-w-0 space-y-6 md:col-span-8">
          {block.paragraphs?.map((text) => <p key={text} className="max-w-2xl text-lg text-muted-foreground">{text}</p>)}
          {block.list && (
            <ul className="max-w-2xl space-y-3">
              {block.list.map((item) => (
                <li key={item} className="flex gap-3"><Check aria-hidden className="mt-1 h-4 w-4 shrink-0 text-primary" /> <span>{item}</span></li>
              ))}
            </ul>
          )}
          {block.points && (
            <div className="mobile-stack-grid grid gap-4 md:grid-cols-3">
              {block.points.map((point) => (
                <article key={point.title} className="card-surface min-w-0 p-5">
                  <h3>{point.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{point.text}</p>
                </article>
              ))}
            </div>
          )}
          {block.tiers && block.tiers.length > 0 && (
            <ul className="max-w-2xl divide-y divide-border rounded-lg border border-border bg-card">
              {block.tiers.map((tier) => (
                <li key={tier.id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-5 py-4">
                  <span className="min-w-0 font-semibold">{tier.name}</span>
                  <span className="shrink-0 tabular-nums"><span className="font-display text-xl font-semibold">${tier.price}</span><span className="text-sm text-muted-foreground"> / {tier.duration || "hour"}</span></span>
                </li>
              ))}
            </ul>
          )}
          {block.tiers && (
            <Button asChild className="rounded-lg"><Link to="/book-a-session">Book a Session</Link></Button>
          )}
          {block.directions && (
            <a href={MAPS_URL} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 font-semibold text-primary underline-offset-4 hover:underline">
              <MapPin aria-hidden className="h-4 w-4" /> Get directions to 139 Frost St
            </a>
          )}
        </div>
      </div>
    </section>
  );
}

export function ServicePage({ page: key }: { page: ServicePageKey }) {
  const page = servicePage(key, useLiveContent().site);
  const editorial = useEditorial();
  return (
    <>
      <section className="site-hero px-5 py-10 md:px-6 md:py-14">
        <div className="mx-auto grid max-w-7xl items-center gap-8 md:grid-cols-2 md:gap-12">
          <div>
            <p className="text-sm text-primary">{editorial.hero.eyebrow}</p>
            <h1 className="mt-5">{page.h1}</h1>
            <p className="mt-5 max-w-xl text-lg text-muted-foreground">{page.intro}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button asChild size="lg" className="rounded-lg"><Link to="/book-a-session">Book a Session</Link></Button>
              <Button asChild size="lg" variant="outline" className="rounded-lg"><a href="#consultation" onClick={goToConsultation}>Request a free consultation</a></Button>
            </div>
            <Link to="/reviews" className="mt-6 inline-block text-sm text-muted-foreground underline-offset-4 hover:underline">{editorial.hero.reviews}</Link>
          </div>
          <img
            src={page.image.src}
            alt={page.image.alt}
            width={page.image.width}
            height={page.image.height}
            fetchPriority="high"
            className="aspect-[4/3] w-full rounded-lg border border-border object-cover"
          />
        </div>
      </section>
      {page.blocks.map((block) => <Block key={block.heading} block={block} />)}
      <FaqSection heading="Common questions" faqs={page.faqs} />
      <section className="border-t border-border px-6 py-16">
        <div className="mx-auto max-w-7xl">
          <h2 className="service-h2">Keep reading</h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {page.links.map((link) => (
              <li key={link.to}>
                <Link to={link.to as "/"} className="flex min-h-14 items-center justify-between gap-3 rounded-lg border border-border bg-card px-5 py-3 font-semibold transition hover:border-primary/50">
                  {link.label} <ArrowRight aria-hidden className="h-4 w-4 shrink-0 text-primary" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
