/**
 * Puts structured data for search engines into the page. This is the one place in the app that
 * writes raw HTML, because a <script> block cannot hold escaped text. It is safe because the data
 * only ever comes from fixed objects in our own code, and "<" is escaped so the text can never
 * close the tag early. A unit test keeps this the only such place.
 */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
