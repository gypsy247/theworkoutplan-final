import { SITE_ORIGIN, breadcrumbSchema, jsonLd } from "@/lib/site-seo";
import { createFileRoute, Link, notFound, redirect } from "@tanstack/react-router";
import ReactMarkdown from "react-markdown";
import { getArticle } from "@/data/articles";
import { useLiveContent } from "@/lib/live-content";
import izzy from "@/assets/trainer-izzy-boxing.jpg.asset.json";

export const Route = createFileRoute("/post/$slug")({
  loader: ({ params }) => {
    if (params.slug === "tips-for-drinking-more-water") {
      throw redirect({ to: "/post/$slug", params: { slug: "how-to-get-yourself-to-drink-more-water" }, statusCode: 301, replace: true });
    }
    const article = getArticle(params.slug);
    if (!article) throw notFound();
    return { article };
  },
  head: ({ loaderData, params }) => ({
    meta: [
      { title: searchTitle(loaderData?.article.title ?? "Article") },
      { name: "description", content: loaderData?.article.excerpt ?? "" },
      { property: "og:title", content: loaderData?.article.title ?? "Article" },
      { property: "og:description", content: loaderData?.article.excerpt ?? "" },
      { property: "og:type", content: "article" },
      { property: "og:url", content: `${SITE_ORIGIN}/post/${params.slug}` },
      { name: "twitter:card", content: "summary" },
      ...(!loaderData ? [{ name: "robots", content: "noindex" }] : []),
    ],
    links: [{ rel: "canonical", href: `${SITE_ORIGIN}/post/${params.slug}` }],
    scripts: loaderData
      ? [
          {
            type: "application/ld+json",
            children: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Article",
              headline: loaderData.article.title,
              url: `${SITE_ORIGIN}/post/${params.slug}`,
              mainEntityOfPage: `${SITE_ORIGIN}/post/${params.slug}`,
              description: loaderData.article.excerpt,
              author: { "@type": "Person", name: loaderData.article.author },
              publisher: { "@type": "Organization", name: "The Workout Plant" },
            }),
          },
          jsonLd(breadcrumbSchema([
            { name: "Articles", path: "/fitness-articles" },
            { name: loaderData.article.title, path: `/post/${params.slug}` },
          ])),
        ]
      : [],
  }),
  component: ArticleDetail,
  notFoundComponent: ArticleNotFound,
});

function ArticleNotFound() {
  return (
    <section className="px-6 py-24 text-center">
      <h1 className="text-4xl font-extrabold tracking-tight">Article not found</h1>
      <p className="mt-4 text-muted-foreground">That article doesn't exist or may have been moved.</p>
      <Link
        to="/fitness-articles"
        className="mt-8 inline-block rounded-lg bg-primary px-6 py-3 font-bold text-primary-foreground hover:opacity-90"
      >
        ← Back to All Articles
      </Link>
    </section>
  );
}

// Google cuts titles at about 60 characters, so the studio name is dropped when it would not fit.
const searchTitle = (title: string) => (title.length + 20 <= 60 ? `${title} | The Workout Plant` : title);

// Older articles get a link to their matching service page without changing the author's text.
type RelatedService = { lead: string; label: string; to: "/kickboxing-williamsburg" | "/personal-training-brooklyn" };
const COACHING: RelatedService = { lead: "Want a coach to help you put this into practice?", label: "Private personal training in Williamsburg, Brooklyn", to: "/personal-training-brooklyn" };
const RELATED_SERVICE: Record<string, RelatedService> = {
  "3-big-reasons-to-learn-kickboxing": { lead: "Want to learn this one-on-one?", label: "1-on-1 kickboxing training in Williamsburg", to: "/kickboxing-williamsburg" },
  "the-recovery-gap-if-you-feel-better-you-move-better": COACHING,
  "balancing-the-equation-are-you-missing-the-keys": COACHING,
  "a-smoothie-is-the-only-multivitamin-supplement-i-ever-recommend": COACHING,
  "why-diets-dont-work": COACHING,
  "how-to-get-yourself-to-drink-more-water": COACHING,
};

const mdComponents = {
  h3: ({ children }: { children?: React.ReactNode }) => (
    <h2 className="article-h2 mt-10 font-extrabold tracking-tight text-primary">{children}</h2>
  ),
  p: ({ children }: { children?: React.ReactNode }) => (
    <p className="mt-5 leading-relaxed text-muted-foreground">{children}</p>
  ),
  strong: ({ children }: { children?: React.ReactNode }) => (
    <strong className="font-bold text-foreground">{children}</strong>
  ),
  blockquote: ({ children }: { children?: React.ReactNode }) => (
    <blockquote className="my-6 rounded-r-lg border-l-4 border-primary bg-card p-5 italic text-foreground">
      {children}
    </blockquote>
  ),
  ul: ({ children }: { children?: React.ReactNode }) => (
    <ul className="mt-5 list-disc space-y-2 pl-6 text-muted-foreground">{children}</ul>
  ),
  ol: ({ children }: { children?: React.ReactNode }) => (
    <ol className="mt-5 list-decimal space-y-2 pl-6 text-muted-foreground">{children}</ol>
  ),
  a: ({ children, href }: { children?: React.ReactNode; href?: string | undefined }) => (
    <a href={href} {...(href?.startsWith("/") ? {} : { target: "_blank", rel: "noopener noreferrer" })} className="font-semibold text-primary hover:underline">
      {children}
    </a>
  ),
  hr: () => <hr className="my-10 border-border" />,
};

function ArticleDetail() {
  const { article: bundled } = Route.useLoaderData();
  const live = useLiveContent().blog.articles;
  const article = live.find((a) => a.slug === bundled.slug) ?? bundled;
  const more = live.filter((a) => a.slug !== article.slug).slice(0, 3);

  return (
    <article className="px-6 py-24">
      <div className="mx-auto max-w-3xl">
        <Link to="/fitness-articles" className="text-sm font-bold text-primary hover:underline">
          ← Back to All Articles
        </Link>
        <div className="mt-8 flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full border border-primary/40 bg-primary/10 px-3 py-1 font-bold text-primary">
            {article.category}
          </span>
          <span className="text-muted-foreground">
            {article.date} · {article.readTime}
          </span>
        </div>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight md:text-5xl">{article.title}</h1>
        <p className="mt-3 text-sm text-muted-foreground">By {article.author}</p>

        <div className="mt-10">
          <ReactMarkdown components={mdComponents}>{article.content}</ReactMarkdown>
        </div>

        {RELATED_SERVICE[article.slug] && (
          <p className="mt-10 font-semibold">
            {RELATED_SERVICE[article.slug]!.lead}{" "}
            <Link to={RELATED_SERVICE[article.slug]!.to} className="text-primary underline-offset-4 hover:underline">{RELATED_SERVICE[article.slug]!.label} →</Link>
          </p>
        )}

        <div className="card-surface mt-14 flex items-center gap-5 p-6">
          <img
            src={izzy.url}
            alt="Izzy Jacobus, Founder & Head Coach"
            width={160}
            height={160}
            loading="lazy"
            className="h-20 w-20 rounded-full object-cover object-top"
          />
          <div>
            <p className="font-extrabold">Izzy Jacobus</p>
            <p className="text-sm font-semibold text-primary">Founder & Head Coach</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Creator of THE PLAN. Strength, kickboxing and nutrition coaching at The Workout Plant, 139 Frost St,
              Brooklyn.
            </p>
          </div>
        </div>

        <div className="mt-8 rounded-xl border border-primary/40 bg-primary/10 p-8 text-center">
          <h2 className="text-2xl font-extrabold tracking-tight">Ready to Put This Into Practice?</h2>
          <p className="mt-2 text-muted-foreground">Train 1:1 with a Workout Plant coach in Williamsburg, Brooklyn.</p>
          <Link
            to="/book-a-session"
            className="mt-5 inline-block rounded-lg bg-primary px-6 py-3 font-bold text-primary-foreground hover:opacity-90"
          >
            Book Your Intro Session
          </Link>
        </div>
      </div>

      <div className="mx-auto mt-20 max-w-6xl">
        <h2 className="text-2xl font-extrabold tracking-tight">More Articles</h2>
        <div className="mt-6 grid gap-6 md:grid-cols-3">
          {more.map((a) => (
            <article key={a.slug} className="card-surface flex flex-col p-6">
              <span className="self-start rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                {a.category}
              </span>
              <h3 className="mt-3 flex-1 font-extrabold tracking-tight">{a.title}</h3>
              <Link
                to="/post/$slug"
                params={{ slug: a.slug }}
                className="mt-4 self-start text-sm font-bold text-primary hover:underline"
              >
                Read Full Article →
              </Link>
            </article>
          ))}
        </div>
      </div>
    </article>
  );
}
