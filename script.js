const contenedorDolares = document.getElementById("contenedorDolares");
const btnActualizar = document.getElementById("btnActualizar");
const mensaje = document.getElementById("mensaje");
const calculadora = document.getElementById("calculadora");
const inputMonto = document.getElementById("inputMonto");
const monedaOrigen = document.getElementById("monedaOrigen");
const monedaDestino = document.getElementById("monedaDestino");
const resultado = document.getElementById("resultado");
const detalle = document.getElementById("detalle");
const etiquetaMonto = document.getElementById("etiquetaMonto");
const btnInvertir = document.getElementById("btnInvertir");
const btnLimpiar = document.getElementById("btnLimpiar");
const btnDolares = document.getElementById("btnDolares");
const btnMonedas = document.getElementById("btnMonedas");
const tituloPrincipal = document.getElementById("tituloPrincipal");
const barraResultado = document.getElementById("barraResultado");

const urlDolares = "https://dolarapi.com/v1/dolares";
const urlMonedas = "https://dolarapi.com/v1/cotizaciones";

let urlActual = urlDolares;
let listaCotizaciones = [];
let indiceElegido = 0;

const pesos = { nombre: "Pesos Argentinos (ARS)", moneda: "ARS", compra: 1, venta: 1 };

function formatearNumero(valor) {
  return valor.toLocaleString("es-AR", {
    minimumFractionDigits: Number.isInteger(valor) ? 0 : 2,
    maximumFractionDigits: 2
  });
}

function formatearPrecio(valor) {
  if (valor === null) {
    return "-";
  }
  return "$" + formatearNumero(valor);
}

function formatearFecha(fecha) {
  return new Date(fecha).toLocaleString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  });
}

function armarTitulo(cotizacion) {
  if (cotizacion.moneda !== "ARS" && urlActual === urlDolares) {
    return "Dólar " + cotizacion.nombre;
  }
  return cotizacion.nombre;
}

function leerMonto() {
  return Number(inputMonto.value.replace(/\./g, "").replace(",", "."));
}

function formatearMonto() {
  const cursor = inputMonto.selectionStart;
  // cuento los numeros que hay antes del cursor para no perder el lugar
  let faltan = inputMonto.value.slice(0, cursor).replace(/[^\d,]/g, "").length;

  const limpio = inputMonto.value.replace(/[^\d,]/g, "").replace(/^0+(?=\d)/, "");
  const partes = limpio.split(",");
  let texto = partes[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".");

  if (partes.length > 1) {
    texto += "," + partes[1].slice(0, 2);
  }

  inputMonto.value = texto;

  let posicion = 0;
  while (posicion < texto.length && faltan > 0) {
    if (texto[posicion] !== ".") {
      faltan--;
    }
    posicion++;
  }

  if (document.activeElement === inputMonto) {
    inputMonto.setSelectionRange(posicion, posicion);
  }
}

function buscarOpcion(valor) {
  if (listaCotizaciones.length === 0) {
    return null;
  }

  // el 0 es pesos, el resto son las cotizaciones de la API
  if (Number(valor) === 0) {
    return pesos;
  }
  return listaCotizaciones[valor - 1];
}

function simboloDe(moneda) {
  if (moneda === "ARS") {
    return "$";
  }
  if (moneda === "USD") {
    return "US$";
  }
  return moneda;
}

function formatearTotal(valor) {
  return valor.toLocaleString("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function calcular() {
  const origen = buscarOpcion(monedaOrigen.value);
  const destino = buscarOpcion(monedaDestino.value);

  if (!origen || !destino) {
    resultado.textContent = "0,00";
    detalle.textContent = "";
  } else {
    // lo que tengo lo vendo al precio de compra, y lo que quiero lo pago al de venta
    const precioOrigen = origen.compra || origen.venta;
    let enPesos = leerMonto() * precioOrigen;
    let total = enPesos / destino.venta;

    if (origen === destino) {
      total = leerMonto();
      enPesos = total * precioOrigen;
    }

    resultado.textContent = simboloDe(destino.moneda) + " " + formatearTotal(total);
    etiquetaMonto.textContent = "Monto en " + origen.moneda;
    const explicacion = [];

    if (origen !== destino) {
      if (origen.moneda !== "ARS") {
        explicacion.push("Vendés " + armarTitulo(origen) + " a " + formatearPrecio(precioOrigen));
      }
      if (destino.moneda !== "ARS") {
        explicacion.push("Comprás " + armarTitulo(destino) + " a " + formatearPrecio(destino.venta));
      }
      if (origen.moneda !== "ARS" && destino.moneda !== "ARS") {
        explicacion.push("Son $ " + formatearTotal(enPesos) + " en el medio");
      }
    }

    detalle.textContent = explicacion.join(" · ");
  }

  barraResultado.textContent = "Recibís " + resultado.textContent + " · ver ↑";
  mostrarBarra();
}

// la barra aparece en el celu cuando la calculadora queda fuera de la pantalla
function mostrarBarra() {
  const fueraDePantalla = calculadora.getBoundingClientRect().bottom < 0;
  barraResultado.classList.toggle("oculto", !fueraDePantalla || leerMonto() === 0);
}

function marcarTarjeta(indice) {
  indiceElegido = indice;

  document.querySelectorAll(".tarjeta").forEach(function (tarjeta) {
    tarjeta.classList.toggle("activa", Number(tarjeta.dataset.indice) === indice);
  });
}

function elegirCotizacion(indice) {
  // si estoy saliendo de pesos cambio el destino, sino el origen
  if (Number(monedaOrigen.value) === 0) {
    monedaDestino.value = indice + 1;
  } else {
    monedaOrigen.value = indice + 1;
  }

  marcarTarjeta(indice);
  calcular();
}

function armarInsignia(cotizacion, indice) {
  // solo comparo entre dolares, entre monedas distintas no tiene sentido
  if (urlActual !== urlDolares) {
    return "";
  }

  if (indice === 0) {
    return '<span class="insignia">Referencia</span>';
  }

  const base = listaCotizaciones[0];
  const porcentaje = (cotizacion.venta - base.venta) / base.venta * 100;
  const signo = porcentaje > 0 ? "+" : "";
  const texto = porcentaje.toLocaleString("es-AR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  });

  if (Math.abs(porcentaje) < 0.05) {
    return `<span class="insignia">Igual que ${base.nombre}</span>`;
  }

  return `<span class="insignia">${signo}${texto}% vs ${base.nombre}</span>`;
}

function copiarValor(boton, valor) {
  navigator.clipboard.writeText(valor)
    .then(function () {
      boton.textContent = "✓ Copiado";
    })
    .catch(function () {
      boton.textContent = "No se pudo";
    })
    .finally(function () {
      setTimeout(function () {
        boton.textContent = "Copiar";
      }, 1500);
    });
}

function mostrarTarjetas() {
  contenedorDolares.innerHTML = "";
  monedaOrigen.innerHTML = "";
  monedaDestino.innerHTML = "";

  if (listaCotizaciones.length > 0) {
    monedaOrigen.innerHTML = `<option value="0">${pesos.nombre}</option>`;
    monedaDestino.innerHTML = `<option value="0">${pesos.nombre}</option>`;
  }

  listaCotizaciones.forEach(function (cotizacion, indice) {
    const titulo = armarTitulo(cotizacion);
    let textoDiferencia = "Diferencia: -";
    let compra = cotizacion.compra;

    if (cotizacion.compra !== null) {
      const diferencia = cotizacion.venta - cotizacion.compra;

      // si la diferencia no llega a un centavo, es un solo precio
      if (Math.round(diferencia * 100) === 0) {
        textoDiferencia = "Cotización única";
        compra = cotizacion.venta;
      } else {
        textoDiferencia = "Diferencia: " + formatearPrecio(diferencia);
      }
    }

    const opcion = `<option value="${indice + 1}">${titulo}</option>`;
    monedaOrigen.innerHTML += opcion;
    monedaDestino.innerHTML += opcion;

    // el dolar ya tiene su pestaña, aca solo queda en la calculadora
    if (urlActual === urlMonedas && cotizacion.moneda === "USD") {
      return;
    }

    contenedorDolares.innerHTML += `
      <article class="tarjeta" tabindex="0" data-indice="${indice}">
        <div class="tarjeta-titulo">
          <h3>${titulo}</h3>
          <button type="button" class="btn-copiar">Copiar</button>
        </div>
        <div class="valores">
          <div>
            <span>Compra</span>
            <p class="compra">${formatearPrecio(compra)}</p>
          </div>
          <div class="venta">
            <span>Venta</span>
            <p class="precio-venta">${formatearPrecio(cotizacion.venta)}</p>
          </div>
        </div>
        ${armarInsignia(cotizacion, indice)}
        <div class="pie-tarjeta">
          <p>${textoDiferencia}</p>
          <p>Actualizado ${formatearFecha(cotizacion.fechaActualizacion)}</p>
        </div>
      </article>
    `;

  });

  document.querySelectorAll(".tarjeta").forEach(function (tarjeta) {
    const indice = Number(tarjeta.dataset.indice);
    const btnCopiar = tarjeta.querySelector(".btn-copiar");

    tarjeta.addEventListener("click", function () {
      elegirCotizacion(indice);
    });

    tarjeta.addEventListener("keydown", function (evento) {
      if (evento.key === "Enter" && evento.target === tarjeta) {
        elegirCotizacion(indice);
      }
    });

    btnCopiar.addEventListener("click", function (evento) {
      evento.stopPropagation();
      copiarValor(btnCopiar, formatearNumero(listaCotizaciones[indice].venta));
    });
  });
}

function cargarCotizaciones() {
  const url = urlActual;
  mensaje.textContent = "Buscando cotizaciones...";
  btnActualizar.disabled = true;

  // traigo las cotizaciones del dia
  fetch(url)
    .then(function (respuesta) {
      if (!respuesta.ok) {
        throw new Error("Error en la API");
      }
      return respuesta.json();
    })
    .then(function (datos) {
      if (url !== urlActual) {
        return;
      }

      // guardo lo elegido para no perderlo al actualizar
      const habiaDatos = listaCotizaciones.length > 0;
      const origenAnterior = monedaOrigen.value;
      const destinoAnterior = monedaDestino.value;

      listaCotizaciones = datos;
      mostrarTarjetas();

      if (habiaDatos) {
        monedaOrigen.value = origenAnterior;
        monedaDestino.value = destinoAnterior;
      } else {
        // arranco con la primera tarjeta que se ve
        indiceElegido = Number(document.querySelector(".tarjeta").dataset.indice);
        monedaOrigen.value = 0;
        monedaDestino.value = indiceElegido + 1;
      }
      marcarTarjeta(indiceElegido);
      calcular();

      mensaje.textContent = "Última consulta: " + new Date().toLocaleTimeString("es-AR", { hour12: false });
      btnActualizar.disabled = false;
    })
    .catch(function (error) {
      if (url !== urlActual) {
        return;
      }
      console.log(error);
      mensaje.textContent = "No pude traer las cotizaciones. Revisá tu conexión y probá de nuevo.";
      btnActualizar.disabled = false;
    });
}

function cambiarPestana(url) {
  urlActual = url;
  btnDolares.classList.toggle("activa", url === urlDolares);
  btnMonedas.classList.toggle("activa", url === urlMonedas);

  if (url === urlDolares) {
    tituloPrincipal.innerHTML = "Cotización del <span>Dólar Hoy</span>";
  } else {
    tituloPrincipal.innerHTML = "Cotización de <span>Divisas Hoy</span>";
  }

  listaCotizaciones = [];
  indiceElegido = 0;
  mostrarTarjetas();
  calcular();
  cargarCotizaciones();
}

document.querySelectorAll(".chip[data-monto]").forEach(function (chip) {
  chip.addEventListener("click", function () {
    const suma = Math.round((leerMonto() + Number(chip.dataset.monto)) * 100) / 100;
    inputMonto.value = String(suma).replace(".", ",");
    formatearMonto();
    calcular();
  });
});

btnLimpiar.addEventListener("click", function () {
  inputMonto.value = "";
  calcular();
});

btnInvertir.addEventListener("click", function () {
  const anterior = monedaOrigen.value;
  monedaOrigen.value = monedaDestino.value;
  monedaDestino.value = anterior;
  calcular();
});

inputMonto.addEventListener("input", function () {
  formatearMonto();
  calcular();
});

[monedaOrigen, monedaDestino].forEach(function (select) {
  select.addEventListener("change", function () {
    if (Number(select.value) > 0) {
      marcarTarjeta(select.value - 1);
    }
    calcular();
  });
});

btnDolares.addEventListener("click", function () {
  cambiarPestana(urlDolares);
});

btnMonedas.addEventListener("click", function () {
  cambiarPestana(urlMonedas);
});

barraResultado.addEventListener("click", function () {
  calculadora.scrollIntoView({ behavior: "smooth" });
});

window.addEventListener("scroll", mostrarBarra);
btnActualizar.addEventListener("click", cargarCotizaciones);

cargarCotizaciones();
