/** O que aparece quando uma tela quebra, no lugar de uma página em branco. */
export function FalhaNaTela() {
  return (
    <main
      role="alert"
      className="grid min-h-screen place-items-center bg-slate-100 p-6 text-center text-sm text-slate-600"
    >
      <div>
        <p className="text-base font-semibold text-slate-900">Não foi possível abrir esta tela.</p>
        <p className="mt-2">Recarregue a página. Se continuar, avise o administrador.</p>
        <button
          type="button"
          className="mt-4 inline-flex min-h-11 items-center rounded-mf-controle bg-mf-primaria px-4 font-semibold text-white"
          onClick={() => window.location.reload()}
        >
          Recarregar
        </button>
      </div>
    </main>
  );
}
