const risa = new Audio("./src/sound/risa.mp3");
const santa = document.getElementById("santa");

// Seccion 1

function risaFunc() {
  risa.currentTime = 0;
  risa.play().catch(function (error) {
    console.error("No se pudo reproducir el audio:", error);
  });
}
santa.addEventListener("mousedown", risaFunc);

const wrapperInicio = document.getElementById("wrapperInicio");
const regaloImagenes = document.getElementById("regaloImagenes");
const pista = document.getElementById("pista");
const regalo = document.querySelector(".regalo");
const pedazos = document.querySelectorAll(".pedazo-regalo");

//Multiplica los desplazamientos haciendo que left: -1* vaya a la izquierda
const direcciones = [
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
];
let openingUpdatePending = false;
let terminado = false;

// Calcula las posiciones de las piezas
function updateGiftOpening() {
  if (terminado) return;

  //Entre el final del wrapper y la posicion actual, osea, el tamano total a scrollear
  const scrollRange = wrapperInicio.offsetHeight - window.innerHeight;
  //Cuanto se ha desplazado desde el inicio del wrapper
  const scrolled = -wrapperInicio.getBoundingClientRect().top;
  //Dividimos lo scrolleado entre el total a scrollear para obtener un porcentaje de progreso
  //Si no hay que scrollear porque se termino entonces da 1
  const progress =
    scrollRange > 0 ? Math.min(Math.max(scrolled / scrollRange, 0), 1) : 1;
  pista.classList.toggle("is-hidden", scrolled > 0);

  // Terminar
  if (progress >= 1) {
    terminado = true;
    regalo.classList.add("is-open");
    return;
  }

  // El tamano de una pieza por el progreso por un valor medio arbitrario para que se vea bonito
  const x = regaloImagenes.offsetWidth * progress * 1.15;
  const y = regaloImagenes.offsetHeight * progress * 1.15;

  //En el css hay un translate que usa esta variable asique se mueve
  pedazos.forEach(function (pieza, index) {
    pieza.style.setProperty(
      "--piece-x",
      `${direcciones[index][0] * x}px`,
    );
    pieza.style.setProperty(
      "--piece-y",
      `${direcciones[index][1] * y}px`,
    );
  });
}

// Agrupa las actualizaciones de scroll y redimensionado en un solo frame.
// Esto estaba recomendado por la ia
function scheduleGiftOpeningUpdate() {
  if (openingUpdatePending) return;
  openingUpdatePending = true;
  requestAnimationFrame(function () {
    updateGiftOpening();
    openingUpdatePending = false;
  });
}

window.addEventListener("scroll", scheduleGiftOpeningUpdate, { passive: true });
window.addEventListener("resize", scheduleGiftOpeningUpdate);
updateGiftOpening();

// Desplaza suavemente la pagina hasta la siguiente seccion indicada.
function continuar(num) {
  const seccion = document.getElementById("section" + (num || 2));
  if (!seccion) return;

  // Convierte la posicion relativa de la seccion en una posicion absoluta
  // respecto al documento y calcula la distancia que debe recorrer el scroll.
  const y = window.scrollY;
  const hacia = y + seccion.getBoundingClientRect().top;
  const distancia = hacia - y;

  //Como animar el scroll segun ia
  const duration = 900;
  let startTime;
 
  function animateScroll(timestamp) {
    if (startTime === undefined) startTime = timestamp;

    const progress = Math.min((timestamp - startTime) / duration, 1);

    const easedProgress =
      progress < 0.5
        ? 4 * progress ** 3
        : 1 - Math.pow(-2 * progress + 2, 3) / 2;

    window.scrollTo(0, y + distancia * easedProgress);

    if (progress < 1) requestAnimationFrame(animateScroll);
  }

  requestAnimationFrame(animateScroll);
}

// Seccion 2: ajusta el tamano y el contenido de la carta segun el texto escrito.

const carta = document.querySelector(".carta");
const papel = document.querySelector(".carta .papel");
const papelTitulo = document.querySelector(".carta .papel h3");
const intro = document.querySelector("#section2 > .d-flex");
const cartaTextarea = document.getElementById("cartaTextarea");
const mensajeLimite = document.getElementById("mensajeLimite");
// Se conserva la altura inicial para calcular solo el crecimiento causado
// por el texto escrito, sin contar el espacio base que ya ocupa la carta.
const alturaInicial = cartaTextarea.scrollHeight;

// Calcula el limite de que tan alta puede ser la carta
// Depende de la orientacion de la pantalla
function obtenerLimite() {
  const alturaMinima = carta.clientHeight * 0.6;
  const cartaDims = carta.getBoundingClientRect();
  const introDims = intro.getBoundingClientRect();

  // Controla que el texto y la carta no se superpongan
  const introIsAboveCard =
    introDims.bottom <= cartaDims.top &&
    introDims.right > cartaDims.left &&
    introDims.left < cartaDims.right;

  // Resta 16 px para mantener una separacion visual respecto a la introduccion.
  const paperBottomAnchor = papel.getBoundingClientRect().bottom;
  const availableAbovePaper = paperBottomAnchor - introDims.bottom - 16;

  // El papel no puede superar el 120 % del alto de la carta. Si la
  // introduccion esta encima, tambien se respeta el espacio que queda libre.
  const maximoBase = Math.min(
    carta.clientHeight * 1.2,
    introIsAboveCard
      ? Math.max(alturaMinima, availableAbovePaper)
      : Number.POSITIVE_INFINITY,
  );

  const isLandscape = window.matchMedia("(orientation: landscape)").matches;
  const alturaMaxima = Math.max(
    alturaMinima,
    maximoBase * (isLandscape ? 0.85 : 1), //Tiene que cambiar dependiendo de la orientacion de la pantalla
    //Esta hecho un poco a ojo
  );

  // Sacamos el padding porque lo vamos a necesitar para mas calculos
  const paperStyles = getComputedStyle(papel);
  const verticalPadding =
    parseFloat(paperStyles.paddingTop) + parseFloat(paperStyles.paddingBottom);

  // Cada pixel adicional del textarea aumenta el papel en la misma medida;
  // por eso el texto maximo se obtiene sumando el margen al alto inicial.
  const alturaMaximaTexto = Math.max(
    alturaInicial,
    alturaInicial + alturaMaxima - alturaMinima,
  );

  // Devuelve todos los valores
  return { alturaMinima, alturaMaxima, verticalPadding, alturaMaximaTexto };
}

function showmensajeLimite() {
  if (!mensajeLimite.hidden) return;

  mensajeLimite.hidden = false;
  mensajeLimite.classList.remove("active");
  void mensajeLimite.offsetWidth;
  mensajeLimite.classList.add("active");
}

// Mide el alto que tendria el texto escrito por el usuario
function calcularTamanoTextArea(value) {
  const valorTexto = cartaTextarea.value;
  const alturaAnterior = cartaTextarea.style.height;
  const scrolleo = cartaTextarea.scrollTop;
  const selectionStart = cartaTextarea.selectionStart;
  const selectionEnd = cartaTextarea.selectionEnd;
  const selectionDirection = cartaTextarea.selectionDirection;
  let altura;

  // Este truquito me lo explico la ia
  try {
    // Al poner el alto en auto, scrollHeight refleja el texto completo
    // y no queda limitado por la altura que tenia antes de esta medicion.
    cartaTextarea.value = value;
    cartaTextarea.style.height = "auto";
    altura = cartaTextarea.scrollHeight;
  } finally {
    // La restauracion en finally asegura que el estado visual y la seleccion
    // se recuperen incluso si la medicion falla.
    cartaTextarea.value = valorTexto;
    cartaTextarea.style.height = alturaAnterior;
    cartaTextarea.setSelectionRange(
      selectionStart,
      selectionEnd,
      selectionDirection,
    );
    // Mantiene la posicion del scroll tras escribir varias lineas
    cartaTextarea.scrollTop = scrolleo;
  }

  return altura;
}

// Bloquea el escribir si supera la altura
function bloquearTexto(event) {
  // Borrar nunca se bloquea obviamente
  if (event.inputType.startsWith("delete") || event.isComposing) return;

  // El texto puede venir de una tecla, del portapapeles o de un salto de linea.
  const insertedText =
    event.data ??
    event.dataTransfer?.getData("text/plain") ??
    (event.inputType === "insertLineBreak" ||
    event.inputType === "insertParagraph"
      ? "\n"
      : null);
  if (insertedText === null) return;

  // Creamos la nueva cadena
  const valor = cartaTextarea.value;
  const selectionStart = cartaTextarea.selectionStart;
  const selectionEnd = cartaTextarea.selectionEnd;
  const nextValue =
    valor.slice(0, selectionStart) +
    insertedText +
    valor.slice(selectionEnd);
  if (nextValue === valor) return; // Si es igual a la anterior, no pasa nada

  // Si la cadena resultante supera el limite, entonces no podemos aceptarla
  const nuevoTamano = calcularTamanoTextArea(nextValue);
  if (nuevoTamano > obtenerLimite().alturaMaximaTexto) {
    event.preventDefault();
    showmensajeLimite();
  }
}

// Mantiene una copia del ultimo valor aceptado
let ultimoValor = cartaTextarea.value;

// Funcion para aceptar inputs
// Hace todos los calculos de tamaño
function handleLetterInput(event) {

  const valor = cartaTextarea.value;
  const borra =
    event.inputType.startsWith("delete") ||
    valor.length < ultimoValor.length;
  let rechazado = false;

  //Si no esta borrando y el tamaño del textarea supera el limite, 
  //entonces restauramos el valor anterior
  if (!borra &&
    calcularTamanoTextArea(valor) >
      obtenerLimite().alturaMaximaTexto
  ) {
    const cursorPosition = cartaTextarea.selectionStart;
    cartaTextarea.value = ultimoValor;
    // Ajusta el cursor al valor restaurado para evitar que quede fuera del texto.
    const restoredCursor = Math.min(
      cursorPosition,
      ultimoValor.length,
    );
    cartaTextarea.setSelectionRange(restoredCursor, restoredCursor);
    rechazado = true;
  } else {
    // Sino, actualizamos el ultimo valor aceptado
    ultimoValor = valor;
  }

  resizepapel();
  if (rechazado) showmensajeLimite();
}

// Redimensiona el papel y el area de texto sin superar los limites
function resizepapel() {

  // Quita la altura fijada anteriormente para medir el contenido completo,
  // incluso si el textarea ya habia llegado a su limite visual.
  cartaTextarea.style.height = "auto";
  const altura = cartaTextarea.scrollHeight;
  const { alturaMinima, alturaMaxima, verticalPadding } =
    obtenerLimite();

  const alturaAdicional = Math.max(
    0,
    altura - alturaInicial,
  );
  const alturaNueva = alturaMinima + alturaAdicional;

  // Limitamos la altura
  const alturaPapel = Math.min(alturaNueva, alturaMaxima);

  // Calcula el alto final que puede tener el textarea, considerando
  // el alto del papel y el padding vertical que le corresponde y que no se pase de un minimo
  const alturaFinal = Math.max(
    alturaInicial,
    alturaPapel - papelTitulo.offsetHeight - verticalPadding,
  );

  // Aplica el alto que cabe dentro del papel y fija el alto correspondiente
  // al papel para que ambos elementos mantengan sus dimensiones coordinadas.
  cartaTextarea.style.height = `${Math.min(altura, alturaFinal)}px`;
  papel.style.height = `${alturaPapel}px`;

  const rechazado = alturaNueva > alturaMaxima;
  if (rechazado) {
    showmensajeLimite();
  } else if (!rechazado) {
    mensajeLimite.hidden = true;
    mensajeLimite.classList.remove("active");
  }
}

cartaTextarea.addEventListener("beforeinput", bloquearTexto);
cartaTextarea.addEventListener("input", handleLetterInput);

// Espera al siguiente frame para validar el texto ya compuesto por el teclado.
cartaTextarea.addEventListener("compositionend", function () {
  requestAnimationFrame(function () {
    handleLetterInput({ inputType: "insertCompositionText" });
  });
});

// Hay que reconsiderar el tamaño dependiendo de la resolucion
window.addEventListener("resize", resizepapel);
resizepapel();


  const btnCont = document.getElementById("continueButtonS2");
  const btnEnviar = document.getElementById("sendButtonS2");
  const btnFirmar = document.getElementById("firmarButtonS2");
  const pliegue = document.querySelector(".carta .pliegue");
  const tag = document.querySelector(".carta .tag");
  const h1Main = document.querySelector("#section2 h1");
  const h2Main = document.querySelector("#section2 h2");
  const grinch = document.querySelector(".grinch");
  const grinchSource = new URL(grinch.getAttribute("src"), document.baseURI);
  const muehehe = new Audio("./src/sound/Muehehehe.mp3");

  //Se añaden las tags de animacion y se oculta lo que se tenga que ocultar
function enviarCarta() {
  btnEnviar.classList.add("falloff");
  carta.classList.add("falloff");
  //Ponemos timeouts para respetar los tiempos
  setTimeout(() => {
      h1Main.innerHTML = "¡Se la ha llevado el grinch!";
      h2Main.innerHTML = "De todas formas no hay internet en el Polo Norte, así que no te preocupes.";
    btnCont.hidden = false;
    btnEnviar.hidden = true;
    carta.hidden = true;
    //Ejecutar el gif desde el inicio para que se vea la animacion completa
    const restartedGrinchSource = new URL(grinchSource);
    restartedGrinchSource.searchParams.set("restart", Date.now());
    grinch.src = restartedGrinchSource.href;
    grinch.hidden = false;
    muehehe.currentTime = 0;
  muehehe.play().catch(function (error) {
    console.error("No se pudo reproducir el audio:", error);
  });
    setTimeout(() => {
      grinch.hidden = true;
    }, 5000);
  }, 2000);
}

//Esta se ejecuta primera
function firmarCarta() {
  btnFirmar.hidden = true;
  btnEnviar.hidden = false;
  btnEnviar.classList.remove("falloff");
  papel.classList.add("foldPapel");
  mensajeLimite.hidden = true;
  mensajeLimite.classList.remove("active");
  h1Main.innerHTML = "¡Firma tu carta!";
  h2Main.innerHTML = "¡Tu mensaje llegará a Santa Claus! (espero)";
  setTimeout(() => {
    if (pliegue) {
      pliegue.classList.add("foldCarta");
    }
    if (tag) {
      tag.classList.add("sacarTag");
    }
  }, 1000);
}
const dia = new Date().getDate();
const pistaDia = document.getElementById("pista-dia");
// Seccion 3
function abrirDia(num){
  const pieza = document.getElementById("pieza-calendario-" + num);
  if (!pieza) return;
  if(num > dia) {
    pistaDia.classList.add("active");
    pistaDia.hidden = false;
    setTimeout(() => {
      pistaDia.hidden = true;
      pistaDia.classList.remove("active");
    }, 3000);
  }else pieza.classList.add("falloff");
}


// Seccion 4
function reiniciar() {
  window.scrollTo({ top: 0, behavior: "smooth" });
  window.location.reload();
}


//Funcion que hace que si se esta en vertical, los circulos se ponen a extremos opuestos

const circulos = document.querySelectorAll(".circulo");
const mains4 = document.querySelector("#section4");

//Funcion parecida a la de abrir el regalo
//El scroll esta vez funciona para hacer crecer los circulos y el liston
//Para que de verdad se note el efecto, la animacion va desde el 80% hasta el 100% de la pagina
function scrollCirculos() {
  const rango = document.body.scrollHeight - window.innerHeight;
  const scrolleado = window.scrollY;
  const progreso = Math.min(Math.max((scrolleado - rango * 0.8) / (rango * 0.2), 0), 1);
  circulos.forEach((circulo) => {
    circulo.style.setProperty("--progress", progreso);
  });
  mains4.style.setProperty("--progress", progreso);
  mains4.style.setProperty(
    "--liston-x",
    `${-window.innerWidth * 1.5 * (1 - progreso)}px`,
  );
}

window.addEventListener("scroll", scrollCirculos, { passive: true });
window.addEventListener("resize", scrollCirculos, { passive: true });
scrollCirculos();