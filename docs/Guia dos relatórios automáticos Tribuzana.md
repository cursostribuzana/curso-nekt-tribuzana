# Guia dos relatórios automáticos Tribuzana

Nov 28, 2026 · @Cursos Tribuzana

## Visão geral

São dois templates de Google Slides: o **mensal**, com 10 slides, e o **semanal**, com 6. Cada informação variável aparece como `{{variavel}}`. O sistema copia o template, troca cada variável pelo valor certo e devolve um relatório pronto por cliente e período.

Os valores vêm de três fontes:

- **Números (dados):** uma consulta SQL por relatório no Supabase devolve todas as variáveis numéricas já formatadas em pt-BR (veja a seção "Como gerar os valores").
- **Textos de análise (IA):** as variáveis que começam com `ia_` são escritas pela IA a partir do resultado da consulta, respeitando os limites de caracteres de cada caixa.
- **Gráficos (imagens):** as variáveis que começam com `grafico_` ficam em caixas tracejadas. O sistema gera uma imagem PNG e substitui a caixa inteira por ela.

| Relatório | Quando gerar | Período | Comparação | Slides | Variáveis |
| --- | --- | --- | --- | --- | --- |
| Mensal | 1º dia útil do mês | mês anterior completo (dia 1 ao último dia) | mês antes dele | 10 | 138 no total: 123 de dados, 12 de IA e 3 de gráfico |
| Semanal | toda segunda-feira | semana anterior, de segunda a domingo | semana anterior a ela, mais um histórico de 4 semanas | 6 | 72 no total: 61 de dados, 9 de IA e 2 de gráfico |

A identidade visual usa as cores da logo Tribuzana: turquesa `#00C7CC` como acento e azul-marinho `#343466` como base escura, sobre os neutros do manual (`#FAF9F7`, `#F0EFED` e grafite `#1A1A19`). Do manual vêm também as regras de composição:

- muito respiro;
- títulos em duas cores (grafite e cinza);
- um único ponto quadrado turquesa fechando o título de cada slide;
- tags em cápsula;
- grade de quadrados que se dissolve, usada na capa.

A fonte é a **Inter**, já disponível no Google Slides. O manual pede Switzer nos títulos, mas ela não existe no Google Slides, então usei a Inter em negrito.

## Convenções das variáveis

Toda variável segue o formato `{{nome_em_snake_case}}`: sem acentos, sem espaços, entre chaves duplas. A troca no template acontece por texto exato, então o nome precisa bater letra por letra.

| Prefixo | Significado | Exemplo |
| --- | --- | --- |
| `gads_` | Google Ads | `{{gads_investimento}}` |
| `meta_` | Meta Ads | `{{meta_cpa}}` |
| `total_` | Google Ads e Meta Ads somados | `{{total_conversoes}}` |
| `site_` | Google Analytics 4 | `{{site_sessoes}}` |
| `org_` | Google Search Console (busca orgânica) | `{{org_cliques}}` |
| `s0_` a `s3_` | semanas do comparativo: s0 é a semana do relatório, s1 a anterior, e assim por diante | `{{s2_cpa}}` |
| `canal_N_`, `consulta_N_`, `campanha_N_` | posição N num ranking (top 5 ou top 3) | `{{consulta_1_termo}}` |
| `ia_` | texto escrito pela IA | `{{ia_resumo_executivo}}` |
| `grafico_` | caixa que será trocada por uma imagem | `{{grafico_semanas}}` |
| sufixo `_var` | variação em relação ao período anterior | `{{total_cpa_var}}` |

**Formatos (já aplicados pela consulta SQL):**

| Tipo | Formato | Exemplo |
| --- | --- | --- |
| Dinheiro | `R$` + milhar com ponto e duas casas com vírgula | R$ 2.938,66 |
| Inteiro | milhar com ponto | 124.700 |
| Percentual (CTR, engajamento, participação) | uma casa decimal | 43,3% |
| Posição média | uma casa decimal | 12,7 |
| Duração | minutos e segundos | 03:44 |
| Variação | seta + percentual relativo | ▲ 40,1% / ▼ 4,2% / = 0,0% |
| Variação da posição | seta + diferença absoluta | ▼ 0,2 |

**Regras de leitura:**

- A seta mostra apenas a direção do número, não se ele melhorou ou piorou. Em CPA, CPC e CPM, ▲ é ruim. Na posição média, ▼ é bom, porque o site subiu no Google. Os slides e os textos da IA explicam isso ao cliente.
- As setas têm uma cor só (azul-marinho). A substituição do Google Slides troca o texto, mas não a cor.
- Quando falta um dado (sem investimento, divisão por zero ou período anterior vazio), o valor vira um traço: **—**.
- Uma variável nunca pode ficar sem valor. Se algo não for preenchido, o cliente verá `{{...}}` no relatório. O checklist no fim do guia confere isso.

## Como gerar os valores

Cada relatório tem uma consulta pronta que devolve **todas** as variáveis de dados do template em duas colunas: `variavel` e `valor`, este já formatado. Os arquivos são `mensal.sql` e `semanal.sql` e foram entregues junto com este guia. As duas consultas foram testadas no projeto Supabase "Curso Tribuzana Nekt" com os dados da Conexorama.

| Consulta | Parâmetros (bloco `p`, no topo) | Linhas devolvidas | Tabelas lidas |
| --- | --- | --- | --- |
| `mensal.sql` | `cliente_id` e uma data do mês do relatório; qualquer dia vira o dia 1 | 127 (o template usa 123) | `ads_campanhas_diario`, `ads_clientes`, `ga4_visao_geral`, `ga4_origem_trafego`, `gsc_diario`, `gsc_consultas` |
| `semanal.sql` | `cliente_id` e uma data da semana do relatório; qualquer dia vira a segunda-feira | 103 (o template usa 61; o restante fica disponível para a IA) | `ads_campanhas_diario`, `ads_clientes`, `ga4_visao_geral`, `gsc_diario` |

Como usar no sistema:

1. Troque `'conexorama'` pelo `cliente_id` do cliente, igual ao da tabela `ads_clientes`. Hoje existem `tribuzana` e `conexorama`.
2. Troque a data. No **mensal**, use o 1º dia do mês que o relatório cobre; ao gerar em 01/12, isso é `2026-11-01`. No **semanal**, use a segunda-feira da semana que terminou; ao gerar na segunda 30/11, isso é `2026-11-23`.
3. Rode a consulta e transforme o resultado num dicionário `{variavel: valor}`. Esse dicionário alimenta tanto a troca de texto no Slides quanto o prompt da IA.

Cálculos que importam:

- **CTR** = cliques ÷ impressões. **CPC** = investimento ÷ cliques. **CPM** = investimento × 1000 ÷ impressões. **CPA** (custo por conversão) = investimento ÷ conversões. Todos são recalculados a partir das somas do período, nunca pela média das taxas diárias.
- **Posição média** (Search Console) = soma de `posicao_x_impressoes` ÷ soma de impressões, ou seja, ponderada pelas impressões.
- **Site:** usamos sessões e novos usuários porque dá para somá-los entre dias sem erro. Somar usuários ativos diários contaria a mesma pessoa várias vezes.
- **Rankings:** o top 5 de origens e mídias é ordenado por sessões. O top 5 de buscas é ordenado por cliques e, em caso de empate, por impressões. O top 3 de campanhas é ordenado por conversões e entra só campanha com investimento maior que zero. Se houver menos itens que o ranking, as posições que sobrarem viram —.

## Relatório mensal: variáveis por slide

O mensal tem 10 slides. O rodapé de todos os slides internos usa `{{cliente_nome}}` e `{{periodo_label}}`. Onde aparece `<p>`, leia `gads`, `meta` ou `total`. Onde aparece `N`, leia a posição no ranking.

| # | Slide | Variáveis de dados | IA e gráfico |
| --- | --- | --- | --- |
| 1 | Capa | `cliente_nome`, `periodo_label` (ex.: outubro de 2026), `periodo_inicio`, `periodo_fim`, `data_geracao` | — |
| 2 | Resumo executivo | `periodo_anterior_label`; 4 cartões com valor e `_var`: `total_investimento`, `total_conversoes`, `total_cpa`, `site_sessoes` | `ia_resumo_executivo` |
| 3 | Mídias no mês (tabela) | linhas Google Ads, Meta Ads e Total. Colunas, cada uma com valor e `_var`: `<p>_investimento`, `<p>_impressoes`, `<p>_cliques`, `<p>_ctr`, `<p>_conversoes`, `<p>_cpa`. Mais `gads_participacao` e `meta_participacao` (fatia do investimento); na linha Total, a participação já é fixa em 100% | `grafico_midias_investimento`, `ia_analise_midias` |
| 4 | Google Ads | `gads_participacao`. Cartões grandes: `gads_investimento`, `gads_cliques`, `gads_conversoes`, `gads_cpa`. Cartões pequenos: `gads_impressoes`, `gads_ctr`, `gads_cpc`, `gads_cpm`. Todos com `_var` | `grafico_google_ads_diario`, `ia_analise_google_ads` |
| 5 | Meta Ads | igual ao slide 4, com o prefixo `meta_` | `grafico_meta_ads_diario`, `ia_analise_meta_ads` |
| 6 | Site (GA4) | 5 cartões com `_var`: `site_sessoes`, `site_novos_usuarios`, `site_visualizacoes`, `site_taxa_engajamento`, `site_duracao_media`. Tabela top 5 (N = 1 a 5): `canal_N_nome` (origem / mídia), `canal_N_sessoes`, `canal_N_engajamento` | `ia_analise_site` |
| 7 | Busca orgânica (Search Console) | 4 cartões com `_var`: `org_cliques`, `org_impressoes`, `org_ctr`, `org_posicao`. Tabela top 5: `consulta_N_termo`, `consulta_N_cliques`, `consulta_N_impressoes`, `consulta_N_posicao` | `ia_analise_organico` |
| 8 | Campanhas em destaque | N = 1 a 3: `campanha_N_nome`, `campanha_N_plataforma` (Google Ads ou Meta Ads), `campanha_N_investimento`, `campanha_N_conversoes`, `campanha_N_cpa`, `campanha_N_ctr` | `ia_campanha_N_comentario`, um por campanha |
| 9 | Problemas e sugestões | — | `ia_problemas`, `ia_sugestoes` |
| 10 | Próximos passos | — | `ia_proximos_passos` |

O slide "Mídias contra as metas" ficou como **Mídias no mês**, comparando com o mês anterior, porque ainda não existe tabela de metas. A seção final explica como incluir as metas depois.

## Relatório semanal: variáveis por slide

O semanal tem 6 slides. O rodapé usa `{{cliente_nome}}` e `{{semana_label}}`. As variáveis de números têm os mesmos nomes do mensal, então o mesmo código de preenchimento atende os dois relatórios. A diferença é o período: aqui é a semana, comparada à anterior.

| # | Slide | Variáveis de dados | IA e gráfico |
| --- | --- | --- | --- |
| 1 | Capa | `cliente_nome`, `semana_label` (ex.: 19 a 25 out 2026), `semana_inicio`, `semana_fim`, `data_geracao` | — |
| 2 | A semana em números | 6 cartões com `_var`: `total_investimento`, `total_conversoes`, `total_cpa`, `total_cliques`, `site_sessoes`, `org_cliques`. Quadro por plataforma, com `_var`: `gads_investimento`, `gads_conversoes`, `gads_cpa`, `meta_investimento`, `meta_conversoes`, `meta_cpa` | `ia_semana_resumo` |
| 3 | Comparativo das últimas 4 semanas | colunas `s3` → `s0`, com a semana atual em destaque: `sN_label` (ex.: 19/10–25/10), `sN_investimento`, `sN_conversoes`, `sN_cpa`, `sN_cliques`, `sN_ctr`, `sN_sessoes`, `sN_org_cliques` | `grafico_semanas`, `ia_comparativo` |
| 4 | Próxima semana · o que esperamos | — | `ia_tendencia`, `ia_expectativa_investimento`, `ia_expectativa_conversoes`, `ia_expectativa_cpa`, `grafico_tendencia` |
| 5 | Destaques e pontos de atenção | — | `ia_destaques`, `ia_pontos_atencao` |
| 6 | Ações da semana | — | `ia_acoes_semana` |

A consulta semanal também devolve métricas que não aparecem nos slides, como CTR, CPC, CPM, engajamento e posição. Envie todas para a IA, porque elas ajudam na análise de tendência.

## Textos da IA

O Google Slides **não diminui o texto** para caber na caixa: o que passar do limite vaza para fora. Por isso cada variável `ia_` tem um limite de caracteres. Os limites foram testados preenchendo os templates com textos do tamanho máximo. O sistema deve conferir o tamanho e, se passar, pedir que a IA reescreva mais curto. Nunca corte o texto no meio.

| Variável | Relatório | Máx. caracteres | Formato |
| --- | --- | --- | --- |
| `ia_resumo_executivo` | mensal | 650 | 1 parágrafo |
| `ia_analise_midias` | mensal | 300 | 1 parágrafo |
| `ia_analise_google_ads`, `ia_analise_meta_ads` | mensal | 280 | 1 parágrafo |
| `ia_analise_site`, `ia_analise_organico` | mensal | 500 | 1 parágrafo |
| `ia_campanha_1_comentario` a `_3_` | mensal | 200 | 1 a 2 frases |
| `ia_problemas`, `ia_sugestoes` | mensal | 600 | até 5 itens, cada um em uma linha começando com "• " |
| `ia_proximos_passos` | mensal | 700 | até 6 itens numerados ("1. ") |
| `ia_semana_resumo` | semanal | 200 | 1 frase |
| `ia_comparativo` | semanal | 220 | 1 a 2 frases |
| `ia_tendencia` | semanal | 650 | até 2 parágrafos, separados por uma linha em branco |
| `ia_expectativa_investimento`, `_conversoes`, `_cpa` | semanal | 35 | direção + faixa, ex.: "↗ Leve alta · 125 a 135" |
| `ia_destaques`, `ia_pontos_atencao` | semanal | 600 | até 5 itens com "• " |
| `ia_acoes_semana` | semanal | 600 | até 5 itens numerados ("1. ") |

As quebras de linha são `\n` no texto. Na troca, o Google Slides transforma cada `\n` num parágrafo novo com o mesmo estilo. Não use markdown (`**`, `#`), porque ele aparece literalmente no slide.

**Prompt base** (enviar junto com o dicionário de valores da consulta SQL, inclusive as métricas que não aparecem nos slides):

```markdown
Você é analista de mídia paga da agência Tribuzana e escreve o relatório {mensal|semanal} do cliente {cliente_nome}, período {periodo_label|semana_label}.
Use SOMENTE os números do JSON abaixo. Não invente dados, metas nem causas que não estejam nos números.
Leitura das variações: ▲/▼ indicam só a direção. Em CPA, CPC e CPM, subir é ruim. Na posição média, descer é bom. "—" significa sem dado.
Tom: português do Brasil, claro, direto, para o dono do negócio. Explique siglas na primeira vez (CPA = custo por conversão). Sem jargão, sem emojis, sem markdown.
Cite pelo menos um número em cada análise. Recomendações precisam ser ações concretas (o que, onde e quando).
Responda APENAS com um JSON com estas chaves e limites de caracteres: {lista de variáveis ia_ e limites da tabela}.
Itens de lista: uma linha por item, separados por \n, começando com "• " ou "1. ".

DADOS: {json com variavel: valor}
```

No semanal, peça que `ia_tendencia` e `ia_expectativa_*` se baseiem nas 4 semanas (`s0` a `s3`) e que digam claramente que são uma expectativa, não uma garantia.

## Gráficos

Cada gráfico é uma caixa tracejada cinza com o nome da variável e o tamanho sugerido em pixels. O sistema gera um PNG e chama `replaceAllShapesWithImage`: a caixa some e a imagem ocupa exatamente o mesmo lugar. Gere a imagem na mesma proporção da caixa, porque assim ela não fica com faixas vazias.

| Variável | Slide | Proporção e tamanho | O que mostrar |
| --- | --- | --- | --- |
| `grafico_midias_investimento` | mensal 3 | 3:1 · 1800×600 px | barras agrupadas por plataforma: investimento do mês anterior × mês atual (opcional: conversões como linha) |
| `grafico_google_ads_diario` | mensal 4 | 10:3 · 2000×600 px | investimento por dia em barras + conversões por dia em linha (eixo duplo) |
| `grafico_meta_ads_diario` | mensal 5 | 10:3 · 2000×600 px | igual ao anterior, só com Meta Ads |
| `grafico_semanas` | semanal 3 | 1,26:1 · 1260×1000 px | investimento (barras) e conversões (linha) nas últimas 8 semanas |
| `grafico_tendencia` | semanal 4 | 2,53:1 · 1520×600 px | conversões por semana com a próxima semana tracejada, usando o valor central de `ia_expectativa_conversoes` |

Padrão visual para os gráficos:

- Fundo `#F0EFED` ou transparente.
- Barras em azul-marinho `#343466`. O período anterior fica em `#C9C9DD`.
- Linhas em turquesa `#00C7CC`.
- Textos e eixos em cinza `#8C8B88`, com fonte Inter.
- Sem título dentro da imagem, porque o slide já tem um.

Os dados diários saem de `ads_campanhas_diario`, agrupados por `data` e `plataforma`.

A API do Google Slides busca a imagem por URL pública. Portanto, o PNG precisa estar acessível na hora da troca: um link temporário do Supabase Storage ou do Google Drive serve. Se um gráfico não puder ser gerado, apague a caixa com `deleteObject` em vez de deixar o placeholder.

## Passo a passo do sistema

Cada relatório sai em 7 passos, usando a API do Google Drive (cópia) e a do Google Slides (`presentations.batchUpdate`). Funciona igual no n8n, num script ou numa Edge Function.

1. **Calcular o período.** No mensal, gerado no 1º dia útil, use o mês anterior. No semanal, gerado na segunda-feira, use a segunda-feira da semana anterior.
2. **Buscar os dados.** Rode `mensal.sql` ou `semanal.sql` com o `cliente_id` e a data. Monte o dicionário `{variavel: valor}`.
3. **Gerar os textos.** Envie o dicionário e o prompt base para a IA. Valide o JSON devolvido: todas as chaves `ia_` presentes e cada uma dentro do limite. Se falhar, peça de novo.
4. **Gerar os gráficos.** Crie os PNGs e publique-os numa URL temporária.
5. **Copiar o template.** Use Drive `files.copy` com um nome como "Relatório mensal · Conexorama · outubro de 2026" e salve na pasta do cliente. Nunca edite o template original.
6. **Preencher.** Faça um único `batchUpdate` na cópia contendo: um `replaceAllText` por variável (`containsText.text = "{{nome}}"`, `matchCase: true`) e um `replaceAllShapesWithImage` por gráfico (`containsText.text = "{{grafico_...}}"`, `imageReplaceMethod: CENTER_INSIDE`).
7. **Conferir e enviar.** Releia a apresentação (`presentations.get`) e procure qualquer `{{` restante. Se encontrar, não envie o relatório e avise a equipe.

Exemplo de cada tipo de pedido do passo 6:

```json
{"requests": [
  {"replaceAllText": {"containsText": {"text": "{{total_investimento}}", "matchCase": true}, "replaceText": "R$ 2.938,66"}},
  {"replaceAllText": {"containsText": {"text": "{{ia_resumo_executivo}}", "matchCase": true}, "replaceText": "Outubro fechou com 548 conversões..."}},
  {"replaceAllShapesWithImage": {"containsText": {"text": "{{grafico_google_ads_diario}}", "matchCase": true}, "imageUrl": "https://.../gads.png", "imageReplaceMethod": "CENTER_INSIDE"}}
]}
```

**Atenção à ordem:** `{{gads_cpa}}` e `{{gads_cpa_var}}` são textos diferentes e a troca usa o texto exato com as chaves, então não há conflito entre eles. Os gráficos, porém, devem ser trocados antes de qualquer outra coisa ou na mesma chamada, porque a caixa é localizada pelo próprio texto `{{grafico_...}}`.

**Checklist antes de enviar ao cliente**

- [ ] Nenhum `{{` restante na apresentação
- [ ] Período da capa confere com o pedido (mês ou semana certa)
- [ ] Dados atualizados até o último dia do período (veja `ultima_data` em `ads_clientes`)
- [ ] Textos da IA citam números que batem com os cartões do mesmo slide
- [ ] Nenhuma caixa de texto vazando (passe os slides rapidamente na grade do Google Slides)
- [ ] Gráficos no lugar das caixas tracejadas

## Pontos de atenção nos dados

Na revisão do Supabase (em 28/11/2026), quatro pontos afetam o que os relatórios vão mostrar:

| Ponto | O que foi visto | Efeito no relatório | Sugestão |
| --- | --- | --- | --- |
| Sincronização parada | Os dados de Ads vão até 30 e 31/10. GA4 e Search Console vão até 06/11. O Meta Ads da Tribuzana termina em 07/09 | o mensal de novembro e os semanais recentes sairiam vazios ou com — | verificar os pipelines da Nekt antes de ligar a automação |
| Valor de conversão | no Google Ads, `valor_conversoes` = `conversoes`; no Meta Ads, o valor é zero | ROAS não é confiável, por isso os templates usam CPA | se algum cliente vender online, enviar o valor real e incluir ROAS depois |
| Metas | não existe tabela de metas | o slide de mídias compara com o mês anterior | ver a proposta abaixo |
| Nomes longos | nomes de campanha passam de 60 caracteres e nomes de cliente de 40 | o texto quebra em mais linhas e pode vazar | encurtar no SQL (`left(nome, 60)`) ou usar nomes amigáveis |

**Para incluir metas depois:** criar uma tabela `metas`, com uma linha por cliente, mês e plataforma, e colunas `investimento_meta`, `conversoes_meta` e `cpa_meta`. A consulta mensal ganharia variáveis `<p>_conversoes_meta` e `<p>_atingimento` (percentual da meta), e o slide 3 voltaria a se chamar "Mídias contra as metas". Nada foi criado no Supabase: isso depende da sua aprovação.

**Fontes:** o manual pede Switzer nos títulos, mas o Google Slides não tem essa fonte. Os templates usam Inter em tudo: negrito nos títulos e regular no texto.
