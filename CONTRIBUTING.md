# Control de cambios en EcoIA

Abra una rama por cambio. En la solicitud de incorporación, describa la mejora, indique qué páginas o datos se afectan y anote qué validaciones ejecutó. Para cambios del método, adjunte el contraste con la salida de referencia y explique la diferencia con unidades y alcance.

1. Modifique `plantillas/`, `site/assets/` o los recursos versionados, según el alcance. Genere la salida estática con `python3 scripts/construir.py`.
2. Ejecute `python3 scripts/construir.py --verificar`, `python3 scripts/verificar.py` y `node --test tests/*.test.js`.
3. Actualice `CHANGELOG.md` con los cambios que afecten interpretación, accesibilidad, datos, dependencias o controles de seguridad.
4. Use la rama `main` para el contenido publicado. Configure «Validar EcoIA» como comprobación requerida cuando habilite las reglas de la rama principal. Para revertir, use un commit de reversión sobre `main` y deje que el mismo flujo despliegue la versión validada.

Si se cambian supuestos, actualice el registro, los resultados, la procedencia de los parámetros y la versión del estudio en conjunto. Incluya una captura cuando el cambio sea visual y registre el navegador, tamaño de ventana y ajuste de accesibilidad usados en la revisión.
