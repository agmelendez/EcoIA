"""Genera las páginas estáticas y los datos del visor a partir de archivos versionados."""
import argparse
import csv
import html
import json
import math
import re
import subprocess
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / 'site'
PAGES = {
    'portada': ('', 'Inicio', 'EcoIA | Estimá el consumo de recursos de la IA', 'Estimá electricidad, agua y emisiones de escenarios de uso de ChatGPT, Gemini y Claude.'),
    'calcular': ('calcular/', 'Simulador', 'Simulador | EcoIA', 'Configurá escenarios de uso y compará electricidad, agua y emisiones.'),
    'biblioteca': ('biblioteca/', 'Fuentes y datos', 'Fuentes y datos | EcoIA', 'Artículos, datos, parámetros y paquete reproducible de EcoIA.'),
    'accesibilidad': ('accesibilidad/', 'Accesibilidad y privacidad', 'Accesibilidad y privacidad | EcoIA', 'Preferencias de lectura, navegación con teclado y tratamiento local de datos.'),
    'articulo': ('articulo/', 'Artículo', 'Artículo de investigación | EcoIA', 'Huella operativa del uso profesional de IA generativa. Artículo de EcoIA 4.0.'),
}
CSP = ("default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'none'; "
       "object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'; worker-src 'none'")


def article_markup(pandoc):
    source = (ROOT / 'documentos' / 'articulo.md').read_text(encoding='utf-8')
    source = source.replace('## Resumen', '# Resumen', 1).replace('## Abstract', '# Abstract', 1)
    source = source.replace('# Abstract\n', '::: {lang="en"}\n# Abstract\n', 1)
    source = source.replace('# 1. Introducción', ':::\n\n# 1. Introducción', 1)
    source = source.replace('## Reproducibilidad y declaración de uso de IA', '# Reproducibilidad y declaración de uso de IA')
    source = source.replace('## Referencias', '# Referencias')
    source = source.replace('# 2. Evidencia y comparabilidad', '# 2. Evidencia y comparabilidad {#2-evidencia-y-comparabilidad}')
    source = source.replace('# 3. Métodos', '# 3. Métodos {#3-metodos}')
    source = re.sub(r'^\*\*CIOdD-UCR / UNED\*\*.*\nDocumento de trabajo · EcoIA v4.0\n', '', source, count=1, flags=re.MULTILINE)
    source = source.replace('](figuras/', '](../recursos/figuras/')
    result = subprocess.run([pandoc, '--from=markdown+ascii_identifiers-raw_html-raw_tex', '--to=html5', '--mathml', '--shift-heading-level-by=1'],
                            input=source, text=True, capture_output=True, check=True).stdout
    result = re.sub(r'\sstyle="[^"]*"', '', result)
    result = result.replace('<table>', '<div class="scroll article-table" role="region" aria-label="Tabla del artículo" tabindex="0"><table>')
    result = result.replace('</table>', '</table></div>')
    result = result.replace('<th>', '<th scope="col">')
    return result


def render(key, fragment):
    path, _, title, description = PAGES[key]
    prefix = '../' if path else './'
    navigation = []
    for name in ('portada', 'calcular', 'biblioteca'):
        href, label, _, _ = PAGES[name]
        attr = ' aria-current="page"' if name == key else ''
        navigation.append(f'<a href="{prefix}{href}index.html"{attr}>{label}</a>')
    css = f'<link rel="stylesheet" href="{prefix}assets/calculadora.css">' if key == 'calcular' else ''
    scripts = ''.join(f'<script src="{prefix}assets/{name}.js" defer></script>' for name in ('datos', 'motor', 'importacion', 'visor')) if key == 'calcular' else ''
    main_class = ' class="wrap"' if key == 'calcular' else ''
    return f'''<!doctype html>
<html lang="es-CR">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="{CSP}">
<meta name="referrer" content="no-referrer">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="{html.escape(description)}">
<title>{html.escape(title)}</title>
<link rel="icon" href="{prefix}assets/ecoia.svg" type="image/svg+xml">
<link rel="stylesheet" href="{prefix}assets/portal.css">
{css}
<script src="{prefix}assets/preferencias.js" defer></script>
{scripts}
</head>
<body>
<a class="button primary skip" href="#contenido">Saltar al contenido</a>
<header class="top">
  <div class="wrap top-inner">
    <a class="brand" href="{prefix}index.html" aria-label="EcoIA, inicio"><img src="{prefix}assets/ecoia.svg" width="32" height="32" alt="" aria-hidden="true">Eco<span>IA</span></a>
    <nav class="nav" aria-label="Navegación principal">{''.join(navigation)}</nav>
    <details class="preferences" id="preferencias" hidden>
      <summary>Accesibilidad</summary>
      <div class="preferences-body">
        <button id="preferencia-contraste" aria-pressed="false" hidden>Contraste alto</button>
        <button id="preferencia-texto" aria-pressed="false" hidden>Texto ampliado</button>
      </div>
    </details>
  </div>
</header>
<main id="contenido" tabindex="-1"{main_class}>
{fragment.rstrip()}
</main>
<footer class="footer"><div class="wrap"><p>EcoIA 4.0 · Agustín Gómez Meléndez</p><p><a href="{prefix}accesibilidad/index.html">Accesibilidad y privacidad</a></p></div></footer>
</body>
</html>
'''


def article_page(content):
    return f'''<article class="wrap reading" aria-labelledby="article-title">
<header class="page-head">
  <p class="kicker">Documento de trabajo · EcoIA 4.0</p>
  <h1 id="article-title">Huella operativa del uso profesional de IA generativa</h1>
  <p class="lead">Escenarios y sensibilidad por períodos para ChatGPT, Gemini y Claude</p>
  <p>Agustín Gómez Meléndez · CIOdD-UCR / UNED · 10 de diciembre de 2026</p>
  <p class="toolbar"><a class="button" href="../recursos/articulo_EcoIA_v4.pdf">Descargar PDF</a><a href="../biblioteca/index.html#datos">Consultar datos y método</a></p>
</header>
{content}
</article>'''


def data_script():
    registry = json.loads((SITE / 'recursos/fuentes/parametros.json').read_text(encoding='utf-8'))
    with (SITE / 'recursos/datos/sensibilidad_v4.csv').open(newline='', encoding='utf-8') as source:
        rows = [[float(r['rho_latente']), int(r['hidro']), r['platform'], r['metric'],
                 float(r['p05']), float(r['p50']), float(r['p95'])] for r in csv.DictReader(source)]
    dump = lambda value: json.dumps(value, ensure_ascii=False, allow_nan=False, separators=(',', ':'))
    return f"'use strict';\n\nconst registry = {dump(registry)};\nconst sensitivity = {dump(rows)};\n"


def home_examples(fragment):
    registry = json.loads((SITE / 'recursos/fuentes/parametros.json').read_text(encoding='utf-8'))
    with (SITE / 'recursos/datos/escenarios.csv').open(newline='', encoding='utf-8') as source:
        rows = [row for row in csv.DictReader(source) if row['scenario'] == 'Central']
    names = registry['platforms']
    counts = {float(row['prompts']) for row in rows}
    if [row['platform'] for row in rows] != names or len(counts) != 1:
        raise ValueError('El ejemplo de portada necesita una alternativa central por plataforma con un mismo volumen.')
    largest = max(float(row['kWh']) for row in rows)
    scale = max(10, 10 * math.ceil(largest * 1.1 / 10))
    bars = []
    for row in rows:
        name = html.escape(row['platform'], quote=True)
        kwh = f"{float(row['kWh']):.2f}"
        bars.append(f'<div class="bar-row"><span>{name}</span><meter class="bar-meter {name}" min="0" max="{scale}" value="{kwh}" aria-hidden="true"></meter><span class="value">{kwh.replace(".", ",")} kWh</span></div>')
    count = f'{counts.pop():,.0f}'.replace(',', ' ')
    return (fragment.replace('{{BARRAS_CENTRALES}}', '\n        '.join(bars))
            .replace('{{CONSULTAS_CENTRALES}}', count)
            .replace('{{SEMANAS_REFERENCIA}}', str(registry['reference_weeks'])))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--pandoc', help='Actualiza el artículo HTML a partir de su fuente Markdown.')
    parser.add_argument('--verificar', action='store_true', help='Compara la salida esperada con los archivos versionados.')
    options = parser.parse_args()
    article = ROOT / 'documentos' / 'articulo.html'
    if options.pandoc:
        markup = article_markup(options.pandoc)
        if options.verificar:
            if not article.exists() or article.read_text(encoding='utf-8') != markup:
                raise SystemExit('HTML del artículo desactualizado. Ejecutá python3 scripts/construir.py --pandoc pandoc.')
        else:
            article.write_text(markup, encoding='utf-8')
    pages = {}
    for key, (path, *_) in PAGES.items():
        source = article_page(article.read_text(encoding='utf-8')) if key == 'articulo' else (ROOT / 'plantillas' / f'{key}.html').read_text(encoding='utf-8')
        if key == 'portada':
            source = home_examples(source)
        pages[SITE / path / 'index.html'] = render(key, source)
    pages[SITE / 'assets/datos.js'] = data_script()
    for output, content in pages.items():
        if options.verificar:
            if not output.exists() or output.read_text(encoding='utf-8') != content:
                raise SystemExit(f'Salida desactualizada: {output.relative_to(ROOT)}. Ejecutá python3 scripts/construir.py.')
        else:
            output.parent.mkdir(parents=True, exist_ok=True)
            output.write_text(content, encoding='utf-8')
    print(f'{len(pages)} salidas estáticas ' + ('verificadas.' if options.verificar else 'generadas.'))


if __name__ == '__main__':
    main()
