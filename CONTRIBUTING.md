# Contribuindo

Obrigado pelo interesse em contribuir com o `fb-marketing-mcp`. Este guia cobre o setup local, o fluxo de PR e os pontos importantes a saber antes de mexer em código ou documentação.

## Setup

```bash
git clone https://github.com/yvfl/faceads-mcp.git
cd faceads-mcp
npm install
cp .env.example .env   # ajustar valores
npm run build
```

Requer Node 18+.

### Rodar localmente

```bash
npm start                 # stdio (modo MCP padrão)
npm run start:http        # HTTP (porta 3000)
npm run dev               # tsc --watch para desenvolvimento
```

Para conectar o build local em um cliente MCP (ex: Cursor, Claude Desktop), aponte o `command` para `node` e `args` para o caminho absoluto de `dist/index.js`. Exemplo no README.

## Estrutura

- `src/api-tools.ts` — 57 tools de execução da Meta Marketing API
- `src/docs-tools.ts` — 6 tools de consulta na documentação local
- `src/meta-client.ts` — cliente HTTP da Graph API
- `src/resources.ts` — recursos MCP (URI scheme)
- `src/prompts.ts` — prompts pré-configurados
- `docs/` — 643 markdowns da documentação da Meta (regerados via `npm run scrape`) mais alguns arquivos curados (AGENTS.md, QUICK_REFERENCE.md)
- `scripts/` — scrapers e ferramentas de manutenção

## Fluxo de PR

1. Abrir uma issue antes de mudanças grandes, para alinhar escopo
2. Criar branch a partir de `main`
3. Commits pequenos, com mensagens descrevendo o porquê (não só o quê)
4. Garantir que `npm run build` passa sem erros
5. Abrir PR descrevendo: o que mudou, por que, e como testar
6. Aguardar revisão

### Mensagens de commit

Não há convenção forçada (sem semantic-release), mas siga o estilo do histórico:
- Verbo em português ou inglês, primeira letra maiúscula
- Descrição do "porquê" no corpo quando a mudança não for óbvia

## Adicionar uma nova tool API

1. Definir o JSON Schema em `src/api-tools.ts` (no array `apiTools`)
2. Adicionar o handler no `switch` correspondente
3. Adicionar à lista de tools no `README.md`
4. Se o endpoint for novo, validar parâmetros e formato de retorno contra `docs/reference/...md`

## Atualizar a documentação local (`docs/`)

A pasta `docs/` vem de `developers.facebook.com`. O site serve cada página em markdown
quando o request manda `Accept: text/markdown`, e embute a árvore de navegação como JSON
no HTML — os dois scripts usam só `fetch`, sem browser.

```bash
npm run discover        # ~5s  — monta discovered-urls.json a partir da nav do site
npm run scrape          # ~30min — baixa em markdown, grava docs/ e url-index.json
npm run scrape:resume   # refaz só as páginas que deram erro de rede ou 5xx
```

O que cada fase faz:

1. **discover** une as URLs da nav com as da coleta anterior, para não perder as páginas
   de *edge* da referência que não aparecem no menu. Aborta se a nav vier truncada, em vez
   de gravar um índice curto que apagaria metade das docs.
2. **scrape** guarda o markdown cru em `.scrape-cache/` (resumível), descarta soft-404
   (path inexistente devolve 200 com HTML), decodifica entidades, reescreve os links
   internos para caminhos aceitos por `get_document_by_path` e só regrava o que mudou.
   Ao final apaga de `docs/` o que saiu da documentação e escreve `scrape-report.json`.

Não edite manualmente arquivos sob `docs/`: eles são sobrescritos na próxima coleta.

Páginas que existem no site mas falham no endpoint markdown (HTTP 500) ficam em
`url-index.json`, na lista `unavailable`. A descoberta seguinte as inclui de novo e a
limpeza não toca nos arquivos delas. Se uma dessas páginas tiver versão anterior em
`docs/`, marque o arquivo com `stale: true` no frontmatter e um aviso no topo: ele fica
protegido até a página voltar. O relatório completo de cada rodada, com os paths sem
markdown, sai em `scrape-report.json` (não versionado).

## Estilo de código

- TypeScript strict
- Sem comentários óbvios — preferir nomes claros a comentários narrando o quê
- Comentários só quando explicam o **porquê** (invariantes, workarounds, decisões não óbvias)
- Sem dependências novas sem discussão prévia

## Reportando bugs

Abra uma issue com:
- Versão do Node, sistema operacional
- Como reproduzir (idealmente com payload de input)
- Saída esperada vs observada
- Stack trace ou log relevante

## Segurança

Tokens da API Meta são sensíveis. Nunca commite `.env`, `META_ACCESS_TOKEN`, ou IDs de contas reais em testes/exemplos — use `act_123456789` ou similar como placeholder.

Para reportar vulnerabilidades, abra uma issue privada ou contato direto com os mantenedores.
