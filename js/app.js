(function () {
  "use strict";

  const products = window.CLOUDMART_PRODUCTS || [];
  const fallbackImage = "images/products/product-placeholder.svg";

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (character) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[character];
    });
  }

  function imageUrl(path) {
    if (/^(https?:)?\/\//i.test(path) || path.indexOf("data:") === 0) return path;
    return String(window.CLOUDMART_IMAGE_BASE_URL || "images/").replace(/\/?$/, "/") + String(path).replace(/^\/+/, "");
  }

  function formatPrice(price) {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(price);
  }

  function readCart() {
    try {
      const saved = window.localStorage.getItem("cloudmart-cart");
      if (!saved) return [];
      const cart = JSON.parse(saved);
      if (!Array.isArray(cart)) throw new TypeError("Saved cart data is not a list.");
      return cart.filter(function (item) {
        return item && typeof item.id === "string" && Number.isInteger(item.quantity) && item.quantity > 0;
      });
    } catch (error) {
      console.error("CloudMart could not read the saved cart.", error);
      return [];
    }
  }

  function saveCart(cart) {
    try {
      window.localStorage.setItem("cloudmart-cart", JSON.stringify(cart));
      window.dispatchEvent(new CustomEvent("cloudmart:cart-updated"));
      return true;
    } catch (error) {
      console.error("CloudMart could not save the cart.", error);
      window.alert("Your browser could not save the cart. Please check your storage settings and try again.");
      return false;
    }
  }

  function cartProducts(cart) {
    return cart.map(function (item) {
      const product = products.find(function (entry) { return entry.id === item.id; });
      return product ? { product: product, quantity: item.quantity } : null;
    }).filter(Boolean);
  }

  function productCard(product) {
    const badge = product.badge ? '<span class="product-badge">' + escapeHtml(product.badge) + "</span>" : "";
    return '<article class="product-card">' +
      '<a class="product-image-wrap" href="products.html" aria-label="Browse ' + escapeHtml(product.name) + '">' +
      '<img src="' + escapeHtml(imageUrl(product.image)) + '" alt="' + escapeHtml(product.name) + '" loading="lazy" data-fallback-image="' + escapeHtml(fallbackImage) + '">' +
      badge + '<span class="product-quick-view">A little something good</span></a>' +
      '<div class="product-info"><div class="product-meta"><span>' + escapeHtml(product.category) + '</span><span class="product-rating">★ <span>4.9</span></span></div>' +
      '<div class="product-name-row"><h3>' + escapeHtml(product.name) + '</h3><span class="product-price">' + formatPrice(product.price) + '</span></div>' +
      '<p class="product-description">' + escapeHtml(product.description) + '</p>' +
      '<button class="add-to-cart" type="button" data-add-to-cart="' + escapeHtml(product.id) + '"><span aria-hidden="true">+</span> Add to bag</button></div></article>';
  }

  function updateCartCount() {
    const count = readCart().reduce(function (total, item) { return total + item.quantity; }, 0);
    document.querySelectorAll("[data-cart-count]").forEach(function (badge) {
      badge.textContent = String(count);
      badge.setAttribute("aria-label", count + (count === 1 ? " item in cart" : " items in cart"));
    });
  }

  function showProducts(target, list) {
    if (!target) return;
    target.innerHTML = list.map(productCard).join("");
  }

  function initializeProductPage() {
    const grid = document.querySelector("[data-all-products]");
    if (!grid) return;
    const search = document.querySelector("[data-product-search]");
    const category = document.querySelector("[data-category-filter]");
    const results = document.querySelector("[data-results-count]");
    const empty = document.querySelector("[data-empty-products]");
    const queryCategory = new URLSearchParams(window.location.search).get("category");

    if (queryCategory && Array.from(category.options).some(function (option) { return option.value === queryCategory; })) {
      category.value = queryCategory;
    }

    function filterProducts() {
      const term = search.value.trim().toLowerCase();
      const selectedCategory = category.value;
      const filtered = products.filter(function (product) {
        const matchesCategory = selectedCategory === "all" || product.category === selectedCategory;
        const matchesSearch = !term || [product.name, product.category, product.description].join(" ").toLowerCase().includes(term);
        return matchesCategory && matchesSearch;
      });
      showProducts(grid, filtered);
      results.textContent = filtered.length + (filtered.length === 1 ? " find to love" : " finds to love");
      empty.hidden = filtered.length !== 0;
      grid.hidden = filtered.length === 0;
    }

    search.addEventListener("input", filterProducts);
    category.addEventListener("change", filterProducts);
    document.querySelector("[data-clear-filters]").addEventListener("click", function () {
      search.value = "";
      category.value = "all";
      filterProducts();
      search.focus();
    });
    filterProducts();
  }

  function initializeAddToCart() {
    document.addEventListener("click", function (event) {
      const button = event.target.closest("[data-add-to-cart]");
      if (!button) return;
      const product = products.find(function (entry) { return entry.id === button.dataset.addToCart; });
      if (!product) return;
      const cart = readCart();
      const existing = cart.find(function (item) { return item.id === product.id; });
      if (existing) existing.quantity += 1;
      else cart.push({ id: product.id, quantity: 1 });
      if (saveCart(cart)) {
        const originalText = button.innerHTML;
        button.innerHTML = '<span aria-hidden="true">✓</span> Added to bag';
        button.classList.add("added");
        window.setTimeout(function () {
          button.innerHTML = originalText;
          button.classList.remove("added");
        }, 1200);
      }
    });
  }

  document.addEventListener("error", function (event) {
    const image = event.target;
    if (image instanceof HTMLImageElement && image.dataset.fallbackImage && image.src.indexOf(image.dataset.fallbackImage) === -1) {
      image.src = image.dataset.fallbackImage;
      image.removeAttribute("data-fallback-image");
    }
  }, true);

  document.addEventListener("DOMContentLoaded", function () {
    const featured = document.querySelector("[data-featured-products]");
    if (featured) showProducts(featured, products.filter(function (product) { return product.featured; }).slice(0, 4));
    initializeProductPage();
    initializeAddToCart();
    updateCartCount();
    window.addEventListener("cloudmart:cart-updated", updateCartCount);
    window.addEventListener("storage", updateCartCount);
  });

  window.CloudMart = {
    products: products,
    formatPrice: formatPrice,
    imageUrl: imageUrl,
    readCart: readCart,
    saveCart: saveCart,
    cartProducts: cartProducts
  };
}());
