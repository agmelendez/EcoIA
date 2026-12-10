# Verificación local de la edición web

## Rediseño y navegación · 10 de diciembre de 2026

La comprobación de rutas resuelve el menú, los botones de portada, los enlaces a escenarios, las anclas y los recursos desde dos bases. Una representa el ZIP extraído y la otra corresponde a una subruta de GitHub Pages. Ambas llegan a los mismos archivos. Los controles de contraste verifican la paleta cyberpunk y el modo de alto contraste. El simulador pasó las ocho pruebas numéricas y se probaron sus eventos en un DOM simulado. La nueva edición queda pendiente de comprobación visual en un navegador servido.

## Edición web inicial

**10 de diciembre de 2026**

| Área | Comprobación |
| --- | --- |
| Generación | Se reconstruyó el HTML desde las plantillas y el Markdown del artículo. El verificador reproduce las seis salidas generadas. |
| Rutas y superficie pública | Se resolvieron las rutas y anclas de cinco páginas bajo una subruta de proyecto. En un servidor HTTP local se comprobaron cinco páginas y cinco recursos descargables. Se verificaron la lista de archivos de `site/`, el ZIP científico y la política de seguridad de contenido en cada página. |
| Cálculo | Ocho pruebas automatizadas cubren los nueve escenarios de la v3, los seis conjuntos de sensibilidad de la v4, el reparto, la repetición, los períodos, la cobertura y la importación y exportación. |
| Navegador | Se probó el cálculo central de 175,74 kWh para ChatGPT y su ejemplo en dos mitades de 219,68 kWh. El acceso directo al intensivo devolvió 527,22 kWh. Se importó el ejemplo sintético y se descargó el CSV generado. |
| Accesibilidad y reflujo | Se activó «Saltar al contenido» con teclado, se revisaron encabezados, nombres de controles, tablas y contraste. Las cinco páginas se revisaron a 320 píxeles con texto ampliado y contraste alto. Los contenedores de tablas conservaron su desplazamiento local. El artículo mostró las ecuaciones MathML y el resumen en inglés con su idioma identificado. |
| Publicación | Los pasos de GitHub Actions se fijaron a commits comprobados contra sus releases oficiales. La ejecución del flujo, HTTPS y el comportamiento con otras tecnologías de apoyo se verificarán en el sitio al vincular el repositorio. |

La revisión de accesibilidad se orientó por [WCAG 2.2](https://www.w3.org/TR/WCAG22/). Incluyó pruebas estructurales y de interacción, y deja pendiente la comprobación con un lector de pantalla completo. Véase [el alcance de la revisión defensiva](SECURITY.md).
