// A mesma chave do script de proteção do index.html: no máximo uma recarga automática por minuto.
const CHAVE = "myflux.recarregou";

export function recarregarUmaVez(): void {
  try {
    if (Date.now() - Number(sessionStorage.getItem(CHAVE) ?? 0) < 60_000) return;
    sessionStorage.setItem(CHAVE, String(Date.now()));
  } catch {
    // Sem armazenamento não há como evitar um laço de recargas: fica o aviso na tela.
    return;
  }
  window.location.reload();
}
