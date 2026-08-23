import { useEffect } from 'react';

interface HeadOptions {
  title: string;
  description?: string;
  /** When true, emits noindex,nofollow — used for every authenticated portal page. */
  noindex?: boolean;
  canonical?: string;
}

const setMeta = (selector: string, attr: 'name' | 'property', key: string, content: string) => {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
};

const setLink = (rel: string, href: string) => {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
};

/**
 * Manages document title + indexing directives.
 *
 * SECURITY / SEO: private portal screens call this with `noindex: true`
 * so search engines never index student, teacher or admin data even if a
 * URL is shared publicly.
 */
export function useDocumentHead({ title, description, noindex = false, canonical }: HeadOptions) {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = title;

    if (description) {
      setMeta('meta[name="description"]', 'name', 'description', description);
      setMeta('meta[property="og:description"]', 'property', 'og:description', description);
    }
    setMeta('meta[property="og:title"]', 'property', 'og:title', title);

    setMeta(
      'meta[name="robots"]',
      'name',
      'robots',
      noindex ? 'noindex, nofollow, noarchive, nosnippet' : 'index, follow, max-image-preview:large'
    );
    setMeta(
      'meta[name="googlebot"]',
      'name',
      'googlebot',
      noindex ? 'noindex, nofollow' : 'index, follow'
    );

    if (canonical) setLink('canonical', canonical);

    return () => {
      document.title = previousTitle;
    };
  }, [title, description, noindex, canonical]);
}
