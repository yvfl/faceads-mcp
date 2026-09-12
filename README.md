# FB Marketing MCP

MCP Server para Facebook Marketing API - Documentação e Execução.

## Visão Geral

Este MCP (Model Context Protocol) permite que IAs:

1. **Consultem documentação** da Facebook Marketing API (643 arquivos, em inglês)
2. **Executem operações** na plataforma Meta Ads (campanhas, insights, audiências)

## Instalação

### Via npx (recomendado)

```json
{
  "mcpServers": {
    "fb-marketing-mcp": {
      "command": "npx",
      "args": ["-y", "fb-marketing-mcp"]
    }
  }
}
```

### Com execução habilitada

```json
{
  "mcpServers": {
    "fb-marketing-mcp": {
      "command": "npx",
      "args": ["-y", "fb-marketing-mcp"],
      "env": {
        "META_ACCESS_TOKEN": "seu_token_aqui"
      }
    }
  }
}
```

## Variáveis de Ambiente

| Variável | Obrigatório | Descrição |
|----------|-------------|-----------|
| `META_ACCESS_TOKEN` | Para execução | Token de acesso da API |
| `META_API_VERSION` | Não | Versão da API (default: v26.0) |

> **Nota**: As variáveis de ambiente são necessárias apenas para as tools de execução. A consulta de documentação funciona sem configuração.

### Multi-Account

Um token Meta pode ter acesso a múltiplas contas de anúncio. O fluxo recomendado:

1. `discover_ad_accounts` → lista todas as contas disponíveis
2. Passe `account_id: "act_XXXXX"` em cada chamada de tool que opera em nível de conta

Não é necessário configurar um `account_id` padrão — ele é passado explicitamente em cada chamada.

## Funcionalidades

### Tools de Consulta (sempre disponíveis)

| Tool | Descrição |
|------|-----------|
| `search_documentation` | Busca textual com sinônimos PT/EN |
| `get_document_by_path` | Obtém documento específico |
| `list_sections` | Lista seções da documentação |
| `get_endpoint_reference` | Referência de endpoint |
| `get_error_code_info` | Info sobre código de erro |
| `get_quick_reference` | Referência rápida |

### Tools de Execução (requerem API key)

#### Descoberta e Utilitários
- `discover_ad_accounts`, `list_facebook_pages`, `get_instagram_account`
- `list_pixels` - **NOVO** - Lista pixels da conta (necessário para conversões)
- `search_geolocation` - **NOVO** - Busca keys de localização para targeting

#### Campanhas
- `list_campaigns` (suporta `effective_status` filtering), `get_campaign`
- `create_campaign`, `update_campaign`, `pause_campaign`, `activate_campaign`

#### Ad Sets
- `list_adsets` (suporta `effective_status` filtering), `get_adset`
- `create_adset`, `update_adset`, `pause_adset`, `activate_adset`

#### Anúncios
- `list_ads`, `list_campaign_ads`, `get_ad`
- `create_ad`, `update_ad`, `pause_ad`, `activate_ad`

#### Criativos
- `list_creatives`, `get_creative`, `create_creative`
- `preview_creative` - Gera preview do criativo em diferentes posicionamentos
- `create_creative` aceita `creative_features_spec` para habilitar Advantage+ Creative / GenAI features (image_uncrop, text_generation, image_background_gen, etc.)

#### Ads em formatos especiais
- `create_threads_ad_set` - Wrapper de adset com placements de Threads configurados (instagram/stream + threads/threads_stream)
- `create_click_to_message_ad_set` - Wrapper de adset para Click-to-WhatsApp / Click-to-Messenger / Click-to-Instagram-Direct
- `create_partnership_ad_creative` - Criativo de Partnership Ad nos modos boost (FB ou IG) ou novo criativo com branded content

#### Assets (Mídia)
- `upload_image` - Upload de imagem para a conta de anúncios
- `upload_video` - Upload de vídeo (processamento assíncrono)
- `get_video_status` - Status de processamento do vídeo

#### Insights e Atribuição
- `get_account_insights`, `get_campaign_insights`, `get_adset_insights`, `get_ad_insights`
- `get_attribution_comparison` - Compara modelos de atribuição (All vs Incremental)
- `get_performance_summary` - **NOVO** - Resumo agregado com métricas por atribuição
- `list_campaign_ads_with_insights` - **NOVO** - Lista ads de campanha com métricas (resolve N+1)

#### Audiências
- `list_custom_audiences`, `create_custom_audience`, `get_reach_estimate`

#### Value Rules (Meta Andromeda)
- `create_value_rule_set`, `list_value_rule_sets`, `get_value_rule_set`
- `update_value_rule_set`, `delete_value_rule_set`

#### Budget Schedule
- `create_budget_schedule`, `get_budget_schedules`
- `update_budget_schedule`, `delete_budget_schedule`

#### Ad Labels
- `create_ad_label`, `list_ad_labels`

#### Tracking & Qualidade
- `get_dataset_quality` - Qualidade do dataset de eventos (CAPI)

#### API Customizada
- `execute_api` - Chamadas customizadas para endpoints sem tool específica

#### Contexto e Guias
- `get_skill` - Retorna conteúdo do SKILL.md (guia do gestor de tráfego)
- `get_playbook` - Retorna conteúdo do PLAYBOOK.md (regras de otimização)
- `get_andromeda` - Retorna conteúdo do ANDROMEDA.md (guia Meta Andromeda)

### Prompts Pré-configurados

| Prompt | Descrição |
|--------|-----------|
| `traffic_manager_mode` | Modo gestor de tráfego completo |
| `campaign_audit` | Auditoria de campanhas |
| `quick_optimization` | Otimização rápida |
| `create_campaign_guide` | Guia de criação de campanhas |
| `conversions_api_setup` | Configuração de CAPI |
| `audience_targeting_guide` | Guia de targeting |
| `pixel_setup` | Configuração de Pixel |
| `insights_reporting` | Relatórios de insights |

### Resources

Documentação e guias curados acessíveis via URI scheme:

```
fb-marketing-docs://docs/{path}      # Docs scrapados de developers.facebook.com
fb-marketing-docs://guides/{slug}    # Guias curados (skill, playbook, andromeda)
```

Exemplos:
- `fb-marketing-docs://docs/reference/ad-account/insights.md`
- `fb-marketing-docs://guides/skill`
- `fb-marketing-docs://guides/playbook`
- `fb-marketing-docs://guides/andromeda`

> Os guias também podem ser obtidos via tools `get_skill`, `get_playbook`, `get_andromeda` — preferir os Resources quando o cliente MCP suportar.

## Uso

### Consulta de documentação

```
Usuário: Como criar uma campanha de conversões?
IA: [Usa search_documentation] → Retorna documentação relevante
```

### Análise de performance

```
Usuário: Analise minhas campanhas dos últimos 7 dias
IA: [Usa get_account_insights com date_preset: "last_7d"]
```

### Criação de campanha

```
Usuário: Crie uma campanha de tráfego
IA: [Usa create_campaign com objective: "OUTCOME_TRAFFIC"]
```

### Fluxo completo para campanhas de conversões

```
1. create_campaign (objective: "OUTCOME_SALES")
2. list_pixels → obter pixel_id
3. search_geolocation → obter keys de localização corretos
4. create_adset (com promoted_object, targeting, advantage_audience)
5. create_creative
6. create_ad
```

> **Importante (desde a v24.0):** Ad sets com `advantage_audience=1` (padrão) requerem `age_min=18` e `age_max=65`. Para controle rígido de idade, use `advantage_audience=0`.

## Desenvolvimento

### Build

```bash
npm install
npm run build
```

### Executar localmente

```bash
npm start
```

### Usar código local no Cursor IDE

Para desenvolvimento e testes, configure o MCP para usar o código local em vez do pacote npm:

```json
{
  "mcpServers": {
    "fb-marketing-mcp": {
      "command": "node",
      "args": ["/caminho/absoluto/para/projeto/dist/index.js"],
      "env": {
        "META_ACCESS_TOKEN": "seu_token_aqui"
      }
    }
  }
}
```

> **Importante:** Após alterações no código TypeScript, execute `npm run build` e reinicie o MCP (Reload MCP Servers) para que as mudanças tenham efeito.

### Scripts de coleta da documentação (manutenção)

```bash
npm run discover        # ~5s  — lista as URLs a partir da árvore de navegação do site
npm run scrape          # ~30min — baixa cada página em markdown e grava docs/
npm run scrape:resume   # retoma a coleta e refaz só as páginas que deram erro
```

A Meta serve a documentação em markdown quando o request manda `Accept: text/markdown`,
então a coleta é feita com `fetch` simples — sem browser. O conteúdo vem em inglês;
a busca do MCP tem sinônimos PT/EN para compensar.

## Estrutura do Projeto

```
├── src/
│   ├── index.ts          # Entry point
│   ├── docs-tools.ts     # Tools de documentação
│   ├── api-tools.ts      # Tools de execução
│   ├── meta-client.ts    # Cliente da API Meta
│   ├── resources.ts      # Resources (URI)
│   ├── prompts.ts        # Prompts pré-configurados
│   └── utils/
│       ├── config.ts     # Configuração
│       ├── fileLoader.ts # Carregamento de arquivos
│       └── search.ts     # Sistema de busca
├── docs/                 # 643 arquivos de documentação
├── scripts/              # Coleta da documentação (discover + scrape)
├── SKILL.md              # Skill para ClawdBots
├── ANDROMEDA.md           # Guia oficial Meta Andromeda (estratégia + técnico)
└── PLAYBOOK.md            # Regras de negócio e otimização
```

## Documentação Incluída

A pasta `docs/` contém 643 arquivos de documentação:

- **insights/** - API de Insights e métricas
- **audiences/** - Audiências e targeting
- **conversions-api/** - Conversions API (CAPI)
- **catalog/** - Catálogo de produtos
- **get-started/** - Primeiros passos
- **guides/** - Guias de recursos
- **reference/** - Referência técnica completa

## Documentação de Estratégia

| Arquivo | Descrição |
|---------|-----------|
| `SKILL.md` | Instruções de skill para agentes IA usarem o MCP como gestor de tráfego |
| `ANDROMEDA.md` | Guia oficial Meta Andromeda — estratégia + referências técnicas da API |
| `PLAYBOOK.md` | Regras de negócio, thresholds, fluxos de diagnóstico e otimização |

## Licença

MIT
