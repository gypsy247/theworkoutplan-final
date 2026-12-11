export const SITE_ORIGIN = "https://theworkoutplant.com";

export const SHARE_IMAGE = `${SITE_ORIGIN}/images/share.jpg`;

export function pageHead(path: string, title: string, description: string, type = "website") {
  const url = `${SITE_ORIGIN}${path}`;
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: type },
      { property: "og:url", content: url },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: url }],
  };
}

export const GYM_SCHEMA = {
  "@context": "https://schema.org",
  "@type": ["ExerciseGym", "HealthAndBeautyBusiness"],
  "@id": `${SITE_ORIGIN}/#gym`,
  name: "The Workout Plant",
  url: `${SITE_ORIGIN}/`,
  telephone: "+1-917-992-2395",
  email: "izzy@theworkoutplant.com",
  address: {
    "@type": "PostalAddress",
    streetAddress: "139 Frost St",
    addressLocality: "Brooklyn",
    addressRegion: "NY",
    postalCode: "11211",
    addressCountry: "US",
  },
  geo: { "@type": "GeoCoordinates", latitude: 40.71809, longitude: -73.94561 },
  hasMap: "https://www.google.com/maps/search/?api=1&query=The+Workout+Plant+139+Frost+St+Brooklyn+NY+11211",
  image: SHARE_IMAGE,
  logo: `${SITE_ORIGIN}/images/logo-white.png`,
  description: "Private 1-on-1 personal training studio in Williamsburg, Brooklyn: strength training, kickboxing and nutrition coaching, one client at a time.",
  founder: { "@type": "Person", name: "Izzy Jacobus" },
  areaServed: ["Williamsburg", "East Williamsburg", "Greenpoint", "Brooklyn"].map((name) => ({ "@type": "Place", name })),
  openingHours: "Mo-Su 06:00-21:00",
  aggregateRating: { "@type": "AggregateRating", ratingValue: "4.9", reviewCount: "70" },
  sameAs: [
    "https://www.instagram.com/theworkoutplant/",
    "https://www.facebook.com/TheWorkoutPlant/",
    "https://www.tiktok.com/@theworkoutplant",
  ],
};

type SchemaSite = {
  pricingTiers: { name: string; price: number; description: string }[];
  trainers: { name: string; role: string; image: string }[];
};

/** Business schema plus the prices and trainers currently in the site content. */
export function gymSchema(site: SchemaSite) {
  const tiers = site.pricingTiers.filter((tier) => tier.price > 0);
  const prices = tiers.map((tier) => tier.price);
  return {
    ...GYM_SCHEMA,
    ...(prices.length ? { priceRange: `$${Math.min(...prices)}-$${Math.max(...prices)}` } : {}),
    employee: site.trainers.map((trainer) => ({
      "@type": "Person",
      name: trainer.name,
      jobTitle: trainer.role.trim(),
      ...(trainer.image.startsWith("/images/") ? { image: `${SITE_ORIGIN}${trainer.image}` } : {}),
    })),
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "1-on-1 training sessions",
      itemListElement: tiers.map((tier) => ({
        "@type": "Offer",
        price: tier.price,
        priceCurrency: "USD",
        itemOffered: { "@type": "Service", name: tier.name, description: tier.description },
      })),
    },
  };
}

/** Each trainer as a Person who works at the studio, for the trainers page. */
export function trainersSchema(site: SchemaSite) {
  return {
    "@context": "https://schema.org",
    "@graph": gymSchema(site).employee.map((person) => ({ ...person, worksFor: { "@id": GYM_SCHEMA["@id"] } })),
  };
}

/** The session prices as a list of offers, for the pricing page. */
export function offersSchema(site: SchemaSite) {
  return { "@context": "https://schema.org", ...gymSchema(site).hasOfferCatalog, url: `${SITE_ORIGIN}/pricing` };
}

/** Breadcrumb trail; Home is added in front. */
export function breadcrumbSchema(trail: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "Home", path: "/" }, ...trail].map(({ name, path }, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name,
      item: `${SITE_ORIGIN}${path}`,
    })),
  };
}

export function faqSchema(faqs: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
}

export const jsonLd = (data: object) => ({ type: "application/ld+json", children: JSON.stringify(data) });