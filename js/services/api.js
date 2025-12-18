import { supabase } from '../config.js';

const PAGE_SIZE = 10; // Cargar de 10 en 10

export const api = {
    // Obtener productos con filtros, búsqueda y paginación
    async getProducts({ page = 0, category = 'todos', search = '' }) {
        let query = supabase
            .from('productos')
            .select('*, opiniones(puntuacion)', { count: 'exact' }) // Pedimos cuenta total para saber si hay más páginas
            .eq('activo', true);

        // Búsqueda en servidor (Mucho más rápido)
        if (search) {
            query = query.ilike('nombre', `%${search}%`);
        }

        // Filtro Categoría
        if (category !== 'todos') {
            query = query.eq('categoria', category);
        }

        // Paginación
        const from = page * PAGE_SIZE;
        const to = from + PAGE_SIZE - 1;

        const { data, error, count } = await query
            .order('destacado', { ascending: false }) // Destacados primero
            .order('id', { ascending: false })
            .range(from, to);

        if (error) throw error;
        
        // Calcular rating promedio en el cliente ligero
        const productsWithRating = data.map(prod => {
            const opiniones = prod.opiniones || [];
            const total = opiniones.length;
            const suma = opiniones.reduce((acc, curr) => acc + curr.puntuacion, 0);
            prod.ratingPromedio = total ? (suma / total).toFixed(1) : null;
            return prod;
        });

        return { data: productsWithRating, count };
    },

    async registrarVisita(clienteId, motivo = 'Visita') {
        return await supabase.from('visitas').insert([{
            cliente_id: clienteId,
            motivo: motivo
        }]);
    },

    async crearCliente(nombre, telefono) {
        return await supabase
            .from('clientes')
            .insert([{ nombre, telefono }])
            .select()
            .single();
    },

    async buscarCliente(telefono) {
        return await supabase
            .from('clientes')
            .select('id, nombre')
            .eq('telefono', telefono)
            .single();
    },
    
    async enviarOpinion(opinionData) {
        return await supabase.from('opiniones').insert([opinionData]);
    }
};