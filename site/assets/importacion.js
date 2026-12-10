'use strict';

const EcoIAFiles = (() => {
  const maxBytes = 524288;
  const maxPeriods = 240;
  const sizeMessage = 'El JSON excede 512 KiB.';

  function record(value, keys) {
    if (!value || Object.getPrototypeOf(value) !== Object.prototype) throw new Error('El JSON tiene un campo incompatible.');
    return Object.fromEntries(keys.map(key => [key, Object.hasOwn(value, key) ? value[key] : undefined]));
  }

  function read(text, registry, engine) {
    if (typeof text !== 'string' || new TextEncoder().encode(text).length > maxBytes) throw new Error(sizeMessage);
    const raw = JSON.parse(text);
    const config = record(raw, ['schema', 'version', 'preset', 'mode', 'shares', 'energy', 'direct', 'equivalents', 'periods']);
    if (!Array.isArray(config.periods) || !config.periods.length || config.periods.length > maxPeriods) throw new Error(`El JSON debe contener entre 1 y ${maxPeriods} períodos.`);
    for (const key of ['shares', 'energy', 'direct']) config[key] = record(config[key], registry.platforms);
    config.equivalents = record(config.equivalents, Object.keys(registry.equivalences));
    const observed = config.mode === 'observed';
    const hasPreset = typeof config.preset === 'string' && Object.hasOwn(registry.presets, config.preset);
    config.preset = observed ? 'Conteos agregados' : hasPreset ? config.preset : 'Central';
    config.periods = config.periods.map(value => {
      const period = record(value, ['label', 'kind', 'intensity', 'rho', 'grid', ...(observed ? ['counts'] : ['weeks', 'days', 'queries', 'repeat'])]);
      period.rho = record(period.rho, registry.platforms);
      period.grid = record(period.grid, ['label', 'hydro', 'water_base', 'water_hydro', 'carbon']);
      if (observed) period.counts = record(period.counts, registry.platforms);
      for (const label of [period.label, period.grid.label]) {
        if (typeof label !== 'string' || label.length > 120) throw new Error('Los nombres de períodos y redes admiten hasta 120 caracteres.');
      }
      return period;
    });
    engine.calculate(config, registry);
    return config;
  }

  function csvCell(value) {
    const text = String(value ?? '');
    const normalized = text.normalize('NFKC');
    const protectedText = typeof value === 'string' && /^(?:[\t\r\n]|\s*[=+\-@])/u.test(normalized) ? `'${text}` : text;
    return `"${protectedText.replaceAll('"', '""')}"`;
  }

  return {maxBytes, maxPeriods, sizeMessage, read, csvCell};
})();

if (typeof module !== 'undefined') module.exports = EcoIAFiles;
