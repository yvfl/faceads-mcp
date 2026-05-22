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
- `docs/` — 656 markdowns scrapados de developers.facebook.com (regerados via `npm run scrape`)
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

A pasta `docs/` é resultado de scrape do `developers.facebook.com`. Para atualizar:

```bash
npm run discover        # ~1h — descobre URLs do entrypoint
npm run scrape          # ~1h — baixa e converte para markdown
```

Não edite manualmente arquivos sob `docs/` (exceto `AGENTS.md` e `QUICK_REFERENCE.md`, que são curados). Eles serão sobrescritos no próximo scrape.

Se o scrape falhar com `detached frame` ou outros erros pontuais, use `npm run retry-errors` ou `npm run scrape:resume`.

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
