const API = "https://cupster-backend-production.up.railway.app";
const token = localStorage.getItem("token");

if (!token) {
  window.location.href = "runner-login.html";
}

const socket = io(API);
const runnerMesas = document.getElementById("runnerMesas");

async function cargarMesas() {
  const res = await fetch(`${API}/runner/mesas`, {
    headers: { Authorization: token }
  });
  if (!res.ok) return;

  const mesas = await res.json();
  renderMesas(mesas);
}

function renderMesas(mesas) {
  runnerMesas.innerHTML = "";

  mesas.forEach(mesa => {
    const card = document.createElement("div");
    card.className = "product-card";

    card.innerHTML = `
      <h3>Mesa ${mesa.id}</h3>
      ${detalle(mesa)}
      <button>Entregado</button>
    `;

    card.querySelector("button").onclick = async () => {
      await fetch(`${API}/runner/mesa/${mesa.id}/entregar`, {
        method: "POST",
        headers: { Authorization: token }
      });
    };

    runnerMesas.appendChild(card);
  });
}

function detalle(mesa) {
  let h = "";
  Object.entries(mesa.comensales).forEach(([n, ps]) => {
    h += `<strong>${n}</strong><br>`;
    ps.forEach(p => (h += `- ${p.name}<br>`));
    h += "<br>";
  });
  return h;
}

socket.on("runner:update", cargarMesas);
cargarMesas();
