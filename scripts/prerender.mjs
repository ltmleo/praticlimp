import { createServer } from 'vite';
import { renderToString } from 'react-dom/server';
import { createElement } from 'react';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
// Domínio definitivo: o mesmo do canonical em index.html e dos arquivos de public/.
// VITE_SITE_URL troca essa URL no build (canonical, Open Graph, JSON-LD, sitemap, robots, llms).
// VITE_NOINDEX=1 bloqueia a indexação (pré-produção).
const production = 'https://www.praticlimp.com.br/';
const site = process.env.VITE_SITE_URL || production;
const noindex = process.env.VITE_NOINDEX === '1';
const withSite = (text) => text.replaceAll(production, site);
// Endereços do site antigo (ex.: Search Console > Páginas > Não encontrada (404)).
const legacyRedirects = { 'default.asp': '' };
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
try {
  const { default: App } = await server.ssrLoadModule('/src/App.tsx');
  const { company } = await server.ssrLoadModule('/src/data/company.ts');
  const { services, faq } = await server.ssrLoadModule('/src/data/content.ts');
  const { coverageText } = await server.ssrLoadModule('/src/utils/site.ts');
  const shell = withSite(await readFile('dist/index.html', 'utf8'))
    .replace('</head>', () => noindex ? '<meta name="robots" content="noindex, nofollow"/></head>' : '</head>');
  for (const name of ['sitemap.xml', 'llms.txt']) await writeFile(`dist/${name}`, withSite(await readFile(`dist/${name}`, 'utf8')));
  await writeFile('dist/robots.txt', noindex ? 'User-agent: *\nDisallow: /\n' : withSite(await readFile('dist/robots.txt', 'utf8')));
  const render = (page) => (html) => html.replace('<div id="root"></div>', () =>
    `<div id="root"${page === 'notFound' ? ' data-page="not-found"' : ''}>${renderToString(createElement(App, { page }))}</div>`);
  // Somente dados confirmados (docs/fontes-e-conteudo.md); o endereço não é publicado.
  const business = {
    '@type': 'LocalBusiness', '@id': site + '#empresa', name: 'Pratic Limp', url: site,
    description: `Terceirização de limpeza para empresas, condomínios e consultórios em ${coverageText}, com cobertura de férias, faltas e afastamentos, no mercado institucional desde 1991.`,
    logo: site + 'brand/pratic-limp.svg', image: site + 'og-image.jpg', foundingDate: '1991',
    telephone: company.phoneHref.replace('tel:', ''), email: company.email, sameAs: [company.facebook],
    ...(company.cnpj ? { taxID: company.cnpj } : {}),
    ...(company.address ? { address: company.address } : {}),
    ...(company.coverage.length ? { areaServed: company.coverage.map(name => ({ '@type': 'City', name, containedInPlace: { '@type': 'State', name: 'São Paulo' } })) } : {}),
    makesOffer: services.map(service => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: service.name, description: service.text } })),
  };
  const home = { '@context': 'https://schema.org', '@graph': [
    business,
    { '@type': 'WebSite', '@id': site + '#site', url: site, name: 'Pratic Limp', inLanguage: 'pt-BR', publisher: { '@id': site + '#empresa' } },
    { '@type': 'FAQPage', '@id': site + '#duvidas', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ] };
  const privacyData = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Pratic Limp', item: site },
    { '@type': 'ListItem', position: 2, name: 'Privacidade', item: site + 'privacidade/' },
  ] };
  const jsonLd = (data) => (html) => html.replace('</head>', () => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script></head>`);
  const privacyDescription = 'Como o formulário de orçamento da Pratic Limp trata seus dados e como o site mede acessos com o Google Analytics.';
  const privacyMeta = (html) => html
    .replace(/<title>[^<]*<\/title>/, '<title>Privacidade | Pratic Limp</title>')
    .replace(/(<meta (?:name|property)="(?:og|twitter):title" content=")[^"]*/g, '$1Privacidade | Pratic Limp')
    .replace(/(<meta (?:name|property)="(?:description|og:description|twitter:description)" content=")[^"]*/g, (_, start) => start + privacyDescription)
    .replace(`<link rel="canonical" href="${site}"/>`, () => `<link rel="canonical" href="${site}privacidade/"/>`)
    .replace(/(<meta property="og:url" content=")[^"]*/, `$1${site}privacidade/`);
  // 404: o GitHub Pages serve dist/404.html com status 404 em qualquer endereço inexistente.
  // Sem canonical, og:url e JSON-LD (não é uma página indexável); noindex por garantia.
  const notFoundMeta = (html) => html
    .replace(/<title>[^<]*<\/title>/, '<title>Página não encontrada | Pratic Limp</title>')
    .replace(/<link rel="canonical"[^>]*>/, '')
    .replace(/<meta property="og:url"[^>]*>/, '')
    .replace('</head>', () => noindex ? '</head>' : '<meta name="robots" content="noindex"/></head>');
  await writeFile('dist/index.html', jsonLd(home)(render('home')(shell)));
  await mkdir('dist/privacidade', { recursive: true });
  await writeFile('dist/privacidade/index.html', jsonLd(privacyData)(privacyMeta(render('privacy')(shell))));
  await writeFile('dist/404.html', notFoundMeta(render('notFound')(shell)));
  // Endereços do site antigo que o Google ainda conhece -> destino no site atual (relativo à base).
  // O GitHub Pages não faz 301 próprio: "/x" vira 301 para "/x/", que entrega esta página com
  // refresh imediato, tratado pelo Google como redirecionamento permanente.
  const base = process.env.VITE_BASE_PATH || '/';
  for (const [from, to] of Object.entries(legacyRedirects)) {
    const target = base + to;
    await mkdir(`dist/${from}`, { recursive: true });
    await writeFile(`dist/${from}/index.html`, `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"/><title>Pratic Limp</title>`
      + `<link rel="canonical" href="${site}${to}"/><meta http-equiv="refresh" content="0; url=${target}"/>`
      + `<script>location.replace(${JSON.stringify(target)}+location.hash)</script></head>`
      + `<body><a href="${target}">Continuar para o site da Pratic Limp</a></body></html>`);
  }
} finally { await server.close(); }
