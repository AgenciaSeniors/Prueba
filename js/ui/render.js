import { formatCurrency } from '../utils/helpers.js';

// Generar Esqueletos de Carga (Cajas grises animadas)
export function renderSkeleton(container, quantity = 6) {
    const skeletonHTML = `
        <div class="card skeleton-card">
            <div class="img-box skeleton-anim"></div>
            <div class="info">
                <div class="skeleton-text skeleton-anim" style="width: 70%;"></div>
                <div class="skeleton-text skeleton-anim" style="width: 40%; margin-top: 10px;"></div>
            </div>
        </div>
    `.repeat(quantity);

    if (container) container.innerHTML = skeletonHTML;
    return skeletonHTML;
}

// Generar Productos Reales
export function renderProducts(container, products, append = false) {
    if (!products || products.length === 0) {
        const emptyHTML = '<div style="grid-column:1/-1; text-align:center; padding:40px; color:#666;"><h4>No se encontraron productos</h4></div>';
        if (!append) container.innerHTML = emptyHTML;
        return;
    }

    const html = products.map(item => {
        const esAgotado = item.estado === 'agotado';
        const claseAgotado = esAgotado ? 'agotado' : '';
        
        // Badge de estado
        let badgeHTML = '';
        if (esAgotado) badgeHTML = `<span class="badge-agotado">AGOTADO</span>`;
        else if (item.destacado) badgeHTML = `<span class="badge-destacado">👑 TOP</span>`;

        // Datos
        const img = item.imagen_url || 'https://via.placeholder.com/300';
        const rating = item.ratingPromedio ? `★ ${item.ratingPromedio}` : '';
        const precioFmt = formatCurrency(item.precio); // Usamos el Helper aquí
        
        // Click action
        const accionClick = esAgotado ? '' : `onclick="window.abrirDetalleProducto(${item.id})"`;

        return `
            <div class="card ${claseAgotado}" ${accionClick}>
                ${badgeHTML}
                <div class="img-box"><img src="${img}" loading="lazy" alt="${item.nombre}"></div>
                <div class="info">
                    <h3>${item.nombre}</h3>
                    <p class="short-desc">${item.descripcion || ''}</p>
                    <div class="card-footer">
                         <span class="price">${precioFmt}</span>
                         <span class="rating-pill">${rating}</span>
                    </div>
                </div>
            </div>
        `;
    }).join('');

    if (append) container.insertAdjacentHTML('beforeend', html);
    else container.innerHTML = html;
}