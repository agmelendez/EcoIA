"""Verifica la superficie pública, las rutas web y locales y la accesibilidad estructural."""
from collections import Counter
from html.parser import HTMLParser
from urllib.parse import unquote, urljoin, urlsplit
from zipfile import ZipFile
import re

from construir import CSP, SITE


PREFIX = '/prueba-ecoia/'
BASE = 'https://pages.example.test'
PAGES = {'index.html', 'calcular/index.html', 'biblioteca/index.html', 'accesibilidad/index.html', 'articulo/index.html'}
ASSETS = {'acelerador-ia.jpg', 'calculadora.css', 'portal.css', 'datos.js', 'ecoia.svg', 'importacion.js', 'motor.js', 'preferencias.js', 'visor.js'}
DOCUMENTS = {'AUDITORIA.md', 'EcoIA_v4_completo.zip', 'articulo_EcoIA_v4.pdf'}
TABLES = {'conteos_sinteticos.csv', 'conteos_sinteticos.json', 'diferencias_energia.csv', 'escenarios.csv', 'estabilidad_mc.csv',
          'sensibilidad_individual.csv', 'sensibilidad_v4.csv'}
SOURCES = {'evidencia.csv', 'manifiesto.csv', 'parametros.json', 'protocolo.md', 'trazabilidad.csv'}
FIGURES = {'escenarios.png', 'hidroelectricidad.png', 'sensibilidad.png'}
PUBLIC_FILES = PAGES | {'.nojekyll'} | {f'assets/{name}' for name in ASSETS} | {f'recursos/{name}' for name in DOCUMENTS}
PUBLIC_FILES |= {f'recursos/datos/{name}' for name in TABLES} | {f'recursos/fuentes/{name}' for name in SOURCES}
PUBLIC_FILES |= {f'recursos/figuras/{name}' for name in FIGURES}
STUDY_RESOURCES = {name.removeprefix('recursos/') for name in PUBLIC_FILES
                   if name.startswith('recursos/') and not name.endswith('.zip')}
STUDY_SOURCES = {
    'EcoIA_v4.html', 'README.md', 'ecoia.js', 'graficos.py', 'importar_conteos.js',
    'motor.js', 'sensibilidad.py', 'verificar.js', 'visor.js', 'visor_base.html', 'datos/compatibilidad_v3.csv',
    'datos/referencia_v3_escenarios.csv', 'datos/referencia_v3_sensibilidad.csv',
}


def check(condition, message):
    if not condition:
        raise ValueError(message)


class Page(HTMLParser):
    def __init__(self, name):
        super().__init__(convert_charrefs=True)
        self.name = name
        self.tags = Counter()
        self.ids = set()
        self.idrefs = []
        self.refs = []
        self.metas = {}
        self.headings = []
        self.english = False
        self.feed((SITE / name).read_text(encoding='utf-8'))

    def handle_starttag(self, tag, raw):
        self.tags[tag] += 1
        attrs = dict(raw)
        where = f'{self.name}: <{tag}>'
        check(not any(key.startswith('on') or key == 'style' or key == 'srcdoc' for key in attrs), f'{where} contiene código integrado.')
        check(tag not in {'base', 'embed', 'form', 'iframe', 'object', 'style'}, f'{where} usa un elemento fuera del alcance público.')
        if tag == 'html':
            check(attrs.get('lang') == 'es-CR', f'{where} carece del idioma principal.')
        if attrs.get('lang') == 'en':
            self.english = True
        if tag == 'meta':
            self.metas[attrs.get('http-equiv', attrs.get('name'))] = attrs.get('content')
            check(attrs.get('http-equiv', '').lower() != 'refresh', f'{where} intenta redirigir.')
        if tag == 'script':
            check(attrs.get('src') and 'defer' in attrs, f'{where} necesita un script local diferido.')
        if tag == 'img':
            check('alt' in attrs, f'{where} necesita texto alternativo o alt vacío si es decorativa.')
        if re.fullmatch(r'h[1-6]', tag):
            self.headings.append(int(tag[1]))
        if 'id' in attrs:
            check(attrs['id'] not in self.ids, f'{where} ID duplicado: {attrs["id"]}.')
            self.ids.add(attrs['id'])
        for attr in ('aria-labelledby', 'aria-describedby', 'for'):
            self.idrefs.extend((attrs.get(attr) or '').split())
        for attr in ('href', 'src'):
            if attrs.get(attr):
                self.refs.append((tag, attr, attrs[attr]))


def verify_file_tree():
    paths = list(SITE.rglob('*'))
    check(not any(p.is_symlink() for p in paths), 'El directorio público contiene un enlace simbólico.')
    actual = {p.relative_to(SITE).as_posix() for p in paths if p.is_file()}
    check(actual == PUBLIC_FILES, f'Archivos públicos diferentes de lo previsto: faltan {sorted(PUBLIC_FILES-actual)}; sobran {sorted(actual-PUBLIC_FILES)}.')


def verify_study_bundle():
    prefix = 'EcoIA_v4.0/'
    expected = {prefix + name for name in STUDY_RESOURCES | STUDY_SOURCES}
    with ZipFile(SITE / 'recursos/EcoIA_v4_completo.zip') as archive:
        entries = archive.namelist()
        check(len(entries) == len(expected) and set(entries) == expected, 'ZIP científico contiene archivos faltantes, ajenos o duplicados.')
        check(archive.testzip() is None, 'ZIP científico inválido.')
        for name in sorted(STUDY_RESOURCES):
            check(archive.read(prefix + name) == (SITE / 'recursos' / name).read_bytes(), f'El sitio y el ZIP difieren en {name}.')
        check(archive.read(prefix + 'motor.js') == (SITE / 'assets/motor.js').read_bytes(), 'El portal y el ZIP difieren en motor.js.')


def resolve(base, prefix, current, raw):
    url = urlsplit(urljoin(base + prefix + current, raw))
    origin = urlsplit(base)
    check((url.scheme, url.netloc) == (origin.scheme, origin.netloc) and url.path.startswith(prefix),
          f'{current}: {raw} sale de la ruta del proyecto.')
    return unquote(url.path[len(prefix):]), unquote(url.fragment)


def verify_pages():
    pages = {name: Page(name) for name in PAGES}
    for name, page in pages.items():
        check(page.tags['main'] == page.tags['h1'] == 1 and page.headings[0] == 1, f'{name}: estructura principal inválida.')
        check(all(b <= a + 1 for a, b in zip(page.headings, page.headings[1:])), f'{name}: salto en niveles de encabezados.')
        check(set(page.idrefs) <= page.ids, f'{name}: referencia de etiqueta ausente.')
        check(page.metas.get('Content-Security-Policy') == CSP and page.metas.get('referrer') == 'no-referrer', f'{name}: protección de contenido ausente.')
        check(page.metas.get('viewport') == 'width=device-width, initial-scale=1', f'{name}: escala de pantalla incorrecta.')
        check(('a', 'href', '#contenido') in page.refs and 'contenido' in page.ids, f'{name}: enlace para saltar ausente.')
        for tag, attr, raw in page.refs:
            url = urlsplit(raw)
            if url.scheme or url.netloc:
                check(url.scheme == 'https' and tag == 'a' and attr == 'href' and url.netloc and not url.username,
                      f'{name}: recurso externo integrado o enlace inseguro: {raw}.')
                continue
            target, fragment = resolve(BASE, PREFIX, name.removesuffix('index.html'), raw)
            if not target or target.endswith('/'):
                target += 'index.html'
            check(target in PUBLIC_FILES, f'{name}: no existe {raw}.')
            local = resolve('file://', '/EcoIA%20Pages/site/', name, raw)
            check(local == (target, fragment), f'{name}: {raw} debe llegar al mismo archivo al abrir la página desde el ZIP extraído.')
            if fragment and target in pages:
                check(fragment in pages[target].ids, f'{name}: no existe el ancla {raw}.')
    home = pages['index.html']
    for destination in ('calcular/index.html', 'biblioteca/index.html'):
        check(('a', 'href', destination) in home.refs, f'Falta el botón de portada hacia {destination}.')
    check(pages['articulo/index.html'].tags['math'] > 0 and pages['articulo/index.html'].english, 'El artículo necesita MathML y el abstract en inglés identificado.')
    check(pages['calcular/index.html'].tags['noscript'] == 1, 'Falta la alternativa sin JavaScript.')


def luminance(color):
    channels = [int(color[i:i+2], 16) / 255 for i in (1, 3, 5)]
    linear = [v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in channels]
    return sum(a * b for a, b in zip(linear, (.2126, .7152, .0722)))


def verify_colors():
    source = (SITE / 'assets/portal.css').read_text(encoding='utf-8')
    for selector in (':root', 'html[data-contraste="alto"]'):
        block = source.split(selector + ' {', 1)[1].split('}', 1)[0]
        colors = {}
        for name, color in re.findall(r'--([a-z-]+):\s*(#[0-9a-f]{3,6});', block):
            colors[name] = color if len(color) == 7 else '#' + ''.join(c * 2 for c in color[1:])
        for foreground, background, minimum in (
            ('ink', 'page', 4.5), ('muted', 'paper', 4.5), ('accent', 'soft', 4.5), ('secondary', 'paper', 4.5),
            ('accent', 'page', 4.5), ('muted', 'soft', 4.5), ('accent-ink', 'accent', 4.5),
            ('focus', 'page', 3), ('focus', 'paper', 3), ('alert', 'paper', 4.5), ('line', 'paper', 3),
        ):
            lo, hi = sorted(luminance(colors[key]) for key in (foreground, background))
            check((hi + .05) / (lo + .05) >= minimum, f'Contraste insuficiente en {selector}: {foreground}/{background}.')


if __name__ == '__main__':
    verify_file_tree()
    verify_study_bundle()
    verify_pages()
    verify_colors()
    print('Paquete científico, enlaces locales y web de 5 páginas, anclas, CSP, estructura accesible y contraste verificados.')
