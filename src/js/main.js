const risa = new Audio("./src/sound/risa.mp3");
const santa = document.getElementById("santa");

// Seccion 1: reproduce el sonido de risa al pulsar sobre Santa Claus.
function risaFunc() {
  risa.currentTime = 0;
  risa.play().catch(function (error) {
    console.error("No se pudo reproducir el audio:", error);
  });
}
santa.addEventListener("mousedown", risaFunc);

// Elementos utilizados para animar la apertura del regalo al hacer scroll.
const openingStage = document.getElementById("openingStage");
const giftComposition = document.getElementById("giftComposition");
const scrollHint = document.getElementById("scrollHint");
const giftReveal = document.querySelector(".gift-reveal");
const giftPieces = document.querySelectorAll(".gift-piece");

// Direccion en la que se desplaza cada una de las cuatro partes del regalo.
const pieceDirections = [
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
];
let openingUpdatePending = false;
let openingCompleted = false;

// Calcula el progreso del scroll y desplaza las piezas del regalo.
function updateGiftOpening() {
  if (openingCompleted) return;

  const scrollRange = openingStage.offsetHeight - window.innerHeight;
  const scrolled = -openingStage.getBoundingClientRect().top;
  const progress =
    scrollRange > 0 ? Math.min(Math.max(scrolled / scrollRange, 0), 1) : 1;
  scrollHint.classList.toggle("is-hidden", scrolled > 0);

  // Al completar la apertura, muestra el regalo revelado y evita mas cambios.
  if (progress >= 1) {
    openingCompleted = true;
    giftReveal.classList.add("is-open");
    return;
  }

  // Separa las piezas segun el progreso recorrido en la seccion.
  const horizontalDistance = giftComposition.offsetWidth * progress * 1.15;
  const verticalDistance = giftComposition.offsetHeight * progress * 1.15;

  giftPieces.forEach(function (piece, index) {
    piece.style.setProperty(
      "--piece-x",
      `${pieceDirections[index][0] * horizontalDistance}px`,
    );
    piece.style.setProperty(
      "--piece-y",
      `${pieceDirections[index][1] * verticalDistance}px`,
    );
  });
}

// Agrupa las actualizaciones de scroll y redimensionado en un solo frame.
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
function continueToNextSection(num) {
  // Construye el identificador de la seccion solicitada. Si no se indica
  // un numero, se usa la seccion 2 por defecto.
  const nextSection = document.getElementById("section" + (num || 2));
  if (!nextSection) return;

  // Convierte la posicion relativa de la seccion en una posicion absoluta
  // respecto al documento y calcula la distancia que debe recorrer el scroll.
  const startY = window.scrollY;
  const targetY = startY + nextSection.getBoundingClientRect().top;
  const distance = targetY - startY;

  // Define una animacion de 900 milisegundos y guarda el instante inicial
  // en la primera ejecucion del callback.
  const duration = 900;
  let startTime;

  function animateScroll(timestamp) {
    if (startTime === undefined) startTime = timestamp;

    // Convierte el tiempo transcurrido en un progreso entre 0 y 1.
    const progress = Math.min((timestamp - startTime) / duration, 1);

    // Aplica una curva suave: acelera al principio y al final mediante
    // una funcion cubica, evitando un movimiento lineal abrupto.
    const easedProgress =
      progress < 0.5
        ? 4 * progress ** 3
        : 1 - Math.pow(-2 * progress + 2, 3) / 2;

    // Desplaza desde la posicion inicial una fraccion de la distancia total.
    window.scrollTo(0, startY + distance * easedProgress);

    // Solicita otro frame hasta alcanzar el 100 % de la animacion.
    if (progress < 1) requestAnimationFrame(animateScroll);
  }

  requestAnimationFrame(animateScroll);
}

// Seccion 2: ajusta el tamaño y el contenido de la carta segun el texto escrito.

const letterCard = document.querySelector(".carta");
const letterPaper = document.querySelector(".carta .papel");
const letterHeading = document.querySelector(".carta .papel h3");
const letterIntro = document.querySelector("#section2 > .d-flex");
const cartaTextarea = document.getElementById("cartaTextarea");
const letterLimitMessage = document.getElementById("letterLimitMessage");
// Se conserva la altura inicial para calcular solo el crecimiento causado
// por el texto escrito, sin contar el espacio base que ya ocupa la carta.
const initialTextareaHeight = cartaTextarea.scrollHeight;

// Calcula los limites en cada consulta para tener en cuenta cambios de
// orientacion, tamano de ventana y posicion de los elementos.
function getLetterHeightLimits() {
  // El papel siempre parte de una altura minima proporcional a la carta.
  const minimumHeight = letterCard.clientHeight * 0.6;
  const cardRect = letterCard.getBoundingClientRect();
  const introRect = letterIntro.getBoundingClientRect();

  // Solo se limita el papel por el espacio de la introduccion cuando esta
  // encima de la carta y sus limites horizontales se superponen.
  const introIsAboveCard =
    introRect.bottom <= cardRect.top &&
    introRect.right > cardRect.left &&
    introRect.left < cardRect.right;

  // Resta 16 px para mantener una separacion visual respecto a la introduccion.
  const paperBottomAnchor = letterPaper.getBoundingClientRect().bottom;
  const availableAbovePaper = paperBottomAnchor - introRect.bottom - 16;

  // El papel no puede superar el 120 % del alto de la carta. Si la
  // introduccion esta encima, tambien se respeta el espacio que queda libre.
  const baseMaximumHeight = Math.min(
    letterCard.clientHeight * 1.2,
    introIsAboveCard
      ? Math.max(minimumHeight, availableAbovePaper)
      : Number.POSITIVE_INFINITY,
  );

  // En orientacion horizontal se reduce el maximo un 15 %. Se conserva
  // siempre la altura minima para que el papel no se vuelva demasiado chico.
  const isLandscape = window.matchMedia("(orientation: landscape)").matches;
  const maximumHeight = Math.max(
    minimumHeight,
    baseMaximumHeight * (isLandscape ? 0.85 : 1),
  );

  // Se mide el relleno vertical para descontarlo luego del espacio interior
  // disponible para mostrar el textarea dentro del papel.
  const paperStyles = getComputedStyle(letterPaper);
  const verticalPadding =
    parseFloat(paperStyles.paddingTop) + parseFloat(paperStyles.paddingBottom);

  // Cada pixel adicional del textarea aumenta el papel en la misma medida;
  // por eso el texto maximo se obtiene sumando el margen al alto inicial.
  const maximumTextHeight = Math.max(
    initialTextareaHeight,
    initialTextareaHeight + maximumHeight - minimumHeight,
  );

  // Devuelve juntos los valores usados por el bloqueo de entrada y el ajuste visual.
  return { minimumHeight, maximumHeight, verticalPadding, maximumTextHeight };
}

function showLetterLimitMessage() {
  // Evita reiniciar la animacion si el aviso ya esta visible.
  if (!letterLimitMessage.hidden) return;

  letterLimitMessage.hidden = false;
  letterLimitMessage.classList.remove("active");
  // Fuerza el recálculo del estilo para que la animacion pueda comenzar de nuevo.
  void letterLimitMessage.offsetWidth;
  letterLimitMessage.classList.add("active");
}

// Mide el alto que tendria un texto candidato sin dejar cambios temporales
// en el contenido, el tamano, el cursor o el desplazamiento del textarea.
function measureTextareaHeight(value) {
  const previousValue = cartaTextarea.value;
  const previousHeight = cartaTextarea.style.height;
  const previousScrollTop = cartaTextarea.scrollTop;
  const selectionStart = cartaTextarea.selectionStart;
  const selectionEnd = cartaTextarea.selectionEnd;
  const selectionDirection = cartaTextarea.selectionDirection;
  let textareaHeight;

  try {
    // Al poner el alto en auto, scrollHeight refleja el texto completo
    // y no queda limitado por la altura que tenia antes de esta medicion.
    cartaTextarea.value = value;
    cartaTextarea.style.height = "auto";
    textareaHeight = cartaTextarea.scrollHeight;
  } finally {
    // La restauracion en finally asegura que el estado visual y la seleccion
    // se recuperen incluso si la medicion falla.
    cartaTextarea.value = previousValue;
    cartaTextarea.style.height = previousHeight;
    cartaTextarea.setSelectionRange(
      selectionStart,
      selectionEnd,
      selectionDirection,
    );
    cartaTextarea.scrollTop = previousScrollTop;
  }

  return textareaHeight;
}

// Bloquea una insercion antes de que modifique el textarea si el texto
// resultante requiere mas alto que el permitido.
function preventLetterOverflow(event) {
  // Borrar nunca se bloquea. La composicion de texto se valida al finalizar,
  // porque los teclados de idiomas pueden emitir varias actualizaciones parciales.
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

  // Construye el valor que resultaria de reemplazar la seleccion actual
  // por la nueva entrada, igual que haria el navegador al aceptar el evento.
  const currentValue = cartaTextarea.value;
  const selectionStart = cartaTextarea.selectionStart;
  const selectionEnd = cartaTextarea.selectionEnd;
  const nextValue =
    currentValue.slice(0, selectionStart) +
    insertedText +
    currentValue.slice(selectionEnd);
  if (nextValue === currentValue) return;

  // Si el contenido candidato excede el limite, cancela esta entrada y
  // conserva el valor actual para que el usuario pueda seguir borrando.
  const nextTextHeight = measureTextareaHeight(nextValue);
  if (nextTextHeight > getLetterHeightLimits().maximumTextHeight) {
    event.preventDefault();
    showLetterLimitMessage();
  }
}

// Mantiene una copia del ultimo valor aceptado para cubrir entradas que
// algunos navegadores no exponen completamente en beforeinput.
let lastAcceptedLetterValue = cartaTextarea.value;

function handleLetterInput(event) {
  // Durante la composicion se permite al teclado terminar de formar el
  // caracter; la validacion final se ejecuta en compositionend.
  if (event.isComposing) {
    resizeLetterPaper();
    return;
  }

  const currentValue = cartaTextarea.value;
  const isDeletion =
    event.inputType.startsWith("delete") ||
    currentValue.length < lastAcceptedLetterValue.length;
  let inputRejected = false;

  if (
    // Si beforeinput no pudo bloquear la entrada, se mide el valor ya escrito
    // y se restaura el ultimo valor valido cuando excede el limite.
    !isDeletion &&
    measureTextareaHeight(currentValue) >
      getLetterHeightLimits().maximumTextHeight
  ) {
    const cursorPosition = cartaTextarea.selectionStart;
    cartaTextarea.value = lastAcceptedLetterValue;
    // Ajusta el cursor al valor restaurado para evitar que quede fuera del texto.
    const restoredCursor = Math.min(
      cursorPosition,
      lastAcceptedLetterValue.length,
    );
    cartaTextarea.setSelectionRange(restoredCursor, restoredCursor);
    inputRejected = true;
  } else {
    // Una eliminacion se acepta siempre, incluso si el contenido aun supera
    // el nuevo limite despues de cambiar la orientacion de la pantalla.
    lastAcceptedLetterValue = currentValue;
  }

  // Actualiza el diseno despues de aceptar o restaurar el contenido.
  resizeLetterPaper();
  if (inputRejected) showLetterLimitMessage();
}

// Redimensiona el papel y el area de texto sin superar los limites disponibles.
function resizeLetterPaper() {
  // Quita la altura fijada anteriormente para medir el contenido completo,
  // incluso si el textarea ya habia llegado a su limite visual.
  cartaTextarea.style.height = "auto";
  const textareaHeight = cartaTextarea.scrollHeight;
  const { minimumHeight, maximumHeight, verticalPadding } =
    getLetterHeightLimits();

  // Solo cuenta el crecimiento por encima de la altura inicial y lo suma
  // a la altura minima para obtener el tamano solicitado del papel.
  const additionalTextHeight = Math.max(
    0,
    textareaHeight - initialTextareaHeight,
  );
  const requestedPaperHeight = minimumHeight + additionalTextHeight;

  // El papel crece con el texto hasta alcanzar el maximo calculado.
  const paperHeight = Math.min(requestedPaperHeight, maximumHeight);

  // Calcula el espacio interior despues de descontar encabezado y relleno.
  // Se conserva al menos el alto inicial para que el campo siga siendo util.
  const availableTextHeight = Math.max(
    initialTextareaHeight,
    paperHeight - letterHeading.offsetHeight - verticalPadding,
  );

  // Aplica el alto que cabe dentro del papel y fija el alto correspondiente
  // al papel para que ambos elementos mantengan sus dimensiones coordinadas.
  cartaTextarea.style.height = `${Math.min(textareaHeight, availableTextHeight)}px`;
  letterPaper.style.height = `${paperHeight}px`;

  // Muestra el aviso si el contenido existente excede el maximo; se oculta
  // cuando el contenido vuelve a estar dentro del limite.
  const limitExceeded = requestedPaperHeight > maximumHeight;
  if (limitExceeded) {
    showLetterLimitMessage();
  } else if (!limitExceeded) {
    letterLimitMessage.hidden = true;
    letterLimitMessage.classList.remove("active");
  }
}

// beforeinput evita la mayoria de inserciones antes de aplicarlas; input
// sirve como respaldo y tambien actualiza el tamano despues de cada cambio.
cartaTextarea.addEventListener("beforeinput", preventLetterOverflow);
cartaTextarea.addEventListener("input", handleLetterInput);

// Espera al siguiente frame para validar el texto ya compuesto por el teclado.
cartaTextarea.addEventListener("compositionend", function () {
  requestAnimationFrame(function () {
    handleLetterInput({ inputType: "insertCompositionText" });
  });
});

// Recalcula los limites cuando cambia el espacio disponible en pantalla.
window.addEventListener("resize", resizeLetterPaper);
resizeLetterPaper();


  const btnCont = document.getElementById("continueButtonS2");
  const btnEnviar = document.getElementById("sendButtonS2");
  const btnFirmar = document.getElementById("firmarButtonS2");
  const pliegue = document.querySelector(".carta .pliegue");
  const tag = document.querySelector(".carta .tag");
  const h1Main = document.querySelector("#section2 h1");
  const h2Main = document.querySelector("#section2 h2");
  const grinch = document.querySelector(".grinch");
  const grinchSource = new URL(grinch.getAttribute("src"), document.baseURI);

function enviarCarta() {
  btnEnviar.classList.add("falloff");
  letterCard.classList.add("falloff");
  setTimeout(() => {
      h1Main.innerHTML = "¡Se la ha llevado el grinch!";
      h2Main.innerHTML = "De todas formas no hay internet en el Polo Norte, así que no te preocupes.";
    btnCont.hidden = false;
    btnEnviar.hidden = true;
    letterCard.hidden = true;
    //Ejecutar el gif desde el inicio para que se vea la animacion completa
    const restartedGrinchSource = new URL(grinchSource);
    restartedGrinchSource.searchParams.set("restart", Date.now());
    grinch.src = restartedGrinchSource.href;
    grinch.hidden = false;
    setTimeout(() => {
      grinch.hidden = true;
    }, 5000);
  }, 2000);
}

function firmarCarta() {
  btnFirmar.hidden = true;
  btnEnviar.hidden = false;
  btnEnviar.classList.remove("falloff");
  letterPaper.classList.add("foldPapel");
  letterLimitMessage.hidden = true;
  letterLimitMessage.classList.remove("active");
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