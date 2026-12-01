import assert from "node:assert/strict";
import test from "node:test";
import {
  dataValida,
  deslocarDataPrevista,
  diasEntre,
  hojeSaoPaulo,
  janelaDaRota,
  resumoRota,
  situacaoTarefa,
  somarDias,
  validarPlano,
} from "../src/utils/rotasAno.js";

test("datas: valida, soma e conta dias (inclusive virada de ano e bissexto)", () => {
  assert.equal(dataValida("2026-02-29"), false);
  assert.equal(dataValida("2028-02-29"), true);
  assert.equal(dataValida("2026-13-01"), false);
  assert.equal(dataValida("01/12/2026"), false);
  assert.equal(somarDias("2026-12-28", 7), "2027-01-04");
  assert.equal(diasEntre("2027-01-18", "2027-03-01"), 42);
  assert.equal(diasEntre("2026-03-01", "2026-02-27"), -2);
});

test("hoje é calculado no fuso de São Paulo", () => {
  // 01:30 UTC de 02/12 ainda é 01/12 em São Paulo (UTC-3).
  assert.equal(hojeSaoPaulo(new Date("2026-12-02T01:30:00Z")), "2026-12-01");
});

test("janela da rota vai até a véspera da rota seguinte; a última não tem fim", () => {
  const datas = ["2026-12-14", "2026-12-01", "2026-12-07"];
  assert.deepEqual(janelaDaRota(datas, "2026-12-01"), { inicio: "2026-12-01", fim: "2026-12-06" });
  assert.deepEqual(janelaDaRota(datas, "2026-12-14"), { inicio: "2026-12-14", fim: null });
});

test("situação das tarefas e da rota", () => {
  const hoje = "2026-12-10";
  assert.equal(situacaoTarefa({ concluida: false, dataPrevista: null }, "2026-12-07", hoje), "atrasada");
  assert.equal(situacaoTarefa({ concluida: false, dataPrevista: "2026-12-10" }, "2026-12-07", hoje), "hoje");
  assert.equal(situacaoTarefa({ concluida: false, dataPrevista: "2026-12-12" }, "2026-12-07", hoje), "futura");
  assert.equal(situacaoTarefa({ concluida: true, dataPrevista: null }, "2026-12-01", hoje), "feita");

  assert.equal(resumoRota("2026-12-20", [], hoje).status, "sem_tarefas");
  assert.equal(resumoRota("2026-12-20", [{ concluida: false }], hoje).status, "planejada");
  assert.equal(resumoRota("2026-12-10", [{ concluida: false }], hoje).status, "hoje");
  const misto = resumoRota("2026-12-07", [{ concluida: true }, { concluida: false, dataPrevista: "2026-12-12" }], hoje);
  assert.deepEqual([misto.status, misto.feitas, misto.pendentes], ["andamento", 1, 1]);
  assert.equal(resumoRota("2026-12-07", [{ concluida: true }], hoje).status, "concluida");
  assert.equal(resumoRota("2026-12-07", [{ concluida: true }, { concluida: false }], hoje).status, "atrasada");
});

test("plano: valida quantidade, ano, repetição e excesso de datas", () => {
  assert.match(validarPlano({ ano: 2026, quantidade: 0, datas: [] }).erro, /quantidade/);
  assert.match(validarPlano({ ano: 2026, quantidade: 3, datas: ["2027-01-01"] }).erro, /não é de 2026/);
  assert.match(validarPlano({ ano: 2026, quantidade: 3, datas: ["2026-01-05", "2026-01-05"] }).erro, /repetidas/);
  assert.match(validarPlano({ ano: 2026, quantidade: 1, datas: ["2026-01-05", "2026-02-05"] }).erro, /plano é de 1/);
  assert.deepEqual(validarPlano({ ano: "2026", quantidade: "4", datas: ["2026-03-01", "2026-01-05"] }), {
    quantidade: 4,
    datas: ["2026-01-05", "2026-03-01"],
  });
});

test("copiar: data combinada mantém a distância do dia da rota ou fica sem data", () => {
  const janela = { inicio: "2026-12-14", fim: "2026-12-20" };
  assert.equal(deslocarDataPrevista("2026-12-05", "2026-12-01", janela), "2026-12-18");
  assert.equal(deslocarDataPrevista("2026-12-30", "2026-12-01", janela), null);
  assert.equal(deslocarDataPrevista(null, "2026-12-01", janela), null);
});
