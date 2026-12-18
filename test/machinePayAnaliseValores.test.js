import test from "node:test";
import assert from "node:assert/strict";
import { montarAnaliseValores, periodoAnterior, variacao, diasNoPeriodo } from "../src/utils/machinePayAnaliseValores.js";

const maquinas = new Map([
  ["A", { nomePonto: "Loja 1 garra", online: true, vinculo: { codigo: "M1", lojaNome: "Shopping" } }],
  ["B", { nomePonto: "Loja 2 garra", online: false, vinculo: { codigo: "M2", lojaNome: "Shopping" } }],
  ["C", { nomePonto: "Mercado", online: true, vinculo: null }],
]);

test("período anterior tem o mesmo tamanho e termina na véspera", () => {
  assert.deepEqual(periodoAnterior("2026-12-01", "2026-12-07"), { inicio: "2026-11-24", fim: "2026-11-30" });
  assert.equal(diasNoPeriodo("2026-02-27", "2026-03-02"), 4);
});

test("variação sem base é null", () => {
  assert.equal(variacao(10, 0), null);
  assert.equal(variacao(150, 100), 50);
});

test("totais, série, médias, lojas e máquinas", () => {
  const linhas = [
    { posId: "A", data: "2026-12-14", vendasQtd: 10, vendasValor: 100 }, // segunda
    { posId: "B", data: "2026-12-14", vendasQtd: 5, vendasValor: 50 },
    { posId: "A", data: "2026-12-15", vendasQtd: 4, vendasValor: 40 },
    { posId: "B", data: "2026-12-15", vendasQtd: 0, vendasValor: 0 },
    { posId: "A", data: "2026-12-16", vendasQtd: 2, vendasValor: 20 }, // hoje (parcial)
  ];
  const r = montarAnaliseValores({
    linhas,
    linhasAnteriores: [{ posId: "A", data: "2026-12-12", vendasQtd: 8, vendasValor: 80 }],
    maquinas,
    inicio: "2026-12-13",
    fim: "2026-12-16",
    hoje: "2026-12-16",
  });
  assert.equal(r.totais.valor, 210);
  assert.equal(r.totais.qtd, 21);
  assert.equal(r.totais.ticket, 10);
  assert.equal(r.totais.diasMonitorados, 3);
  // média só de dias fechados (14 e 15): (150 + 40) / 2
  assert.equal(r.totais.mediaDia, 95);
  assert.equal(r.totais.melhorDia.data, "2026-12-14");
  assert.equal(r.totais.piorDia.data, "2026-12-15");
  assert.equal(r.totais.valorAnterior, 80);
  assert.equal(r.totais.variacaoValor, 162.5);
  // série cobre todos os dias, inclusive o 13 sem monitoramento
  assert.equal(r.serie.length, 4);
  assert.equal(r.serie[0].monitorado, false);
  assert.equal(r.serie[3].parcial, true);
  // dia da semana: segunda (1) = 150, terça (2) = 40
  assert.equal(r.porDiaSemana[1].media, 150);
  assert.equal(r.porDiaSemana[2].media, 40);
  // máquinas: C sem venda entra com zero; A no topo
  assert.deepEqual(r.porMaquina.map((m) => m.posId), ["A", "B", "C"]);
  assert.equal(r.porMaquina[0].participacao, 76.19);
  assert.equal(r.porMaquina[0].variacao, 100);
  assert.equal(r.totais.maquinasSemVenda, 1);
  // lojas: Shopping junta A e B; C vai para "Sem loja no sistema"
  assert.equal(r.porLoja[0].loja, "Shopping");
  assert.equal(r.porLoja[0].valor, 210);
  assert.equal(r.porLoja[0].maquinas, 2);
  assert.equal(r.porLoja[1].loja, "Sem loja no sistema");
});

test("sem dados: tudo zerado, sem quebrar", () => {
  const r = montarAnaliseValores({ linhas: [], maquinas: new Map(), inicio: "2026-12-01", fim: "2026-12-03", hoje: "2026-12-18" });
  assert.equal(r.totais.valor, 0);
  assert.equal(r.totais.ticket, 0);
  assert.equal(r.totais.melhorDia, null);
  assert.equal(r.serie.length, 3);
  assert.equal(r.totais.variacaoValor, null);
});
