let cart = [];
let pinnedCoords = null;
let deliveryMap = null;
let deliveryMarker = null;

async function loadProducts() {
  const grid = document.getElementById('product-grid');
  grid.innerHTML = '';

  let index = 1;
  let loadedCount = 0;

  while (true) {
    const fileUrl = `products/product${index}.txt`;
    try {
      const response = await fetch(fileUrl, { cache: 'no-store' });
      if (!response.ok) break;

      const text = await response.text();
      if (!text.trim() || text.trim().startsWith('<!DOCTYPE') || text.trim().startsWith('<html')) {
        break;
      }

      const product = parseProductText(text, index);
      renderProductCard(grid, product, index);
      loadedCount++;
      index++;
    } catch (err) {
      break;
    }
  }

  if (loadedCount === 0) {
    grid.innerHTML = '<p>No products found. Make sure products/product1.txt exists.</p>';
  }
}

function parseProductText(text, index) {
  const product = {
    name: `Item ${index}`,
    description: '',
    price: 0,
    image: '1000811069.png',
    itemcode: `HC-${100 + index}`,
    colors: ['Standard'],
    sizes: ['One Size']
  };

  text.split('\n').forEach(line => {
    const colonIndex = line.indexOf(':');
    if (colonIndex === -1) return;

    const key = line.slice(0, colonIndex).trim().toLowerCase();
    const value = line.slice(colonIndex + 1).trim();

    if (key === 'name' && value) product.name = value;
    if (key === 'description' && value) product.description = value;
    if (key === 'price' && value) product.price = parseFloat(value) || 0;
    if (key === 'image' && value) {
      product.image = value.startsWith('products/') || value.startsWith('http')
        ? value
        : `products/${value}`;
    }
    if (key === 'itemcode' && value) product.itemcode = value;
    if (key === 'colors' && value) {
      const parsedColors = value.split(',').map(c => c.trim()).filter(Boolean);
      if (parsedColors.length > 0) product.colors = parsedColors;
    }
    if ((key === 'sizes' || key === 'size') && value) {
      const parsedSizes = value.split(',').map(s => s.trim()).filter(Boolean);
      if (parsedSizes.length > 0) product.sizes = parsedSizes;
    }
  });

  return product;
}

function renderProductCard(grid, product, index) {
  const colorOptionsHtml = product.colors
    .map(color => `<option value="${color}">${color}</option>`)
    .join('');

  const sizeOptionsHtml = product.sizes
    .map(size => `<option value="${size}">${size}</option>`)
    .join('');

  const safeCode = product.itemcode.replace(/'/g, "\\'");
  const safeName = product.name.replace(/'/g, "\\'");

  const card = document.createElement('div');
  card.className = 'product-card';
  card.innerHTML = `
    <img src="${product.image}" alt="${product.name}" class="product-img" onerror="this.src='1000811069.png'" />
    <div class="product-info">
      <span class="item-code">Code: ${product.itemcode}</span>
      <h3 class="product-title">${product.name}</h3>
      <p class="product-desc">${product.description}</p>
      <p class="product-price">$${product.price.toFixed(2)}</p>
      <div class="buy-controls">
        <select id="color-${index}" class="color-select" aria-label="Select Color">
          ${colorOptionsHtml}
        </select>
        <select id="size-${index}" class="size-select" aria-label="Select Size">
          ${sizeOptionsHtml}
        </select>
        <button class="buy-btn" onclick="addToCart('${safeCode}', '${safeName}', ${product.price}, 'color-${index}', 'size-${index}')">
          Buy
        </button>
      </div>
    </div>
  `;
  grid.appendChild(card);
}

function addToCart(code, name, price, colorSelectId, sizeSelectId) {
  const selectedColor = document.getElementById(colorSelectId).value;
  const selectedSize = document.getElementById(sizeSelectId).value;
  const existing = cart.find(
    item => item.code === code && item.color === selectedColor && item.size === selectedSize
  );

  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ code, name, price, color: selectedColor, size: selectedSize, qty: 1 });
  }
  updateCartUI();
}

function removeFromCart(index) {
  cart.splice(index, 1);
  updateCartUI();
}

function updateCartUI() {
  const countEl = document.getElementById('cart-count');
  const itemsEl = document.getElementById('cart-items');
  const totalEl = document.getElementById('cart-total');

  const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
  const totalPrice = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

  countEl.textContent = totalQty;
  totalEl.textContent = totalPrice.toFixed(2);

  itemsEl.innerHTML = cart.length === 0
    ? '<p>Your bag is empty.</p>'
    : cart.map((item, idx) => `
        <div class="cart-item">
          <div>
            <strong>${item.name}</strong><br/>
            <small>Code: ${item.code} | Color: ${item.color} | Size: ${item.size} × ${item.qty}</small>
          </div>
          <div>
            $${(item.price * item.qty).toFixed(2)}
            <button onclick="removeFromCart(${idx})" style="margin-left:8px;color:red;border:none;background:none;cursor:pointer;">✕</button>
          </div>
        </div>
      `).join('');
}

// Cart Drawer Controls
document.getElementById('cart-btn').addEventListener('click', () => {
  document.getElementById('cart-modal').classList.remove('hidden');
  if (deliveryMap) {
    setTimeout(() => deliveryMap.invalidateSize(), 150);
  }
});

document.getElementById('close-cart').addEventListener('click', () => {
  document.getElementById('cart-modal').classList.add('hidden');
});

// Interactive Map Pin Location
function setPinnedLocation(lat, lng) {
  pinnedCoords = { lat: lat.toFixed(6), lng: lng.toFixed(6) };
  if (deliveryMarker) {
    deliveryMarker.setLatLng([lat, lng]);
  } else if (deliveryMap) {
    deliveryMarker = L.marker([lat, lng]).addTo(deliveryMap);
  }
  const statusEl = document.getElementById('pin-status');
  statusEl.textContent = `✅ Pinned: ${pinnedCoords.lat}, ${pinnedCoords.lng}`;
  statusEl.style.color = '#2e6f40';
}

document.getElementById('pin-location-btn').addEventListener('click', () => {
  const mapWrapper = document.getElementById('map-wrapper');
  mapWrapper.classList.toggle('hidden');

  if (!mapWrapper.classList.contains('hidden')) {
    if (!deliveryMap) {
      // Default center: Chouf / Mount Lebanon
      const defaultLat = 33.6961;
      const defaultLng = 35.5811;

      deliveryMap = L.map('delivery-map').setView([defaultLat, defaultLng], 11);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap'
      }).addTo(deliveryMap);

      deliveryMap.on('click', (e) => {
        setPinnedLocation(e.latlng.lat, e.latlng.lng);
      });
    }
    setTimeout(() => deliveryMap.invalidateSize(), 150);
  }
});

document.getElementById('use-gps-btn').addEventListener('click', () => {
  const statusEl = document.getElementById('pin-status');
  if (!navigator.geolocation) {
    statusEl.textContent = '⚠️ GPS not supported on this browser. Tap on the map instead.';
    return;
  }

  statusEl.textContent = '⏳ Getting your GPS location...';
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const { latitude, longitude } = pos.coords;
      if (deliveryMap) {
        deliveryMap.setView([latitude, longitude], 16);
      }
      setPinnedLocation(latitude, longitude);
    },
    () => {
      statusEl.textContent = '⚠️ Location permission denied. Please tap directly on the map to pin.';
    },
    { enableHighAccuracy: true, timeout: 10000 }
  );
});

// Send Order directly to Helen's Closet WhatsApp (+961 70 016 239)
document.getElementById('place-order-btn').addEventListener('click', () => {
  if (cart.length === 0) return alert('Your cart is empty!');
  const address = document.getElementById('address-input').value.trim() || 'Not specified';

  const orderLines = cart.map(
    item => `- [${item.code}] ${item.name} (Color: ${item.color}, Size: ${item.size}) x${item.qty} = $${(item.price * item.qty).toFixed(2)}`
  ).join('%0A');

  const total = document.getElementById('cart-total').textContent;
  const mapLink = pinnedCoords
    ? `%0AMap Pin: https://maps.google.com/?q=${pinnedCoords.lat},${pinnedCoords.lng}`
    : '';

  const message = `Hello Helen's Closet! I would like to place an order:%0A%0A${orderLines}%0A%0ATotal: $${total}%0ADelivery Address: ${encodeURIComponent(address)}${mapLink}`;

  window.open(`https://wa.me/96170016239?text=${message}`, '_blank');
});

loadProducts();
