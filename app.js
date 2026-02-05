const API = "https://cupster-backend-production.up.railway.app";
const socket = io(API);

/* ======================
   SELECCIÓN DE MESA (MVP)
====================== */

let MESA_ID = localStorage.getItem("cupster_mesa");

if (!MESA_ID) {
  MESA_ID = prompt("Ingresá el número de mesa:");
  if (!MESA_ID) {
    alert("Mesa requerida");
    throw new Error("Mesa no definida");
  }
  localStorage.setItem("cupster_mesa", MESA_ID);
}

/* ======================
   PRODUCTOS
====================== */

const products = [
  { id: 1, name: "Espresso", price: 1500 },
  { id: 2, name: "Latte", price: 2200 },
  { id: 3, name: "Capuccino", price: 2300 }
];

/* ======================
   DOM
====================== */

const productList = document.getElementById("productList");
const totalItems = document.getElementById("totalItems");
const nombreInput = document.getElementById("nombreInput");
const estadoPedido = document.getElementById("estadoPedido");
const mesaNumero = document.getElementById("mesaNumero");

const verPedidoBtn = document.getElementById("verPedidoBtn");
const pedidoModal = document.getElementById("pedidoModal");
const pedidoDetalle = document.getElementById("pedidoDetalle");
const cerrarModalBtn = document.getElementById("cerrarModalBtn");
const confirmarPedidoBtn = document.getElementById("confirmarPedidoBtn");

/* ======================
   ESTADO LOCAL
====================== */

let mesa = { estado: "armando", comensales: {}, pagos: {} };
let nombreComensal = localStorage.getItem(`cupster_nombre_mesa_${MESA_ID}`);

mesaNumero.textContent = MESA_ID;

if (nombreComensal) {
  nombreInput.value = nombreComensal;
  nombreInput.disabled = true;
}

/* ======================
   API
====================== */

async function cargarMesa() {
  const res = await fetch(`${API}/mesa/${MESA_ID}`);
  mesa = await res.json();
  renderResumen();
  renderProducts();
}

async function agregarProducto(producto) {
  if (!nombreComensal) {
    const n = nombreInput.value.trim();
    if (!n) {
      alert("Ingresá tu nombre");
      return;
    }
    nombreComensal = n;
    localStorage.setItem(`cupster_nombre_mesa_${MESA_ID}`, n);
    nombreInput.value = n;
    nombreInput.disabled = true;
  }

  await fetch(`${API}/mesa/${MESA_ID}/agregar`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nombre: nombreComensal, producto })
  });
}

async function confirmarPedido() {
  await fetch(`${API}/mesa/${MESA_ID}/confirmar`, { method: "POST" });
}

/* ======================
   RENDER PRODUCTOS
====================== */

function renderProducts() {
  productList.innerHTML = "";
  const cerrado = mesa.estado === "confirmado";

  products.forEach(p => {
    const card = document.createElement("div");
    card.className = "product-card";

    card.innerHTML = `
      <h3>${p.name}</h3>
      <span>$ ${p.price}</span>
      <button ${cerrado ? "disabled" : ""}>
        ${cerrado ? "Cerrado" : "Agregar"}
      </button>
    `;

    if (!cerrado) {
      card.querySelector("button").onclick = () => agregarProducto(p);
    }

    productList.appendChild(card);
  });
}

/* ======================
   RESUMEN + PAGOS
====================== */

function renderResumen() {
  let total = 0;
  pedidoDetalle.innerHTML = "";

  Object.entries(mesa.comensales || {}).forEach(([nombre, pedidos]) => {
    const subtotal = pedidos.reduce((s, p) => s + p.price, 0);
    total += subtotal;

    pedidoDetalle.innerHTML += `
      <strong>${nombre}</strong><br>
      ${pedidos.map(p => `- ${p.name} ($${p.price})`).join("<br>")}
      <br>
      Subtotal: $${subtotal}<br>
      ${
        nombre === nombreComensal
          ? `<button onclick="pagar()">Pagar mi parte</button>`
          : `<em>Debe pagar ${nombre}</em>`
      }
      <br><br>
    `;
  });

  totalItems.textContent = `$${total}`;
  estadoPedido.textContent =
    mesa.estado === "confirmado"
      ? "Pedido confirmado"
      : "Armando pedido";
}

/* ======================
   PAGAR
====================== */

window.pagar = async () => {
  await fetch(`${API}/mesa/${MESA_ID}/pagar`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nombre: nombreComensal })
  });

  alert("Pago registrado ✔");
};

/* ======================
   MODAL
====================== */

verPedidoBtn.onclick = () => pedidoModal.classList.remove("hidden");
cerrarModalBtn.onclick = () => pedidoModal.classList.add("hidden");
confirmarPedidoBtn.onclick = () => {
  confirmarPedido();
  pedidoModal.classList.add("hidden");
};

/* ======================
   SOCKET EVENTS
====================== */

socket.on("mesa:update", data => {
  if (String(data.id) === String(MESA_ID)) {
    mesa = data;
    renderResumen();
    renderProducts();
  }
});

socket.on("mesa:entregada", ({ id }) => {
  if (String(id) === String(MESA_ID)) {
    mesa = { estado: "armando", comensales: {}, pagos: {} };
    localStorage.removeItem(`cupster_nombre_mesa_${MESA_ID}`);
    nombreComensal = null;
    nombreInput.value = "";
    nombreInput.disabled = false;
    renderResumen();
    renderProducts();
  }
});

/* ======================
   INIT
====================== */

cargarMesa();
