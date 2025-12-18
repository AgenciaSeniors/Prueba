/**
 * helpers.js
 * Utilidades compartidas para formateo y optimización.
 */

// 1. Formatear Dinero (Ej: 5 -> $5.00)
export const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 2
    }).format(amount);
};

// 2. Limpiar Teléfonos (Soporte Cuba +53)
export const cleanPhone = (input) => {
    if (!input) return "";
    let limpio = input.toString().replace(/\D/g, ''); // Solo números

    // Si tiene 10 dígitos y empieza con 53 (Cuba), quitamos el prefijo
    if (limpio.length === 10 && limpio.startsWith('53')) {
        limpio = limpio.substring(2);
    }
    return limpio;
};

// 3. Debounce (Para que el buscador no se trabe al escribir rápido)
export const debounce = (func, wait = 500) => {
    let timeout;
    return (...args) => {
        clearTimeout(timeout);
        timeout = setTimeout(() => func(...args), wait);
    };
};