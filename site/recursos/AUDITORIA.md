# Control técnico de EcoIA 4.0

**Cierre de la versión de escenarios · 10 de diciembre de 2026**

| Etapa | Verificación realizada | Resultado |
| --- | --- | --- |
| Fuentes | Cotejo de tabla 1 de OpenAI, tabla 2 de Google, reporte ambiental de Google, alcances y fuentes de contexto para Claude. | Los valores publicados, las aproximaciones y las hipótesis tienen localizador y uso documentado. El reporte de Google 2026 deriva del mismo estudio de Gemini Apps. |
| Motor | `node verificar.js` comparó los nueve casos y los 36 percentiles de la v3. Se probaron repetición, reparto válido e inválido, cero, períodos con distinta red, extremos hidroeléctricos y equivalencias. | Concordancia con tolerancia absoluta de 1e−9. El HTML contiene el mismo motor que el comando local. |
| Conteos | Prueba con datos sintéticos, meses intermedios ausentes, cero explícito y rechazo de duplicados y fechas inválidas. | Se conserva el cero y se marca «Sin dato» para el mes o plataforma sin cobertura. El análisis publicado usa escenarios y fuentes públicas. |
| Sensibilidad | Seis combinaciones de dependencia e hidroelectricidad, con 20 000 realizaciones cada una. En la combinación independiente con evaporación atribuida se verificaron tres semillas. | La mayor amplitud relativa entre semillas fue 2,47 % de la media de las tres estimaciones. |
| Visor | Se ejecutó el JavaScript integrado con un DOM simulado. Se comprobaron presets, dos mitades, cambio de percentiles, exportación CSV, ida y vuelta de JSON y lectura del ejemplo sintético. | Interacciones correctas en la simulación. La apertura automatizada de archivos locales en el navegador quedó bloqueada por la política de ese entorno. |
| Artículo | PDF A4 compilado con XeLaTeX. Se contrastaron cifras, tablas, pies y figuras con la fuente y las salidas de datos. | PDF de 6 páginas con tres figuras y tres tablas. |

## Estado de las hipótesis

| Hipótesis | Estado | Criterio |
| --- | --- | --- |
| H1. Proporcionalidad eléctrica | Verificada como propiedad del modelo | Igual intensidad, referencia y período al variar consultas. |
| H2. Comparación por tarea aceptada | Sin contrastación empírica | Requiere tareas pareadas, rúbrica común y medición energética comparable. |
| H3. Asignación hidroeléctrica | Material dentro del escenario | La reducción simulada de 48,2 % supera el umbral ilustrativo de 20 %. |

Las diferencias entre plataformas dependen de los parámetros disponibles y del diseño de la simulación. El alcance aprobado para esta entrega es un estudio reproducible de escenarios. Su publicación académica y un eventual estudio con telemetría constituyen etapas distintas.
