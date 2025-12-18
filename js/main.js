import { api } from './services/api.js';
import { renderProducts, renderSkeleton } from './ui/render.js';
import { showToast } from './ui/feedback.js';
import { cleanPhone, debounce } from './utils/helpers.js';

// --- ESTADO GLOBAL ---
let state = {
    page: 0,
    category: 'todos',
    search: '',
    isLoading: false,
    allProductsCache: [] // Para abrir detalles sin volver a pedir a la BD
};

// --- INICIALIZACIÓN ---
document.addEventListener('DOMContentLoaded', async () => {
    // 1. Registrar Service Worker (Para que funcione sin internet)
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('./sw.js')
            .then(() => console.log('✅ Modo Offline Activo'))
            .catch(err => console.error('❌ Error SW:', err));
    }

    // 2. Persistencia de Filtros (URL)
    const params = new URLSearchParams(window.location.search);
    if (params.has('categoria')) state.category = params.get('categoria');
    if (params.has('q')) state.search = params.get('q');

    // 3. UI Inicial
    actualizarBotonesFiltro();
    setupEventListeners();
    gestionarVisitas(); // Lógica de bienvenida

    // 4. Cargar Menú (Estrategia Cuba)
    await cargarCatalogo();
});

// --- LÓGICA DE CARGA (MODO CUBA) ---
async function cargarCatalogo(append = false) {
    if (state.isLoading) return;
    
    const grid = document.getElementById('menu-grid');
    const CACHE_KEY = `menu_cache_${state.category}`; // Clave única por filtro

    // A. Si es la primera carga, intentar mostrar CACHÉ LOCAL primero (Velocidad)
    if (!append && state.page === 0) {
        const cachedData = localStorage.getItem(CACHE_KEY);
        if (cachedData) {
            console.log("🚀 Cargando desde caché local...");
            const data = JSON.parse(cachedData);
            state.allProductsCache = data;
            renderProducts(grid, data, false); 
        } else {
            // Solo mostramos Skeleton si NO hay caché
            renderSkeleton(grid, 6); 
        }
    }

    state.isLoading = true;

    try {
        // B. Pedir datos frescos a Internet
        const { data, count } = await api.getProducts({
            page: state.page,
            category: state.category,
            search: state.search
        });

        // C. Guardar en Caché Local (Para la próxima vez que no haya red)
        if (!append && state.page === 0) {
            localStorage.setItem(CACHE_KEY, JSON.stringify(data));
        }

        // D. Actualizar UI con datos frescos
        if(append) {
            state.allProductsCache = [...state.allProductsCache, ...data];
        } else {
            state.allProductsCache = data;
        }
        renderProducts(grid, data, append);

        // Botón "Ver Más"
        const loadedCount = (state.page + 1) * 10;
        const btnLoad = document.getElementById('load-more-container');
        if(btnLoad) btnLoad.style.display = loadedCount < count ? 'block' : 'none';

    } catch (error) {
        console.error("Fallo de red:", error);
        // Si falla internet y NO hay productos visibles, mostrar error
        if (!grid.children.length || grid.querySelector('.skeleton-card')) {
            grid.innerHTML = '<div style="padding:20px; text-align:center"><p>Sin conexión</p><button onclick="window.recargar()" class="btn-big-action" style="width:auto">Reintentar</button></div>';
        } else {
            showToast('Estás viendo una versión guardada (Offline)', 'warning');
        }
    } finally {
        state.isLoading = false;
    }
}

// --- EVENT LISTENERS ---
function setupEventListeners() {
    // Buscador Optimizado con Debounce
    const input = document.getElementById('search-input');
    if(input) {
        input.value = state.search;
        input.addEventListener('input', debounce((e) => {
            state.search = e.target.value;
            state.page = 0;
            cargarCatalogo(false);
        }, 500));
    }

    // Botón Ver Más
    const btnMore = document.getElementById('btn-load-more');
    if(btnMore) {
        btnMore.addEventListener('click', () => {
            state.page++;
            cargarCatalogo(true);
        });
    }
}

// --- FUNCIONES GLOBALES (Window) ---
window.filtrar = (categoria, btn) => {
    state.category = categoria;
    state.page = 0;
    state.search = ''; 
    
    // Actualizar URL sin recargar
    const url = new URL(window.location);
    url.searchParams.set('categoria', categoria);
    url.searchParams.delete('q');
    window.history.pushState({}, '', url);

    document.getElementById('search-input').value = '';
    actualizarBotonesFiltro(btn);
    cargarCatalogo(false);
};

window.recargar = () => cargarCatalogo(false);

window.abrirDetalleProducto = (id) => {
    const producto = state.allProductsCache.find(p => p.id === id);
    if (!producto) return;

    // Llenar Modal (Adaptado a tu HTML existente)
    const imgEl = document.getElementById('det-img');
    if(imgEl) imgEl.src = producto.imagen_url || '';
    
    const setText = (eid, val) => { const el = document.getElementById(eid); if(el) el.textContent = val; };
    setText('det-titulo', producto.nombre);
    setText('det-desc', producto.descripcion);
    setText('det-precio', formatCurrency(producto.precio)); // Usar helper
    setText('det-rating-big', producto.ratingPromedio ? `★ ${producto.ratingPromedio}` : '★ --');

    // Mostrar IA Curiosidad
    const box = document.getElementById('box-curiosidad');
    if(box) {
        box.style.display = (producto.curiosidad && producto.curiosidad.length > 5) ? "block" : "none";
        setText('det-curiosidad', producto.curiosidad || '');
    }
    
    // Mostrar Modal
    const modal = document.getElementById('modal-detalle');
    modal.style.display = 'flex';
    setTimeout(() => modal.classList.add('active'), 10);
    window.productoActualGlobal = producto; // Referencia para enviar opinión
};

window.registrarBienvenida = async () => {
    const nombre = document.getElementById('welcome-nombre').value.trim();
    const rawPhone = document.getElementById('welcome-phone').value;
    
    // Usar Helper
    const telefono = cleanPhone(rawPhone);

    if (!nombre || telefono.length < 8) {
        showToast("Nombre y teléfono (min 8 dígitos) requeridos", "error");
        return;
    }

    const btn = document.querySelector('#modal-welcome button');
    btn.textContent = "Guardando..."; btn.disabled = true;

    try {
        // Lógica simplificada: Buscar o Crear y luego registrar visita
        let { data: cliente } = await api.buscarCliente(telefono);
        let clienteId = cliente ? cliente.id : (await api.crearCliente(nombre, telefono)).data.id;

        await api.registrarVisita(clienteId, 'Ingreso Menú');
        
        localStorage.setItem('cliente_id', clienteId);
        localStorage.setItem('cliente_nombre', nombre);
        localStorage.setItem('ultima_visita_ts', Date.now().toString());

        window.cerrarWelcome();
        showToast(`¡Bienvenido, ${nombre}!`, "success");
    } catch (err) {
        console.error(err);
        showToast("Error de conexión. Acceso Offline permitido.", "warning");
        window.cerrarWelcome(); // Permitir pasar si falla la red
    }
};

// --- UTILS INTERNOS ---
function actualizarBotonesFiltro(btnActivo = null) {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    if (btnActivo) {
        btnActivo.classList.add('active');
    } else {
        const buttons = Array.from(document.querySelectorAll('.filter-btn'));
        const target = buttons.find(b => b.textContent.toLowerCase().includes(state.category === 'todos' ? 'todo' : state.category));
        if (target) target.classList.add('active');
    }
}

// Funciones de cierre simples
window.cerrarDetalle = () => {
    const m = document.getElementById('modal-detalle');
    m.classList.remove('active'); setTimeout(() => m.style.display = 'none', 350);
};
window.cerrarWelcome = () => {
    const m = document.getElementById('modal-welcome');
    m.classList.remove('active'); setTimeout(() => m.style.display = 'none', 400);
};

// Lógica de visitas (Versión corta)
async function gestionarVisitas() {
    const cid = localStorage.getItem('cliente_id');
    const last = localStorage.getItem('ultima_visita_ts');
    const now = Date.now();
    const WAIT = 1000 * 60 * 60 * 12; // 12h

    if (!cid) {
        setTimeout(() => {
            const m = document.getElementById('modal-welcome');
            if(m) { m.style.display = 'flex'; setTimeout(() => m.classList.add('active'), 50); }
        }, 1500);
    } else if (!last || (now - parseInt(last) > WAIT)) {
        // Intentar registrar visita recurrente sin bloquear
        try { api.registrarVisita(cid, 'Reingreso'); localStorage.setItem('ultima_visita_ts', now.toString()); } catch(e){}
    }
}