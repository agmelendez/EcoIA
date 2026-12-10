# Seguridad y publicación de EcoIA

## Revisión defensiva local

El portal sirve HTML, CSS, JavaScript y archivos del estudio. Carece de formularios de envío, autenticación, analítica y peticiones de datos de la aplicación. Los estudios externos se ofrecen mediante enlaces. La política de seguridad de contenido permite scripts, estilos e imágenes solo del mismo origen y bloquea conexiones del código de la página, marcos, objetos y envíos de formularios. El simulador procesa los datos en memoria local. Solo las preferencias visuales pueden persistir en el navegador.

La importación analiza JSON como datos, valida la versión y las propiedades previstas, y verifica el resultado antes de reemplazar la configuración en pantalla. El límite es 512 KiB y 240 períodos. Las etiquetas se insertan como texto. El exportador cita todas las celdas y neutraliza texto que una hoja de cálculo podría interpretar como fórmula. Los binarios y datos destinados al público están en `site/recursos/`. El flujo sube únicamente `site/` y usa acciones de GitHub fijadas a commits completos. Los trabajos de solicitudes de incorporación tienen lectura de contenidos y el permiso de despliegue queda en un trabajo separado.

## Alcance del alojamiento

La política de seguridad de contenido de este proyecto se declara en HTML. Controles de cabecera como `frame-ancestors` requieren una cabecera HTTP del alojamiento. Si se requieren cabeceras adicionales, defínalas en una capa de alojamiento que permita administrarlas. En GitHub Pages, active HTTPS y verifique estas condiciones después de habilitar el despliegue. [Referencia de GitHub Pages sobre HTTPS](https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https) · [Referencia sobre frame-ancestors](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-ancestors).

Para reportar un problema sensible, use el canal privado de vulnerabilidades del repositorio una vez configurado, o un contacto privado del responsable. Evite adjuntar historiales o datos personales en solicitudes públicas.
