let allProducts = [];
let activeCategory = 'All';
let currentSearchTerm = '';
let currentSort = 'featured';
let dealsLoaded = false;

// Sheet data is escaped before it reaches innerHTML, and only https:// links
// are rendered, so a bad or tampered row can never inject markup or scripts.
function escHtml(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function safeUrl(u) {
    const s = String(u == null ? '' : u).trim();
    return /^https:\/\//i.test(s) ? escHtml(s) : '#';
}
function priceNum(v) {
    const n = parseFloat(String(v || '').replace(/[^0-9.]/g, ''));
    return isNaN(n) ? 0 : n;
}
function asinOf(link) {
    const m = String(link || '').match(/dp\/([A-Z0-9]{10})/i);
    return m ? m[1].toUpperCase() : '';
}

// Past-season categories stay in the Sheet but leave the homepage once the
// season is over. Winter items filed under a festive category stay visible.
const SEASONAL_CATEGORIES = ['Diwali & Festive', 'Chhath Special'];
function isSeasonalHidden(p) {
    const cat = p.Category || p.category || '';
    if (!SEASONAL_CATEGORIES.includes(cat)) return false;
    const title = (p.Title || p.title || '').toLowerCase();
    return !/(winter|blanket|jacket|puffer|thermal|heater)/.test(title);
}
function visibleProducts() {
    return allProducts.filter(p => !isSeasonalHidden(p));
}
// Winter items filed under a festive category are shown as Winter Essentials.
function displayCategory(p) {
    const cat = p.Category || p.category || '';
    if (SEASONAL_CATEGORIES.includes(cat)) return 'Winter Essentials';
    return cat;
}

// --- Drawer ---
const menuToggle = document.getElementById('menuToggle');
const drawer = document.getElementById('drawer');
const overlay = document.getElementById('overlay');
function toggleDrawer(force) {
    const open = typeof force === 'boolean' ? force : !drawer.classList.contains('open');
    menuToggle.classList.toggle('active', open);
    drawer.classList.toggle('open', open);
    overlay.classList.toggle('active', open);
}
menuToggle.addEventListener('click', () => toggleDrawer());
overlay.addEventListener('click', () => toggleDrawer(false));

// --- Page templates ---
const ICONS = {
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7"/><path d="M8 7h9v9"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg>'
};

const pages = {
    home: `
    <div class="wrap">
        <section class="hero">
            <div class="hero-copy">
                <span class="hero-eyebrow">Handpicked for Indian homes</span>
                <h1>Good products.<br><span class="hl">Honest prices.</span><br>No discount drama.</h1>
                <p class="hero-sub">FridayDeals is a short list, not a warehouse. We pick useful products, check the price before listing, and link you straight to Amazon. If a product is not worth your money, it does not make the list.</p>
                <div class="search-wrap">
                    <div class="search-box">
                        ${ICONS.search}
                        <input type="text" id="searchInput" class="search-bar" placeholder="Search winter, kitchen, beauty..." autocomplete="off" aria-label="Search deals">
                        <button class="search-go" id="searchGo" type="button">Search</button>
                    </div>
                    <div id="searchResults" class="search-results"></div>
                </div>
                <div class="hero-points">
                    <span>${ICONS.check} Price-checked before listing</span>
                    <span>${ICONS.check} Direct Amazon links</span>
                    <span>${ICONS.check} No fake MRP games</span>
                </div>
            </div>
            <div class="hero-visual" id="heroVisual" aria-hidden="true"></div>
        </section>

        <section class="trust-strip" aria-label="How FridayDeals works">
            <div class="trust-item">
                <div class="trust-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2H2v10l9.3 9.3a1 1 0 0 0 1.4 0l8.6-8.6a1 1 0 0 0 0-1.4Z"/><circle cx="7" cy="7" r="1.6"/></svg></div>
                <div><h4>Short list</h4><p>Only products worth buying</p></div>
            </div>
            <div class="trust-item">
                <div class="trust-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-3.6 8-10V5l-8-3-8 3v7c0 6.4 8 10 8 10Z"/><path d="m9 11.5 2 2 4-4.5"/></svg></div>
                <div><h4>Price-checked</h4><p>Verified before listing</p></div>
            </div>
            <div class="trust-item">
                <div class="trust-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg></div>
                <div><h4>Direct links</h4><p>Straight to Amazon</p></div>
            </div>
            <div class="trust-item">
                <div class="trust-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18"/><path d="M16.5 6.5c-.8-1-2.4-1.5-4.5-1.5-2.8 0-4.5 1.3-4.5 3.2 0 4.4 9.3 2.3 9.3 6.6 0 2-2 3.2-4.8 3.2-2.3 0-4-.8-4.9-2"/></svg></div>
                <div><h4>Free for you</h4><p>Amazon pays us, not you</p></div>
            </div>
        </section>

        <section class="section" id="spotSection" style="display:none">
            <div class="section-head"><h2>Spotlight picks</h2><span class="section-note">Swipe to see more</span></div>
            <div class="rail" id="spotRail"></div>
        </section>

        <section class="section" id="dealsSection">
            <div class="section-head">
                <h2 id="gridTitle">Top picks</h2>
                <select class="sort-select" id="sortSelect" aria-label="Sort products">
                    <option value="featured">Featured</option>
                    <option value="price-low">Price: low to high</option>
                    <option value="price-high">Price: high to low</option>
                    <option value="discount">Biggest saving</option>
                </select>
            </div>
            <div class="chips" id="categoryChips"></div>
            <main class="grid" id="productsGrid"></main>
        </section>

        <section class="how" aria-label="How it works">
            <div class="how-step">
                <div class="num">1</div>
                <h3>We pick a short list</h3>
                <p>Useful products for the season, chosen one by one. No endless catalogue, no random dumping of links.</p>
            </div>
            <div class="how-step">
                <div class="num">2</div>
                <h3>You tap and land on Amazon</h3>
                <p>Every button opens the product page on Amazon India, where you see the live price, delivery date and return option.</p>
            </div>
            <div class="how-step">
                <div class="num">3</div>
                <h3>Amazon pays us a small cut</h3>
                <p>If you buy, Amazon shares a small commission with us. Your price stays exactly the same.</p>
            </div>
        </section>

        <article class="guide">
            <h2>How to shop smart on Amazon India</h2>
            <p>Most "sale" prices on the internet are theatre. The MRP is printed high, the discount looks huge, and the final price is the same as last month. Here is how we judge a product before it reaches this page, and how you can judge any deal yourself.</p>
            <h3>Ignore the percentage, watch the final price</h3>
            <p>A "70% off" badge means nothing on its own. What matters is the price you actually pay, compared with what the same product usually sells for. We list the selling price first and keep the MRP small for a reason.</p>
            <h3>Check ratings the right way</h3>
            <ul>
                <li>Look at the total number of ratings, not just the stars. 4.2 stars from 5,000 buyers means more than 4.8 stars from 40 buyers.</li>
                <li>Read a few recent reviews, especially the 3-star ones. They usually describe the real problems.</li>
                <li>Check the "bought in past month" note on Amazon. It shows whether people are actually buying the product right now.</li>
            </ul>
            <h3>Confirm delivery and returns before paying</h3>
            <p>Enter your pin code on the Amazon page and check the delivery date. For clothing and footwear, confirm the return or exchange option and pick your size carefully, because a return costs you time even when it is free.</p>
            <h3>Prices move, so recheck at checkout</h3>
            <p>Amazon prices can change within a day. The price on this page was correct when we listed the product, but the price on Amazon at checkout is always the final one. If it has jumped, wait a day or skip it. A good deal will come back.</p>
        </article>
    </div>`,

    about: `
    <main class="page">
        <h1>About FridayDeals</h1>
        <p>FridayDeals started with a simple frustration: every deals page on the internet lists thousands of products, most of them junk, with discounts that are not real. We wanted the opposite. A short list of useful products that a family would actually buy, with prices checked before listing.</p>
        <h2>How we pick products</h2>
        <ul>
            <li><strong>Useful first:</strong> the product should solve a real problem or be something people genuinely want this season.</li>
            <li><strong>Fair price:</strong> we check the selling price on Amazon before listing and skip products whose price looks inflated.</li>
            <li><strong>Decent track record:</strong> we prefer products with a solid rating from a large number of buyers.</li>
        </ul>
        <h2>How we earn</h2>
        <p>FridayDeals is reader-supported. As an Amazon Associate, we earn from qualifying purchases made through links on this site. It costs you nothing extra, and it keeps this site free and free of pop-up ads.</p>
        <h2>What we do not do</h2>
        <p>We do not sell products, take payments, or handle deliveries and returns. Every purchase happens on Amazon, under Amazon's own policies. We also do not inflate prices or invent discounts to make a deal look bigger than it is.</p>
    </main>`,

    privacy: `
    <main class="page">
        <h1>Privacy Policy</h1>
        <p>FridayDeals is a discovery site, not a shop. We keep data collection to the minimum.</p>
        <h2>What we do not collect</h2>
        <ul>
            <li>No account registration or login is needed to use this site.</li>
            <li>We do not ask for your name, address, phone number or payment details.</li>
            <li>We never see your Amazon order details.</li>
        </ul>
        <h2>Affiliate cookies</h2>
        <p>When you click a product link and go to Amazon, Amazon places a temporary affiliate cookie in your browser. It simply tells Amazon that FridayDeals referred you, so we can earn a commission if you buy. The cookie does not give us your personal information.</p>
        <h2>Third-party sites</h2>
        <p>Once you leave FridayDeals for Amazon or any other retailer, that site's own privacy policy applies. We recommend reading it if you have questions about how they handle your data.</p>
    </main>`,

    terms: `
    <main class="page">
        <h1>Terms and Conditions</h1>
        <p>By using FridayDeals.online, you agree to these terms.</p>
        <h2>Nature of this site</h2>
        <p>FridayDeals is an informational curation site. We do not manufacture, stock, sell or deliver any products. All purchases are made on third-party retailer sites such as Amazon India.</p>
        <h2>Prices and availability</h2>
        <p>Prices shown here were checked when the product was listed, but retailer prices change frequently. The final price is always the one shown on the retailer's checkout page. We are not responsible for price changes, stock-outs or expired offers on retailer sites.</p>
        <h2>Orders, delivery and returns</h2>
        <p>Because we do not process orders, we cannot help with shipping, damaged items, returns or refunds. Please contact the retailer where you placed the order. Amazon's customer service handles all of this for Amazon orders.</p>
    </main>`,

    contact: `
    <main class="page">
        <h1>Contact Us</h1>
        <p>The fastest way to reach us is through our Facebook Page, <strong>Ara News</strong>, where we also share new picks. Send us a message there for feedback, a broken link, or a product you want us to check.</p>
        <h2>Order problems</h2>
        <p>FridayDeals does not sell products or process orders, so we have no access to your order history. For delivery delays, damaged items, returns or refunds, please contact Amazon customer service from your Amazon account. They can see your order and resolve it directly.</p>
    </main>`
};

// --- Router ---
document.addEventListener('DOMContentLoaded', () => {
    handleRouting();
    window.addEventListener('hashchange', handleRouting);
});
document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-wrap')) closeSearchPanel();
    if (!e.target.closest('.share-btn') && !e.target.closest('#shareMenu')) hideShareMenu();
});

function handleRouting() {
    const appRoot = document.getElementById('app-root');
    let hash = window.location.hash.substring(1);
    if (!hash || !pages[hash]) hash = 'home';
    appRoot.innerHTML = pages[hash];
    window.scrollTo(0, 0);
    toggleDrawer(false);

    if (hash === 'home') {
        const input = document.getElementById('searchInput');
        input.value = currentSearchTerm;
        input.addEventListener('input', handleSearch);
        document.getElementById('searchGo').addEventListener('click', () => {
            closeSearchPanel();
            document.getElementById('dealsSection').scrollIntoView({ behavior: 'smooth' });
        });
        const sort = document.getElementById('sortSelect');
        sort.value = currentSort;
        sort.addEventListener('change', () => { currentSort = sort.value; applyFilters(); });

        if (!dealsLoaded) {
            renderSkeletons();
            fetchDeals();
        } else {
            renderAll();
        }
    }
}

function renderAll() {
    renderFilters();
    renderChips();
    renderHeroVisual();
    renderSpotlight();
    applyFilters();
}

// --- Data ---
// Small built-in CSV parser (quoted fields supported). No external library,
// so the product list never depends on a third-party CDN being reachable.
function parseCSV(text) {
    const rows = [];
    let row = [], field = '', inQuotes = false;
    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (inQuotes) {
            if (c === '"') {
                if (text[i + 1] === '"') { field += '"'; i++; }
                else inQuotes = false;
            } else field += c;
        } else if (c === '"') inQuotes = true;
        else if (c === ',') { row.push(field); field = ''; }
        else if (c === '\n' || c === '\r') {
            if (c === '\r' && text[i + 1] === '\n') i++;
            row.push(field); field = '';
            if (row.length > 1 || row[0] !== '') rows.push(row);
            row = [];
        } else field += c;
    }
    if (field !== '' || row.length) { row.push(field); rows.push(row); }
    if (!rows.length) return [];
    const header = rows[0].map(h => h.trim());
    return rows.slice(1).map(r => {
        const obj = {};
        header.forEach((h, i) => { obj[h] = (r[i] || '').trim(); });
        return obj;
    });
}

function fetchDeals() {
    fetch('/api/deals?t=' + Date.now())
        .then(r => { if (!r.ok) throw new Error('deals ' + r.status); return r.text(); })
        .then(csvText => {
            const rows = parseCSV(csvText).reverse()
                .filter(p => (p.Title || p.title) && (p.AffiliateLink || p.link));
            const seen = new Set();
            allProducts = rows.filter(p => {
                const key = asinOf(p.AffiliateLink || p.link) || (p.AffiliateLink || p.link);
                if (seen.has(key)) return false;
                seen.add(key);
                return true;
            });
            dealsLoaded = true;
            if (!window.location.hash || window.location.hash === '#home') renderAll();
        })
        .catch(() => {
            const grid = document.getElementById('productsGrid');
            if (grid) grid.innerHTML = '<div class="grid-msg">Could not load deals right now. Please check your connection and refresh the page.</div>';
        });
}

function renderSkeletons() {
    const grid = document.getElementById('productsGrid');
    if (!grid) return;
    grid.innerHTML = Array.from({ length: 8 }, () =>
        '<div class="skel"><div class="s-img"></div><div class="s-line"></div><div class="s-line short"></div><div class="s-btn"></div></div>'
    ).join('');
}

// --- Categories ---
const CATEGORY_ICONS = {
    'Beauty & Personal Care': '<path d="M12 3c2 3 3 5 3 7a3 3 0 1 1-6 0c0-2 1-4 3-7Z"/><path d="M5 21h14"/>',
    'Fashion & Apparel': '<path d="M20.4 3.6 16 2a4 4 0 0 1-8 0L3.6 3.6a2 2 0 0 0-1.3 2.3L4 11l3-1v11h10V10l3 1 1.7-5.1a2 2 0 0 0-1.3-2.3Z"/>',
    'Winter Essentials': '<path d="M12 2v20M4 6l16 12M20 6 4 18"/><path d="m12 2-2 3m2-3 2 3M12 22l-2-3m2 3 2-3"/>',
    'Home & Kitchen': '<path d="m3 11 9-8 9 8"/><path d="M5 10v10h14V10"/>',
    'Kitchen': '<path d="M4 3v7a2 2 0 0 0 2 2h0a2 2 0 0 0 2-2V3"/><path d="M6 3v18"/><path d="M20 15V3a5 5 0 0 0-4 5v6a2 2 0 0 0 2 2h2Zm0 0v6"/>',
    'Luggage & Bags': '<rect x="4" y="7" width="16" height="13" rx="2"/><path d="M9 7V5a3 3 0 0 1 6 0v2"/>',
    'Watches': '<circle cx="12" cy="12" r="6"/><path d="M12 9v3l2 2M9.5 3h5l-.7 3.2M9.5 21h5l-.7-3.2"/>',
    'Tech': '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="2" y="14" width="5" height="7" rx="2"/><rect x="17" y="14" width="5" height="7" rx="2"/>',
    'Audio & Earbuds': '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="2" y="14" width="5" height="7" rx="2"/><rect x="17" y="14" width="5" height="7" rx="2"/>',
    'Smartwatches': '<rect x="7" y="6" width="10" height="12" rx="3"/><path d="M10 6V3h4v3M10 21v-3h4v3"/>',
    'Smartphones': '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M12 18h.01"/>',
    'Laptops & PC': '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M2 20h20"/>',
    'Tech Accessories': '<path d="M12 2H2v10l9.3 9.3a1 1 0 0 0 1.4 0l8.6-8.6a1 1 0 0 0 0-1.4Z"/><circle cx="7" cy="7" r="1.6"/>',
    'Fitness': '<path d="M6.5 6.5v11M3 9v6M17.5 6.5v11M21 9v6M6.5 12h11"/>',
    'Gifting': '<rect x="3" y="8" width="18" height="4"/><path d="M5 12v9h14v-9M12 8v13M12 8s-4 0-4-2.5S12 3 12 8Zm0 0s4 0 4-2.5S12 3 12 8Z"/>',
    'Miscellaneous': '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'
};
function categoryIcon(cat) {
    const path = CATEGORY_ICONS[cat] || CATEGORY_ICONS['Miscellaneous'];
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
}
function liveCategories() {
    return [...new Set(visibleProducts().map(p => displayCategory(p)).filter(Boolean))];
}
function renderFilters() {
    const box = document.getElementById('categoryFilters');
    if (!box) return;
    const cats = ['All', ...liveCategories()];
    box.innerHTML = cats.map(cat =>
        `<button class="filter-btn ${activeCategory === cat ? 'active' : ''}" data-cat="${escHtml(cat)}">${cat === 'All' ? 'All deals' : escHtml(cat)}</button>`
    ).join('');
    box.querySelectorAll('.filter-btn').forEach(btn =>
        btn.addEventListener('click', () => setCategory(btn.dataset.cat, true)));
}
function renderChips() {
    const wrap = document.getElementById('categoryChips');
    if (!wrap) return;
    const cats = ['All', ...liveCategories()];
    wrap.innerHTML = cats.map(cat =>
        `<button class="chip ${activeCategory === cat ? 'active' : ''}" data-cat="${escHtml(cat)}">${cat === 'All' ? '' : categoryIcon(cat)}${cat === 'All' ? 'All deals' : escHtml(cat)}</button>`
    ).join('');
    wrap.querySelectorAll('.chip').forEach(btn =>
        btn.addEventListener('click', () => setCategory(btn.dataset.cat, false)));
}
function setCategory(category, fromDrawer) {
    activeCategory = category;
    renderFilters();
    renderChips();
    renderSpotlight();
    applyFilters();
    if (fromDrawer) {
        toggleDrawer(false);
        const sec = document.getElementById('dealsSection');
        if (sec) sec.scrollIntoView({ behavior: 'smooth' });
    }
}

// --- Hero + spotlight ---
function spotlightPicks() {
    return visibleProducts()
        .filter(p => priceNum(p.Price || p.price) >= 399)
        .slice(0, 6);
}
function renderHeroVisual() {
    const visual = document.getElementById('heroVisual');
    if (!visual) return;
    const picks = spotlightPicks().slice(0, 3);
    const fallback = visibleProducts().slice(0, 3);
    const list = picks.length >= 3 ? picks : fallback;
    visual.innerHTML = list.map((p, i) =>
        `<div class="hero-img hero-img-${i}"><img src="${safeUrl(p.ImageURL || p.image || '')}" alt="" loading="lazy" onerror="this.style.opacity=0"></div>`
    ).join('');
}
function renderSpotlight() {
    const section = document.getElementById('spotSection');
    const rail = document.getElementById('spotRail');
    if (!section || !rail) return;
    const picks = spotlightPicks();
    if (activeCategory !== 'All' || currentSearchTerm || picks.length < 3) {
        section.style.display = 'none';
        return;
    }
    section.style.display = '';
    rail.innerHTML = picks.map(p => {
        const title = p.Title || p.title || '';
        const price = p.Price || p.price || '';
        const old = p.OldPrice || p.oldPrice || '';
        const showOld = priceNum(old) > priceNum(price);
        return `
        <a class="spot-card" href="${safeUrl(p.AffiliateLink || p.link || '#')}" target="_blank" rel="noopener noreferrer">
            <img src="${safeUrl(p.ImageURL || p.image || '')}" alt="${escHtml(title)}" loading="lazy" onerror="this.style.opacity=0">
            <span>
                <span class="spot-tag">${escHtml(displayCategory(p) || 'Pick')}</span>
                <h3>${escHtml(title)}</h3>
                <span class="spot-price">${escHtml(price)}</span>
            </span>
        </a>`;
    }).join('');
}

// --- Search ---
function handleSearch(e) {
    currentSearchTerm = e.target.value.trim().toLowerCase();
    applyFilters();
    renderSpotlight();
    renderSearchResults();
}
function renderSearchResults() {
    const panel = document.getElementById('searchResults');
    if (!panel) return;
    const term = currentSearchTerm;
    if (!term) { closeSearchPanel(); return; }
    const matches = allProducts
        .filter(p => (p.Title || p.title || '').toLowerCase().includes(term))
        .slice(0, 6);
    const safeTerm = escHtml(term);
    const amazonUrl = `https://www.amazon.in/s?k=${encodeURIComponent(term)}&tag=affindi-21`;
    if (matches.length) {
        panel.innerHTML = matches.map(p => `
            <a class="sr-item" href="${safeUrl(p.AffiliateLink || p.link || '#')}" target="_blank" rel="noopener noreferrer">
                <img src="${safeUrl(p.ImageURL || p.image || '')}" alt="">
                <span class="sr-text"><span class="sr-title">${escHtml(p.Title || p.title || '')}</span><span class="sr-price">${escHtml(p.Price || p.price || '')}</span></span>
            </a>`).join('')
            + '<button class="sr-all" id="srAll" type="button">See all results below</button>';
        panel.querySelector('#srAll').addEventListener('click', () => {
            closeSearchPanel();
            document.getElementById('dealsSection').scrollIntoView({ behavior: 'smooth' });
        });
    } else {
        panel.innerHTML = `
            <div class="sr-empty">Not on our list yet. Our picks are hand-chosen, so the list stays short.</div>
            <a class="sr-amazon" href="${amazonUrl}" target="_blank" rel="noopener noreferrer">Search "${safeTerm}" on Amazon</a>`;
    }
    panel.classList.add('open');
}
function closeSearchPanel() {
    const panel = document.getElementById('searchResults');
    if (panel) { panel.classList.remove('open'); panel.innerHTML = ''; }
}

// --- Share (link stays on fridaydeals.online) ---
function dealShareUrl(link) {
    const asin = asinOf(link);
    return asin ? `${window.location.origin}/deal/${asin}` : link;
}
function hideShareMenu() {
    const menu = document.getElementById('shareMenu');
    if (menu) menu.remove();
}
function openShareMenu(btn) {
    hideShareMenu();
    const url = btn.getAttribute('data-share');
    const title = decodeURIComponent(btn.getAttribute('data-title') || 'Deal');
    const menu = document.createElement('div');
    menu.id = 'shareMenu';
    menu.innerHTML = `
        <a href="https://wa.me/?text=${encodeURIComponent(title + '\n' + url)}" target="_blank" rel="noopener">WhatsApp</a>
        <a href="https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}" target="_blank" rel="noopener">Telegram</a>
        <a href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}" target="_blank" rel="noopener">Facebook</a>
        <button type="button" id="shareCopyBtn">Copy link</button>`;
    document.body.appendChild(menu);
    const rect = btn.getBoundingClientRect();
    menu.style.top = (rect.bottom + 8) + 'px';
    menu.style.left = Math.max(8, Math.min(rect.left, window.innerWidth - 196)) + 'px';
    menu.querySelector('#shareCopyBtn').addEventListener('click', async (ev) => {
        try { await navigator.clipboard.writeText(url); ev.target.textContent = 'Copied'; }
        catch { ev.target.textContent = url; }
        setTimeout(hideShareMenu, 1000);
    });
}
document.addEventListener('click', (e) => {
    const btn = e.target.closest('.share-btn');
    if (btn) { e.preventDefault(); e.stopPropagation(); openShareMenu(btn); }
});

// --- Grid ---
function applyFilters() {
    let filtered;
    if (currentSearchTerm) {
        filtered = allProducts.filter(p => (p.Title || p.title || '').toLowerCase().includes(currentSearchTerm));
    } else if (activeCategory !== 'All') {
        filtered = visibleProducts().filter(p => displayCategory(p) === activeCategory);
    } else {
        filtered = visibleProducts();
    }
    if (currentSort === 'price-low') filtered = [...filtered].sort((a, b) => priceNum(a.Price) - priceNum(b.Price));
    if (currentSort === 'price-high') filtered = [...filtered].sort((a, b) => priceNum(b.Price) - priceNum(a.Price));
    if (currentSort === 'discount') filtered = [...filtered].sort((a, b) =>
        (priceNum(b.OldPrice) - priceNum(b.Price)) - (priceNum(a.OldPrice) - priceNum(a.Price)));

    const title = document.getElementById('gridTitle');
    if (title) {
        title.textContent = currentSearchTerm
            ? `Results for "${currentSearchTerm}"`
            : (activeCategory === 'All' ? 'Top picks' : activeCategory);
    }
    renderProducts(filtered);
}

function renderProducts(products) {
    const grid = document.getElementById('productsGrid');
    if (!grid) return;
    if (!products.length) {
        if (currentSearchTerm) {
            const safeTerm = escHtml(currentSearchTerm);
            const amazonUrl = `https://www.amazon.in/s?k=${encodeURIComponent(currentSearchTerm)}&tag=affindi-21`;
            grid.innerHTML = `
                <div class="amazon-fallback">
                    <h3>We have not listed "${safeTerm}" yet</h3>
                    <p>Our list is hand-picked, so it stays short. You can still see every option and today's live price directly on Amazon.</p>
                    <a class="amazon-search-btn" href="${amazonUrl}" target="_blank" rel="noopener noreferrer">Search "${safeTerm}" on Amazon</a>
                </div>`;
        } else {
            grid.innerHTML = '<div class="grid-msg">No products in this category yet. New picks are added regularly, please check back soon.</div>';
        }
        return;
    }

    grid.innerHTML = products.map((product, i) => {
        const title = product.Title || product.title || 'Untitled deal';
        const price = product.Price || product.price || '';
        const oldPrice = product.OldPrice || product.oldPrice || '';
        const img = product.ImageURL || product.image || '';
        const link = product.AffiliateLink || product.link || '#';
        const cat = displayCategory(product);
        const url = link.toLowerCase();
        let store = 'Deal';
        if (url.includes('amazon') || url.includes('amzn')) store = 'Amazon';
        else if (url.includes('flipkart') || url.includes('fkrt')) store = 'Flipkart';
        else if (url.includes('myntra')) store = 'Myntra';
        const showOld = priceNum(oldPrice) > priceNum(price) && priceNum(price) > 0;
        return `
        <a href="${safeUrl(link)}" target="_blank" rel="noopener noreferrer" class="product-card" style="animation-delay:${Math.min(i, 11) * 0.04}s">
            <span class="card-img"><img src="${safeUrl(img)}" alt="${escHtml(title)}" loading="lazy" onerror="this.style.opacity=0"></span>
            <span class="store-badge">${store}</span>
            <button class="share-btn" data-share="${escHtml(dealShareUrl(link))}" data-title="${encodeURIComponent(title)}" aria-label="Share this deal" title="Share this deal">${ICONS.share}</button>
            ${cat ? `<span class="card-cat">${escHtml(cat)}</span>` : ''}
            <h3 title="${escHtml(title)}">${escHtml(title)}</h3>
            <span class="price-row">
                <span class="price">${escHtml(price)}</span>
                ${showOld ? `<span class="old-price">${escHtml(oldPrice)}</span><span class="mrp-note">MRP</span>` : ''}
            </span>
            <span class="buy-btn">View on ${store} ${ICONS.arrow}</span>
        </a>`;
    }).join('');

    if (currentSearchTerm) {
        const safeTerm = escHtml(currentSearchTerm);
        const amazonUrl = `https://www.amazon.in/s?k=${encodeURIComponent(currentSearchTerm)}&tag=affindi-21`;
        grid.innerHTML += `<div class="amazon-more"><a href="${amazonUrl}" target="_blank" rel="noopener noreferrer">See more results for "${safeTerm}" on Amazon</a></div>`;
    }
}
