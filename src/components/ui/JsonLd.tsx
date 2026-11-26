import type { JsonLdGraph } from '@/lib/jsonld';

type JsonLdProps = {
  data: JsonLdGraph;
};

export function JsonLd({ data }: Readonly<JsonLdProps>) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, '\\u003c'),
      }}
    />
  );
}
