'use strict';

const EcoIA = (() => {
  const metrics = ['kWh', 'direct_L', 'indirect_L', 'kgCO2e'];
  const zero = () => Object.fromEntries(metrics.map(key => [key, 0]));
  const copy = value => JSON.parse(JSON.stringify(value));

  function defaults(registry, preset = 'Central') {
    const r = registry.reference;
    const names = registry.platforms;
    return {
      schema: 1, version: registry.version, preset, mode: 'compare',
      shares: {ChatGPT: 60, Gemini: 15, Claude: 25},
      energy: {ChatGPT: r.chat_mean_wh, Gemini: r.gemini_median_wh * (r.chat_mean_wh / r.chat_median_wh), Claude: r.claude_hypothesis_wh},
      direct: {ChatGPT: r.chat_direct_ml / r.chat_mean_wh, Gemini: r.gemini_direct_median_ml / r.gemini_median_wh, Claude: r.chat_direct_ml / r.chat_mean_wh},
      equivalents: copy(registry.equivalences),
      periods: [{label: 'Período de referencia', kind: 'scenario', weeks: registry.reference_weeks,
        ...registry.presets[preset], repeat: 1, rho: Object.fromEntries(names.map(name => [name, 1])),
        grid: {label: 'Referencia de EE. UU. derivada de OpenAI', hydro: 1, water_base: r.chat_indirect_nohydro_ml / r.chat_mean_wh,
          water_hydro: (r.chat_indirect_ml - r.chat_indirect_nohydro_ml) / r.chat_mean_wh, carbon: r.chat_co2_g / r.chat_mean_wh}}]
    };
  }

  function requireNumber(value, label, min = 0, max = Infinity) {
    if (!Number.isFinite(value) || value < min || value > max) throw new Error(`Revisá ${label}.`);
  }

  function validate(config, registry) {
    const names = registry.platforms;
    if (!config || config.schema !== 1 || config.version !== registry.version) throw new Error('Se requiere una configuración EcoIA 4.0 (esquema 1).');
    if (!['compare', 'mix', 'observed'].includes(config.mode)) throw new Error('Revisá la modalidad de uso.');
    if (!Array.isArray(config.periods) || !config.periods.length) throw new Error('Agregá al menos un período.');
    const observed = config.mode === 'observed';
    for (const name of names) {
      requireNumber(config.energy?.[name], `Wh por consulta de ${name}`, 0.000001);
      requireNumber(config.direct?.[name], `agua directa de ${name}`);
      requireNumber(config.shares?.[name], `el reparto de ${name}`, 0, 100);
    }
    const share = names.reduce((total, name) => total + config.shares[name], 0);
    if (config.mode === 'mix' && Math.abs(share - 100) > 1e-8) throw new Error('Los porcentajes de reparto deben sumar 100 %.');
    for (const key of Object.keys(registry.equivalences)) requireNumber(config.equivalents?.[key], `la equivalencia ${key}`, 0.000001);
    const labels = new Set();
    for (const p of config.periods) {
      if (typeof p?.label !== 'string' || !p.label.trim() || labels.has(p.label.trim())) throw new Error('Cada período necesita una etiqueta única.');
      labels.add(p.label.trim());
      if (p.kind !== (observed ? 'observed' : 'scenario')) throw new Error('La modalidad y el tipo deben coincidir para todos los períodos.');
      if (observed) {
        for (const name of names) {
          const n = p.counts?.[name];
          if (n !== null && (!Number.isSafeInteger(n) || n < 0)) throw new Error(`Revisá el conteo de ${name} en ${p.label}.`);
        }
      } else {
        requireNumber(p.weeks, `las semanas de ${p.label}`);
        requireNumber(p.days, `los días de ${p.label}`, 0, 7);
        requireNumber(p.queries, `las consultas por día de ${p.label}`);
        requireNumber(p.repeat, `la repetición de ${p.label}`, 1);
      }
      requireNumber(p.intensity, `la intensidad de ${p.label}`, 0.000001);
      for (const name of names) requireNumber(p.rho?.[name], `el factor temporal de ${name}`, 0.000001);
      if (typeof p.grid?.label !== 'string' || !p.grid.label.trim()) throw new Error('Identificá la referencia de red para cada período.');
      requireNumber(p.grid.hydro, 'la asignación hidroeléctrica', 0, 1);
      for (const key of ['water_base', 'water_hydro', 'carbon']) requireNumber(p.grid[key], `el factor de red ${key}`);
    }
    return config;
  }

  function calculate(config, registry) {
    validate(config, registry);
    const names = registry.platforms;
    const totals = Object.fromEntries(names.map(name => [name, {platform: name, prompts: 0, ...zero(), available: 0, missing: 0}]));
    const rows = [];
    for (const p of config.periods) {
      const gridWater = p.grid.water_base + p.grid.water_hydro * p.grid.hydro;
      for (const name of names) {
        const total = totals[name];
        const share = config.mode === 'mix' ? config.shares[name] / 100 : 1;
        const n = p.kind === 'observed' ? p.counts[name] : p.weeks * p.days * p.queries * p.repeat * share;
        if (n === null) {
          total.missing++;
          rows.push({period: p.label, platform: name, status: 'Sin dato', prompts: null, ...Object.fromEntries(metrics.map(key => [key, null]))});
          continue;
        }
        const kWh = n * p.intensity * config.energy[name] * p.rho[name] / 1000;
        const row = {period: p.label, platform: name, status: p.kind === 'observed' ? 'Conteo del archivo' : 'Escenario', prompts: n,
          kWh, direct_L: kWh * config.direct[name], indirect_L: kWh * gridWater, kgCO2e: kWh * p.grid.carbon};
        if (![n, ...metrics.map(key => row[key])].every(Number.isFinite)) throw new Error('El resultado supera el rango numérico.');
        total.available++;
        for (const key of ['prompts', ...metrics]) {
          total[key] += row[key];
          if (!Number.isFinite(total[key])) throw new Error('El acumulado supera el rango numérico.');
        }
        rows.push(row);
      }
    }
    return {rows, totals: Object.values(totals)};
  }

  function equivalents(row, e) {
    return {microwave_cycles: row.kWh / (e.microwave_w / 1000 * e.microwave_minutes / 60), tv_hours: row.kWh / (e.tv_w / 1000),
      showers_direct: row.direct_L / e.shower_l, showers_indirect: row.indirect_L / e.shower_l, car_km: row.kgCO2e / e.car_kg_per_km};
  }

  return {copy, defaults, validate, calculate, equivalents};
})();

if (typeof module !== 'undefined') module.exports = EcoIA;
