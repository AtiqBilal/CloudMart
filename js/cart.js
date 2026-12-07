(function () {
  "use strict";

  const freeShippingThreshold = 75;

  function getCartTotal(items) {
    return items.reduce(function (total, item) { return total + item.product.price * item.quantity; }, 0);
  }

  function renderCartPage() {
    const container = document.querySelector("[data-cart-items]");
    if (!container) return;
    const entries = window.CloudMart.cartProducts(window.CloudMart.readCart());
    const subtotal = getCartTotal(entries);
    const itemCount = entries.reduce(function (count, item) { return count + item.quantity; }, 0);
    const empty = document.querySelector("[data-empty-cart]");
    const summary = document.querySelector("[data-cart-summary]");

    document.querySelector("[data-cart-item-count]").textContent = "(" + itemCount + ")";
    document.querySelector("[data-cart-subtotal]").textContent = window.CloudMart.formatPrice(subtotal);
    document.querySelector("[data-cart-total]").textContent = window.CloudMart.formatPrice(subtotal);
    document.querySelector("[data-cart-shipping]").textContent = subtotal >= freeShippingThreshold || subtotal === 0
      ? "Free"
      : window.CloudMart.formatPrice(6.95);
    document.querySelector("[data-cart-total]").textContent = window.CloudMart.formatPrice(subtotal >= freeShippingThreshold || subtotal === 0 ? subtotal : subtotal + 6.95);
    empty.hidden = entries.length !== 0;
    summary.hidden = entries.length === 0;

    container.innerHTML = entries.map(function (entry) {
      const product = entry.product;
      return '<article class="cart-item" data-cart-item="' + product.id + '">' +
        '<img src="' + window.CloudMart.imageUrl(product.image) + '" alt="' + product.name + '" loading="lazy">' +
        '<div class="cart-item-details"><span class="cart-item-category">' + product.category + '</span><h3>' + product.name + '</h3><p>' + product.description + '</p>' +
        '<button class="remove-item" type="button" data-remove-item="' + product.id + '">Remove</button></div>' +
        '<div class="cart-item-controls"><div class="quantity-control" aria-label="Quantity for ' + product.name + '">' +
        '<button type="button" data-quantity-change="-1" data-quantity-id="' + product.id + '" aria-label="Decrease quantity">−</button>' +
        '<span>' + entry.quantity + '</span>' +
        '<button type="button" data-quantity-change="1" data-quantity-id="' + product.id + '" aria-label="Increase quantity">+</button></div>' +
        '<strong>' + window.CloudMart.formatPrice(product.price * entry.quantity) + '</strong></div></article>';
    }).join("");
  }

  function renderCheckoutSummary() {
    const list = document.querySelector("[data-checkout-items]");
    if (!list) return;
    const entries = window.CloudMart.cartProducts(window.CloudMart.readCart());
    const subtotal = getCartTotal(entries);
    const shipping = subtotal === 0 || subtotal >= freeShippingThreshold ? 0 : 6.95;

    list.innerHTML = entries.map(function (entry) {
      return '<div class="checkout-order-item"><img src="' + window.CloudMart.imageUrl(entry.product.image) + '" alt="" loading="lazy">' +
        '<div><strong>' + entry.product.name + '</strong><span>Qty ' + entry.quantity + '</span></div>' +
        '<strong>' + window.CloudMart.formatPrice(entry.product.price * entry.quantity) + '</strong></div>';
    }).join("");
    document.querySelector("[data-checkout-subtotal]").textContent = window.CloudMart.formatPrice(subtotal);
    document.querySelector("[data-checkout-shipping]").textContent = shipping === 0 ? "Free" : window.CloudMart.formatPrice(shipping);
    document.querySelector("[data-checkout-total]").textContent = window.CloudMart.formatPrice(subtotal + shipping);
    document.querySelector("[data-checkout-form]").hidden = entries.length === 0;

    if (entries.length === 0) {
      list.innerHTML = '<div class="checkout-empty">Your cart is empty. <a href="products.html">Explore the collection →</a></div>';
    }
  }

  function initializeCartControls() {
    document.addEventListener("click", function (event) {
      const quantityButton = event.target.closest("[data-quantity-change]");
      const removeButton = event.target.closest("[data-remove-item]");
      if (!quantityButton && !removeButton) return;
      const cart = window.CloudMart.readCart();

      if (removeButton) {
        window.CloudMart.saveCart(cart.filter(function (item) { return item.id !== removeButton.dataset.removeItem; }));
      } else {
        const item = cart.find(function (entry) { return entry.id === quantityButton.dataset.quantityId; });
        if (!item) return;
        item.quantity += Number(quantityButton.dataset.quantityChange);
        const updated = cart.filter(function (entry) { return entry.quantity > 0; });
        window.CloudMart.saveCart(updated);
      }
      renderCartPage();
      renderCheckoutSummary();
    });
  }

  function initializeCheckout() {
    const form = document.querySelector("[data-checkout-form]");
    if (!form) return;
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const cart = window.CloudMart.readCart();
      if (window.CloudMart.cartProducts(cart).length === 0) {
        window.location.href = "products.html";
        return;
      }

      const name = new FormData(form).get("name").trim();
      const firstName = name.split(/\s+/)[0];
      if (!window.CloudMart.saveCart([])) return;
      form.hidden = true;
      const confirmation = document.querySelector("[data-order-confirmation]");
      confirmation.innerHTML = '<span class="confirmation-icon">✓</span><span class="eyebrow">ORDER RECEIVED</span><h2>Thanks, ' + firstName.replace(/[&<>"']/g, "") + '!</h2><p>Your demo order is all set. No payment was taken and nothing will be shipped.</p><a class="button button-primary" href="products.html">Keep exploring <span aria-hidden="true">→</span></a>';
      confirmation.hidden = false;
      renderCheckoutSummary();
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    initializeCartControls();
    renderCartPage();
    renderCheckoutSummary();
    initializeCheckout();
    window.addEventListener("cloudmart:cart-updated", function () {
      renderCartPage();
      renderCheckoutSummary();
    });
  });
}());
