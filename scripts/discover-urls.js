import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ENTRYPOINT = 'https://developers.facebook.com/documentation/ads-commerce/marketing-api';
const URL_PATTERN = /^\/documentation\/ads-commerce\/marketing-api/;
const MAX_DEPTH = 3;
const DELAY_MS = 400;
const NAV_TIMEOUT_MS = 25000;
const PAGE_RECYCLE_EVERY = 75; // recria a Page periodicamente p/ evitar leaks/detached frames
const PROGRESS_FLUSH_EVERY = 25; // salva JSON parcial e flusha log a cada N visitas
const USER_AGENT = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

const OUTPUT_PATH = path.join(__dirname, '..', 'discovered-urls.json');
const ERRORS_PATH = path.join(__dirname, '..', 'discover-errors.json');

function log(msg) {
  process.stdout.write(msg + '\n');
}

// Função para extrair links da página atual
async function extractLinks(page) {
  return page.evaluate((patternSource) => {
    const pattern = new RegExp(patternSource);
    const links = Array.from(document.querySelectorAll('a[href^="/documentation/ads-commerce/marketing-api"]'));
    return links.map(a => {
      const href = a.getAttribute('href');
      const cleanPath = href.split('#')[0].split('?')[0]; // Remove anchors e query
      return {
        name: a.textContent.trim(),
        path: cleanPath,
        link: `https://developers.facebook.com${cleanPath}`
      };
    }).filter(l => l.path && l.name && pattern.test(l.path));
  }, URL_PATTERN.source);
}

async function newConfiguredPage(browser) {
  const page = await browser.newPage();
  await page.setUserAgent(USER_AGENT);
  await page.setViewport({ width: 1920, height: 1080 });
  // Bloqueia recursos pesados — só precisamos do HTML para extrair <a>
  await page.setRequestInterception(true);
  page.on('request', (req) => {
    const type = req.resourceType();
    if (type === 'image' || type === 'media' || type === 'font' || type === 'stylesheet') {
      req.abort();
    } else {
      req.continue();
    }
  });
  return page;
}

function flushProgress(allLinks, errors) {
  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(Array.from(allLinks.values()), null, 2));
  if (errors.length > 0) {
    fs.writeFileSync(ERRORS_PATH, JSON.stringify(errors, null, 2));
  }
}

async function discoverUrls() {
  log('🚀 Iniciando descoberta de URLs...');
  log(`📍 Entrypoint: ${ENTRYPOINT}`);
  log(`📊 Profundidade máxima: ${MAX_DEPTH}`);
  log('');

  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  let page = await newConfiguredPage(browser);

  const visited = new Set();
  const allLinks = new Map();
  const errors = [];
  const queue = [{ url: ENTRYPOINT, depth: 0 }];

  let processedCount = 0;
  let sincePageRecycle = 0;

  while (queue.length > 0) {
    const { url, depth } = queue.shift();
    const normalizedUrl = url.split('#')[0].split('?')[0];

    if (visited.has(normalizedUrl) || depth > MAX_DEPTH) continue;
    visited.add(normalizedUrl);

    processedCount++;
    sincePageRecycle++;

    // Recicla a Page periodicamente — evita acúmulo de listeners/frames detached
    if (sincePageRecycle >= PAGE_RECYCLE_EVERY) {
      try { await page.close(); } catch {}
      page = await newConfiguredPage(browser);
      sincePageRecycle = 0;
      log(`    🔄 Page reciclada após ${PAGE_RECYCLE_EVERY} navegações`);
    }

    try {
      log(`[${processedCount}] [Depth ${depth}] Navegando: ${normalizedUrl}`);

      await page.goto(normalizedUrl, {
        waitUntil: 'domcontentloaded',
        timeout: NAV_TIMEOUT_MS
      });
      await new Promise((resolve) => setTimeout(resolve, DELAY_MS));

      const links = await extractLinks(page);
      let newLinksCount = 0;

      for (const link of links) {
        if (!allLinks.has(link.path)) {
          allLinks.set(link.path, link);
          newLinksCount++;
          if (depth < MAX_DEPTH && !visited.has(link.link)) {
            queue.push({ url: link.link, depth: depth + 1 });
          }
        }
      }

      log(`    ↳ Encontrados: ${links.length} links, Novos: ${newLinksCount}, Total único: ${allLinks.size}, Queue: ${queue.length}`);
    } catch (error) {
      log(`    ❌ Erro: ${error.message}`);
      errors.push({ url: normalizedUrl, error: error.message });

      // detached frame / target closed → recria a Page e segue
      if (/detached|Target closed|Session closed/i.test(error.message)) {
        try { await page.close(); } catch {}
        page = await newConfiguredPage(browser);
        sincePageRecycle = 0;
        log('    🔄 Page recriada após erro de frame detached');
      }
    }

    if (processedCount % PROGRESS_FLUSH_EVERY === 0) {
      flushProgress(allLinks, errors);
    }
  }

  flushProgress(allLinks, errors);
  await browser.close();

  log('');
  log('✅ Descoberta finalizada!');
  log(`📊 Páginas visitadas: ${visited.size}`);
  log(`🔗 URLs únicas descobertas: ${allLinks.size}`);
  log(`❌ Erros: ${errors.length}`);

  return {
    links: Array.from(allLinks.values()),
    errors,
    stats: {
      pagesVisited: visited.size,
      uniqueUrls: allLinks.size,
      errorsCount: errors.length
    }
  };
}

// Função para comparar com baseline
function compareWithBaseline(discovered) {
  const baselinePath = path.join(__dirname, '..', 'extracted-links.json');
  
  if (!fs.existsSync(baselinePath)) {
    log('⚠️  Baseline (extracted-links.json) não encontrado. Pulando comparação.');
    return;
  }

  const baseline = JSON.parse(fs.readFileSync(baselinePath, 'utf-8'));
  const baselinePaths = new Set(baseline.map(l => l.path));
  const discoveredPaths = new Set(discovered.map(l => l.path));

  const missing = [...baselinePaths].filter(p => !discoveredPaths.has(p));
  const newUrls = [...discoveredPaths].filter(p => !baselinePaths.has(p));

  log('');
  log('📊 Comparação com baseline:');
  log(`   Baseline: ${baselinePaths.size} URLs`);
  log(`   Descobertas: ${discoveredPaths.size} URLs`);
  log(`   Faltando no descoberto: ${missing.length}`);
  log(`   Novas (não no baseline): ${newUrls.length}`);

  if (missing.length > 0 && missing.length <= 20) {
    log('');
    log('   URLs faltando:');
    missing.slice(0, 20).forEach(p => console.log(`     - ${p}`));
  }

  if (newUrls.length > 0 && newUrls.length <= 20) {
    log('');
    log('   URLs novas:');
    newUrls.slice(0, 20).forEach(p => console.log(`     - ${p}`));
  }

  return { missing, newUrls };
}

async function main() {
  const startTime = Date.now();

  const result = await discoverUrls();
  log(`💾 Salvo em: ${OUTPUT_PATH}`);
  if (result.errors.length > 0) {
    log(`💾 Erros salvos em: ${ERRORS_PATH}`);
  }

  compareWithBaseline(result.links);

  const elapsed = ((Date.now() - startTime) / 1000 / 60).toFixed(2);
  log('');
  log(`⏱️  Tempo total: ${elapsed} minutos`);
}

main().catch((err) => {
  log(`💥 Erro fatal: ${err.stack || err.message || err}`);
  process.exit(1);
});
