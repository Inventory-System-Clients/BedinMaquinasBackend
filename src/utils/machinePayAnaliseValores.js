// Análise de valores da aba Machine Pay — funções puras (sem banco), cobertas por
// test/machinePayAnaliseValores.test.js.
//
// Fonte: machine_pay_diario (o monitor grava, a cada coleta, as "Vendas/Dia" de cada
// leitor no dia — o maior valor visto no dia). Por isso o histórico só existe a partir
// do dia em que o monitor começou a rodar, e o dia de hoje ainda está em andamento.

const DIA_MS = 24 * 60 * 60 * 1000;
export const DIAS_SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

const arred = (v) => Math.round((Number(v) || 0) * 100) / 100;

/** "YYYY-MM-DD" + n dias (UTC ao meio-dia: sem erro de fuso). */
export function somarDias(dia, n) {
  return new Date(new Date(`${dia}T12:00:00Z`).getTime() + n * DIA_MS).toISOString().slice(0, 10);
}

export function diasNoPeriodo(inicio, fim) {
  return Math.round((new Date(`${fim}T12:00:00Z`) - new Date(`${inicio}T12:00:00Z`)) / DIA_MS) + 1;
}

/** Período anterior de mesmo tamanho, terminando na véspera do início. */
export function periodoAnterior(inicio, fim) {
  const dias = diasNoPeriodo(inicio, fim);
  return { inicio: somarDias(inicio, -dias), fim: somarDias(inicio, -1) };
}

/** Variação % (null quando não há base para comparar). */
export function variacao(atual, anterior) {
  if (!anterior) return null;
  return arred(((atual - anterior) / anterior) * 100);
}

const ticket = (valor, qtd) => (qtd > 0 ? arred(valor / qtd) : 0);

/**
 * Monta a análise a partir das linhas diárias.
 * @param {object} p
 * @param {Array<{posId,data,vendasQtd,vendasValor}>} p.linhas  dias do período (já filtrados pelas máquinas)
 * @param {Array<{posId,data,vendasQtd,vendasValor}>} p.linhasAnteriores  dias do período anterior
 * @param {Map<string,object>} p.maquinas  posId → máquina formatada pelo monitor (nomePonto, vinculo, online…)
 * @param {string} p.inicio  @param {string} p.fim  @param {string} p.hoje
 */
export function montarAnaliseValores({ linhas, linhasAnteriores = [], maquinas = new Map(), inicio, fim, hoje }) {
  const valor = arred(linhas.reduce((s, l) => s + Number(l.vendasValor || 0), 0));
  const qtd = linhas.reduce((s, l) => s + (Number(l.vendasQtd) || 0), 0);
  const valorAnterior = arred(linhasAnteriores.reduce((s, l) => s + Number(l.vendasValor || 0), 0));
  const qtdAnterior = linhasAnteriores.reduce((s, l) => s + (Number(l.vendasQtd) || 0), 0);

  // Série dia a dia (todos os dias do período; "monitorado" = o monitor rodou naquele dia).
  const porData = new Map();
  for (const l of linhas) {
    const d = porData.get(l.data) || { valor: 0, qtd: 0, maquinasComVenda: 0 };
    d.valor += Number(l.vendasValor || 0);
    d.qtd += Number(l.vendasQtd) || 0;
    if (Number(l.vendasQtd) > 0 || Number(l.vendasValor) > 0) d.maquinasComVenda += 1;
    porData.set(l.data, d);
  }
  const serie = [];
  for (let dia = inicio; dia <= fim; dia = somarDias(dia, 1)) {
    const d = porData.get(dia);
    serie.push({
      data: dia,
      monitorado: Boolean(d),
      parcial: dia === hoje,
      valor: arred(d?.valor),
      qtd: d?.qtd || 0,
      ticket: ticket(d?.valor || 0, d?.qtd || 0),
      maquinasComVenda: d?.maquinasComVenda || 0,
    });
  }
  const diasMonitorados = serie.filter((d) => d.monitorado);
  // Dias fechados (sem hoje, que ainda está em andamento) para médias e melhor/pior dia.
  const diasFechados = diasMonitorados.filter((d) => !d.parcial);

  // Média por dia da semana (só dias fechados com monitoramento).
  const semana = DIAS_SEMANA.map((nome, i) => ({ dia: i, nome, soma: 0, dias: 0 }));
  for (const d of diasFechados) {
    const s = semana[new Date(`${d.data}T12:00:00Z`).getUTCDay()];
    s.soma += d.valor;
    s.dias += 1;
  }

  // Por máquina (leitor).
  const porPos = new Map();
  for (const l of linhas) {
    const m = porPos.get(l.posId) || { valor: 0, qtd: 0, diasComVenda: 0, dias: 0 };
    m.valor += Number(l.vendasValor || 0);
    m.qtd += Number(l.vendasQtd) || 0;
    m.dias += 1;
    if (Number(l.vendasQtd) > 0 || Number(l.vendasValor) > 0) m.diasComVenda += 1;
    porPos.set(l.posId, m);
  }
  const anteriorPorPos = new Map();
  for (const l of linhasAnteriores) {
    anteriorPorPos.set(l.posId, (anteriorPorPos.get(l.posId) || 0) + Number(l.vendasValor || 0));
  }
  // Máquinas monitoradas que não venderam nada no período também entram (com zero).
  for (const posId of maquinas.keys()) if (!porPos.has(posId)) porPos.set(posId, { valor: 0, qtd: 0, diasComVenda: 0, dias: 0 });

  const porMaquina = [...porPos]
    .map(([posId, m]) => {
      const info = maquinas.get(posId);
      const ant = arred(anteriorPorPos.get(posId) || 0);
      return {
        posId,
        nomePonto: info?.nomePonto || posId,
        codigo: info?.vinculo?.codigo || null,
        loja: info?.vinculo?.lojaNome || null,
        online: info?.online ?? null,
        pontoFechado: info?.pontoFechado ?? false,
        valor: arred(m.valor),
        qtd: m.qtd,
        ticket: ticket(m.valor, m.qtd),
        diasComVenda: m.diasComVenda,
        diasMonitorados: m.dias,
        mediaDia: m.dias ? arred(m.valor / m.dias) : 0,
        participacao: valor > 0 ? arred((m.valor / valor) * 100) : 0,
        valorAnterior: ant,
        variacao: variacao(arred(m.valor), ant),
      };
    })
    .sort((a, b) => b.valor - a.valor || b.qtd - a.qtd || String(a.nomePonto).localeCompare(String(b.nomePonto)));

  // Por loja (máquinas vinculadas a uma loja do sistema; o resto em "Sem loja no sistema").
  const porLojaMapa = new Map();
  for (const m of porMaquina) {
    const chave = m.loja || "Sem loja no sistema";
    const l = porLojaMapa.get(chave) || { loja: chave, valor: 0, qtd: 0, maquinas: 0 };
    l.valor += m.valor;
    l.qtd += m.qtd;
    l.maquinas += 1;
    porLojaMapa.set(chave, l);
  }
  const porLoja = [...porLojaMapa.values()]
    .map((l) => ({ ...l, valor: arred(l.valor), ticket: ticket(l.valor, l.qtd), participacao: valor > 0 ? arred((l.valor / valor) * 100) : 0 }))
    .sort((a, b) => b.valor - a.valor);

  const melhorDia = diasFechados.reduce((m, d) => (!m || d.valor > m.valor ? d : m), null);
  const piorDia = diasFechados.reduce((m, d) => (!m || d.valor < m.valor ? d : m), null);

  return {
    periodo: { inicio, fim, dias: diasNoPeriodo(inicio, fim) },
    periodoAnterior: periodoAnterior(inicio, fim),
    totais: {
      valor,
      qtd,
      ticket: ticket(valor, qtd),
      mediaDia: diasFechados.length ? arred(diasFechados.reduce((s, d) => s + d.valor, 0) / diasFechados.length) : 0,
      diasMonitorados: diasMonitorados.length,
      maquinasComVenda: porMaquina.filter((m) => m.qtd > 0 || m.valor > 0).length,
      maquinasSemVenda: porMaquina.filter((m) => m.qtd === 0 && m.valor === 0).length,
      valorAnterior,
      qtdAnterior,
      variacaoValor: variacao(valor, valorAnterior),
      variacaoQtd: variacao(qtd, qtdAnterior),
      melhorDia: melhorDia ? { data: melhorDia.data, valor: melhorDia.valor } : null,
      piorDia: piorDia ? { data: piorDia.data, valor: piorDia.valor } : null,
    },
    serie,
    porDiaSemana: semana.map((s) => ({ dia: s.dia, nome: s.nome, media: s.dias ? arred(s.soma / s.dias) : 0, dias: s.dias })),
    porLoja,
    porMaquina,
  };
}
