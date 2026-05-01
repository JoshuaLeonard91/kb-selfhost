import Link from 'next/link';
import {
  ArrowSquareOut,
  CaretRight,
  CheckCircle,
  Sparkle,
  Star,
} from '@phosphor-icons/react/dist/ssr';
import { getServicesPageData } from '@/lib/cms';
import { getIconSSR } from '@/lib/icons-ssr';

export const metadata = {
  title: 'Services | Help Portal',
  description: 'Explore available services, support plans, SLAs, and helpful resources.',
};

function isExternalUrl(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

function ActionLink({
  href,
  children,
  className,
}: {
  href: string;
  children: React.ReactNode;
  className: string;
}) {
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

export default async function ServicesPage() {
  const {
    services,
    serviceTiers,
    slaHighlights,
    testimonials,
    helpfulResources,
    pageContent,
  } = await getServicesPageData();

  return (
    <div className="min-h-screen">
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-[var(--bg-tertiary)] to-[var(--bg-primary)]" />
        <div className="absolute inset-0 bg-grid opacity-20" />
        <div className="absolute top-1/2 left-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--accent-primary)]/10 blur-[100px]" />

        <div className="relative mx-auto max-w-4xl px-4 py-20 text-center sm:px-6 lg:px-8">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[var(--accent-primary)]/20 bg-[var(--accent-primary)]/10 px-4 py-2">
            <Sparkle size={16} weight="duotone" className="text-[var(--accent-primary)]" />
            <span className="text-sm font-medium text-[var(--accent-primary)]">Services</span>
          </div>
          <h1 className="mb-6 text-4xl font-bold text-[var(--text-primary)] md:text-5xl">
            {pageContent.heroTitle}
          </h1>
          <p className="mx-auto max-w-2xl text-lg text-[var(--text-secondary)]">
            {pageContent.heroSubtitle}
          </p>
        </div>
      </section>

      <section className="relative z-10 mx-auto -mt-8 max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="mx-auto mb-8 max-w-3xl text-center">
          <h2 className="text-2xl font-bold text-[var(--text-primary)]">
            {pageContent.servicesTitle}
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-[var(--text-secondary)]">
            {pageContent.servicesSubtitle}
          </p>
        </div>

        {services.length > 0 ? (
          <div className="flex flex-wrap justify-center gap-6">
            {services.map((service) => {
              const ServiceIcon = getIconSSR(service.icon);
              const actionHref = service.buttonUrl || `/support/ticket?service=${encodeURIComponent(service.slug)}`;

              return (
                <article
                  key={service.id}
                  className="w-full max-w-[420px] rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-6 transition-all hover:border-[var(--accent-primary)]/40 hover:shadow-[var(--shadow-glow)] md:w-[calc(50%_-_0.75rem)] xl:w-[calc(33.333%_-_1rem)]"
                >
                  <div className="mb-5 flex items-start justify-between gap-4">
                    <div
                      className="flex h-12 w-12 items-center justify-center rounded-xl"
                      style={{ backgroundColor: service.color ? `${service.color}22` : undefined }}
                    >
                      <ServiceIcon
                        size={26}
                        weight="duotone"
                        style={{ color: service.color || 'var(--accent-primary)' }}
                      />
                    </div>
                    {service.priceLabel && (
                      <span className="rounded-full border border-[var(--border-primary)] bg-[var(--bg-tertiary)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)]">
                        {service.priceLabel}
                      </span>
                    )}
                  </div>

                  <h3 className="mb-2 text-xl font-semibold text-[var(--text-primary)]">
                    {service.name}
                  </h3>
                  {service.tagline && (
                    <p className="mb-3 text-sm font-medium text-[var(--accent-primary)]">
                      {service.tagline}
                    </p>
                  )}
                  <p className="mb-5 text-sm leading-6 text-[var(--text-secondary)]">
                    {service.description}
                  </p>

                  {service.features.length > 0 && (
                    <ul className="mb-6 space-y-2">
                      {service.features.map((feature) => (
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

                  <ActionLink
                    href={actionHref}
                    className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
                  >
                    {service.buttonText || 'Get Started'}
                    {isExternalUrl(actionHref) ? <ArrowSquareOut size={16} weight="bold" /> : <CaretRight size={16} weight="bold" />}
                  </ActionLink>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-8 text-center">
            <h3 className="text-xl font-semibold text-[var(--text-primary)]">Services are coming soon</h3>
            <p className="mt-2 text-[var(--text-secondary)]">
              Service entries have not been published in Hygraph yet.
            </p>
          </div>
        )}
      </section>

      {serviceTiers.length > 0 && (
        <section className="border-y border-[var(--border-primary)] bg-[var(--bg-secondary)]/45 px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="mx-auto mb-8 max-w-3xl text-center">
              <h2 className="text-2xl font-bold text-[var(--text-primary)]">
                {pageContent.slaTitle}
              </h2>
              <p className="mx-auto mt-2 max-w-2xl text-[var(--text-secondary)]">
                {pageContent.slaSubtitle}
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-6">
              {serviceTiers.map((tier) => (
                <article
                  key={tier.id}
                  className={`w-full max-w-[340px] rounded-xl border p-6 md:w-[calc(50%_-_0.75rem)] xl:w-[calc(25%_-_1.125rem)] ${
                    tier.highlighted
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10'
                      : 'border-[var(--border-primary)] bg-[var(--bg-secondary)]'
                  }`}
                >
                  {tier.highlighted && (
                    <div className="mb-4 inline-flex items-center gap-1 rounded-full bg-[var(--accent-primary)] px-3 py-1 text-xs font-semibold text-white">
                      <Star size={13} weight="fill" />
                      Popular
                    </div>
                  )}
                  <h3 className="text-lg font-semibold text-[var(--text-primary)]">{tier.name}</h3>
                  {tier.price && (
                    <p className="mt-2 text-2xl font-bold text-[var(--text-primary)]">{tier.price}</p>
                  )}
                  <p className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">{tier.description}</p>
                  <dl className="mt-5 space-y-3 text-sm">
                    <div>
                      <dt className="text-[var(--text-muted)]">Response</dt>
                      <dd className="text-[var(--text-primary)]">{tier.responseTime}</dd>
                    </div>
                    <div>
                      <dt className="text-[var(--text-muted)]">Availability</dt>
                      <dd className="text-[var(--text-primary)]">{tier.availability}</dd>
                    </div>
                    <div>
                      <dt className="text-[var(--text-muted)]">Channels</dt>
                      <dd className="text-[var(--text-primary)]">{tier.supportChannels}</dd>
                    </div>
                  </dl>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {(slaHighlights.length > 0 || helpfulResources.length > 0 || testimonials.length > 0) && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          {slaHighlights.length > 0 && (
            <div className="flex flex-wrap justify-center gap-4">
              {slaHighlights.map((highlight) => {
                const HighlightIcon = getIconSSR(highlight.icon);
                return (
                  <div key={highlight.id} className="w-full max-w-[300px] rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-5 md:w-[calc(50%_-_0.5rem)] lg:w-[calc(25%_-_0.75rem)]">
                    {highlight.statValue ? (
                      <p className="text-3xl font-bold text-[var(--accent-primary)]">{highlight.statValue}</p>
                    ) : (
                      <HighlightIcon size={28} weight="duotone" className="mb-3 text-[var(--accent-primary)]" />
                    )}
                    <h3 className="mt-3 font-semibold text-[var(--text-primary)]">{highlight.title}</h3>
                    <p className="mt-2 text-sm text-[var(--text-secondary)]">{highlight.description}</p>
                  </div>
                );
              })}
            </div>
          )}

          {testimonials.length > 0 && (
            <div className="mt-12 flex flex-wrap justify-center gap-6">
              {testimonials.slice(0, 3).map((testimonial) => (
                <blockquote key={testimonial.id} className="w-full max-w-[380px] rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-6 md:w-[calc(50%_-_0.75rem)] xl:w-[calc(33.333%_-_1rem)]">
                  <p className="text-[var(--text-secondary)]">&quot;{testimonial.quote}&quot;</p>
                  <footer className="mt-4 font-semibold text-[var(--text-primary)]">{testimonial.name}</footer>
                </blockquote>
              ))}
            </div>
          )}

          {helpfulResources.length > 0 && (
            <div className="mt-12">
              <h2 className="text-center text-2xl font-bold text-[var(--text-primary)]">{pageContent.resourcesTitle}</h2>
              <p className="mt-2 text-center text-[var(--text-secondary)]">{pageContent.resourcesSubtitle}</p>
              <div className="mt-6 flex flex-wrap justify-center gap-4">
                {helpfulResources.map((resource) => {
                  const ResourceIcon = getIconSSR(resource.icon);
                  return (
                    <ActionLink
                      key={resource.id}
                      href={resource.url}
                      className="w-full max-w-[380px] rounded-xl border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-5 transition hover:border-[var(--accent-primary)]/40 md:w-[calc(50%_-_0.5rem)] xl:w-[calc(33.333%_-_0.667rem)]"
                    >
                      <ResourceIcon size={24} weight="duotone" className="mb-3 text-[var(--accent-primary)]" />
                      <h3 className="font-semibold text-[var(--text-primary)]">{resource.title}</h3>
                      <p className="mt-2 text-sm text-[var(--text-secondary)]">{resource.description}</p>
                    </ActionLink>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {(pageContent.ctaTitle || pageContent.ctaSubtitle) && (
        <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
          <div className="rounded-xl border border-[var(--accent-primary)]/20 bg-[var(--accent-primary)]/10 p-8 text-center">
            <h2 className="text-2xl font-bold text-[var(--text-primary)]">{pageContent.ctaTitle}</h2>
            <p className="mx-auto mt-2 max-w-2xl text-[var(--text-secondary)]">{pageContent.ctaSubtitle}</p>
            <Link
              href="/support/ticket"
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-5 py-3 font-semibold text-white transition hover:opacity-90"
            >
              Contact Support
              <CaretRight size={17} weight="bold" />
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
