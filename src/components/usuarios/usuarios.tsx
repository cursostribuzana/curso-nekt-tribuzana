"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

import { Bloco, BotaoComConfirmacao, Campo, Mensagem, Selecao, useFormulario } from "@/components/formulario";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { EstadoFormulario } from "@/lib/estado-formulario";
import { alternarAtivo, convidar, definirAcesso, gerarNovoLink, salvarUsuario } from "@/lib/usuarios/acoes";
import type { Usuario } from "@/lib/usuarios/consultar";

type Empresa = { id: string; nome: string; ativo: boolean };

const PAPEIS: Record<string, string> = { admin: "Admin", agencia: "Agência", cliente: "Cliente" };

function LinkDeConvite({ link }: { link: string }) {
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(link);
      setCopiado(true);
    } catch {
      setCopiado(false);
    }
  }

  return (
    <div className="bg-muted space-y-2 rounded-lg p-3">
      <label className="block space-y-1.5 text-sm font-medium">
        Link de convite
        <Input readOnly value={link} onFocus={(e) => e.target.select()} className="font-mono text-xs md:text-xs" />
      </label>
      <Button type="button" size="sm" onClick={copiar}>
        {copiado ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
        {copiado ? "Copiado" : "Copiar link"}
      </Button>
      <p className="text-muted-foreground text-xs">
        Envie só para essa pessoa: quem tiver o link entra com a conta dela. Ele vale uma vez, expira depois de um
        tempo e não aparece de novo aqui.
      </p>
    </div>
  );
}

function CamposDeAcesso({
  estado,
  empresas,
  inicial,
  travarPapel,
}: {
  estado: EstadoFormulario;
  empresas: Empresa[];
  inicial?: { nome?: string; papel?: string; clienteId?: string | null };
  travarPapel?: boolean;
}) {
  const [papel, setPapel] = useState(inicial?.papel ?? "agencia");
  return (
    <>
      <Campo rotulo="Nome" name="nome" defaultValue={estado.valores?.nome ?? inicial?.nome} maxLength={120} autoComplete="off" erro={estado.campos?.nome} />
      {travarPapel ? <input type="hidden" name="papel" value={papel} /> : null}
      <Selecao
        rotulo="Papel"
        name={travarPapel ? undefined : "papel"}
        value={papel}
        onChange={(e) => setPapel(e.target.value)}
        disabled={travarPapel}
        dica={travarPapel ? "Você não pode mudar o próprio papel." : undefined}
        erro={estado.campos?.papel}
      >
        {Object.entries(PAPEIS).map(([valor, rotulo]) => (
          <option key={valor} value={valor}>
            {rotulo}
          </option>
        ))}
      </Selecao>
      {papel === "cliente" ? (
        <Selecao rotulo="Empresa" name="clienteId" defaultValue={estado.valores?.clienteId ?? inicial?.clienteId ?? ""} erro={estado.campos?.clienteId}>
          <option value="">Escolha…</option>
          {empresas.map((e) => (
            <option key={e.id} value={e.id}>
              {e.nome}
              {e.ativo ? "" : " (inativa)"}
            </option>
          ))}
        </Selecao>
      ) : (
        <input type="hidden" name="clienteId" value="" />
      )}
    </>
  );
}

const grade = "grid grid-cols-1 items-start gap-3 sm:grid-cols-2 lg:grid-cols-4";

export function Convidar({ empresas }: { empresas: Empresa[] }) {
  const [estado, acao, criando] = useFormulario(convidar);
  const link = (estado as { link?: string }).link;
  return (
    <Bloco titulo="Convidar usuário" descricao="O painel gera um link para você enviar. Ao abrir, a pessoa cria a própria senha.">
      {/* a chave limpa o formulário depois de um convite criado */}
      <form key={link ?? "novo"} action={acao} noValidate className="space-y-3">
        <div className={grade}>
          <Campo rotulo="E-mail" name="email" type="email" autoComplete="off" defaultValue={estado.valores?.email} erro={estado.campos?.email} />
          <CamposDeAcesso estado={estado} empresas={empresas} />
        </div>
        <Mensagem estado={estado} />
        <Button type="submit" disabled={criando}>
          {criando ? "Criando…" : "Criar convite"}
        </Button>
      </form>
      {link ? <LinkDeConvite key={link} link={link} /> : null}
    </Bloco>
  );
}

function Situacao({ usuario }: { usuario: Usuario }) {
  const [texto, cor] = !usuario.ativo
    ? ["Desativado", "bg-muted text-muted-foreground"]
    : usuario.pendente
      ? ["Convite pendente", "bg-warning-soft text-warning"]
      : ["Ativo", "bg-success-soft text-success"];
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${cor}`}>{texto}</span>;
}

function LinhaDeUsuario({ usuario, empresas, proprio, acesso }: { usuario: Usuario; empresas: Empresa[]; proprio: boolean; acesso: string }) {
  const [editando, setEditando] = useState(false);
  const [estado, salvar, salvando] = useFormulario(salvarUsuario);
  const [estadoAtivo, alternar, alternando] = useFormulario(alternarAtivo);
  const [estadoLink, novoLink, gerando] = useFormulario(gerarNovoLink);
  const link = (estadoLink as { link?: string }).link;
  const empresa = empresas.find((e) => e.id === usuario.clienteId);

  return (
    <li className="space-y-3 px-3 py-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="min-w-0 flex-1 basis-56">
          <p className="font-semibold break-words">
            {usuario.nome}
            {proprio ? <span className="text-muted-foreground font-normal"> (você)</span> : null}
          </p>
          <p className="text-muted-foreground text-xs break-all">{usuario.email}</p>
        </div>
        <p className="text-sm">
          {PAPEIS[usuario.papel]}
          {empresa ? <span className="text-muted-foreground"> · {empresa.nome}{empresa.ativo ? "" : " (inativa: sem acesso)"}</span> : null}
        </p>
        <Situacao usuario={usuario} />
        <p className="text-muted-foreground text-xs">{acesso}</p>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" aria-expanded={editando} aria-label={`Editar ${usuario.nome}`} onClick={() => setEditando(!editando)}>
            {editando ? "Fechar" : "Editar"}
          </Button>
          {usuario.pendente && usuario.ativo ? (
            <form action={novoLink}>
              <input type="hidden" name="userId" value={usuario.id} />
              <Button type="submit" variant="outline" size="sm" disabled={gerando} aria-label={`Gerar novo link para ${usuario.nome}`}>
                {gerando ? "Gerando…" : "Gerar novo link"}
              </Button>
            </form>
          ) : null}
          {proprio ? null : (
            <form action={alternar}>
              <input type="hidden" name="userId" value={usuario.id} />
              <input type="hidden" name="ativar" value={usuario.ativo ? "nao" : "sim"} />
              {usuario.ativo ? (
                <BotaoComConfirmacao key="desativar" rotulo="Desativar" confirmacao="Confirmar" descricao={`Desativar ${usuario.nome}`} desativado={alternando} />
              ) : (
                <Button type="submit" size="sm" disabled={alternando} aria-label={`Reativar ${usuario.nome}`}>
                  Reativar
                </Button>
              )}
            </form>
          )}
        </div>
      </div>

      {editando ? (
        <form action={salvar} noValidate className="bg-muted space-y-3 rounded-lg p-3">
          <input type="hidden" name="userId" value={usuario.id} />
          <div className={grade}>
            <CamposDeAcesso
              estado={estado}
              empresas={empresas}
              inicial={{ nome: usuario.nome, papel: usuario.papel, clienteId: usuario.clienteId }}
              travarPapel={proprio}
            />
          </div>
          <Button type="submit" size="sm" disabled={salvando}>
            {salvando ? "Salvando…" : "Salvar alterações"}
          </Button>
        </form>
      ) : null}
      <Mensagem estado={estado} />
      <Mensagem estado={estadoAtivo} />
      <Mensagem estado={estadoLink} />
      {link ? <LinkDeConvite key={link} link={link} /> : null}
    </li>
  );
}

export function ListaDeUsuarios({
  usuarios,
  empresas,
  euId,
}: {
  usuarios: (Usuario & { acesso: string })[];
  empresas: Empresa[];
  euId: string;
}) {
  const [busca, setBusca] = useState("");
  const termo = busca.trim().toLowerCase();
  const visiveis = usuarios.filter((u) => `${u.nome} ${u.email}`.toLowerCase().includes(termo));

  return (
    <Bloco titulo="Usuários">
      <Input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por nome ou e-mail" aria-label="Buscar usuário" className="h-9 sm:w-72" />
      <ul className="divide-y rounded-lg border">
        {visiveis.map((u) => (
          <LinhaDeUsuario key={u.id} usuario={u} empresas={empresas} proprio={u.id === euId} acesso={u.acesso} />
        ))}
        {visiveis.length === 0 ? <li className="text-muted-foreground px-3 py-6 text-center text-sm">Nenhum usuário encontrado.</li> : null}
      </ul>
    </Bloco>
  );
}

function ContaSemPerfil({ conta, empresas }: { conta: { id: string; email: string }; empresas: Empresa[] }) {
  const [estado, acao, salvando] = useFormulario(definirAcesso);
  return (
    <li className="space-y-3 px-3 py-3">
      <p className="text-sm font-semibold break-all">{conta.email}</p>
      <form action={acao} noValidate className="space-y-3">
        <input type="hidden" name="userId" value={conta.id} />
        <div className={grade}>
          <CamposDeAcesso estado={estado} empresas={empresas} />
        </div>
        <Mensagem estado={estado} />
        <Button type="submit" size="sm" disabled={salvando} aria-label={`Definir acesso de ${conta.email}`}>
          Definir acesso
        </Button>
      </form>
    </li>
  );
}

export function ContasSemPerfil({ contas, empresas }: { contas: { id: string; email: string }[]; empresas: Empresa[] }) {
  if (contas.length === 0) return null;
  return (
    <Bloco titulo="Contas sem perfil" descricao="Criadas direto no Supabase. Não veem nada até você definir o acesso.">
      <ul className="divide-y rounded-lg border">
        {contas.map((c) => (
          <ContaSemPerfil key={c.id} conta={c} empresas={empresas} />
        ))}
      </ul>
    </Bloco>
  );
}
