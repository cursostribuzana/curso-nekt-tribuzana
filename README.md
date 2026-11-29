# Dashboard Tribuzana

Painel web da agência de mídia paga Tribuzana: lê do Supabase os dados de Google Ads,
Meta Ads, GA4 e Search Console sincronizados pela Nekt.

**Situação:** painel completo (Fases 0 a 7). Na fase de qualidade (8), falta publicar na Vercel.

## Configurações

`/configuracoes` (admin e agência): dados e logo de cada cliente, verbas e metas com vigência por
mês e tipo de conversão de cada campanha. A sugestão pelo nome só é gravada quando alguém salva.
O admin também ativa clientes novos e informa o modelo de IA usado nos relatórios.

## Usuários e convites

Não há serviço de e-mail. Em `/admin/usuarios`, o admin cria o convite e o painel mostra um
**link para copiar e enviar**; ao abrir, a pessoa cria a própria senha.

- Exige `SUPABASE_SERVICE_ROLE_KEY` no servidor.
- O link vale uma vez. O prazo é o do Supabase em **Authentication > Sign In / Providers >
  Email > Email OTP Expiration** (padrão de 1 hora, máximo de 24).
- "Gerar novo link" só aparece para quem ainda não criou a senha.
- O link aponta para o endereço em que o admin está usando o painel: crie convites no painel
  publicado, não no `localhost`.

## Página do cliente

`/clientes/{id}` com as abas Resumo, Google Ads, Meta Ads, Campanhas, Criativos, Site, Busca
orgânica e Relatórios. Período, plataforma, aba, seção dos criativos, dia escolhido e filtros de
texto ficam na URL.

- Conversões de tipos diferentes nunca são somadas: os gráficos e o funil mostram um tipo por vez.
- Clicar num dia do gráfico (ou escolher em "Dia das tabelas") filtra as tabelas.
- O usuário cliente não vê links de configuração nem alertas de gestão, só avisos de atraso.

## Criativos

Aba só com anúncios do Meta Ads (o Google Ads não envia criativos).

- **Galeria:** miniatura, textos, métricas com variação, retenção dos vídeos, avaliação do Meta e
  link para o Instagram. Sem link público, o botão abre a imagem.
- **Desempenho:** situação de cada criativo, o que melhorou, o que piorou, comparativo e "Onde e
  como agir". As recomendações são só da equipe: não são enviadas ao usuário cliente.
- **Regras:** fixas, sem IA, em `src/lib/criativos/analise.ts` (limites em `LIMITES`), e explicadas
  na própria tela.
- **Dados:** `ads_criativos` e `ads_criativos_diario` (Nekt) pela função `ads_criativos_desempenho`.
- **Miniaturas:** bucket privado `criativos`, preenchido pela edge function
  `salvar-miniaturas-criativos`, agendada às 06h e 08h. Sem cópia, a tela usa o endereço do Meta,
  que vence em poucos dias.
- A edge function e as migrações que criaram essas tabelas foram aplicadas direto no Supabase e
  ainda não estão neste repositório.

## Relatórios em PDF

Botão "Gerar relatório" na página do cliente. Mensal (10 páginas) ou semanal (6), em 16:9.

1. **Criar** (`/relatorios/novo`): só períodos completos. Avisa quando uma fonte não cobre o período.
   Os números são calculados no banco e guardados em `relatorios.dados` (a "foto").
2. **Revisar** (`/relatorios/{id}`): prévia por página, textos editáveis com contador. Os textos
   podem ser pedidos à IA ou escritos à mão. O usuário cliente gera o conjunto uma vez e cada
   texto de novo até 3 vezes; a equipe não tem limite.
3. **Finalizar:** o servidor abre `/relatorios/{id}/imprimir` num Chrome sem janela, com a sessão de
   quem pediu, gera o PDF, grava no bucket privado `relatorios` e marca como final.

- **Modelo da IA:** campo em Configurações (admin); se vazio, `OPENROUTER_MODEL`. Cada chamada
  registra modelo, tokens e custo em `ia_geracoes`.
- **Gerador de PDF:** no computador usa o Chrome ou o Edge instalado (ou `CHROME_PATH`); na Vercel,
  `@sparticuz/chromium`. Se algum texto não couber na caixa, o PDF não é gerado.
- **Páginas:** `src/components/relatorio`, nas medidas dos templates do Google Slides. A fonte Inter
  fica em `public/fonts` porque o servidor não tem fontes com ▲ ▼ ↗.
- **Textos e limites:** `src/lib/relatorios/textos.ts`, conforme o Guia em `docs/`.

## Regras da Visão geral

- **Período:** fica na URL (`?inicio=&fim=`). Os dados são sempre D-1. "Este mês" e "Esta semana"
  levam também `p=`, para comparar com os mesmos dias do mês ou da semana anterior.
- **Verba:** proporcional aos dias do período, até a véspera da última carga. Alerta acima de 105%
  ou abaixo de 80%. A projeção do mês aparece quando o período começa no dia 1 do mês corrente.
- **Atraso:** uma fonte está atrasada quando a última carga não rodou hoje.
- **CPA:** sempre por tipo de conversão; campanhas sem classificação não têm CPA.

## Instalação

Requer Node 24, pnpm 10 e, para gerar PDF no computador, o Chrome ou o Edge.

```bash
pnpm install
cp .env.example .env.local   # depois preencha
pnpm dev                     # http://localhost:3000
```

## Variáveis de ambiente

| Variável | Onde é usada | Observação |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | navegador e servidor | URL do projeto |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | navegador e servidor | chave pública (`anon` ou `publishable`) |
| `SUPABASE_SERVICE_ROLE_KEY` | só servidor | convites e relatórios |
| `OPENROUTER_API_KEY` | só servidor | textos de análise |
| `OPENROUTER_MODEL` | só servidor | modelo padrão, usado se a tela não tiver um |
| `CHROME_PATH` | só servidor | opcional, para o PDF no computador |
| `TESTE_*`, `E2E_*` | só nos testes | não vão para a Vercel; veja "Testes" |

Nenhuma chave secreta pode ter o prefixo `NEXT_PUBLIC_`.

## Comandos

| Comando | O que faz |
| --- | --- |
| `pnpm dev` | ambiente local |
| `pnpm build` | compilação de produção |
| `pnpm test` | testes unitários (acesso, cálculos, formatos, relatórios, contraste) |
| `pnpm lint` e `pnpm tipos` | análise do código |
| `pnpm teste:rls-api` | confere o isolamento chamando a API do Supabase |
| `pnpm teste:e2e` | testes de ponta a ponta no Chrome |

## Testes

| Teste | Precisa de | Grava no banco? |
| --- | --- | --- |
| `pnpm test` | nada | não |
| `supabase/tests/rls.sql` (SQL Editor) | acesso ao Supabase | não: a transação é desfeita |
| `pnpm teste:rls-api` | sem usuários, só confere o acesso sem login | não |
| `pnpm teste:e2e`, sem login | nada | não |
| `pnpm teste:e2e`, cliente | `TESTE_CLIENTE_EMAIL` e `_SENHA` | não |
| `pnpm teste:e2e`, relatório | `TESTE_ADMIN_EMAIL` e `_SENHA` e `E2E_GRAVAR=sim` | cria um relatório e o apaga no final |

Os usuários de teste são criados por você no painel e as senhas ficam só no `.env.local`.
Para testar o painel publicado, defina `E2E_URL` com o endereço dele.

O teste do relatório não chama a IA: preenche os textos com frases fixas.

**Conferência com o Guia (28/11/2026):** os números de outubro e da semana de 16 a 22/11 da
Conexorama foram comparados com `docs/mensal.sql` e `docs/semanal.sql`. Das 230 variáveis, 207
saíram idênticas. As outras 23 seguem regras do painel que as consultas não têm: conversões de
tipos diferentes não se somam (a soma por tipo bate com o total do SQL), o custo por conversão usa
só o investimento das campanhas daquele tipo e campanhas sem classificação não têm custo.

## Velocidade e cache

As somas são feitas no banco. Em 28/11/2026, com 90 dias de dados, quase todas as consultas
levaram menos de 150 ms; a mais lenta (páginas na busca orgânica, visão do admin), 0,6 s.
Os índices por cliente e data são suficientes. Não há cache de dados no servidor: cada resposta
depende de quem pediu, e um cache compartilhado arriscaria mostrar dados de outra empresa.

## Banco de dados

As migrações ficam em `supabase/migrations` e já foram aplicadas no projeto
"Curso Tribuzana Nekt". As tabelas `ads_*`, `ga4_*` e `gsc_*` pertencem à Nekt: o painel
só lê, e nunca altera colunas ou linhas.

- `supabase/tests/rls.sql`: teste de isolamento por papel (rode no SQL Editor; nada é gravado).
- A função `saude_acesso()` mostra, para admin e agência, se alguma tabela perdeu a política
  de leitura. Isso aconteceria se a Nekt recriasse a tabela.
- A Nekt nunca apaga linhas antigas. As funções de agregação consideram só a carga mais
  recente; as consultas em `docs/` não fazem esse filtro.
- Os tipos em `src/lib/database.types.ts` são gerados pelo Supabase e precisam ser
  atualizados depois de cada migração.

## Acesso

| Papel | Vê | Pode |
| --- | --- | --- |
| admin | todos os clientes | tudo, inclusive usuários |
| agencia | todos os clientes | verbas, metas, campanhas e relatórios |
| cliente | só a própria empresa | gerar e baixar relatórios da empresa |

O isolamento é garantido no banco (RLS). O `src/proxy.ts` e cada página protegida
conferem o papel de novo.

### Primeiro admin

1. No painel do Supabase, em **Authentication > Users**, crie o usuário com e-mail e senha.
2. Rode `supabase/scripts/primeiro_admin.sql` com o e-mail e o nome dele.

Não há cadastro aberto. Em **Authentication > Sign In / Providers**, mantenha
"Allow new users to sign up" **desligado**.

A recuperação de senha ainda não foi implementada.

## Publicação na Vercel

1. Envie o código ao GitHub. O repositório é público: o `.env.local` nunca vai junto.
2. Na Vercel, **Add New > Project** e importe o repositório. O framework (Next.js) é reconhecido.
3. Em **Environment Variables**, cadastre `NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` e `OPENROUTER_API_KEY`
   (`OPENROUTER_MODEL` é opcional). As duas últimas obrigatórias são secretas.
4. **Deploy**. A versão do Node (24) vem do `package.json` e a região (São Paulo, a mesma do
   banco) do `vercel.json`.
5. Use o endereço de produção, não o endereço de uma publicação específica: a proteção da Vercel
   nesses endereços impede o gerador de PDF de abrir o relatório.
6. Confira: entrar, Visão geral, gerar um relatório até baixar o PDF. Crie os convites já pelo
   endereço publicado.

O gerador de PDF leva o Chromium junto (`next.config.ts`) e a rota tem limite de 60 segundos.

O plano Hobby da Vercel é, pelos termos dela, para uso pessoal e não comercial. Para o uso da
agência com clientes, confira se o plano Pro é necessário.
