interface SiteIdentity {
  slug: string;
  origin: string;
  portfolioUrl: string;
  title: string;
  description: string;
  ogImageAlt: string;
  themeColor: string;
}

export function htmlVariables(site: SiteIdentity): Record<string, string> {
  const url = `${site.origin}/${site.slug}/`;
  return {
    SITE_TITLE: site.title,
    SITE_DESCRIPTION: site.description,
    SITE_URL: url,
    OG_IMAGE: `${url}og.png`,
    OG_IMAGE_ALT: site.ogImageAlt,
    THEME_COLOR: site.themeColor,
    PORTFOLIO_URL: site.portfolioUrl,
  };
}

const escapeHtml = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Falha o build se sobrar um marcador sem valor: melhor quebrar aqui que publicar `%SITE_URL%`. */
export function fillTemplate(html: string, variables: Record<string, string>): string {
  return html.replace(/%([A-Z][A-Z_]*)%/g, (_, name: string) => {
    const value = variables[name];
    if (value === undefined) throw new Error(`Marcador sem valor no HTML: %${name}%`);
    return escapeHtml(value);
  });
}
