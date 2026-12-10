// Primeiro acesso (ou senha redefinida pelo desenvolvedor): antes de qualquer outra tela, a pessoa
// troca a senha provisória por uma própria. A API barra o resto enquanto isso não acontece; esta
// tela é a única saída, além de sair da conta.
import { requisitosDaSenha } from "@my-flux/validation";
import { Check, KeyRound, Minus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { BotaoEstrela, Button, FundoAmbiente, Input } from "../components/ui";
import { ApiError, request, saveSession } from "../features/my-flux/client";

export function TrocarSenhaObrigatoria({
  email,
  aoConcluir,
  aoSair
}: {
  email: string;
  aoConcluir: () => void;
  aoSair: () => void;
}) {
  const [senhaAtual, setSenhaAtual] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [mostrar, setMostrar] = useState(false);
  const [erros, setErros] = useState<{ atual?: string; nova?: string; confirmacao?: string }>({});
  const [erroGeral, setErroGeral] = useState("");
  const [enviando, setEnviando] = useState(false);
  const tipo = mostrar ? "text" : "password";

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    setErroGeral("");
    const encontrados: typeof erros = {};
    if (!senhaAtual) encontrados.atual = "Informe a senha provisória que você recebeu.";
    if (!requisitosDaSenha.every((r) => r.atende(novaSenha)))
      encontrados.nova = "A nova senha ainda não atende a todos os requisitos.";
    else if (novaSenha === senhaAtual)
      encontrados.nova = "A nova senha precisa ser diferente da provisória.";
    if (confirmacao !== novaSenha) encontrados.confirmacao = "As duas senhas não são iguais.";
    setErros(encontrados);
    if (Object.keys(encontrados).length) return;

    setEnviando(true);
    try {
      const r = await request<{ accessToken: string; refreshToken: string }>(
        "/auth/trocar-senha",
        "POST",
        { senhaAtual, novaSenha }
      );
      saveSession(r.accessToken, r.refreshToken);
      aoConcluir();
    } catch (erro) {
      setEnviando(false);
      const codigo = erro instanceof ApiError ? erro.code : undefined;
      if (codigo === "SENHA_ATUAL_INCORRETA")
        setErros({ atual: "Essa não é a senha provisória. Confira e tente de novo." });
      else if (codigo === "SENHA_REPETIDA")
        setErros({ nova: "A nova senha precisa ser diferente da provisória." });
      else setErroGeral("Não foi possível salvar a senha. Tente de novo em instantes.");
    }
  }

  return (
    <main className="relative isolate grid min-h-screen bg-mf-fundo px-4 py-10 md:place-items-center">
      <FundoAmbiente />
      <section className="vidro mx-auto w-full max-w-md rounded-3xl border border-white/70 p-6 shadow-[0_24px_60px_-24px_rgb(var(--mf-tinta)/0.3)] ring-1 ring-mf-linha/70 sm:p-8">
        <h1 className="texto-gradiente font-display text-3xl font-bold tracking-tight">
          Crie sua senha
        </h1>
        <p className="mt-2 text-sm leading-6 text-mf-texto-2">
          Você entrou com uma senha provisória. Para continuar, escolha uma senha só sua para{" "}
          <strong className="break-all text-mf-tinta">{email}</strong>.
        </p>
        <form className="mt-6 space-y-4" onSubmit={(e) => void enviar(e)} noValidate>
          <Input
            label="Senha provisória"
            type={tipo}
            autoComplete="current-password"
            value={senhaAtual}
            onChange={(e) => setSenhaAtual(e.target.value)}
            error={erros.atual}
          />
          <Input
            label="Nova senha"
            type={tipo}
            autoComplete="new-password"
            value={novaSenha}
            onChange={(e) => setNovaSenha(e.target.value)}
            error={erros.nova}
          />
          <ul aria-label="Requisitos da nova senha" className="space-y-1 text-xs">
            {requisitosDaSenha.map((r) => {
              const ok = r.atende(novaSenha);
              return (
                <li
                  key={r.texto}
                  className={`flex items-center gap-2 ${ok ? "text-mf-primaria" : "text-mf-texto-2"}`}
                >
                  {ok ? (
                    <Check size={14} aria-hidden="true" />
                  ) : (
                    <Minus size={14} aria-hidden="true" />
                  )}
                  {r.texto}
                  <span className="sr-only">{ok ? " (atendido)" : " (falta)"}</span>
                </li>
              );
            })}
          </ul>
          <Input
            label="Confirme a nova senha"
            type={tipo}
            autoComplete="new-password"
            value={confirmacao}
            onChange={(e) => setConfirmacao(e.target.value)}
            error={erros.confirmacao}
          />
          <label className="flex min-h-11 items-center gap-2 text-sm text-mf-texto">
            <input
              type="checkbox"
              checked={mostrar}
              onChange={(e) => setMostrar(e.target.checked)}
            />
            Mostrar as senhas
          </label>
          {erroGeral ? (
            <p
              role="alert"
              className="rounded-xl border border-mf-perigo/20 bg-mf-perigo-suave p-3 text-sm text-mf-perigo"
            >
              {erroGeral}
            </p>
          ) : null}
          <BotaoEstrela
            envoltorio="w-full"
            className="w-full"
            disabled={enviando}
            icon={<KeyRound size={18} aria-hidden="true" />}
            type="submit"
          >
            {enviando ? "Salvando..." : "Salvar e continuar"}
          </BotaoEstrela>
        </form>
        <Button variant="ghost" className="mt-3 w-full" onClick={aoSair}>
          Sair da conta
        </Button>
      </section>
    </main>
  );
}
