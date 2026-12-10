'use strict';

const assert = require('node:assert/strict');
const {test} = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const engine = require('../site/assets/motor');
const files = require('../site/assets/importacion');
const registry = require('../site/recursos/fuentes/parametros.json');
const observed = require('../site/recursos/datos/conteos_sinteticos.json');

const root = path.resolve(__dirname, '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');
const calculate = config => engine.calculate(config, registry);
const fresh = preset => engine.defaults(registry, preset);
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) <= 1e-9, `${actual} frente a ${expected}`);
const asJson = config => files.read(JSON.stringify(config), registry, engine);

test('Los nueve escenarios coinciden con la referencia numérica de la v3', () => {
  const lines = read('tests/fixtures/referencia_v3_escenarios.csv').trim().split(/\r?\n/).slice(1);
  assert.equal(lines.length, 9);
  for (const line of lines) {
    const [preset, platform, prompts, , kWh, direct, indirect, carbon] = line.split(',');
    const actual = calculate(fresh(preset)).totals.find(row => row.platform === platform);
    const pairs = [[actual.prompts, prompts], [actual.kWh, kWh], [actual.direct_L, direct], [actual.indirect_L, indirect], [actual.kgCO2e, carbon]];
    for (const [value, expected] of pairs) close(value, Number(expected));
  }
});

test('El reparto conserva el volumen, la repetición lo multiplica y un total inválido se rechaza', () => {
  const config = fresh();
  config.mode = 'mix';
  close(calculate(config).totals.reduce((sum, row) => sum + row.prompts, 0), 30300);
  config.periods[0].repeat = 2;
  close(calculate(config).totals.reduce((sum, row) => sum + row.prompts, 0), 60600);
  config.shares.ChatGPT = 50;
  assert.throws(() => calculate(config), /sumar 100/);
});

test('Períodos y convenciones se acumulan con su propia red y sobreviven la exportación', () => {
  const config = fresh();
  close(calculate(config).totals[0].indirect_L, 666.6);
  const later = config.periods[0];
  later.grid.hydro = 0;
  close(calculate(config).totals[0].indirect_L, 345.42);
  later.weeks = 101;
  const early = engine.copy(later);
  early.label = 'Primera mitad';
  early.rho.ChatGPT = 1.5;
  early.grid.carbon = 1;
  config.periods.unshift(early);
  const total = calculate(config).totals[0];
  close(total.kWh, 219.675);
  close(total.kgCO2e, 177.255);
  assert.deepEqual(calculate(asJson(config)), calculate(config));
});

test('La cobertura sintética distingue cero explícito de ausencia de datos', () => {
  const result = calculate(asJson(observed));
  assert.deepEqual(result.totals.map(row => row.prompts), [270, 30, 50]);
  assert.equal(result.rows.find(row => row.period === '2025-03').prompts, null);
  assert.equal(result.rows.find(row => row.period === '2025-02' && row.platform === 'ChatGPT').prompts, 0);
});

test('La importación valida la forma, los tipos, la versión y los límites', () => {
  assert.throws(() => files.read('x'.repeat(files.maxBytes + 1), registry, engine), /512 KiB/);
  assert.throws(() => files.read('[42]', registry, engine), /campo incompatible/);
  const config = fresh();
  config.version = '9.0';
  assert.throws(() => asJson(config), /esquema 1/);
  config.version = registry.version;
  config.periods[0].weeks = '202';
  assert.throws(() => asJson(config), /semanas/);
  config.periods[0].weeks = 1;
  config.periods[0].label = 'a'.repeat(121);
  assert.throws(() => asJson(config), /120 caracteres/);
  config.periods[0].label = 'Período';
  config.periods = Array.from({length: files.maxPeriods}, (_, i) => ({...config.periods[0], label: `Período ${i + 1}`}));
  assert.equal(asJson(config).periods.length, files.maxPeriods);
  config.periods.push(config.periods[0]);
  assert.throws(() => asJson(config), /240/);
});

test('La importación elimina metadatos ajenos y conserva etiquetas como datos', () => {
  const config = fresh();
  config.notes = {detail: 'Campo desconocido'};
  config.periods[0].label = 'Trabajo <2026> y documentos';
  config.periods[0].grid.detail = 'Campo desconocido';
  const clean = asJson(config);
  assert.equal(clean.periods[0].label, 'Trabajo <2026> y documentos');
  assert.ok(!Object.hasOwn(clean, 'notes'));
  assert.ok(!Object.hasOwn(clean.periods[0].grid, 'detail'));
});

test('La escritura CSV conserva números y evita la interpretación de texto como fórmula', () => {
  assert.equal(files.csvCell('Investigación, «A»'), '"Investigación, «A»"');
  assert.equal(files.csvCell('Una "cita"'), '"Una ""cita"""');
  assert.equal(files.csvCell(' =1+1'), '"\' =1+1"');
  assert.equal(files.csvCell('＋1'), '"\'＋1"');
  assert.equal(files.csvCell(-1), '"-1"');
});

test('Los percentiles generados cubren los seis conjuntos y conservan el orden', () => {
  const sensitivity = vm.runInNewContext(`${read('site/assets/datos.js')}\nJSON.stringify(sensitivity);`);
  const rows = JSON.parse(sensitivity);
  assert.equal(rows.length, 72);
  assert.equal(new Set(rows.map(row => `${row[0]}|${row[1]}`)).size, 6);
  for (const [, , , , low, median, high] of rows) assert.ok(low <= median && median <= high);
  close(rows.find(row => row[0] === 0.5 && row[1] === 1 && row[2] === 'ChatGPT' && row[3] === 'kWh')[6], 322.34789863652355);
});
