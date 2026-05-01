// Estado global
const state = {
    articulos: {},
    relaciones: {},
    delitoSeleccionado: null,
    modificadoresActivos: []
};

// Elementos del DOM
const dom = {
    crimeSearch: document.getElementById('crime-search'),
    btnCorrelacion: document.getElementById('btn-correlacion'),
    btnCopy: document.getElementById('btn-copy'),
    contextModifiers: document.getElementById('context-modifiers'),
    cols: {
        penal: document.getElementById('col-penal'),
        agravantes: document.getElementById('col-agravantes'),
        procedimiento: document.getElementById('col-procedimiento'),
        derechos: document.getElementById('col-derechos')
    }
};

// Inicialización
async function init() {
    try {
        // Cargar datos
        const [artsRes, relsRes] = await Promise.all([
            fetch('data/articulos.json').then(r => r.json()),
            fetch('data/relaciones.json').then(r => r.json())
        ]);
        
        state.articulos = artsRes;
        state.relaciones = relsRes;
        
        poblarSelector(state.relaciones.delitos);
        configurarEventos();
    } catch (error) {
        console.error("Error cargando los datos iniciales:", error);
        alert("Error cargando la base de datos legal. Asegúrese de estar ejecutando un servidor local.");
    }
}

function poblarSelector(delitos) {
    const selector = dom.crimeSearch;
    selector.innerHTML = '<option value="">Selecciona o escribe un delito...</option>';
    delitos.forEach(d => {
        const opt = document.createElement('option');
        opt.value = d.id;
        opt.textContent = d.nombre;
        selector.appendChild(opt);
    });
}

function configurarEventos() {
    dom.btnCorrelacion.addEventListener('click', procesarCorrelacion);
    
    // Detectar cambios en modificadores (checkboxes)
    dom.contextModifiers.addEventListener('change', () => {
        // Si ya hay un delito seleccionado, auto-actualizar
        if (state.delitoSeleccionado) {
            procesarCorrelacion();
        }
    });

    dom.crimeSearch.addEventListener('change', (e) => {
        if (!e.target.value) {
            limpiarColumnas();
            dom.btnCopy.disabled = true;
            state.delitoSeleccionado = null;
        } else {
            procesarCorrelacion();
        }
    });

    dom.btnCopy.addEventListener('click', copiarCitas);
}

function procesarCorrelacion() {
    const idDelito = dom.crimeSearch.value;
    if (!idDelito) return;

    state.delitoSeleccionado = state.relaciones.delitos.find(d => d.id === idDelito);
    if (!state.delitoSeleccionado) return;

    // Obtener modificadores activos
    const checkboxes = dom.contextModifiers.querySelectorAll('input[type="checkbox"]:checked');
    state.modificadoresActivos = Array.from(checkboxes).map(cb => cb.value);

    renderizarResultados();
}

function renderizarResultados() {
    limpiarColumnas();
    
    const fundamentos = state.delitoSeleccionado.fundamentos;
    
    // Arrays para deduplicar con Set
    const finalPenal = [...new Set(fundamentos.principal)];
    const finalAgravantes = [...new Set(fundamentos.agravantes)];
    let finalProcedimiento = [...fundamentos.procedimiento];

    // Aplicar lógica de modificadores (inferida)
    if (state.modificadoresActivos.includes('flagrancia')) {
        finalProcedimiento.push('CNPP_146'); // Control de detención
    }

    finalProcedimiento = [...new Set(finalProcedimiento)];
    const finalDerechos = [...new Set(fundamentos.derechos)];

    renderizarColumna('penal', finalPenal, 'penal');
    renderizarColumna('agravantes', finalAgravantes, 'agravantes');
    renderizarColumna('procedimiento', finalProcedimiento, 'procedimiento');
    renderizarColumna('derechos', finalDerechos, 'derechos');

    dom.btnCopy.disabled = false;
}

function renderizarColumna(colId, listaIds, tipoClase) {
    const contenedor = dom.cols[colId];
    contenedor.innerHTML = ''; // Limpiar

    if (listaIds.length === 0) {
        contenedor.innerHTML = '<div class="empty-state">No hay artículos aplicables.</div>';
        return;
    }

    listaIds.forEach(id => {
        const articulo = state.articulos[id];
        if (!articulo) {
            console.warn(`Artículo ${id} no encontrado en la base de datos.`);
            return;
        }

        const card = document.createElement('div');
        card.className = `article-card ${tipoClase}`;
        
        card.innerHTML = `
            <div class="article-header">
                <span class="article-title">Art. ${articulo.articulo}</span>
            </div>
            <div class="article-text">${articulo.texto}</div>
        `;
        
        contenedor.appendChild(card);
    });
}

function limpiarColumnas() {
    Object.values(dom.cols).forEach(col => {
        col.innerHTML = '<div class="empty-state">-</div>';
    });
}

async function copiarCitas() {
    if (!state.delitoSeleccionado) return;

    let textoCita = `CORRELACIÓN JURÍDICA: ${state.delitoSeleccionado.nombre.toUpperCase()}\n`;
    if (state.modificadoresActivos.length > 0) {
        textoCita += `Contexto: ${state.modificadoresActivos.join(', ')}\n`;
    }
    textoCita += `\n`;

    const getTextoCita = (ids, titulo) => {
        if (!ids || ids.length === 0) return '';
        let section = `${titulo}:\n`;
        ids.forEach(id => {
            const art = state.articulos[id];
            if (art) section += `- Art. ${art.articulo} (${art.ley}): ${art.texto}\n`;
        });
        return section + '\n';
    };

    const fundamentos = state.delitoSeleccionado.fundamentos;
    const finalPenal = [...new Set(fundamentos.principal)];
    const finalAgravantes = [...new Set(fundamentos.agravantes)];
    let finalProc = [...fundamentos.procedimiento];
    if (state.modificadoresActivos.includes('flagrancia')) finalProc.push('CNPP_146');
    finalProc = [...new Set(finalProc)];
    const finalDer = [...new Set(fundamentos.derechos)];

    textoCita += getTextoCita(finalPenal, 'TIPO PENAL');
    textoCita += getTextoCita(finalAgravantes, 'AGRAVANTES');
    textoCita += getTextoCita(finalProc, 'PROCEDIMIENTO');
    textoCita += getTextoCita(finalDer, 'DERECHOS DE VÍCTIMA');

    try {
        await navigator.clipboard.writeText(textoCita);
        const originalText = dom.btnCopy.innerHTML;
        dom.btnCopy.innerHTML = '✅ Copiado con éxito';
        setTimeout(() => dom.btnCopy.innerHTML = originalText, 2000);
    } catch (err) {
        alert("No se pudo copiar al portapapeles. Error: " + err);
    }
}

// Iniciar app cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', init);
