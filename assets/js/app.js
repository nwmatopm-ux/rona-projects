(function () {
    const storeApi = window.ShopStore;
    const store = storeApi.state;
    let productsController = null;
    let categoriesController = null;
    let detailController = null;
    let favoritesController = null;
    let searchTimeout = null;
    let toastTimeout = null;

    Vue.createApp({
        data() {
            return {
                store,
                currentPage: 'catalog',
                routeProductId: '',
                products: [],
                total: 0,
                categories: [],
                selectedCategory: '',
                searchInput: '',
                searchTerm: '',
                sortBy: '',
                skip: 0,
                limit: 12,
                loading: false,
                error: '',
                categoryError: '',
                detailProduct: null,
                detailLoading: false,
                detailError: '',
                selectedImage: '',
                favoriteCache: {},
                favoriteLoading: false,
                favoriteError: '',
                mobileMenuOpen: false
            };
        },
        computed: {
            cartCount() {
                return this.store.cart.reduce((count, item) => count + item.quantity, 0);
            },
            cartTotal() {
                return this.store.cart.reduce((total, item) => total + item.product.price * item.quantity, 0);
            },
            favoriteCount() {
                return this.store.favoriteIds.length;
            },
            favoriteProducts() {
                return this.store.favoriteIds
                    .map((id) => this.favoriteCache[id])
                    .filter(Boolean);
            },
            currentPageNumber() {
                return Math.floor(this.skip / this.limit) + 1;
            },
            totalPages() {
                return Math.max(1, Math.ceil(this.total / this.limit));
            }
        },
        methods: {
            formatPrice(value) {
                return new Intl.NumberFormat('id-ID', {
                    style: 'currency',
                    currency: 'USD',
                    maximumFractionDigits: 2
                }).format(value);
            },
            isFavorite(productId) {
                return storeApi.isFavorite(productId);
            },
            async loadProducts() {
                if (productsController) productsController.abort();
                const controller = new AbortController();
                productsController = controller;
                this.loading = true;
                this.error = '';

                const sortParts = this.sortBy ? this.sortBy.split('-') : [];
                const options = {
                    limit: this.limit,
                    skip: this.skip,
                    search: this.searchTerm,
                    category: this.selectedCategory,
                    sortBy: sortParts[0] || '',
                    order: sortParts[1] || '',
                    signal: controller.signal
                };

                try {
                    const result = await window.ProductApi.getProducts(options);
                    if (!Array.isArray(result.products) || !Number.isFinite(result.total)) {
                        throw new Error('Data katalog dari server tidak sesuai format.');
                    }

                    this.products = result.products;
                    this.total = result.total;
                    if (this.skip >= result.total && result.total > 0) {
                        this.skip = Math.floor((result.total - 1) / this.limit) * this.limit;
                        this.syncCatalogQuery();
                        this.loadProducts();
                        return;
                    }
                    if (result.total === 0 && this.skip > 0) {
                        this.skip = 0;
                        this.syncCatalogQuery();
                    }
                    result.products.forEach((product) => {
                        if (this.isFavorite(product.id)) this.favoriteCache[product.id] = product;
                    });
                } catch (error) {
                    if (error.name === 'AbortError') return;
                    this.error = error.message || 'Katalog gagal dimuat. Silakan coba lagi.';
                } finally {
                    if (productsController === controller && !controller.signal.aborted) this.loading = false;
                }
            },
            async loadCategories() {
                if (categoriesController) categoriesController.abort();
                const controller = new AbortController();
                categoriesController = controller;
                this.categoryError = '';

                try {
                    const result = await window.ProductApi.getCategories(controller.signal);
                    if (!Array.isArray(result)) throw new Error('Daftar kategori dari server tidak sesuai format.');
                    this.categories = result;
                } catch (error) {
                    if (error.name === 'AbortError') return;
                    this.categoryError = error.message || 'Kategori gagal dimuat.';
                }
            },
            onSearchInput() {
                window.clearTimeout(searchTimeout);
                searchTimeout = window.setTimeout(() => {
                    this.searchTerm = this.searchInput.trim();
                    if (this.searchTerm) this.selectedCategory = '';
                    this.skip = 0;
                    this.syncCatalogQuery();
                    this.loadProducts();
                }, 350);
            },
            clearSearch() {
                window.clearTimeout(searchTimeout);
                this.searchInput = '';
                this.searchTerm = '';
                this.skip = 0;
                this.syncCatalogQuery();
                this.loadProducts();
            },
            selectCategory(category) {
                window.clearTimeout(searchTimeout);
                this.searchInput = '';
                this.searchTerm = '';
                this.selectedCategory = category;
                this.skip = 0;
                this.syncCatalogQuery();
                this.loadProducts();
            },
            applyFilters() {
                this.skip = 0;
                this.syncCatalogQuery();
                this.loadProducts();
            },
            clearFilters() {
                window.clearTimeout(searchTimeout);
                this.searchInput = '';
                this.searchTerm = '';
                this.selectedCategory = '';
                this.sortBy = '';
                this.skip = 0;
                this.syncCatalogQuery();
                this.loadProducts();
            },
            changePage(direction) {
                this.skip = Math.max(0, this.skip + direction * this.limit);
                this.syncCatalogQuery();
                this.loadProducts();
                window.scrollTo({ top: 0, behavior: 'smooth' });
            },
            readCatalogQuery() {
                const params = new URLSearchParams(window.location.search);
                const search = params.get('q') || '';
                const requestedPage = Number.parseInt(params.get('page') || '1', 10);
                const sort = params.get('sort') || '';

                this.searchTerm = search.trim();
                this.searchInput = this.searchTerm;
                this.selectedCategory = this.searchTerm ? '' : (params.get('category') || '');
                this.sortBy = ['price-asc', 'price-desc', 'rating-desc'].includes(sort) ? sort : '';
                this.skip = Number.isSafeInteger(requestedPage) && requestedPage > 1 && requestedPage <= 100000
                    ? (requestedPage - 1) * this.limit
                    : 0;
            },
            syncCatalogQuery() {
                const params = new URLSearchParams();
                if (this.searchTerm) params.set('q', this.searchTerm);
                if (this.selectedCategory) params.set('category', this.selectedCategory);
                if (this.sortBy) params.set('sort', this.sortBy);
                if (this.skip > 0) params.set('page', String(this.currentPageNumber));

                const query = params.toString();
                const nextUrl = `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`;
                window.history.replaceState(null, '', nextUrl);
            },
            onPopstate() {
                this.readCatalogQuery();
                if (this.currentPage === 'catalog') this.loadProducts();
            },
            onLocationChange() {
                const hash = window.location.hash || '#home';
                const detailMatch = hash.match(/^#\/products\/(\d+)$/);
                window.scrollTo({ top: 0, behavior: 'smooth' });

                if (detailMatch) {
                    this.currentPage = 'detail';
                    this.routeProductId = detailMatch[1];
                    this.loadDetail(this.routeProductId);
                } else if (hash === '#favorites') {
                    this.currentPage = 'favorites';
                    this.loadFavorites();
                } else {
                    this.currentPage = 'catalog';
                    this.routeProductId = '';
                    this.loadProducts();
                }
            },
            openProduct(productId) {
                window.location.hash = `#/products/${productId}`;
            },
            async loadDetail(productId) {
                if (detailController) detailController.abort();
                const controller = new AbortController();
                detailController = controller;
                this.detailProduct = null;
                this.detailError = '';
                this.detailLoading = true;

                try {
                    const product = await window.ProductApi.getProduct(productId, controller.signal);
                    if (!product || !Number.isInteger(product.id)) {
                        throw new Error('Data produk dari server tidak sesuai format.');
                    }

                    this.detailProduct = product;
                    this.selectedImage = product.thumbnail;
                    if (this.isFavorite(product.id)) this.favoriteCache[product.id] = product;
                } catch (error) {
                    if (error.name === 'AbortError') return;
                    this.detailError = error.message || 'Detail produk gagal dimuat.';
                } finally {
                    if (detailController === controller && !controller.signal.aborted) this.detailLoading = false;
                }
            },
            async loadFavorites() {
                if (favoritesController) favoritesController.abort();
                const controller = new AbortController();
                favoritesController = controller;
                this.favoriteError = '';

                if (!this.store.favoriteIds.length) {
                    this.favoriteLoading = false;
                    return;
                }

                const missingIds = this.store.favoriteIds.filter((id) => !this.favoriteCache[id]);
                if (!missingIds.length) {
                    this.favoriteLoading = false;
                    return;
                }

                this.favoriteLoading = true;
                try {
                    const products = await Promise.all(
                        missingIds.map((id) => window.ProductApi.getProduct(id, controller.signal))
                    );
                    products.forEach((product) => {
                        if (!product || !Number.isInteger(product.id)) {
                            throw new Error('Data favorit dari server tidak sesuai format.');
                        }
                        this.favoriteCache[product.id] = product;
                    });
                } catch (error) {
                    if (error.name === 'AbortError') return;
                    this.favoriteError = error.message || 'Produk favorit gagal dimuat.';
                } finally {
                    if (favoritesController === controller && !controller.signal.aborted) this.favoriteLoading = false;
                }
            },
            toggleFavorite(product) {
                const wasFavorite = this.isFavorite(product.id);
                storeApi.toggleFavorite(product);
                this.favoriteCache[product.id] = product;
                this.showToast(wasFavorite ? 'Produk dihapus dari favorit.' : 'Produk disimpan ke favorit.');
            },
            addToCart(product) {
                const result = storeApi.addToCart(product);
                this.showToast(result.message);
            },
            changeQuantity(productId, amount) {
                storeApi.changeQuantity(productId, amount);
            },
            removeFromCart(productId) {
                storeApi.removeFromCart(productId);
                this.showToast('Produk dihapus dari keranjang.');
            },
            showToast(message) {
                window.clearTimeout(toastTimeout);
                this.store.toast = message;
                toastTimeout = window.setTimeout(() => {
                    this.store.toast = '';
                }, 2600);
            },
            onKeydown(event) {
                if (event.key === 'Escape') {
                    this.store.cartOpen = false;
                    this.mobileMenuOpen = false;
                }
            }
        },
        mounted() {
            window.addEventListener('hashchange', this.onLocationChange);
            window.addEventListener('popstate', this.onPopstate);
            window.addEventListener('keydown', this.onKeydown);
            this.readCatalogQuery();
            if (!window.location.hash) window.location.hash = '#home';
            this.onLocationChange();
            this.loadCategories();
            this.syncCatalogQuery();
        },
        beforeUnmount() {
            window.removeEventListener('hashchange', this.onLocationChange);
            window.removeEventListener('popstate', this.onPopstate);
            window.removeEventListener('keydown', this.onKeydown);
            window.clearTimeout(searchTimeout);
            window.clearTimeout(toastTimeout);
            if (productsController) productsController.abort();
            if (categoriesController) categoriesController.abort();
            if (detailController) detailController.abort();
            if (favoritesController) favoritesController.abort();
        },
        watch: {
            'store.cartOpen'(isOpen) {
                document.body.classList.toggle('no-scroll', isOpen);
            }
        }
    }).mount('#app');
})();
