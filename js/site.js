// Shared CHIRA Storefront Utilities, Contact Config, Mobile Nav & Local Cart Drawer

(function () {
  // Update these with CHIRA's real business contact details
  const CHIRA_CONTACT = {
    email: 'orders@chira.in',
    whatsappNumber: '919876543210', // country code + 10-digit number (digits only)
    phoneDisplay: '+91 98765 43210',
    studio: 'Bengaluru, India',
    hours: 'Mon–Sat · 10:00–19:00 IST',
  };

  const BAG_KEY = 'chira_bag_v1';

  function apiUrl(path) {
    const base = String(window.CHIRA_API_URL || '').replace(/\/+$/, '');
    return `${base}${path.startsWith('/') ? path : '/' + path}`;
  }

  function formatInr(amount) {
    return '₹' + Number(amount || 0).toLocaleString('en-IN');
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // ---- LocalStorage Cart (MVP: browser-based bag, no customer accounts) ----
  function getBag() {
    try {
      const raw = localStorage.getItem(BAG_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveBag(items) {
    localStorage.setItem(BAG_KEY, JSON.stringify(items));
    updateBagBadge();
    renderBagDrawerItems();
    window.dispatchEvent(new CustomEvent('chira:bag-updated', { detail: items }));
  }

  function addToBag(product, qty = 1) {
    const bag = getBag();
    const cleanQty = Math.max(1, Math.min(25, Math.floor(Number(qty) || 1)));
    const existing = bag.find((i) => i.productId === product.id);
    if (existing) {
      existing.qty = Math.min(25, existing.qty + cleanQty);
      existing.name = product.name;
      existing.priceInr = Number(product.priceInr);
      existing.image = (product.images && product.images[0]) || product.image || '';
      existing.sku = product.sku || '';
    } else {
      bag.push({
        productId: product.id,
        name: product.name,
        priceInr: Number(product.priceInr),
        image: (product.images && product.images[0]) || product.image || '',
        sku: product.sku || '',
        qty: cleanQty,
      });
    }
    saveBag(bag);
    showToast(`Added ${product.name} to bag`);
  }

  function updateBagQty(productId, delta) {
    const bag = getBag();
    const idx = bag.findIndex((i) => i.productId === productId);
    if (idx === -1) return;
    const next = bag[idx].qty + delta;
    if (next <= 0) {
      bag.splice(idx, 1);
    } else {
      bag[idx].qty = Math.min(25, next);
    }
    saveBag(bag);
  }

  function removeFromBag(productId) {
    const bag = getBag().filter((i) => i.productId !== productId);
    saveBag(bag);
  }

  function clearBag() {
    saveBag([]);
  }

  function getBagCount() {
    return getBag().reduce((sum, i) => sum + Number(i.qty || 0), 0);
  }

  function getBagSubtotal() {
    return getBag().reduce((sum, i) => sum + Number(i.priceInr || 0) * Number(i.qty || 0), 0);
  }

  function updateBagBadge() {
    const count = getBagCount();
    document.querySelectorAll('#bag-count, .bag-count-badge').forEach((el) => {
      el.textContent = String(count);
    });
  }

  // ---- Toast ----
  let toastTimer = null;
  function showToast(message) {
    let el = document.getElementById('chira-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'chira-toast';
      el.className =
        'fixed bottom-6 left-6 z-[45] bg-black text-white px-5 py-2.5 rounded-full text-sm font-medium shadow-lg transition-opacity duration-200 pointer-events-none opacity-0';
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.remove('opacity-0');
    el.classList.add('opacity-100');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.classList.remove('opacity-100');
      el.classList.add('opacity-0');
    }, 2400);
  }

  // ---- Cart Drawer Injection ----
  function ensureCartDrawer() {
    if (document.getElementById('chira-cart-drawer')) return;
    const wrapper = document.createElement('div');
    wrapper.innerHTML = `
      <div id="chira-cart-backdrop" class="chira-backdrop fixed inset-0 z-50 bg-black/40 opacity-0 pointer-events-none"></div>
      <aside id="chira-cart-drawer" aria-label="Shopping bag" aria-hidden="true"
        class="chira-drawer fixed top-0 right-0 z-[60] h-full w-full max-w-md bg-white border-l border-light-outline-variant flex flex-col translate-x-full">
        <div class="px-6 h-16 border-b border-light-outline-variant flex items-center justify-between">
          <div class="flex items-center gap-2.5">
            <h2 class="font-title text-base font-semibold text-light-on-surface">Your Bag</h2>
            <span class="bag-count-badge min-w-[20px] h-5 px-1.5 rounded-full bg-light-surface-container text-light-on-surface font-mono text-xs flex items-center justify-center">0</span>
          </div>
          <button type="button" id="chira-cart-close" aria-label="Close shopping bag"
            class="w-9 h-9 rounded-full inline-flex items-center justify-center text-light-on-surface hover:bg-light-surface-container-low transition-colors">
            <span class="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <div id="chira-cart-items" class="flex-1 overflow-y-auto px-6 py-4 divide-y divide-light-outline-variant/60"></div>

        <div id="chira-cart-footer" class="border-t border-light-outline-variant px-6 py-5 bg-light-surface-container-low flex flex-col gap-4">
          <div class="flex items-baseline justify-between">
            <span class="text-sm text-light-on-surface-variant">Estimated Subtotal</span>
            <span id="chira-cart-subtotal" class="font-mono text-base font-medium text-light-on-surface tabular-nums">₹0</span>
          </div>
          <p class="text-xs text-light-on-surface-variant">Final total is calculated and verified by the CHIRA server at checkout. Guest checkout — no account needed.</p>
          <a href="/checkout.html" id="chira-checkout-link"
            class="w-full inline-flex items-center justify-center gap-2 bg-black text-white px-6 py-3.5 rounded-full text-sm font-medium hover:bg-light-primary-container transition-colors">
            Proceed to Checkout
            <span class="material-symbols-outlined text-[18px]">arrow_forward</span>
          </a>
        </div>
      </aside>
    `;
    document.body.appendChild(wrapper);

    document.getElementById('chira-cart-close').addEventListener('click', closeBag);
    document.getElementById('chira-cart-backdrop').addEventListener('click', closeBag);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeBag();
        closeMobileNav();
      }
    });
  }

  function renderBagDrawerItems() {
    const container = document.getElementById('chira-cart-items');
    const subtotalEl = document.getElementById('chira-cart-subtotal');
    const checkoutLink = document.getElementById('chira-checkout-link');
    if (!container || !subtotalEl) return;

    const bag = getBag();
    if (bag.length === 0) {
      container.innerHTML = `
        <div class="h-full flex flex-col items-center justify-center text-center py-16 gap-3">
          <span class="material-symbols-outlined text-[32px] text-light-secondary">shopping_bag</span>
          <p class="text-base font-medium text-light-on-surface">Your bag is empty</p>
          <p class="text-sm text-light-on-surface-variant max-w-xs">Explore our 240 GSM organic cotton tees in jet black and chalk white.</p>
          <a href="/index.html#shop" class="mt-2 inline-flex items-center px-5 py-2.5 rounded-full border border-light-primary text-sm font-medium hover:bg-black hover:text-white transition-colors">Shop Tees</a>
        </div>
      `;
      subtotalEl.textContent = formatInr(0);
      if (checkoutLink) {
        checkoutLink.classList.add('pointer-events-none', 'opacity-40');
      }
      return;
    }

    if (checkoutLink) {
      checkoutLink.classList.remove('pointer-events-none', 'opacity-40');
    }

    container.innerHTML = bag
      .map(
        (item) => `
        <div class="py-4 flex gap-4">
          <a href="/product.html?id=${encodeURIComponent(item.productId)}" class="w-20 h-24 rounded-sm overflow-hidden bg-light-surface-container-low shrink-0">
            <img src="${escapeHtml(item.image || '/assets/hero-black-tee.jpg')}" alt="${escapeHtml(item.name)}" class="w-full h-full object-cover">
          </a>
          <div class="flex-1 flex flex-col justify-between min-w-0">
            <div>
              <div class="flex items-start justify-between gap-2">
                <a href="/product.html?id=${encodeURIComponent(item.productId)}" class="text-sm font-semibold text-light-on-surface hover:underline truncate">${escapeHtml(item.name)}</a>
                <button type="button" data-remove="${escapeHtml(item.productId)}" aria-label="Remove ${escapeHtml(item.name)}"
                  class="text-light-secondary hover:text-black transition-colors shrink-0">
                  <span class="material-symbols-outlined text-[18px]">close</span>
                </button>
              </div>
              <p class="font-mono text-xs text-light-on-surface-variant mt-0.5">${formatInr(item.priceInr)} each</p>
            </div>
            <div class="flex items-center justify-between mt-3">
              <div class="inline-flex items-center border border-light-outline-variant rounded-full px-2.5 py-1 gap-3">
                <button type="button" data-qty-minus="${escapeHtml(item.productId)}" aria-label="Decrease quantity" class="text-sm leading-none hover:opacity-60">−</button>
                <span class="font-mono text-xs tabular-nums w-4 text-center">${item.qty}</span>
                <button type="button" data-qty-plus="${escapeHtml(item.productId)}" aria-label="Increase quantity" class="text-sm leading-none hover:opacity-60">+</button>
              </div>
              <span class="font-mono text-sm font-medium tabular-nums">${formatInr(item.priceInr * item.qty)}</span>
            </div>
          </div>
        </div>`
      )
      .join('');

    subtotalEl.textContent = formatInr(getBagSubtotal());

    container.querySelectorAll('[data-qty-minus]').forEach((btn) =>
      btn.addEventListener('click', () => updateBagQty(btn.getAttribute('data-qty-minus'), -1))
    );
    container.querySelectorAll('[data-qty-plus]').forEach((btn) =>
      btn.addEventListener('click', () => updateBagQty(btn.getAttribute('data-qty-plus'), 1))
    );
    container.querySelectorAll('[data-remove]').forEach((btn) =>
      btn.addEventListener('click', () => removeFromBag(btn.getAttribute('data-remove')))
    );
  }

  function openBag() {
    ensureCartDrawer();
    renderBagDrawerItems();
    const drawer = document.getElementById('chira-cart-drawer');
    const backdrop = document.getElementById('chira-cart-backdrop');
    drawer.setAttribute('aria-hidden', 'false');
    drawer.classList.remove('translate-x-full');
    backdrop.classList.remove('opacity-0', 'pointer-events-none');
    backdrop.classList.add('opacity-100');
    document.body.style.overflow = 'hidden';
  }

  function closeBag() {
    const drawer = document.getElementById('chira-cart-drawer');
    const backdrop = document.getElementById('chira-cart-backdrop');
    if (!drawer || !backdrop) return;
    drawer.setAttribute('aria-hidden', 'true');
    drawer.classList.add('translate-x-full');
    backdrop.classList.add('opacity-0', 'pointer-events-none');
    backdrop.classList.remove('opacity-100');
    document.body.style.overflow = '';
  }

  // ---- Mobile Nav ----
  function closeMobileNav() {
    const menu = document.getElementById('mobile-nav-menu');
    const btn = document.getElementById('mobile-nav-toggle');
    if (!menu || !btn) return;
    menu.classList.add('hidden');
    btn.setAttribute('aria-expanded', 'false');
  }

  function initHeaderBindings() {
    ensureCartDrawer();
    updateBagBadge();
    renderBagDrawerItems();

    document.querySelectorAll('[data-open-bag]').forEach((btn) => {
      btn.addEventListener('click', openBag);
    });

    const toggle = document.getElementById('mobile-nav-toggle');
    const menu = document.getElementById('mobile-nav-menu');
    if (toggle && menu) {
      toggle.addEventListener('click', () => {
        const isHidden = menu.classList.toggle('hidden');
        toggle.setAttribute('aria-expanded', String(!isHidden));
      });
      menu.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', closeMobileNav);
      });
    }

    // Populate contact placeholders across pages
    applyContact(CHIRA_CONTACT);
  }

  function applyContact(contact) {
    if (!contact) return;
    const c = { ...CHIRA_CONTACT, ...contact };
    document.querySelectorAll('[data-contact-email]').forEach((el) => {
      el.textContent = c.email;
      if (el.tagName === 'A') el.href = `mailto:${c.email}`;
    });
    document.querySelectorAll('[data-contact-email-btn]').forEach((el) => {
      if (el.tagName === 'A') {
        el.href = `mailto:${c.email}?subject=${encodeURIComponent('Custom Brand T-Shirt Order Inquiry')}`;
      }
    });
    document.querySelectorAll('[data-contact-phone]').forEach((el) => {
      el.textContent = c.phoneDisplay;
    });
    document.querySelectorAll('[data-contact-studio]').forEach((el) => {
      el.textContent = c.studio;
    });
    document.querySelectorAll('[data-contact-hours]').forEach((el) => {
      el.textContent = c.hours;
    });
    document.querySelectorAll('[data-contact-whatsapp]').forEach((el) => {
      const msg = encodeURIComponent(
        el.getAttribute('data-wa-message') ||
          'Hi CHIRA, I would like to inquire about custom t-shirt orders for my brand.'
      );
      el.href = `https://wa.me/${c.whatsappNumber}?text=${msg}`;
    });
  }

  document.addEventListener('DOMContentLoaded', initHeaderBindings);

  window.CHIRA = {
    CONTACT: CHIRA_CONTACT,
    apiUrl,
    applyContact,
    formatInr,
    escapeHtml,
    getBag,
    addToBag,
    updateBagQty,
    removeFromBag,
    clearBag,
    getBagCount,
    getBagSubtotal,
    openBag,
    closeBag,
    showToast,
  };
})();
