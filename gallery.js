// =========================================================
// Gallery data
// Swap `icon` for a real product photo path any time —
// everything else (search, filters, Try button) keeps working.
// =========================================================
const GALLERY_ITEMS = [
    { id: 'm01', name: 'Layered Street Set',         category: 'Streetwear',        icon: 'Images/Gallery-imgs/men-wear1.jpg' },
    { id: 'm02', name: 'African Cream Agbada',       category: 'Traditional Wear',  icon: 'Images/Gallery-imgs/men-wear2.jpg' },
    { id: 'm03', name: 'Blush Grey Agbada',          category: 'Traditional Wear',  icon: 'Images/Gallery-imgs/men-wear3.jpg' },
    { id: 'm04', name: 'Grey Embroidered Agbada',    category: 'Traditional Wear',  icon: 'Images/Gallery-imgs/men-wear4.jpg' },
    { id: 'm05', name: 'Beige Senator Set',          category: 'Traditional Wear',  icon: 'Images/Gallery-imgs/men-wear5.jpg' },
    { id: 'm06', name: 'Ankara Print Two-Piece',     category: 'Traditional Wear',  icon: 'Images/Gallery-imgs/men-wear6.jpg' },
    { id: 'm07', name: 'Striped Native Robe',        category: 'Traditional Wear',  icon: 'Images/Gallery-imgs/men-wear7.jpg' },
    { id: 'm08', name: 'Grey Senator Suit',          category: 'Traditional Wear',  icon: 'Images/Gallery-imgs/men-wear8.jpg' },
    { id: 'm09', name: 'Navy-blue Three-piece Suit', category: 'suits',             icon: 'Images/Gallery-imgs/men-wear9.jpg' },
    { id: 'm10', name: 'Purple Three-Piece Suit',    category: 'Suits',             icon: 'Images/Gallery-imgs/men-wear10.jpg' },
    { id: 'w01', name: 'Abstract Print Maxi Dress',  category: 'Dresses',           icon: 'Images/Gallery-imgs/women-wear1.jpg' },
    { id: 'w02', name: 'Beaded Damask Gown',         category: 'Traditional Wear',  icon: 'Images/Gallery-imgs/women-wear2.jpg' },
    { id: 'w03', name: 'Kimono Wrap Set',            category: 'Loungewear',        icon: 'Images/Gallery-imgs/women-wear3.jpg' },
    { id: 'w04', name: 'Floral Bell-Sleeve Set',     category: 'Dresses',           icon: 'Images/Gallery-imgs/women-wear4.jpg' },
    { id: 'w05', name: 'Cape Blazer Set',            category: 'Outerwear',         icon: 'Images/Gallery-imgs/women-wear5.jpg' },
    { id: 'w06', name: 'Red Lace Evening Gown',      category: 'Dresses',           icon: 'Images/Gallery-imgs/women-wear6.jpg' },
    { id: 'w07', name: 'Ankara Medallion Maxi',      category: 'Traditional Wear',  icon: 'Images/Gallery-imgs/women-wear7.jpg' },
    { id: 'w08', name: 'Kente Peplum Set',           category: 'Traditional Wear',  icon: 'Images/Gallery-imgs/women-wear8.jpg' },
    { id: 'w09', name: 'Graphic Print Maxi Dress',   category: 'Dresses',           icon: 'Images/Gallery-imgs/women-wear9.jpg' },
    { id: 'w10', name: 'Line-Art Sweat Set',         category: 'Streetwear',        icon: 'Images/Gallery-imgs/women-wear10.jpg' },
];

const CATEGORIES = ['All', ...new Set(GALLERY_ITEMS.map(i => i.category))];

const grid = document.getElementById('galleryGrid');
const searchInput = document.getElementById('gallerySearch');
const filterBar = document.getElementById('categoryFilters');
const emptyState = document.getElementById('galleryEmpty');

let activeCategory = 'All';
let query = '';

function renderFilters() {
    filterBar.innerHTML = CATEGORIES.map(cat => `
        <button class="filter-pill ${cat === activeCategory ? 'active' : ''}" data-cat="${cat}" type="button">
            ${cat}
        </button>
    `).join('');

    filterBar.querySelectorAll('.filter-pill').forEach(btn => {
        btn.addEventListener('click', () => {
            activeCategory = btn.dataset.cat;
            renderFilters();
            renderGrid();
        });
    });
}

function renderGrid() {
    const q = query.trim().toLowerCase();

    const items = GALLERY_ITEMS.filter(item => {
        const matchesCategory = activeCategory === 'All' || item.category === activeCategory;
        const matchesQuery = !q || item.name.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
        return matchesCategory && matchesQuery;
    });

    emptyState.hidden = items.length !== 0;

    grid.innerHTML = items.map(item => `
        <article class="gallery-card">
            <div class="gallery-card-media">
                <img src="${item.icon}" alt="${item.name}" loading="lazy">
            </div>
            <div class="gallery-card-body">
                <span class="gallery-card-cat">${item.category}</span>
                <h3 class="gallery-card-name">${item.name}</h3>
                <button class="btn btn-primary btn-try" data-id="${item.id}" type="button">Try this on</button>
            </div>
        </article>
    `).join('');

    grid.querySelectorAll('.btn-try').forEach(btn => {
        btn.addEventListener('click', () => sendToTryOn(btn.dataset.id));
    });
}

function sendToTryOn(id) {
    const item = GALLERY_ITEMS.find(i => i.id === id);
    if (!item) return;

    sessionStorage.setItem('bestfits:selectedCloth', JSON.stringify(item));
    window.location.href = 'try-on.html';
}

searchInput.addEventListener('input', (e) => {
    query = e.target.value;
    renderGrid();
});

renderFilters();
renderGrid();