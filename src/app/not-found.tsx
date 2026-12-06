import { Button } from '@/components/ui/Button';
import { GoldRule } from '@/components/ui/GoldRule';
import { notFound } from '@/content/pages/not-found';
import { pageSeo } from '@/content/seo';
import { site } from '@/content/site';
import { notFoundMetadata } from '@/lib/seo';

export const metadata = notFoundMetadata;

export default function NotFound() {
  return (
    <div className="container-page flex min-h-[60svh] flex-col items-center justify-center py-16 text-center sm:py-20">
      <p className="eyebrow">{notFound.eyebrow}</p>
      <h1 className="mt-3 text-h1">{notFound.title}</h1>
      <GoldRule centered className="mt-6" />

      <p className="mt-6 max-w-md text-subtle">{notFound.body}</p>

      <div className="mt-8 flex w-full max-w-xs flex-col items-stretch gap-3 sm:w-auto sm:max-w-none sm:flex-row sm:items-center">
        <Button href={pageSeo.home.path} className="w-full sm:w-auto">
          {pageSeo.home.title}
        </Button>
        <Button href={pageSeo.contact.path} variant="outline" className="w-full sm:w-auto">
          {pageSeo.contact.title}
        </Button>
      </div>

      <p className="mt-10 font-script text-script leading-snug">{site.tagline}</p>
    </div>
  );
}
