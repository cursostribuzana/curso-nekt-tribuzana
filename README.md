# Dashboard Tribuzana

Painel web da agência de mídia paga Tribuzana: lê do Supabase os dados de Google Ads,
Meta Ads, GA4 e Search Console sincronizados pela Nekt.

**Situação:** banco, segurança e login prontos (Fases 0 a 2). As telas de dados vêm a seguir.

## Instalação

Requer Node 22.12 ou mais novo e pnpm 10.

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
| `SUPABASE_SERVICE_ROLE_KEY` | só servidor | convites e PDF (Fases 6 e 7) |
| `OPENROUTER_API_KEY` | só servidor | textos de análise (Fase 7) |
| `OPENROUTER_MODEL` | só servidor | modelo padrão (Fase 7) |

Nenhuma chave secreta pode ter o prefixo `NEXT_PUBLIC_`.

## Comandos

| Comando | O que faz |
| --- | --- |
| `pnpm dev` | ambiente local |
| `pnpm build` | compilação de produção |
| `pnpm test` | testes unitários (acesso, mensagens, contraste) |
| `pnpm lint` e `pnpm tipos` | análise do código |
| `pnpm teste:rls-api` | confere o isolamento chamando a API do Supabase |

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

Será documentada e testada na Fase 8.
