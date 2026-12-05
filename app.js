let cart = [];

async function loadProducts() {
  const grid = document.getElementById('product-grid');
  const loadedBlocks = [];
  let index = 1;

  // Automatically probe products/product1.txt, product2.txt, product3.txt... until a 404 is hit
  while (true) {
    const fileUrl = `products/product${index}.txt`;
    try {
      const res = await fetch(fileUrl);
      if (!res.ok) {
        // Stop probing as soon as the next numbered file does not exist
        break;
      }
      const text = await res.text();
      const blocks = text
        .split(/\n\s*\n|^---$/m)
        .map(block => block.trim())
        .filter(block => block.length > 0);

      loadedBlocks.push(...blocks);
      index++;
    } catch (err) {
      break;
    }
  }

  if (loadedBlocks.length === 0) {
    grid.innerHTML = '<p>No products found. Make sure products/product1.txt exists.</p>';
    return;
  }

  grid.innerHTML = '';

  loadedBlocks.forEach((block, idx) => {
    const product = {
      name: 'Untitled Item',
      description: '',
      price: 0,
      image: '1000811069.png',
      itemcode: `HC-${100 + idx}`,
      colors: ['Standard']
    };

    block.split('\n').forEach(line => {
      const colonIndex = line.indexOf(':');
      if (colonIndex === -1) return;

      const key = line.slice(0, colonIndex).trim().toLowerCase();
      const value = line.slice(colonIndex + 1).trim();

      if (key === 'name' && value) product.name = value;
      if (key === 'description' && value) product.description = value;
      if (key === 'price' && value) product.price = parseFloat(value) || 0;
      if (key === 'image' && value) {
        product.image = value.startsWith('http') || value.startsWith('products/')
          ? value
          : `products/${value}`;
      }
      if (key === 'itemcode' && value) product.itemcode = value;
      if (key === 'colors' && value) {
        product.colors = value.split(',').map(c => c.trim()).filter(Boolean);
      }
    });

    const colorOptionsHtml = product.colors
      .map(color => `<option value="${color}">${color}</option>`)
      .join('');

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
          <select id="color-${idx}" class="color-select" aria-label="Select Color">
            ${colorOptionsHtml}
          </select>
          <button class="buy-btn" onclick="addToCart('${product.itemcode.replace(/'/g, "\\'")}', '${product.name.replace(/'/g, "\\'")}', ${product.price}, 'color-${idx}')">
            Buy
          </button>
        </div>
      </div>
    `;
    grid.appendChild(card);
  });
}

function addToCart(code, name, price, selectId) {
  const selectedColor = document.getElementById(selectId).value;
  const existing = cart.find(item => item.code === code && item.color === selectedColor);

  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ code, name, price, color: selectedColor, qty: 1 });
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
            <small>Code: ${item.code} | Color: ${item.color} × ${item.qty}</small>
          </div>
          <div>
            $${(item.price * item.qty).toFixed(2)}
            <button onclick="removeFromCart(${idx})" style="margin-left:8px;color:red;border:none;background:none;cursor:pointer;">✕</button>
          </div>
        </div>
      `).join('');
}

document.getElementById('cart-btn').addEventListener('click', () => {
  document.getElementById('cart-modal').classList.remove('hidden');
});
document.getElementById('close-cart').addEventListener('click', () => {
  document.getElementById('cart-modal').classList.add('hidden');
});

document.getElementById('place-order-btn').addEventListener('click', () => {
  if (cart.length === 0) return alert('Your cart is empty!');
  const address = document.getElementById('address-input').value.trim() || 'Not specified';

  const orderLines = cart.map(
    item => `- [${item.code}] ${item.name} (Color: ${item.color}) x${item.qty} = $${(item.price * item.qty).toFixed(2)}`
  ).join('%0A');

  const total = document.getElementById('cart-total').textContent;
  const message = `Hello Helen's Closet! I would like to place an order:%0A%0A${orderLines}%0A%0ATotal: $${total}%0ADelivery Address: ${encodeURIComponent(address)}`;

  window.open(`https://wa.me/96170016239?text=${message}`, '_blank');
});

loadProducts();
