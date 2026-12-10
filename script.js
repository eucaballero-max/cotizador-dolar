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
const leyenda = document.getElementById("leyenda");
const banderaOrigen = document.getElementById("banderaOrigen");
const banderaDestino = document.getElementById("banderaDestino");

const urlDolares = "https://dolarapi.com/v1/dolares";
const urlMonedas = "https://dolarapi.com/v1/cotizaciones";

let urlActual = urlDolares;
let listaCotizaciones = [];
let indiceElegido = 0;

const pesos = { nombre: "Pesos Argentinos (ARS)", moneda: "ARS", compra: 1, venta: 1 };

const paises = { ARS: "ar", USD: "us", EUR: "eu", BRL: "br", CLP: "cl", UYU: "uy" };

function armarBandera(moneda) {
  const pais = paises[moneda];
  if (!pais) {
    return "";
  }
  // si la imagen no carga (sin internet) la saco para que no quede el icono roto
  return `<img class="bandera" src="https://flagcdn.com/w40/${pais}.png" srcset="https://flagcdn.com/w80/${pais}.png 2x" alt="" onerror="this.remove()">`;
}

function ponerBandera(imagen, moneda) {
  const pais = paises[moneda];
  imagen.hidden = true;

  if (pais) {
    imagen.onload = function () {
      imagen.hidden = false;
    };
    imagen.src = "https://flagcdn.com/w40/" + pais + ".png";
    imagen.srcset = "https://flagcdn.com/w80/" + pais + ".png 2x";
  }
}

function mostrarEsqueletos() {
  contenedorDolares.innerHTML = "";

  for (let i = 0; i < 6; i++) {
    contenedorDolares.innerHTML += `
      <div class="tarjeta esqueleto" aria-hidden="true">
        <div class="bloque titulo"></div>
        <div class="bloque precios"></div>
        <div class="bloque linea"></div>
      </div>
    `;
  }
}

function mostrarError() {
  contenedorDolares.innerHTML = `
    <div class="error-caja">
      <p>No pude traer las cotizaciones.</p>
      <p>Revisá tu conexión a internet e intentá de nuevo.</p>
      <button type="button" onclick="cargarCotizaciones()">Reintentar</button>
    </div>
  `;
}

function terminarCarga() {
  btnActualizar.disabled = false;
  btnActualizar.textContent = "Actualizar cotizaciones";
}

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

  ponerBandera(banderaOrigen, origen ? origen.moneda : "");
  ponerBandera(banderaDestino, destino ? destino.moneda : "");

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
    const esLaElegida = Number(tarjeta.dataset.indice) === indice;
    tarjeta.classList.toggle("activa", esLaElegida);

    if (esLaElegida) {
      tarjeta.setAttribute("aria-current", "true");
    } else {
      tarjeta.removeAttribute("aria-current");
    }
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
  const texto = porcentaje.toLocaleString("es-AR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  });

  if (Math.abs(porcentaje) < 0.05) {
    return `<span class="insignia igual">= Igual que ${base.nombre}</span>`;
  }

  // verde si es mas caro que la referencia, rojo si es mas barato
  if (porcentaje > 0) {
    return `<span class="insignia sube" title="Más caro que el ${base.nombre}">▲ +${texto}% vs ${base.nombre}</span>`;
  }

  return `<span class="insignia baja" title="Más barato que el ${base.nombre}">▼ ${texto}% vs ${base.nombre}</span>`;
}

function copiarValor(boton, valor) {
  const etiqueta = boton.getAttribute("aria-label");

  navigator.clipboard.writeText(valor)
    .then(function () {
      boton.textContent = "✓ Copiado";
      boton.setAttribute("aria-label", "Copiado");
    })
    .catch(function () {
      boton.textContent = "No se pudo";
      boton.setAttribute("aria-label", "No se pudo copiar");
    })
    .finally(function () {
      setTimeout(function () {
        boton.textContent = "Copiar";
        boton.setAttribute("aria-label", etiqueta);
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
          <div class="nombre">
            ${armarBandera(cotizacion.moneda)}
            <h3>${titulo}</h3>
          </div>
          <button type="button" class="btn-copiar" aria-label="Copiar precio de venta de ${titulo}">Copiar</button>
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
      if ((evento.key === "Enter" || evento.key === " ") && evento.target === tarjeta) {
        evento.preventDefault();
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
  btnActualizar.textContent = "Actualizando...";

  // la primera vez muestro tarjetas de relleno mientras llega la respuesta
  if (listaCotizaciones.length === 0) {
    mostrarEsqueletos();
  }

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
      terminarCarga();
    })
    .catch(function (error) {
      if (url !== urlActual) {
        return;
      }
      console.log(error);

      if (listaCotizaciones.length === 0) {
        mostrarError();
        mensaje.textContent = "No hay conexión con DolarApi";
      } else {
        mensaje.textContent = "No pude actualizar, estás viendo los últimos datos cargados";
      }

      terminarCarga();
    });
}

function cambiarPestana(url) {
  urlActual = url;
  btnDolares.classList.toggle("activa", url === urlDolares);
  btnMonedas.classList.toggle("activa", url === urlMonedas);
  btnDolares.setAttribute("aria-pressed", url === urlDolares);
  btnMonedas.setAttribute("aria-pressed", url === urlMonedas);
  leyenda.hidden = url !== urlDolares;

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