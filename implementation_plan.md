# Arquitectura MVP LegalTech: Herramienta de Correlación Jurídica

Documento de diseño para el sistema de recuperación y correlación de información jurídica para fiscalías y asesores victimales en México.

## 1. Arquitectura del Sistema (MVP)

Dado el requerimiento de no requerir un backend complejo y priorizar la velocidad y precisión, se utilizará una arquitectura basada en **Archivos Estáticos (JSON) + Client-Side Processing (SPA)**.

- **Frontend:** Single Page Application (HTML, CSS, Vanilla JS). Optimizado para carga rápida y uso en equipos de oficina gubernamentales.
- **Backend / Datos:** Archivos `JSON` estáticos alojados junto con el frontend. Sin base de datos activa para el MVP. Esto asegura 0 costo de mantenimiento, búsquedas inmediatas y control estricto de los datos.
- **Lógica de Correlación:** Motor de reglas ejecutado en el navegador del cliente. Realiza la conexión O(1) entre el caso seleccionado y los artículos mediante un grafo estructurado.

## 2. Estructura de Datos Recomendada (JSON)

Se utilizará un modelo relacional descentralizado para evitar duplicidad de textos de leyes y facilitar el mantenimiento.

### `articulos.json` (Catálogo de la Ley)
Almacena la fuente cruda de los artículos.
```json
{
  "CP_MICH_276": {
    "ley": "Código Penal del Estado de Michoacán",
    "articulo": "276",
    "texto": "Comete el delito de homicidio quien priva de la vida a otro...",
    "url_fuente": "link_oficial_pdf"
  },
  "CNPP_146": {
    "ley": "Código Nacional de Procedimientos Penales",
    "articulo": "146",
    "texto": "Se podrá detener a una persona sin orden judicial en caso de flagrancia...",
    "url_fuente": "link_oficial_pdf"
  }
}
```

### `relaciones.json` (Grafo de Correlación)
Mapea los escenarios/delitos a los IDs de los artículos.
```json
{
  "delitos": [
    {
      "id": "homicidio_simple",
      "nombre": "Homicidio Simple",
      "fundamentos": {
        "principal": ["CP_MICH_276"],
        "agravantes": [],
        "procedimiento": ["CNPP_131", "CNPP_211"],
        "derechos": ["CPEUM_20_C", "LGV_7"]
      }
    },
    {
      "id": "homicidio_calificado",
      "nombre": "Homicidio Calificado",
      "fundamentos": {
        "principal": ["CP_MICH_276"],
        "agravantes": ["CP_MICH_278", "CP_MICH_279"],
        "procedimiento": ["CNPP_131", "CNPP_211"],
        "derechos": ["CPEUM_20_C", "LGV_7"]
      }
    }
  ]
}
```

## 3. Estrategia de Ingestión de Datos Legales

Para evitar alucinaciones, el proceso desde el PDF oficial al JSON debe ser determinista.

1. **Obtención:** Descargar el documento oficial (PDF/Word) del Congreso de Michoacán / Cámara de Diputados.
2. **Conversión a Texto:** Extraer texto crudo (ej. herramientas como `pdf2text`).
3. **Parseo basado en Reglas (Regex):** 
   - Script de Python local (offline) que detecta el patrón `^Artículo \d+\.-`.
   - Extrae el bloque de texto hasta el siguiente artículo.
   - Genera automáticamente `articulos.json`.
4. **Curación Humana (Crítica):** Un abogado revisa el JSON para asegurar que no se cortaron fracciones o incisos clave. La IA NO extrae datos por sí misma en esta fase para garantizar fidelidad al 100%.

## 4. Lógica de Correlación

- **Mapeo explícito (Hardcoded):** Qué artículo define el homicidio y cuáles son los derechos constitucionales (esto casi no cambia). La correlación principal se escribe a mano en `relaciones.json` para el MVP (3-5 delitos).
- **Reglas condicionales (Inferidas):** En la interfaz, se muestran *Checkboxes* de contexto (ej. "¿Hubo Flagrancia?", "¿Arma de fuego?"). 
  - Si el usuario marca "Flagrancia", la lógica inyecta explícitamente el Art. 146 del CNPP en la columna de *Procedimiento*.
  - Esto separa lo que siempre aplica (el tipo penal) de lo que depende de las circunstancias.

## 5. Diseño del Flujo de Usuario

1. **Input (Búsqueda):** 
   - Campo de búsqueda tipo Dropdown con autocompletado para buscar por delito ("Homicidio", "Robo").
   - Sección de "Contexto del Hecho" (Checkboxes: Flagrancia, Menor de Edad, Violencia).
2. **Procesamiento:** 
   - Lectura local O(1) de `relaciones.json` + `articulos.json` en memoria del navegador.
3. **Output (Resultados Estructurados):**
   - Interfaz en **4 Columnas** (diseño limpio y sobrio para oficina):
     1. ⚖️ **Tipo Penal:** Artículos del Código Penal Estatal.
     2. 🚨 **Agravantes:** Artículos de calificativas (si aplican).
     3. 📋 **Procedimiento:** Artículos del CNPP sobre actos de investigación requeridos para ese caso.
     4. 🛡️ **Derechos:** Constitución y LGV para dictámenes victimales.
   - **Acción Rápida:** Botón "Copiar Cita" que genera un bloque de texto ordenado, listo para pegar en el oficio de la Fiscalía.

## 6. Estrategia de Evolución

- **Fase 1 (MVP actual - Sin IA):** 100% determinista. JSON estático, búsqueda exacta. Precisión del 100%, pero requiere esfuerzo manual para escalar de 5 a 100 delitos.
- **Fase 2 (IA Offline para Ingestión):** Se utiliza un LLM (ej. Gemini/GPT-4) *fuera de línea* para que lea un Código Penal entero y proponga el `relaciones.json` para 50 delitos más. Un abogado aprueba los JSON antes de subir a producción.
- **Fase 3 (RAG Controlado - Futuro):** Base de datos Vectorial. El Ministerio Público escribe: *"Sujeto entró por la ventana y sustrajo equipo electrónico"*. El sistema busca semánticamente en `articulos.json` ("Robo a casa habitación") y devuelve los artículos precisos de Michoacán sin alucinar explicaciones, solo mostrando la ley.

## 7. Edge Cases Reales en Contexto Legal

> [!WARNING]
> Casos límite críticos considerados en la arquitectura:

1. **Reformas y Derogaciones:** Evitar citar leyes viejas. **Solución:** Agregar metadato `"fecha_ultima_reforma"` en el UI para que el MP sepa qué versión está leyendo.
2. **Fracciones e Incisos larguísimos:** Hay artículos de 5 páginas donde solo importa la fracción III. **Solución:** El JSON permite identificadores granulares como `"CP_MICH_276_FRAC_III"`.
3. **Concurso de Delitos (Multi-delito):** El usuario requiere consultar Robo + Lesiones al mismo tiempo. **Solución:** El MVP permitirá seleccionar más de un delito, realizando *Deduplicación* en JS para no mostrar el Art. 20 Constitucional por duplicado.

## 8. Plan de Implementación (Tareas de ~20 min)

- `[ ]` **Tarea 1:** Setup del proyecto base (HTML, CSS, JS) y layout estructural en columnas.
- `[ ]` **Tarea 2:** Creación y diseño del esquema de `www/data/articulos.json` y `www/data/relaciones.json`.
- `[ ]` **Tarea 3:** Población manual de datos para 1 delito (ej. Robo en Michoacán) como prueba de concepto.
- `[ ]` **Tarea 4:** Implementar lógica `fetch()` en Vanilla JS para cargar los catálogos JSON.
- `[ ]` **Tarea 5:** Desarrollar el buscador/selector principal y checkboxes de modificadores en la UI.
- `[ ]` **Tarea 6:** Lógica de correlación: extraer el ID del delito y cruzarlo con el catálogo de artículos.
- `[ ]` **Tarea 7:** Renderizado dinámico de las 4 columnas (Penal, Agravantes, Procedimiento, Derechos).
- `[ ]` **Tarea 8:** Funcionalidad de "Deduplicación" en caso de contextos múltiples.
- `[ ]` **Tarea 9:** Implementación del botón "Copiar Citas al Portapapeles" en formato de texto legal.
- `[ ]` **Tarea 10:** Añadir 2 delitos adicionales para probar escalabilidad, revisión final de estética y publicación.

## User Review Required
Por favor, revisa esta propuesta arquitectónica. Si la visión determinista con base JSON y el plan en tareas te parece correcta, apruébalo para que comience con la Tarea 1 de forma inmediata.
