import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { SERVICE_NAV } from "@/data/servicePages";

/** In-content links to the service pages, shown on the homepage, pricing and trainers pages. */
export function ServiceLinksSection() {
  return (
    <section className="border-t border-border px-6 py-16">
      <div className="mx-auto max-w-7xl">
        <h2 className="service-h2">Ways to train with us</h2>
        <ul className="mobile-stack-grid mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SERVICE_NAV.map((service) => (
            <li key={service.to}>
              <Link to={service.to} className="card-surface flex h-full min-w-0 flex-col p-5 transition hover:border-primary/50">
                <span className="flex items-start justify-between gap-3 font-display text-lg font-semibold">
                  {service.label} <ArrowRight aria-hidden className="mt-1 h-4 w-4 shrink-0 text-primary" />
                </span>
                <span className="mt-2 text-sm text-muted-foreground">{service.summary}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
