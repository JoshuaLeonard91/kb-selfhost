import Link from 'next/link';
import { CaretRight, CheckCircle, Sparkle, Star } from '@phosphor-icons/react/dist/ssr';
import { getPricingPageContent, getServiceTiers } from '@/lib/cms';

export const metadata = {
  title: 'Pricing | Help Portal',
  description: 'Compare available support plans and service tiers.',
};

function isExternalUrl(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

function PlanAction({
  href,
  children,
  highlighted,
}: {
  href: string;
  children: React.ReactNode;
  highlighted: boolean;
}) {
  const className = highlighted
    ? 'inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-3 font-semibold text-white transition hover:opacity-90'
    : 'inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-tertiary)] px-4 py-3 font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent-primary)]/40';

  if (isExternalUrl(href)) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className={className}>
        {children}
      </a>
    );
  }

  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

export default async function PricingPage() {
  const [content, serviceTiers] = await Promise.all([
    getPricingPageContent(),
    getServiceTiers(),
  ]);

  return (
    <div className="min-h-screen">
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-[var(--bg-tertiary)] to-[var(--bg-primary)]" />
        <div className="absolute inset-0 bg-grid opacity-20" />
        <div className="absolute top-1/2 left-1/2 h-[560px] w-[560px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--accent-primary)]/10 blur-[110px]" />

        <div className="relative mx-auto max-w-4xl px-4 py-20 text-center sm:px-6 lg:px-8">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[var(--accent-primary)]/20 bg-[var(--accent-primary)]/10 px-4 py-2">
            <Sparkle size={16} weight="duotone" className="text-[var(--accent-primary)]" />
            <span className="text-sm font-medium text-[var(--accent-primary)]">Pricing</span>
          </div>
          <h1 className="mb-6 text-4xl font-bold text-[var(--text-primary)] md:text-5xl">
            {content.pageTitle}
          </h1>
          <p className="mx-auto max-w-2xl text-lg text-[var(--text-secondary)]">
            {content.pageSubtitle}
          </p>
        </div>
      </section>

      <section className="relative z-10 mx-auto -mt-8 max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        {serviceTiers.length > 0 ? (
          <div className="flex flex-wrap justify-center gap-6">
            {serviceTiers.map((tier) => {
              const actionHref = tier.buttonUrl || '/support/ticket';
              return (
                <article
                  key={tier.id}
                  className={`w-full max-w-[380px] rounded-xl border p-6 md:w-[calc(50%_-_0.75rem)] xl:w-[calc(33.333%_-_1rem)] ${
                    tier.highlighted
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10 shadow-[var(--shadow-glow)]'
                      : 'border-[var(--border-primary)] bg-[var(--bg-secondary)]'
                  }`}
                >
                  <div className="mb-6 flex min-h-8 items-center justify-between gap-3">
                    <h2 className="text-xl font-semibold text-[var(--text-primary)]">{tier.name}</h2>
                    {tier.highlighted && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-primary)] px-3 py-1 text-xs font-semibold text-white">
                        <Star size={13} weight="fill" />
                        Popular
                      </span>
                    )}
                  </div>

                  <p className="text-3xl font-bold text-[var(--text-primary)]">
                    {tier.price || 'Custom'}
                  </p>
                  <p className="mt-4 min-h-12 text-sm leading-6 text-[var(--text-secondary)]">
                    {tier.description}
                  </p>

                  {tier.features.length > 0 && (
                    <ul className="mt-6 space-y-3">
                      {tier.features.map((feature) => (
                        <li key={feature} className="flex gap-2 text-sm text-[var(--text-secondary)]">
                          <CheckCircle
                            size={17}
                            weight="fill"
                            className="mt-0.5 shrink-0 text-[var(--accent-primary)]"
                          />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  <dl className="mt-6 grid gap-3 border-t border-[var(--border-primary)] pt-6 text-sm">
                    <div>
                      <dt className="text-[var(--text-muted)]">Response time</dt>
                      <dd className="text-[var(--text-primary)]">{tier.responseTime}</dd>
                    </div>
                    <div>
                      <dt className="text-[var(--text-muted)]">Availability</dt>
                      <dd className="text-[var(--text-primary)]">{tier.availability}</dd>
                    </div>
                    <div>
                      <dt className="text-[var(--text-muted)]">Support channels</dt>
                      <dd className="text-[var(--text-primary)]">{tier.supportChannels}</dd>
                    </div>
                  </dl>

                  <div className="mt-6">
                    <PlanAction href={actionHref} highlighted={tier.highlighted}>
                      {tier.buttonText || 'Get Started'}
                      <CaretRight size={16} weight="bold" />
                    </PlanAction>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-8 text-center">
            <h2 className="text-xl font-semibold text-[var(--text-primary)]">Pricing is coming soon</h2>
            <p className="mt-2 text-[var(--text-secondary)]">
              Publish service tier entries in Hygraph to show plans here.
            </p>
          </div>
        )}
      </section>

      {content.faqs.length > 0 && (
        <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
          <h2 className="text-center text-2xl font-bold text-[var(--text-primary)]">
            {content.faqTitle}
          </h2>
          <div className="mt-8 grid gap-4">
            {content.faqs.map((faq) => (
              <article key={faq.question} className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-6">
                <h3 className="font-semibold text-[var(--text-primary)]">{faq.question}</h3>
                <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">{faq.answer}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-[var(--accent-primary)]/20 bg-[var(--accent-primary)]/10 p-8 text-center">
          <h2 className="text-2xl font-bold text-[var(--text-primary)]">{content.ctaTitle}</h2>
          <p className="mx-auto mt-2 max-w-2xl text-[var(--text-secondary)]">{content.ctaSubtitle}</p>
          {content.footerNote && (
            <p className="mt-6 text-sm text-[var(--text-muted)]">{content.footerNote}</p>
          )}
        </div>
      </section>
    </div>
  );
}
