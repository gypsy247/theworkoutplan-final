import { describe, expect, it } from "vitest";
import site from "@/data/siteContent.json";
import { breadcrumbSchema, offersSchema, trainersSchema } from "@/lib/site-seo";

describe("Page markup for search engines", () => {
  it("breadcrumbs start at Home and number each step", () => {
    const items = breadcrumbSchema([{ name: "Articles", path: "/fitness-articles" }]).itemListElement;
    expect(items.map((item) => [item.position, item.name, item.item])).toEqual([
      [1, "Home", "https://theworkoutplant.com/"],
      [2, "Articles", "https://theworkoutplant.com/fitness-articles"],
    ]);
  });
  it("lists every trainer as working at the studio", () => {
    const people = trainersSchema(site)["@graph"];
    expect(people.map((person) => person.name)).toEqual(site.trainers.map((trainer) => trainer.name));
    expect(people.every((person) => person.worksFor["@id"] === "https://theworkoutplant.com/#gym")).toBe(true);
  });
  it("offers carry the prices set in the Studio", () => {
    expect(offersSchema(site).itemListElement.map((offer) => offer.price)).toEqual(site.pricingTiers.map((tier) => tier.price));
  });
});
