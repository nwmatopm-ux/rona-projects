(function () {
    const STORAGE_KEYS = {
        cart: 'pinky-cart-v1',
        favorites: 'pinky-favorites-v1'
    };
    const persistenceIssues = [];

    function readStored(key, fallback, isValid, legacyKey) {
        try {
            let rawValue = window.localStorage.getItem(key);
            let shouldMigrate = false;
            if (rawValue === null && legacyKey) {
                rawValue = window.localStorage.getItem(legacyKey);
                shouldMigrate = rawValue !== null;
            }
            if (rawValue === null) return fallback;

            const value = JSON.parse(rawValue);
            if (!isValid(value)) {
                throw new TypeError(`Data pada ${key} memiliki format yang tidak valid.`);
            }

            if (shouldMigrate) {
                try {
                    window.localStorage.setItem(key, JSON.stringify(value));
                } catch (error) {
                    console.error(`Gagal memindahkan data tersimpan "${legacyKey}".`, error);
                    persistenceIssues.push('Data lama tidak dapat dipindahkan ke penyimpanan baru.');
                }
            }
            return value;
        } catch (error) {
            console.error(`Gagal membaca data tersimpan "${key}".`, error);
            persistenceIssues.push(`Data tersimpan "${key}" tidak dapat dibaca.`);
            return fallback;
        }
    }

    function isCart(value) {
        return Array.isArray(value) && value.every((item) =>
            item &&
            item.product &&
            Number.isInteger(item.product.id) &&
            Number.isInteger(item.product.stock) &&
            Number.isFinite(item.product.price) &&
            Number.isInteger(item.quantity) &&
            item.quantity > 0 &&
            item.quantity <= item.product.stock
        );
    }

    function isFavorites(value) {
        return Array.isArray(value) && value.every(Number.isInteger);
    }

    const state = Vue.reactive({
        cart: readStored(STORAGE_KEYS.cart, [], isCart, 'rona-cart-v1'),
        favoriteIds: readStored(STORAGE_KEYS.favorites, [], isFavorites, 'rona-favorites-v1'),
        cartOpen: false,
        toast: '',
        persistenceError: persistenceIssues.join(' ')
    });

    function save(key, value) {
        try {
            window.localStorage.setItem(key, JSON.stringify(value));
            state.persistenceError = '';
        } catch (error) {
            console.error(`Gagal menyimpan data "${key}".`, error);
            state.persistenceError = 'Perubahan sesi ini tidak dapat disimpan di browser.';
        }
    }

    function isFavorite(productId) {
        return state.favoriteIds.includes(productId);
    }

    function toggleFavorite(product) {
        if (isFavorite(product.id)) {
            state.favoriteIds = state.favoriteIds.filter((id) => id !== product.id);
        } else {
            state.favoriteIds = [...state.favoriteIds, product.id];
        }
        save(STORAGE_KEYS.favorites, state.favoriteIds);
    }

    function addToCart(product) {
        if (product.stock <= 0) {
            return { added: false, message: 'Stok produk ini sedang habis.' };
        }

        const existingItem = state.cart.find((item) => item.product.id === product.id);
        if (existingItem) {
            if (existingItem.quantity >= product.stock) {
                return { added: false, message: 'Jumlah di keranjang sudah mencapai batas stok.' };
            }
            existingItem.quantity += 1;
            existingItem.product = product;
        } else {
            state.cart.push({ product, quantity: 1 });
        }

        save(STORAGE_KEYS.cart, state.cart);
        return { added: true, message: `${product.title} ditambahkan ke keranjang.` };
    }

    function changeQuantity(productId, amount) {
        const item = state.cart.find((entry) => entry.product.id === productId);
        if (!item) return;

        const nextQuantity = item.quantity + amount;
        if (nextQuantity < 1 || nextQuantity > item.product.stock) return;

        item.quantity = nextQuantity;
        save(STORAGE_KEYS.cart, state.cart);
    }

    function removeFromCart(productId) {
        state.cart = state.cart.filter((item) => item.product.id !== productId);
        save(STORAGE_KEYS.cart, state.cart);
    }

    window.ShopStore = Object.freeze({
        state,
        isFavorite,
        toggleFavorite,
        addToCart,
        changeQuantity,
        removeFromCart
    });
})();
