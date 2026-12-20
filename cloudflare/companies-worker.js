/**
 * Shyfter — branded public careers pages under shyfter.com/companies/<slug>.
 *
 * shyfter.com runs on Webflow behind the Cloudflare proxy. This worker
 * intercepts ONLY the careers paths and reverse-proxies them to the Shyfter
 * app, so Webflow never sees them and the URL in the browser stays on
 * shyfter.com. The <slug> is the department's public address configured in
 * Recruitment > Settings > Public page (careers_subdomain), and the public
 * API also accepts a department id or shortcode.
 *
 * Deployment (Cloudflare dashboard):
 *   1. Workers & Pages > Create worker > paste this file.
 *   2. Settings > Variables:
 *        ORIGIN_HOST          = staging-v3-app.shyfter.co   (later: v3-app.shyfter.co)
 *        RECRUITMENT_API_HOST = staging-recruitment.shyfter.com (later: recruitment host)
 *   3. Zone shyfter.com > Workers Routes, attach this worker to:
 *        shyfter.com/companies*     (the pages)
 *        shyfter.com/capture*       (QR-code landing pages, plain passthrough)
 *        shyfter.com/static/*       (the SPA JS/CSS chunks, loaded at runtime)
 *        shyfter.com/locales/*      (the i18n JSON files)
 *      Webflow uses none of these path prefixes; everything else on
 *      shyfter.com is untouched.
 *
 * OG tags: for /companies/<slug> HTML responses, the worker fetches the
 * public careers config and injects og:title / og:description / og:image,
 * so a link shared on WhatsApp or LinkedIn shows the company branding —
 * something the SPA alone cannot do.
 */

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const originHost = env.ORIGIN_HOST || 'staging-v3-app.shyfter.co';

    const originUrl = new URL(request.url);
    originUrl.hostname = originHost;
    originUrl.port = '';

    const originResponse = await fetch(originUrl.toString(), {
      method: request.method,
      headers: request.headers,
      body: request.body,
      redirect: 'manual',
    });

    const contentType = originResponse.headers.get('content-type') || '';
    const slugMatch = url.pathname.match(/^\/companies\/([^/]+)/);

    // Assets and non-HTML answers pass through untouched.
    if (!slugMatch || !contentType.includes('text/html')) {
      return originResponse;
    }

    // Company branding for the OG tags — best effort, cached 5 minutes. A 404
    // from the config means the slug resolves to no company: the SPA shows its
    // friendly not-found page and the worker downgrades the status to 404 so
    // crawlers do not index dead slugs.
    let company = null;
    let companyMissing = false;
    if (env.RECRUITMENT_API_HOST) {
      try {
        const configResponse = await fetch(
          `https://${env.RECRUITMENT_API_HOST}/api/v1/public/careers/${encodeURIComponent(slugMatch[1])}`,
          { cf: { cacheTtl: 300, cacheEverything: true } },
        );
        if (configResponse.ok) {
          company = (await configResponse.json()).data;
        } else if (configResponse.status === 404) {
          companyMissing = true;
        }
      } catch (e) {
        // The page still renders without OG tags.
      }
    }

    const rewriter = new HTMLRewriter().on('head', {
      element(head) {
        if (!company) return;
        const title = company.tagline ? `${company.companyName} — ${company.tagline}` : `${company.companyName} — Jobs`;
        const description = (company.about || '').split('\n')[0].slice(0, 200);
        const image = company.heroUrl || company.logoUrl || '';
        const canonical = `https://shyfter.com/companies/${slugMatch[1]}`;

        const meta = [
          `<title>${escapeHtml(title)}</title>`,
          `<meta property="og:title" content="${escapeHtml(title)}">`,
          `<meta property="og:type" content="website">`,
          `<meta property="og:url" content="${escapeHtml(canonical)}">`,
          description ? `<meta property="og:description" content="${escapeHtml(description)}">` : '',
          description ? `<meta name="description" content="${escapeHtml(description)}">` : '',
          image ? `<meta property="og:image" content="${escapeHtml(image)}">` : '',
          `<meta name="twitter:card" content="summary_large_image">`,
          `<link rel="canonical" href="${escapeHtml(canonical)}">`,
        ]
          .filter(Boolean)
          .join('\n');

        head.append(meta, { html: true });
      },
    });

    const response = rewriter.transform(originResponse);
    const headers = new Headers(response.headers);
    headers.set('x-shyfter-companies-worker', '1');

    return new Response(response.body, {
      status: companyMissing ? 404 : response.status,
      statusText: companyMissing ? 'Not Found' : response.statusText,
      headers,
    });
  },
};

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
