(function () {
    const API_ROOT = 'https://dummyjson.com/products';

    async function request(url, signal) {
        let response;

        try {
            response = await fetch(url, { signal });
        } catch (error) {
            if (error.name === 'AbortError') throw error;
            throw new Error('Tidak dapat terhubung ke server. Periksa koneksi internet lalu coba lagi.');
        }

        if (!response.ok) {
            throw new Error(`Server mengembalikan kesalahan (${response.status}). Coba lagi sebentar.`);
        }

        try {
            return await response.json();
        } catch (error) {
            if (error.name === 'AbortError') throw error;
            throw new Error('Server mengirim data yang tidak bisa dibaca. Coba lagi.');
        }
    }

    function getProducts(options) {
        const { limit, skip, search, category, sortBy, order, signal } = options;
        const endpoint = search
            ? `${API_ROOT}/search?q=${encodeURIComponent(search)}`
            : category
                ? `${API_ROOT}/category/${encodeURIComponent(category)}`
                : API_ROOT;
        const url = new URL(endpoint);

        url.searchParams.set('limit', limit);
        url.searchParams.set('skip', skip);

        if (sortBy) {
            url.searchParams.set('sortBy', sortBy);
            url.searchParams.set('order', order);
        }

        return request(url.toString(), signal);
    }

    function getCategories(signal) {
        return request(`${API_ROOT}/categories`, signal);
    }

    function getProduct(id, signal) {
        return request(`${API_ROOT}/${encodeURIComponent(id)}`, signal);
    }

    window.ProductApi = Object.freeze({
        getProducts,
        getCategories,
        getProduct
    });
})();
