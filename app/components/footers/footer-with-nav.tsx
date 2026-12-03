import type { FooterOfType, SectionDefaultProps } from 'types';
import { useAnalytics } from '@shopify/hydrogen';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import { useColorsCssVars } from '~/hooks/use-colors-css-vars';
import { CountrySelector } from '~/components/layout/country-selector';
import { IconArrowRight } from '~/components/icons/icon-arrow-right';
import { getKlaviyoSubscriptionRequestData } from '~/components/klaviyo/newsletter';
import { SanityInternalLink } from '~/components/sanity/link/sanity-internal-link';
import { KLAVIYO_BASE_URL, KLAVIYO_COMPANY_ID } from "~/sanity/constants";
import { useUiStrings } from "~/lib/ui-strings";

type FooterWithNavProps = FooterOfType<'footerWithNav'>;

const makeInlineNewsletterSchema = (invalidEmail: string) =>
  z.object({
    email: z.string().email(invalidEmail),
  });
type InlineNewsletterValues = z.infer<ReturnType<typeof makeInlineNewsletterSchema>>;

function InlineNewsletter() {
  const t = useUiStrings();
  const inlineNewsletterSchema = makeInlineNewsletterSchema(t.invalidEmail);
  const { publish } = useAnalytics();
  const [submitting, setSubmitting] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<InlineNewsletterValues>({
    resolver: zodResolver(inlineNewsletterSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (data: z.infer<typeof inlineNewsletterSchema>) => {
    setSubmitting(true);
    try {
      const url = `${KLAVIYO_BASE_URL}/client/subscriptions/?company_id=${KLAVIYO_COMPANY_ID}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { revision: '2025-01-15', 'content-type': 'application/json' },
        body: JSON.stringify({
          data: getKlaviyoSubscriptionRequestData(data.email, 'footer'),
        }),
      });
      if (res.ok) {
        publish('custom_newsletter_signup', { source: 'footer', data });
        reset();
        toast(t.newsletterThanks);
      } else {
        toast(t.newsletterErrorTitle, {
          description: t.newsletterErrorDescription,
        });
      }
    } catch {
      toast(t.newsletterErrorTitle, {
        description: t.newsletterErrorDescription,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="py-6"
    >
      <div className="mx-auto flex w-full max-w-xl items-center justify-center gap-3 sm:gap-8">
        <label
          className="whitespace-nowrap text-[11.5px] uppercase tracking-wider sm:text-base"
          htmlFor="footer-newsletter-email"
        >
          {t.newsletterLabel}
        </label>
        <div className="flex flex-1 items-center border-b border-foreground sm:max-w-xs">
          <input
            aria-label="Email address"
            autoComplete="email"
            className="min-w-0 flex-1 bg-transparent py-1 text-center placeholder:text-foreground/50 outline-none"
            id="footer-newsletter-email"
            placeholder={t.emailPlaceholder}
            type="email"
            {...register('email')}
          />
          <button
            aria-label={t.subscribe}
            className="px-2 py-1 hover:opacity-70 disabled:opacity-50"
            disabled={submitting}
            type="submit"
          >
            <IconArrowRight />
          </button>
        </div>
      </div>
      {errors.email?.message && (
        <p className="mx-auto mt-2 max-w-xl text-xs text-destructive sm:text-right">
          {errors.email.message}
        </p>
      )}
    </form>
  );
}

export function FooterWithNav(
  props: SectionDefaultProps & { data: FooterWithNavProps },
) {
  const { data } = props;
  const colorsCssVars = useColorsCssVars({
    selector: '#country-selector',
    settings: data.settings,
  });

  return (
    <footer className="bg-white container ">
      {/* The section above the footer already contributes ~60px of
          bottom padding, so a further 64px here left a large empty band
          on mobile. Keep the roomier gap from md up. */}
      <section className="mt-4 mb-5 sm:px-4 md:mt-16">
        <style dangerouslySetInnerHTML={{ __html: colorsCssVars }} />
        <div className="mx-auto mb-4 md:mb-10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Left side: Navigation links */}
            <div>
              <nav>
                <ul className="grid grid-cols-2 md:grid-cols-1 gap-4">
                  {data.menu?.map((item: any, index: number) => (
                    <li key={index} className="text-sm md:text-left text-center">
                      {item._type === 'internalLink' && item.link?.slug?.current && (
                        <SanityInternalLink
                          data={item}
                        >
                          {item.name}
                        </SanityInternalLink>
                      )}
                      {item._type === 'externalLink' && item.link && (
                        <a
                          href={String(item.link)}
                          target={item.openInNewTab ? "_blank" : "_self"}
                          rel={item.openInNewTab ? "noopener noreferrer" : ""}
                          className="hover:underline"
                        >
                          {item.name}
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </nav>
            </div>
            <div className="flex justify-center gap-2 ">
              <div className="flex justify-center items-center gap-2 flex-col">
                {data.showCountrySelector && (
                  <div className="flex  gap-5">
                    <CountrySelector />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <InlineNewsletter />

        <p className="mt-4 font-semibold text-lg text-center sm:text-3xl">{data.copyright || "© NO MAINTENANCE CORP. 2024"}</p>
      </section>
    </footer>
  );
}
