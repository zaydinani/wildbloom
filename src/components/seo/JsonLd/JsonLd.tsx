export interface JsonLdProps {
  /** One schema.org object, or several. */
  data: object | object[];
}

/** Renders structured data as a <script type="application/ld+json">. */
export function JsonLd({ data }: JsonLdProps) {
  // Escape "<" so content can never close the script tag.
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
