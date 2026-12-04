'use strict';

(() => {
  const WHATSAPP_NUMBER = '56998695236';
  const STORAGE_KEY = 'bonucci_cart_v1';
  const CUSTOM_BASE_PRICE = 6000;
  const BASE_MAX_INGREDIENTS = 3;

  // Estado del carrito
  let cart = loadCart();

  // Referencias del DOM — Navegación y barra persistente
  const siteHeader = document.querySelector('.site-header');
  const navLinks = Array.from(document.querySelectorAll('.site-nav .nav-link'));
  const openCartBtn = document.getElementById('open-cart-btn');
  const navCartCount = document.getElementById('nav-cart-count');
  const stickyCartBar = document.getElementById('sticky-cart-bar');
  const barCartSummary = document.getElementById('bar-cart-summary');
  const barCartTotal = document.getElementById('bar-cart-total');
  const barOpenCartBtn = document.getElementById('bar-open-cart-btn');
  const cartToast = document.getElementById('cart-toast');
  let toastTimeoutId = null;

  // Referencias del DOM — Drawer
  const cartDrawer = document.getElementById('cart-drawer');
  const drawerBackdrop = document.getElementById('drawer-backdrop');
  const closeCartBtn = document.getElementById('close-cart-btn');
  const cartEmptyState = document.getElementById('cart-empty-state');
  const cartItemsList = document.getElementById('cart-items-list');
  const checkoutForm = document.getElementById('checkout-form');
  const drawerFooter = document.getElementById('drawer-footer');
  const drawerCartTotal = document.getElementById('drawer-cart-total');
  const clearCartBtn = document.getElementById('clear-cart-btn');

  // Referencias del DOM — Configuración de promo y entrega en drawer
  const promoConfigGroup = document.getElementById('promo-config-group');
  const promoPizza1Select = document.getElementById('promo-pizza-1');
  const promoPizza2Select = document.getElementById('promo-pizza-2');
  const deliveryAddressGroup = document.getElementById('delivery-address-group');
  const customerNameInput = document.getElementById('customer-name');
  const customerAddressInput = document.getElementById('customer-address');
  const orderSalsaSelect = document.getElementById('order-salsa');
  const orderNotesInput = document.getElementById('order-notes');
  const deliveryModeInputs = document.querySelectorAll('input[name="deliveryMode"]');

  // Referencias del DOM — Arma la tuya
  const customPizzaForm = document.getElementById('custom-pizza-form');
  const customIngredientsList = document.getElementById('custom-ingredients-list');
  const customIngredientsCount = document.getElementById('custom-ingredients-count');
  const customExtraMozzarella = document.getElementById('custom-extra-mozzarella');
  const customExtraIngredient = document.getElementById('custom-extra-ingredient');
  const customSauceSelect = document.getElementById('custom-sauce');
  const customNotesInput = document.getElementById('custom-notes');
  const customSummaryIngredients = document.getElementById('custom-summary-ingredients');
  const customSummaryExtras = document.getElementById('custom-summary-extras');
  const customPizzaTotal = document.getElementById('custom-pizza-total');

  // =========================================================================
  // Utilidades
  // =========================================================================

  function formatCLP(amount) {
    return `$${Math.round(amount).toLocaleString('es-CL')}`;
  }

  function loadCart() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignora si el navegador bloquea almacenamiento local
    }
  }

  function flashButtonFeedback(button, feedbackText = '✓ Agregado') {
    if (!button || button.dataset.flashing === 'true') return;
    const originalText = button.textContent;
    button.dataset.flashing = 'true';
    button.classList.add('is-added');
    button.textContent = feedbackText;

    window.setTimeout(() => {
      button.textContent = originalText;
      button.classList.remove('is-added');
      delete button.dataset.flashing;
    }, 950);
  }

  function triggerPop(element) {
    if (!element) return;
    element.classList.remove('is-popping');
    void element.offsetWidth;
    element.classList.add('is-popping');
  }

  function showToast(message) {
    if (!cartToast) return;
    if (toastTimeoutId) window.clearTimeout(toastTimeoutId);

    cartToast.textContent = message;
    cartToast.hidden = false;
    void cartToast.offsetWidth;
    cartToast.classList.add('is-visible');

    toastTimeoutId = window.setTimeout(() => {
      cartToast.classList.remove('is-visible');
      window.setTimeout(() => {
        if (!cartToast.classList.contains('is-visible')) {
          cartToast.hidden = true;
        }
      }, 240);
    }, 2200);
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // =========================================================================
  // Lógica del carrito
  // =========================================================================

  function getTotalQuantity() {
    return cart.reduce((sum, item) => sum + item.quantity, 0);
  }

  function getTotalPrice() {
    return cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  }

  function addItemToCart({ key, id, name, unitPrice, meta = '', isPromo = false }) {
    const existing = cart.find((item) => item.key === key);
    if (existing) {
      existing.quantity += 1;
    } else {
      cart.push({
        key,
        id,
        name,
        unitPrice: Number(unitPrice),
        quantity: 1,
        meta,
        isPromo,
      });
    }
    saveCart();
    renderCart();
    triggerPop(openCartBtn);
    triggerPop(barCartTotal);
  }

  function updateItemQuantity(key, delta) {
    const index = cart.findIndex((item) => item.key === key);
    if (index === -1) return;

    cart[index].quantity += delta;
    if (cart[index].quantity <= 0) {
      cart.splice(index, 1);
    }

    saveCart();
    renderCart();
    syncProductCardControls();
  }

  function removeItemFromCart(key) {
    cart = cart.filter((item) => item.key !== key);
    saveCart();
    renderCart();
    syncProductCardControls();
  }

  function clearCart() {
    cart = [];
    saveCart();
    renderCart();
    syncProductCardControls();
  }

  function syncPromoItemMeta() {
    const promoItem = cart.find((item) => item.isPromo);
    if (!promoItem || !promoPizza1Select || !promoPizza2Select) return;

    const pizza1 = promoPizza1Select.value;
    const pizza2 = promoPizza2Select.value;
    promoItem.meta = `Variedades: ${pizza1} + ${pizza2}`;
    saveCart();
    renderCart();
  }

  function renderCart() {
    const totalQty = getTotalQuantity();
    const totalPrice = getTotalPrice();
    const hasItems = totalQty > 0;
    const hasPromo = cart.some((item) => item.isPromo);

    // Navbar y barra inferior persistente
    if (navCartCount) navCartCount.textContent = String(totalQty);
    if (barCartSummary) {
      barCartSummary.textContent = totalQty === 1 ? '1 producto' : `${totalQty} productos`;
    }
    if (barCartTotal) barCartTotal.textContent = formatCLP(totalPrice);

    if (stickyCartBar) {
      stickyCartBar.hidden = !hasItems;
    }
    document.body.classList.toggle('has-sticky-bar', hasItems);

    // Drawer: estados vacío vs con productos
    if (cartEmptyState) cartEmptyState.hidden = hasItems;
    if (checkoutForm) checkoutForm.hidden = !hasItems;
    if (drawerFooter) drawerFooter.hidden = !hasItems;
    if (drawerCartTotal) drawerCartTotal.textContent = formatCLP(totalPrice);
    if (promoConfigGroup) promoConfigGroup.hidden = !hasPromo;

    if (!cartItemsList) return;

    if (!hasItems) {
      cartItemsList.innerHTML = '';
      return;
    }

    cartItemsList.innerHTML = cart
      .map((item) => {
        const subtotal = formatCLP(item.unitPrice * item.quantity);
        const safeKey = escapeHtml(item.key);
        const safeName = escapeHtml(item.name);
        const metaMarkup = item.meta
          ? `<p class="cart-item-meta">${escapeHtml(item.meta)}</p>`
          : '';

        return `
          <li class="cart-item" data-item-key="${safeKey}">
            <div class="cart-item-header">
              <div>
                <p class="cart-item-title">${safeName}</p>
                ${metaMarkup}
              </div>
              <button
                type="button"
                class="cart-item-remove"
                data-action="remove"
                data-key="${safeKey}"
                aria-label="Quitar ${safeName}"
              >
                Quitar
              </button>
            </div>
            <div class="cart-item-controls">
              <div class="qty-control" aria-label="Cantidad de ${safeName}">
                <button
                  type="button"
                  class="qty-btn"
                  data-action="decrease"
                  data-key="${safeKey}"
                  aria-label="Disminuir cantidad"
                >&minus;</button>
                <span class="qty-value">${item.quantity}</span>
                <button
                  type="button"
                  class="qty-btn"
                  data-action="increase"
                  data-key="${safeKey}"
                  aria-label="Aumentar cantidad"
                >+</button>
              </div>
              <span class="cart-item-subtotal">${subtotal}</span>
            </div>
          </li>
        `;
      })
      .join('');
  }

  // =========================================================================
  // Drawer lateral
  // =========================================================================

  function openDrawer() {
    if (!cartDrawer || !drawerBackdrop) return;
    drawerBackdrop.hidden = false;
    // Fuerza reflow para animar la transición de opacidad
    void drawerBackdrop.offsetWidth;
    drawerBackdrop.classList.add('is-open');
    cartDrawer.classList.add('is-open');
    cartDrawer.setAttribute('aria-hidden', 'false');
    if (openCartBtn) openCartBtn.setAttribute('aria-expanded', 'true');
    document.body.classList.add('drawer-open');
    if (closeCartBtn) closeCartBtn.focus();
  }

  function closeDrawer() {
    if (!cartDrawer || !drawerBackdrop) return;
    cartDrawer.classList.remove('is-open');
    drawerBackdrop.classList.remove('is-open');
    cartDrawer.setAttribute('aria-hidden', 'true');
    if (openCartBtn) openCartBtn.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('drawer-open');

    window.setTimeout(() => {
      if (!cartDrawer.classList.contains('is-open')) {
        drawerBackdrop.hidden = true;
      }
    }, 240);
  }

  // =========================================================================
  // Arma la tuya
  // =========================================================================

  function getIngredientCheckboxes() {
    if (!customIngredientsList) return [];
    return Array.from(
      customIngredientsList.querySelectorAll('input[type="checkbox"][name="ingredient"]')
    );
  }

  function getMaxIngredients() {
    return customExtraIngredient && customExtraIngredient.checked
      ? BASE_MAX_INGREDIENTS + 1
      : BASE_MAX_INGREDIENTS;
  }

  function updateCustomPizzaBuilder() {
    const checkboxes = getIngredientCheckboxes();
    const maxIngredients = getMaxIngredients();

    // Si desmarcó "Ingrediente extra" teniendo 4 ingredientes, desmarca el último sobrante
    let checked = checkboxes.filter((cb) => cb.checked);
    while (checked.length > maxIngredients) {
      const last = checked.pop();
      if (last) last.checked = false;
    }

    const limitReached = checked.length >= maxIngredients;
    checkboxes.forEach((cb) => {
      cb.disabled = !cb.checked && limitReached;
    });

    if (customIngredientsCount) {
      customIngredientsCount.textContent = `${checked.length} / ${maxIngredients} seleccionados`;
    }

    if (customSummaryIngredients) {
      customSummaryIngredients.textContent =
        checked.length > 0
          ? checked.map((cb) => cb.value).join(', ')
          : `Hasta ${maxIngredients} a elección`;
    }

    let extrasTotal = 0;
    if (customExtraMozzarella && customExtraMozzarella.checked) {
      extrasTotal += Number(customExtraMozzarella.value) || 1000;
    }
    if (customExtraIngredient && customExtraIngredient.checked) {
      extrasTotal += Number(customExtraIngredient.value) || 500;
    }

    if (customSummaryExtras) {
      customSummaryExtras.textContent = extrasTotal > 0 ? `+${formatCLP(extrasTotal)}` : '$0';
    }

    if (customPizzaTotal) {
      const nextTotal = formatCLP(CUSTOM_BASE_PRICE + extrasTotal);
      if (customPizzaTotal.textContent !== nextTotal) {
        customPizzaTotal.textContent = nextTotal;
        triggerPop(customPizzaTotal);
      }
    }
  }

  function handleCustomPizzaSubmit(event) {
    event.preventDefault();

    const selectedIngredients = getIngredientCheckboxes()
      .filter((cb) => cb.checked)
      .map((cb) => cb.value);

    const hasExtraMozz = Boolean(customExtraMozzarella && customExtraMozzarella.checked);
    const hasExtraIng = Boolean(customExtraIngredient && customExtraIngredient.checked);
    const sauce = customSauceSelect ? customSauceSelect.value : 'Sin salsa';
    const notes = customNotesInput ? customNotesInput.value.trim() : '';

    let unitPrice = CUSTOM_BASE_PRICE;
    if (hasExtraMozz) unitPrice += 1000;
    if (hasExtraIng) unitPrice += 500;

    const details = [];
    if (selectedIngredients.length > 0) {
      details.push(`Ingredientes: ${selectedIngredients.join(', ')}`);
    } else {
      details.push('Solo base tomate y mozzarella');
    }
    if (hasExtraMozz) details.push('Extra mozzarella');
    if (hasExtraIng) details.push('4º ingrediente extra');
    if (sauce && sauce !== 'Sin salsa') details.push(`Salsa: ${sauce}`);
    if (notes) details.push(`Nota: ${notes}`);

    const meta = details.join(' · ');
    const key = `custom|${selectedIngredients.sort().join(',')}|${hasExtraMozz}|${hasExtraIng}|${sauce}|${notes.toLowerCase()}`;

    addItemToCart({
      key,
      id: 'arma-la-tuya',
      name: 'Pizza Arma la tuya',
      unitPrice,
      meta,
    });

    customPizzaForm.reset();
    updateCustomPizzaBuilder();
    openDrawer();
  }

  // =========================================================================
  // Modalidad de entrega y envío a WhatsApp
  // =========================================================================

  function updateDeliveryModeUI() {
    const selected = document.querySelector('input[name="deliveryMode"]:checked');
    const isDelivery = selected && selected.value === 'Despacho';

    if (deliveryAddressGroup) {
      deliveryAddressGroup.hidden = !isDelivery;
    }
    if (customerAddressInput) {
      customerAddressInput.required = Boolean(isDelivery);
      if (!isDelivery) customerAddressInput.value = '';
    }
  }

  function buildWhatsAppMessage() {
    const deliveryModeEl = document.querySelector('input[name="deliveryMode"]:checked');
    const deliveryMode = deliveryModeEl ? deliveryModeEl.value : 'Retiro';
    const customerName = customerNameInput ? customerNameInput.value.trim() : '';
    const customerAddress = customerAddressInput ? customerAddressInput.value.trim() : '';
    const orderSalsa = orderSalsaSelect ? orderSalsaSelect.value : '';
    const orderNotes = orderNotesInput ? orderNotesInput.value.trim() : '';
    const totalPrice = getTotalPrice();

    const lines = [
      'Hola Bonucci! Quiero hacer el siguiente pedido:',
      '',
      '*Detalle del pedido:*',
    ];

    cart.forEach((item) => {
      const subtotal = formatCLP(item.unitPrice * item.quantity);
      lines.push(`• ${item.quantity}x ${item.name} (${subtotal})`);
      if (item.meta) {
        lines.push(`   _${item.meta}_`);
      }
    });

    lines.push('');
    lines.push(`*Total estimado:* ${formatCLP(totalPrice)}`);
    lines.push(`*Modalidad:* ${deliveryMode}`);

    if (deliveryMode === 'Despacho' && customerAddress) {
      lines.push(`*Dirección / Sector:* ${customerAddress}`);
    }
    if (customerName) {
      lines.push(`*Nombre:* ${customerName}`);
    }
    if (orderSalsa) {
      lines.push(`*Salsa casera:* ${orderSalsa}`);
    }
    if (orderNotes) {
      lines.push(`*Notas:* ${orderNotes}`);
    }

    return lines.join('\n');
  }

  function handleCheckoutSubmit(event) {
    event.preventDefault();
    if (cart.length === 0) return;

    if (!checkoutForm.reportValidity()) return;

    const message = buildWhatsAppMessage();
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  // =========================================================================
  // Eventos
  // =========================================================================

  // Delegación global para botones de agregar productos y promo
  document.addEventListener('click', (event) => {
    const addPromoBtn = event.target.closest('[data-add-promo]');
    if (addPromoBtn) {
      const pizza1 = promoPizza1Select ? promoPizza1Select.value : 'Muzza';
      const pizza2 = promoPizza2Select ? promoPizza2Select.value : 'Pepperoni';

      addItemToCart({
        key: 'promo-fin-de-semana',
        id: addPromoBtn.dataset.id || 'promo-fin-de-semana',
        name: addPromoBtn.dataset.name || 'Promo: 2 Pizzas Variedades + Bebida 1.25 L',
        unitPrice: Number(addPromoBtn.dataset.price) || 13000,
        meta: `Variedades: ${pizza1} + ${pizza2}`,
        isPromo: true,
      });

      openDrawer();
      return;
    }

    const addItemBtn = event.target.closest('[data-add-item]');
    if (addItemBtn) {
      const id = addItemBtn.dataset.id || addItemBtn.dataset.name;
      const name = addItemBtn.dataset.name || 'Producto';
      const price = Number(addItemBtn.dataset.price) || 0;

      addItemToCart({
        key: id,
        id,
        name,
        unitPrice: price,
      });

      flashButtonFeedback(addItemBtn);
      showToast(`${name} agregada al pedido`);

      window.setTimeout(() => {
        syncProductCardControls();
      }, 960);
      return;
    }

    const cardQtyBtn = event.target.closest('[data-card-action]');
    if (cardQtyBtn) {
      const action = cardQtyBtn.dataset.cardAction;
      const key = cardQtyBtn.dataset.key;
      const name = cardQtyBtn.dataset.name || 'Producto';
      if (!key) return;

      if (action === 'increase') {
        updateItemQuantity(key, 1);
        syncProductCardControls();
        const updatedPlusBtn = document.querySelector(
          `.card-qty-btn[data-card-action="increase"][data-key="${CSS.escape(key)}"]`
        );
        if (updatedPlusBtn) {
          updatedPlusBtn.classList.add('is-added');
          window.setTimeout(() => updatedPlusBtn.classList.remove('is-added'), 700);
        }
        showToast(`${name} agregada al pedido`);
      } else if (action === 'decrease') {
        updateItemQuantity(key, -1);
        syncProductCardControls();
      }
    }
  });

  // Controles de ítems dentro del drawer (-, +, Quitar)
  if (cartItemsList) {
    cartItemsList.addEventListener('click', (event) => {
      const actionBtn = event.target.closest('[data-action]');
      if (!actionBtn) return;

      const { action, key } = actionBtn.dataset;
      if (!key) return;

      if (action === 'increase') updateItemQuantity(key, 1);
      if (action === 'decrease') updateItemQuantity(key, -1);
      if (action === 'remove') removeItemFromCart(key);
    });
  }

  // Abrir / cerrar drawer
  if (openCartBtn) openCartBtn.addEventListener('click', openDrawer);
  if (barOpenCartBtn) barOpenCartBtn.addEventListener('click', openDrawer);
  if (closeCartBtn) closeCartBtn.addEventListener('click', closeDrawer);
  if (drawerBackdrop) drawerBackdrop.addEventListener('click', closeDrawer);

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && cartDrawer && cartDrawer.classList.contains('is-open')) {
      closeDrawer();
    }
  });

  // Vaciar carrito
  if (clearCartBtn) {
    clearCartBtn.addEventListener('click', () => {
      clearCart();
    });
  }

  // Cambio de variedades de la promo dentro del drawer
  if (promoPizza1Select) promoPizza1Select.addEventListener('change', syncPromoItemMeta);
  if (promoPizza2Select) promoPizza2Select.addEventListener('change', syncPromoItemMeta);

  // Modalidad de entrega
  deliveryModeInputs.forEach((input) => {
    input.addEventListener('change', updateDeliveryModeUI);
  });

  // Envío a WhatsApp
  if (checkoutForm) {
    checkoutForm.addEventListener('submit', handleCheckoutSubmit);
  }

  // Arma la tuya
  if (customPizzaForm) {
    customPizzaForm.addEventListener('change', updateCustomPizzaBuilder);
    customPizzaForm.addEventListener('submit', handleCustomPizzaSubmit);
  }

  // =========================================================================
  // Stepper inline en tarjetas y selects personalizados
  // =========================================================================

  function syncProductCardControls() {
    const addButtons = document.querySelectorAll('[data-add-item]');
    addButtons.forEach((btn) => {
      if (btn.dataset.flashing === 'true') return;

      const key = btn.dataset.id || btn.dataset.name;
      const name = btn.dataset.name || 'Producto';
      const container = btn.parentElement;
      if (!key || !container) return;

      const item = cart.find((entry) => entry.key === key);
      const qty = item ? item.quantity : 0;
      let stepper = container.querySelector('.card-qty-control');

      if (qty > 0) {
        btn.hidden = true;
        if (!stepper) {
          stepper = document.createElement('div');
          stepper.className = 'card-qty-control';
          stepper.setAttribute('aria-label', `Cantidad de ${name}`);
          stepper.innerHTML = `
            <button type="button" class="card-qty-btn" data-card-action="decrease" data-key="${escapeHtml(key)}" data-name="${escapeHtml(name)}" aria-label="Quitar uno">&minus;</button>
            <span class="card-qty-value">${qty}</span>
            <button type="button" class="card-qty-btn" data-card-action="increase" data-key="${escapeHtml(key)}" data-name="${escapeHtml(name)}" aria-label="Agregar otro">+</button>
          `;
          container.appendChild(stepper);
        } else {
          const valEl = stepper.querySelector('.card-qty-value');
          if (valEl) valEl.textContent = String(qty);
        }
      } else {
        btn.hidden = false;
        if (stepper) stepper.remove();
      }
    });
  }

  function initCustomSelects() {
    const selects = document.querySelectorAll('select[data-custom-select]');
    selects.forEach((select) => {
      if (select.dataset.customized === 'true') return;
      select.dataset.customized = 'true';
      select.classList.add('custom-select-native');
      select.tabIndex = -1;

      const wrapper = document.createElement('div');
      wrapper.className = 'custom-select';

      const trigger = document.createElement('button');
      trigger.type = 'button';
      trigger.className = 'custom-select-trigger';
      trigger.setAttribute('aria-haspopup', 'listbox');
      trigger.setAttribute('aria-expanded', 'false');

      const labelSpan = document.createElement('span');
      const arrowSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      arrowSvg.setAttribute('viewBox', '0 0 20 20');
      arrowSvg.setAttribute('fill', 'currentColor');
      arrowSvg.setAttribute('aria-hidden', 'true');
      arrowSvg.classList.add('custom-select-arrow');
      arrowSvg.innerHTML =
        '<path fill-rule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clip-rule="evenodd" />';

      trigger.append(labelSpan, arrowSvg);

      const menu = document.createElement('div');
      menu.className = 'custom-select-menu';
      menu.setAttribute('role', 'listbox');
      menu.hidden = true;

      const syncVisual = () => {
        const currentOpt = select.options[select.selectedIndex];
        labelSpan.textContent = currentOpt ? currentOpt.textContent : '';
        menu.querySelectorAll('.custom-select-option').forEach((optBtn) => {
          const isSelected = optBtn.dataset.value === select.value;
          optBtn.classList.toggle('is-selected', isSelected);
          optBtn.setAttribute('aria-selected', String(isSelected));
        });
      };

      Array.from(select.options).forEach((option) => {
        const optBtn = document.createElement('button');
        optBtn.type = 'button';
        optBtn.className = 'custom-select-option';
        optBtn.setAttribute('role', 'option');
        optBtn.dataset.value = option.value;
        optBtn.textContent = option.textContent;

        optBtn.addEventListener('click', () => {
          select.value = option.value;
          select.dispatchEvent(new Event('change', { bubbles: true }));
          syncVisual();
          wrapper.classList.remove('is-open');
          menu.hidden = true;
          trigger.setAttribute('aria-expanded', 'false');
          trigger.focus();
        });

        menu.appendChild(optBtn);
      });

      trigger.addEventListener('click', () => {
        const willOpen = menu.hidden;
        document.querySelectorAll('.custom-select.is-open').forEach((other) => {
          if (other !== wrapper) {
            other.classList.remove('is-open');
            const otherMenu = other.querySelector('.custom-select-menu');
            const otherTrigger = other.querySelector('.custom-select-trigger');
            if (otherMenu) otherMenu.hidden = true;
            if (otherTrigger) otherTrigger.setAttribute('aria-expanded', 'false');
          }
        });
        wrapper.classList.toggle('is-open', willOpen);
        menu.hidden = !willOpen;
        trigger.setAttribute('aria-expanded', String(willOpen));
      });

      select.addEventListener('change', syncVisual);
      syncVisual();

      wrapper.append(trigger, menu);
      select.insertAdjacentElement('afterend', wrapper);
    });

    document.addEventListener('click', (event) => {
      if (event.target.closest('.custom-select')) return;
      document.querySelectorAll('.custom-select.is-open').forEach((openSelect) => {
        openSelect.classList.remove('is-open');
        const menu = openSelect.querySelector('.custom-select-menu');
        const trigger = openSelect.querySelector('.custom-select-trigger');
        if (menu) menu.hidden = true;
        if (trigger) trigger.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // =========================================================================
  // Microinteracciones: scroll-reveal, header elevado y scroll-spy
  // =========================================================================

  function initScrollMicrointeractions() {
    // Sombra suave en el navbar al bajar
    if (siteHeader) {
      const toggleHeaderShadow = () => {
        siteHeader.classList.toggle('is-scrolled', window.scrollY > 12);
      };
      toggleHeaderShadow();
      window.addEventListener('scroll', toggleHeaderShadow, { passive: true });
    }

    // Scroll-spy para resaltar la sección activa en el navbar (y limpiar al volver al top)
    const topSections = ['inicio', 'promo']
      .map((id) => document.getElementById(id))
      .filter(Boolean)
      .map((section) => ({ link: null, section }));

    const trackedSections = [
      ...topSections,
      ...navLinks
        .map((link) => {
          const id = link.getAttribute('href')?.slice(1);
          const section = id ? document.getElementById(id) : null;
          return section ? { link, section } : null;
        })
        .filter(Boolean),
    ];

    if (trackedSections.length > 0 && 'IntersectionObserver' in window) {
      const spyObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            trackedSections.forEach(({ link, section }) => {
              if (link) {
                link.classList.toggle('is-active', section === entry.target);
              }
            });
          });
        },
        { rootMargin: '-35% 0px -55% 0px', threshold: 0 }
      );

      trackedSections.forEach(({ section }) => spyObserver.observe(section));
    }

    // Aparición progresiva suave (respetando prefers-reduced-motion)
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion || !('IntersectionObserver' in window)) return;

    const revealTargets = document.querySelectorAll(
      '.promo-card, .product-card, .builder-card, .info-card, .cta-card'
    );

    revealTargets.forEach((el) => {
      el.classList.add('reveal');
      const siblings = el.parentElement
        ? Array.from(el.parentElement.children).filter((child) =>
            child.matches('.product-card, .info-card')
          )
        : [];
      const siblingIndex = siblings.indexOf(el);
      if (siblingIndex > 0) {
        el.style.setProperty('--reveal-delay', `${Math.min(siblingIndex * 60, 240)}ms`);
      }
    });

    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
    );

    revealTargets.forEach((el) => revealObserver.observe(el));
  }

  // =========================================================================
  // Inicialización
  // =========================================================================

  // Sincroniza selects de promo si ya había una promo guardada en localStorage
  const savedPromo = cart.find((item) => item.isPromo && item.meta);
  if (savedPromo && promoPizza1Select && promoPizza2Select) {
    const match = savedPromo.meta.match(/Variedades:\s*(.+?)\s*\+\s*(.+)$/);
    if (match) {
      promoPizza1Select.value = match[1];
      promoPizza2Select.value = match[2];
    }
  }

  initCustomSelects();
  updateDeliveryModeUI();
  updateCustomPizzaBuilder();
  renderCart();
  syncProductCardControls();
  initScrollMicrointeractions();
})();
