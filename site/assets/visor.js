'use strict';

const $ = id => document.getElementById(id);
const names = registry.platforms;
const metricInfo = {
  kWh: ['Electricidad', 'kWh'], direct_L: ['Agua directa', 'L'], indirect_L: ['Agua indirecta', 'L'], kgCO2e: ['Emisiones', 'kg CO₂e']
};
const presetDescriptions = {
  Conservador: 'Apoyo profesional regular. 4 días, 15 consultas por día e intensidad 1×.',
  Central: 'Investigación, código y documentos. 5 días, 30 consultas por día e intensidad 2×.',
  Intensivo: 'Tareas de alta demanda. 6 días, 50 consultas por día e intensidad 3×.'
};
const equivalenceLabels = {
  microwave_w: 'Potencia de microondas (W)', microwave_minutes: 'Minutos por ciclo', tv_w: 'Potencia del televisor (W)', shower_l: 'Litros por ducha', car_kg_per_km: 'Automóvil (kg CO₂e/km)'
};
const format = new Intl.NumberFormat('es-CR', {maximumFractionDigits: 2});
const fmt = value => value === null ? 'Sin dato' : format.format(value);
const query = new URLSearchParams(location.search).get('escenario');
const matchingPreset = Object.keys(registry.presets).find(name => name.toLowerCase() === query);
let config = EcoIA.defaults(registry, matchingPreset ?? 'Central');
let current;

function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function inputField(title, object, key, options = {}) {
  const label = el('label', title);
  const field = el('input');
  field.type = options.text ? 'text' : 'number';
  field.value = object[key] ?? '';
  field.required = true;
  if (options.text) {
    field.maxLength = 120;
  } else {
    field.min = options.min ?? 0;
    if (options.max !== undefined) field.max = options.max;
    field.step = 'any';
  }
  field.addEventListener('input', () => {
    const valid = field.checkValidity() && (!options.text || Boolean(field.value.trim()));
    field.setAttribute('aria-invalid', String(!valid));
    object[key] = options.text ? field.value : field.value === '' ? NaN : field.valueAsNumber;
    update();
  });
  field.addEventListener('change', announce);
  label.append(field);
  return label;
}

function renderSettings() {
  const imported = config.mode === 'observed';
  const preset = config.preset;
  $('profile-help').textContent = presetDescriptions[preset] ?? 'Conteos por mes y plataforma con parámetros ambientales editables.';
  $('presets').replaceChildren(...Object.keys(registry.presets).map(name => {
    const button = el('button', name);
    button.type = 'button';
    button.setAttribute('aria-pressed', String(name === preset));
    button.onclick = () => {
      config = EcoIA.defaults(registry, name);
      renderSettings();
      $('presets').querySelector('[aria-pressed="true"]').focus();
      announce();
    };
    return button;
  }));
  $('mode').value = config.mode;
  $('mode').options[2].hidden = !imported;
  $('mode-help').textContent = imported ? 'La cobertura se lee del archivo. Seleccioná un perfil para volver a escenarios.' : config.mode === 'compare'
    ? 'Cada plataforma simula el volumen completo por separado.' : 'Los porcentajes reparten el volumen entre plataformas. Deben sumar 100 %.';
  $('shares').hidden = config.mode !== 'mix';
  $('shares').replaceChildren(...names.map(name => inputField(`${name} (%)`, config.shares, name, {max: 100})));
  $('period-tools').hidden = imported;
  $('add-period').disabled = config.periods.length >= EcoIAFiles.maxPeriods;
  $('periods').replaceChildren(...config.periods.map((period, i) => periodFields(period, i, imported)));
  const fields = el('div', undefined, 'grid');
  for (const name of names) fields.append(inputField(`${name} (Wh/consulta)`, config.energy, name, {min: 0.000001}), inputField(`${name} agua directa (L/kWh)`, config.direct, name));
  $('advanced-fields').replaceChildren(fields);
  $('equiv-fields').replaceChildren(...Object.entries(equivalenceLabels).map(([key, title]) => inputField(title, config.equivalents, key, {min: 0.000001})));
  update();
}

function periodFields(period, i, imported) {
  const card = el('fieldset', undefined, 'item');
  card.append(el('legend', imported ? period.label : `Período ${i + 1}`));
  if (!imported && config.periods.length > 1) {
    const remove = el('button', 'Quitar', 'danger compact');
    remove.type = 'button';
    remove.setAttribute('aria-label', `Quitar período ${i + 1}`);
    remove.onclick = () => {
      config.periods.splice(i, 1);
      renderSettings();
      focusPeriod(Math.min(i, config.periods.length - 1));
      announce();
    };
    card.append(remove);
  }
  if (imported) {
    card.append(el('p', names.map(name => `${name} ${fmt(period.counts[name])}`).join(' · '), 'small muted tight'));
  } else {
    card.append(inputField('Nombre del período', period, 'label', {text: true}));
  }
  const profile = el('div', undefined, 'grid spaced');
  if (!imported) {
    profile.append(inputField('Semanas', period, 'weeks'), inputField('Días activos por semana', period, 'days', {max: 7}),
      inputField('Consultas por día activo', period, 'queries'), inputField('Repetición (×)', period, 'repeat', {min: 1}));
  }
  profile.append(inputField('Intensidad (×)', period, 'intensity', {min: 0.000001}));
  const hydroLabel = el('label', 'Agua hidroeléctrica');
  const hydro = el('select');
  for (const [value, text] of [[1, 'Incluir evaporación atribuida'], [0, 'Excluir evaporación atribuida']]) {
    const option = el('option', text);
    option.value = value;
    hydro.append(option);
  }
  if (![0, 1].includes(period.grid.hydro)) {
    const option = el('option', `Asignación importada (${fmt(period.grid.hydro)})`);
    option.value = period.grid.hydro;
    hydro.append(option);
  }
  hydro.value = period.grid.hydro;
  hydro.onchange = () => {period.grid.hydro = Number(hydro.value); update(); announce();};
  hydroLabel.append(hydro);
  profile.append(hydroLabel);
  card.append(profile);
  const details = el('details');
  details.append(el('summary', 'Ajuste temporal y red'));
  const inputs = el('div', undefined, 'grid spaced');
  for (const name of names) inputs.append(inputField(`${name} factor temporal (×)`, period.rho, name, {min: 0.000001}));
  inputs.append(inputField('Agua base (L/kWh)', period.grid, 'water_base'), inputField('Incremento hidro (L/kWh)', period.grid, 'water_hydro'), inputField('Emisiones (kg CO₂e/kWh)', period.grid, 'carbon'));
  details.append(inputs, inputField('Referencia de red', period.grid, 'label', {text: true}));
  card.append(details);
  return card;
}

function table(headers, rows, title) {
  const result = el('table', undefined, 'compare-table');
  result.append(el('caption', title));
  const head = result.createTHead().insertRow();
  for (const h of headers) {
    const cell = el('th', h);
    cell.scope = 'col';
    head.append(cell);
  }
  const body = result.createTBody();
  for (const vals of rows) {
    const row = body.insertRow();
    const name = el('th', vals[0]);
    name.scope = 'row';
    row.append(name);
    for (const val of vals.slice(1)) row.insertCell().textContent = val;
  }
  return result;
}

function bar(label, name, value, max, unit) {
  const line = el('div', undefined, 'bar-row');
  const gauge = el('meter', undefined, `bar-meter ${name}`);
  gauge.setAttribute('aria-hidden', 'true');
  gauge.min = 0;
  gauge.max = max;
  gauge.value = value ?? 0;
  line.append(el('span', label), gauge, el('span', value === null ? 'Sin dato' : `${fmt(value)} ${unit}`, 'value'));
  return line;
}

function draw(result) {
  const metric = $('metric').value;
  const unit = metricInfo[metric][1];
  const observed = config.mode === 'observed';
  const headings = ['Plataforma', 'Consultas', ...Object.values(metricInfo).map(([label, u]) => `${label} (${u})`)];
  if (observed) headings.push('Períodos con dato');
  const cells = result.totals.map(row => [row.platform, ...['prompts', ...Object.keys(metricInfo)].map(key => fmt(row.available ? row[key] : null)), ...(observed ? [`${row.available}/${config.periods.length}`] : [])]);
  $('table').replaceChildren(table(headings, cells, 'Totales por plataforma'));
  const totalMax = Math.max(1e-12, ...result.totals.map(row => row[metric]));
  $('bars').replaceChildren(...result.totals.map(row => bar(row.platform, row.platform, row.available ? row[metric] : null, totalMax, unit)));
  const periodMax = result.rows.reduce((max, row) => Math.max(max, row[metric] ?? 0), 1e-12);
  const periods = config.periods.flatMap((period, index) => {
    const rows = result.rows.slice(index * names.length, (index + 1) * names.length);
    return [el('h3', period.label, 'period-title'), ...rows.map(row => bar(row.platform, row.platform, row[metric], periodMax, unit))];
  });
  $('period-bars').replaceChildren(...periods);
  $('period-table').replaceChildren(table(['Período', 'Plataforma', 'Cobertura', `Indicador (${unit})`], result.rows.map(row =>
    [row.period, row.platform, row.status, fmt(row[metric])]), `${metricInfo[metric][0]} por período y plataforma`));
  const selected = result.totals.find(row => row.platform === $('equiv-platform').value);
  const scale = EcoIA.equivalents(selected, config.equivalents);
  const items = [[scale.microwave_cycles, 'ciclos de microondas'], [scale.tv_hours, 'horas de televisor'], [scale.showers_direct, 'duchas · agua directa'], [scale.showers_indirect, 'duchas · agua indirecta'], [scale.car_km, 'km en automóvil de gasolina']];
  $('equiv').replaceChildren(...items.map(([number, label]) => {
    const tile = el('div');
    tile.append(el('strong', fmt(selected.available ? number : null)), el('span', label, 'small'));
    return tile;
  }));
  $('result-note').textContent = observed ? 'Acumulados sobre meses con datos. El consumo se modela a partir de los conteos del archivo.'
    : config.mode === 'compare' ? 'Cada fila supone una ejecución alternativa. Los parámetros de Gemini y Claude son hipótesis de simulación.'
      : `Se reparten ${fmt(result.totals.reduce((total, row) => total + row.prompts, 0))} consultas. Los consumos dependen de los parámetros seleccionados.`;
}

function drawSensitivity() {
  const association = Number($('s-association').value);
  const hydro = Number($('s-hydro').value);
  const rows = sensitivity.filter(row => row[0] === association && row[1] === hydro)
    .map(([, , name, key, p05, p50, p95]) => [name, metricInfo[key].join(' · '), fmt(p05), fmt(p50), fmt(p95)]);
  $('sensitivity').replaceChildren(table(['Plataforma', 'Indicador', 'P5', 'P50', 'P95'], rows, 'Percentiles de simulación'));
}

function update() {
  current = null;
  let message = '';
  try {
    current = EcoIA.calculate(config, registry);
    draw(current);
  } catch (error) {
    current = null;
    message = error.message;
    $('result-note').textContent = 'Ajustá la configuración para volver a calcular.';
    for (const id of ['table', 'bars', 'period-bars', 'period-table', 'equiv']) $(id).replaceChildren();
  }
  if ($('error').textContent !== message) $('error').textContent = message;
  $('csv').disabled = !current;
  $('json').disabled = !current;
}

function announce() {
  if (current) {
    const target = $('result-status');
    target.textContent = '';
    const first = current.totals[0];
    requestAnimationFrame(() => {
      target.textContent = `Resultados actualizados. ChatGPT: ${first.available ? fmt(first.kWh) + ' kilovatios hora' : 'sin dato'}.`;
    });
  }
}

function focusPeriod(index) {
  $('periods').children[index]?.querySelector('input')?.focus();
}

function download(filename, data, type) {
  const url = URL.createObjectURL(new Blob([data], {type}));
  const link = el('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportCsv() {
  const columns = ['period', 'platform', 'status', 'prompts', ...Object.keys(metricInfo)];
  const quote = EcoIAFiles.csvCell;
  download('EcoIA_v4_resultados.csv', columns.map(quote).join(',') + '\n' + current.rows.map(row => columns.map(key => quote(row[key])).join(',')).join('\n') + '\n', 'text/csv;charset=utf-8');
}

function newPeriod() {
  if (config.periods.length >= EcoIAFiles.maxPeriods) return;
  const period = EcoIA.copy(EcoIA.defaults(registry, config.preset).periods[0]);
  let i = config.periods.length + 1;
  while (config.periods.some(existing => existing.label === `Período ${i}`)) i++;
  period.label = `Período ${i}`;
  period.weeks = 1;
  config.periods.push(period);
  renderSettings();
  focusPeriod(config.periods.length - 1);
  announce();
}

function twoPeriods() {
  const initial = EcoIA.defaults(registry, config.preset).periods[0];
  const early = EcoIA.copy(initial);
  early.label = 'Primera mitad';
  early.weeks /= 2;
  early.rho = Object.fromEntries(names.map(name => [name, 1.5]));
  initial.label = 'Segunda mitad';
  initial.weeks /= 2;
  config.periods = [early, initial];
  renderSettings();
  $('by-period').open = true;
  announce();
}

$('csv').onclick = exportCsv;
$('json').onclick = () => download('EcoIA_v4_configuracion.json', JSON.stringify(config, null, 2), 'application/json');
$('mode').onchange = () => {
  const next = $('mode').value;
  if (config.mode === 'observed') config = EcoIA.defaults(registry);
  if (config.mode === 'mix' && next === 'compare') {
    const defaults = EcoIA.defaults(registry).shares;
    for (const name of names) {
      const share = config.shares[name];
      if (!Number.isFinite(share) || share < 0 || share > 100) config.shares[name] = defaults[name];
    }
  }
  config.mode = next;
  renderSettings();
  announce();
};
$('import').onchange = async event => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    if (file.size > EcoIAFiles.maxBytes) throw new Error(EcoIAFiles.sizeMessage);
    config = EcoIAFiles.read(await file.text(), registry, EcoIA);
    renderSettings();
    $('import-message').textContent = 'Configuración recuperada.';
  } catch (error) {
    $('import-message').textContent = `El archivo no se pudo abrir. ${error.message}`;
  }
  event.target.value = '';
};
$('add-period').onclick = newPeriod;
$('two-periods').onclick = twoPeriods;
for (const id of ['metric', 'equiv-platform']) $(id).onchange = () => {update(); announce();};
for (const id of ['s-association', 's-hydro']) $(id).onchange = drawSensitivity;
renderSettings();
drawSensitivity();
