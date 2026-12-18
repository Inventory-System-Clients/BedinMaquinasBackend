import test from "node:test";
import assert from "node:assert/strict";
import {
  codigoParaPosId,
  leitorIgnorado,
  leitoresParaImportar,
  lojaPeloNomeDoPonto,
} from "../src/utils/machinePayImportacao.js";

const lojas = [
  { id: 1, nome: "Mercado Bom Preço" },
  { id: 2, nome: "Shopping" },
  { id: 3, nome: "Shopping Centro" },
  { id: 4, nome: "Bar" },
  { id: 5, nome: "A definir (Machine Pay)" },
];

test("loja pelo nome do ponto: ignora acento/maiúscula e prefere a mais específica", () => {
  assert.equal(lojaPeloNomeDoPonto("Loja 03 MERCADO BOM PRECO", lojas).id, 1);
  assert.equal(lojaPeloNomeDoPonto("Loja 01 Shopping Centro Garra", lojas).id, 3);
  assert.equal(lojaPeloNomeDoPonto("Shopping Norte", lojas).id, 2);
  // "Bar" tem menos de 4 letras; "Barra" não é a palavra "Bar"
  assert.equal(lojaPeloNomeDoPonto("Bar do Zé", lojas), null);
  assert.equal(lojaPeloNomeDoPonto("Posto Avenida", lojas), null);
  assert.equal(lojaPeloNomeDoPonto("Machine Pay a definir", lojas), null);
});

test("código MP + posId, sem repetir", () => {
  assert.equal(codigoParaPosId("900001", ["M01"]), "MP900001");
  assert.equal(codigoParaPosId("900001", ["mp900001", "MP900001-2"]), "MP900001-3");
});

test("leitores ignorados: caixa livre e desativados", () => {
  assert.equal(leitorIgnorado("CAIXA LIVRE estoque"), true);
  assert.equal(leitorIgnorado("Loja 9 (desativada)"), true);
  assert.equal(leitorIgnorado("Loja 9"), false);
});

test("o que importar: sem máquina, sem repetir, e só uma vez no automático", () => {
  const leituras = [
    { posId: "1", nomePonto: "A" },
    { posId: "2", nomePonto: "B" },
    { posId: "3", nomePonto: "C" },
    { posId: "3", nomePonto: "C de novo" },
    { posId: "4", nomePonto: "CAIXA LIVRE" },
  ];
  const base = { leituras, posIdsComMaquina: new Set(["1"]), posIdsJaImportados: new Set(["2"]) };
  assert.deepEqual(leitoresParaImportar(base).map((l) => l.posId), ["3"]);
  // manual: o importado antes (e apagado) volta
  assert.deepEqual(leitoresParaImportar({ ...base, forcar: true }).map((l) => l.posId), ["2", "3"]);
  // manual só de um leitor
  assert.deepEqual(leitoresParaImportar({ ...base, forcar: true, posIds: ["2"] }).map((l) => l.posId), ["2"]);
});
