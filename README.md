# EcoIA · Portal para GitHub Pages

Sitio público del estudio EcoIA v4.0. La portada lleva al simulador. La biblioteca enlaza el artículo original de OpenAI en su sitio oficial y ofrece el artículo de EcoIA en HTML y PDF, los datos y el paquete de reproducción.

## Probar localmente

Extraiga el ZIP completo y abra `EcoIA_Pages/site/index.html` en su navegador. Los botones y el menú enlazan a archivos HTML explícitos. Mantenga juntos los archivos y carpetas dentro de `site/` para que se carguen los estilos, el simulador y las descargas.

También puede servir la carpeta por HTTP. Ejecute estos comandos desde `EcoIA_Pages`.

```sh
python3 scripts/construir.py --verificar
python3 scripts/verificar.py
node --test tests/*.test.js
python3 -m http.server 8080 --bind 127.0.0.1 --directory site
```

Abra [http://127.0.0.1:8080/](http://127.0.0.1:8080/). Las comprobaciones requieren Python 3.9+ y Node.js 20+. La página tiene todos sus recursos y calcula localmente sin dependencias descargadas al abrirla.

La verificación comprueba que los enlaces lleguen a los mismos archivos desde la carpeta extraída y bajo una subruta web. También revisa las anclas, la estructura accesible, los pares de colores, la política de contenido y la coherencia entre el paquete científico y las descargas. Las pruebas de JavaScript cubren escenarios, reparto, períodos, sensibilidad, importación y exportación.

## Versiones y origen de archivos

- `plantillas/` contiene las páginas que se editan. `scripts/construir.py` genera `site/*/index.html`, `site/index.html` y `site/assets/datos.js`. El ejemplo de portada usa el CSV de escenarios. Los archivos generados se versionan junto a sus fuentes.
- `site/assets/motor.js` es el núcleo de cálculo EcoIA v4.0. `site/assets/visor.js`, `importacion.js`, los estilos y las preferencias son la adaptación web. Las pruebas usan la referencia numérica v3 y los CSV publicados.
- `documentos/articulo.html` es el fragmento del manuscrito que el generador integra en el sitio. El artículo publicado se consulta en HTML y PDF.
- `site/recursos/` contiene los documentos y datos que aparecerán públicamente. Mantenga `parametros.json`, los CSV y el paquete reproducible en la misma versión del estudio.

## Publicación en GitHub Pages

El [portal de EcoIA](https://agmelendez.github.io/EcoIA/) se genera en `site/`. El `index.html` en la raíz abre la portada cuando Pages sirve el repositorio desde la rama principal. El flujo de GitHub Actions empaqueta únicamente `site/`.

### Configurar el flujo en otro repositorio

1. Integre el contenido de esta carpeta en el repositorio remoto. El flujo presupone una rama `main`. Si la rama principal usa otro nombre, actualice el disparador y la condición del flujo antes de desplegar.
2. En **Settings → Pages → Build and deployment → Source**, elija **GitHub Actions**. Habilite **Enforce HTTPS** cuando esté disponible.
3. El flujo valida cambios en solicitudes de incorporación y en `main`. En `main`, la publicación usa exclusivamente `site/`. Las rutas son relativas y funcionan bajo `/<repositorio>/`.
4. Compruebe la URL del entorno `github-pages` y navegue portada, simulador, artículo y descargas. Revise el soporte de teclado y lector de pantalla con el sitio desplegado.

Más detalles sobre [el control de cambios](CONTRIBUTING.md), [las versiones](CHANGELOG.md), [la revisión defensiva](SECURITY.md) y [las verificaciones locales](VALIDACION.md). [Documentación oficial de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).
