const API = "/api";

let items = [];
let budget = 100;

async function init() {
  try {
    const [itemsRes, budgetRes] = await Promise.all([
      fetch(`${API}/items`),
      fetch(`${API}/budget`)
    ]);

    if (!itemsRes.ok || !budgetRes.ok) {
      throw new Error("Failed to load initial data");
    }

    items = await itemsRes.json();
    budget = (await budgetRes.json()).budget;
    document.getElementById("budgetInput").value = budget;
    render();
  } catch (error) {
    console.error(error);
    alert("Unable to load your grocery list. Please try again later.");
  }
}

async function addItem() {
  const name = document.getElementById("itemName").value.trim();
  const price = parseFloat(document.getElementById("itemPrice").value) || 0;
  const quantity = parseInt(document.getElementById("itemQuantity").value) || 1;

  if (!name) return alert("Enter an item name");
  if (price < 0) return alert("Price must be zero or positive.");
  if (quantity < 1) return alert("Quantity must be at least 1.");

  const res = await fetch(`${API}/items`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, price, quantity })
  });

  if (res.ok) {
    const newItem = await res.json();
    items.unshift(newItem);
    document.getElementById("itemName").value = "";
    document.getElementById("itemPrice").value = "";
    document.getElementById("itemQuantity").value = 1;
    render();
  } else {
    alert("Unable to add item. Please try again.");
  }
}

async function updateBudget() {
  const value = parseFloat(document.getElementById("budgetInput").value);
  if (isNaN(value) || value < 0) return alert("Enter a valid budget amount.");

  const res = await fetch(`${API}/budget`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ budget: value })
  });

  if (res.ok) {
    budget = value;
    render();
  } else {
    alert("Unable to save budget. Please try again.");
  }
}

async function deleteItem(itemId) {
  const res = await fetch(`${API}/items/${itemId}`, {
    method: "DELETE"
  });

  if (res.ok) {
    items = items.filter(i => i.id !== itemId);
    render();
  } else {
    alert("Unable to delete item. Please try again.");
  }
}

function toggleChecked(itemId) {
  const item = items.find(i => i.id === itemId);
  if (!item) return;

  const nextState = !item.checked;

  fetch(`${API}/items/${itemId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ checked: nextState })
  }).then(res => {
    if (res.ok) {
      item.checked = nextState;
      render();
    } else {
      alert("Unable to update item state. Please try again.");
    }
  }).catch(() => {
    alert("Unable to update item state. Please try again.");
  });
}

function formatMoney(value) {
  return `$${value.toFixed(2)}`;
}

function render() {
  const list = document.getElementById("groceryList");
  const totalDisplay = document.getElementById("totalDisplay");
  const remainingDisplay = document.getElementById("remainingDisplay");
  const itemCount = document.getElementById("itemCount");
  const summary = document.getElementById("summary");
  const summaryCount = document.getElementById("summaryCount");
  const summaryChecked = document.getElementById("summaryChecked");
  const summaryTotal = document.getElementById("summaryTotal");

  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const checkedCount = items.filter(i => i.checked).length;

  totalDisplay.textContent = formatMoney(total);
  remainingDisplay.textContent = formatMoney(Math.max(budget - total, 0));
  itemCount.textContent = `${items.length} item${items.length === 1 ? "" : "s"}`;
  summaryCount.textContent = items.length;
  summaryChecked.textContent = checkedCount;
  summaryTotal.textContent = formatMoney(total);

  if (!items.length) {
    list.innerHTML = `<div class="empty-state">No items yet. Add something to start your list.</div>`;
    summary.style.display = "none";
    return;
  }

  list.innerHTML = items.map(item => `
    <div class="grocery-item ${item.checked ? "checked" : ""}">
      <label class="item-row">
        <input type="checkbox" ${item.checked ? "checked" : ""} onchange="toggleChecked(${item.id})" />
        <div class="item-meta">
          <strong>${item.name}</strong>
          <span>${item.quantity} × ${formatMoney(item.price)}</span>
        </div>
      </label>
      <div class="item-actions">
        <span class="item-total">${formatMoney(item.price * item.quantity)}</span>
        <button class="btn-icon" onclick="deleteItem(${item.id})">✕</button>
      </div>
    </div>
  `).join("");

  summary.style.display = "block";
}

window.toggleChecked = toggleChecked;
window.deleteItem = deleteItem;
window.updateBudget = updateBudget;

init();
