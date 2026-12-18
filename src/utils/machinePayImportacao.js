// Regras puras da importação de leitores Machine Pay como máquinas do cadastro —
// cobertas por test/machinePayImportacao.test.js.

export const NOME_LOJA_PADRAO = "A definir (Machine Pay)";

export const normalizar = (texto) =>
  String(texto || "")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** Leitor que nunca deve virar máquina: caixa livre (sem ponto) ou desativado no painel. */
export const leitorIgnorado = (nomePonto) => /caixa\s*livre|desativad/i.test(nomePonto || "");

/**
 * Loja do sistema cujo nome aparece no nome do ponto ("Loja 03 Mercado Bom Preço" →
 * loja "Mercado Bom Preço"). Só nomes com 4+ letras; entre várias, a de nome mais longo
 * (mais específica). Nenhuma → null (vai para a loja "A definir").
 */
export function lojaPeloNomeDoPonto(nomePonto, lojas) {
  const ponto = ` ${normalizar(nomePonto)} `;
  let melhor = null;
  for (const loja of lojas) {
    const nome = normalizar(loja.nome);
    if (nome.length < 4 || nome === normalizar(NOME_LOJA_PADRAO)) continue;
    if (ponto.includes(` ${nome} `) && (!melhor || nome.length > normalizar(melhor.nome).length)) melhor = loja;
  }
  return melhor;
}

/** Código único da máquina importada: MP + posId (MP900001); se já existir, MP900001-2, -3... */
export function codigoParaPosId(posId, codigosExistentes) {
  const usados = new Set([...codigosExistentes].map((c) => String(c).toUpperCase()));
  const base = `MP${posId}`;
  if (!usados.has(base.toUpperCase())) return base;
  for (let n = 2; ; n += 1) if (!usados.has(`${base}-${n}`.toUpperCase())) return `${base}-${n}`;
}

/**
 * Quais leitores viram máquina: não ignorados, sem máquina com o mesmo posId (ativa ou
 * não) e — no automático — nunca importados antes. `posIds` restringe a uma seleção.
 */
export function leitoresParaImportar({ leituras, posIdsComMaquina, posIdsJaImportados, forcar = false, posIds = null }) {
  const vistos = new Set();
  return leituras.filter((l) => {
    const posId = String(l.posId || "").trim();
    if (!posId || vistos.has(posId)) return false;
    vistos.add(posId);
    if (posIds && !posIds.includes(posId)) return false;
    if (leitorIgnorado(l.nomePonto)) return false;
    if (posIdsComMaquina.has(posId)) return false;
    if (!forcar && posIdsJaImportados.has(posId)) return false;
    return true;
  });
}
