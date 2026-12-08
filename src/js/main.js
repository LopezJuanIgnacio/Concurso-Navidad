const risa = new Audio("./src/sound/risa.mp3");
const santa = document.getElementById("santa");

//Seccion 1
function risaFunc() {
  risa.currentTime = 0;
  risa.play().catch(function (error) {
    console.error("No se pudo reproducir el audio:", error);
  });
}
santa.addEventListener("mousedown", risaFunc);

const openingStage = document.getElementById("openingStage");
const giftComposition = document.getElementById("giftComposition");
const scrollHint = document.getElementById("scrollHint");
const giftReveal = document.querySelector(".gift-reveal");
const giftPieces = document.querySelectorAll(".gift-piece");
const pieceDirections = [
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
];
let openingUpdatePending = false;
let openingCompleted = false;

function updateGiftOpening() {
  if (openingCompleted) return;

  const scrollRange = openingStage.offsetHeight - window.innerHeight;
  const scrolled = -openingStage.getBoundingClientRect().top;
  const progress =
    scrollRange > 0 ? Math.min(Math.max(scrolled / scrollRange, 0), 1) : 1;
  scrollHint.classList.toggle("is-hidden", scrolled > 0);

  if (progress >= 1) {
    openingCompleted = true;
    giftReveal.classList.add("is-open");
    //risaFunc();
    return;
  }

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

function continueToNextSection(num) {
  const nextSection = document.getElementById("section" + (num || 2));
  if (!nextSection) return;

  const startY = window.scrollY;
  const targetY = startY + nextSection.getBoundingClientRect().top;
  const distance = targetY - startY;
  const duration = 900;
  let startTime;

  function animateScroll(timestamp) {
    if (startTime === undefined) startTime = timestamp;
    const progress = Math.min((timestamp - startTime) / duration, 1);
    const easedProgress =
      progress < 0.5
        ? 4 * progress ** 3
        : 1 - Math.pow(-2 * progress + 2, 3) / 2;

    window.scrollTo(0, startY + distance * easedProgress);

    if (progress < 1) requestAnimationFrame(animateScroll);
  }

  requestAnimationFrame(animateScroll);
}

//Seccion 2

const letterCard = document.querySelector(".carta");
const letterPaper = document.querySelector(".carta .papel");
const letterHeading = document.querySelector(".carta .papel h3");
const letterIntro = document.querySelector("#section2 > .d-flex");
const cartaTextarea = document.getElementById("cartaTextarea");
const letterLimitMessage = document.getElementById("letterLimitMessage");
const initialTextareaHeight = cartaTextarea.scrollHeight;

function resizeLetterPaper() {
  cartaTextarea.style.height = "auto";
  const textareaHeight = cartaTextarea.scrollHeight;
  const minimumHeight = letterCard.clientHeight * 0.6;
  const cardRect = letterCard.getBoundingClientRect();
  const introRect = letterIntro.getBoundingClientRect();
  const introIsAboveCard =
    introRect.bottom <= cardRect.top &&
    introRect.right > cardRect.left &&
    introRect.left < cardRect.right;
  const paperBottomAnchor = letterPaper.getBoundingClientRect().bottom;
  const availableAbovePaper = paperBottomAnchor - introRect.bottom - 16;
  const maximumHeight = Math.min(
    letterCard.clientHeight * 1.2,
    introIsAboveCard
      ? Math.max(minimumHeight, availableAbovePaper)
      : Number.POSITIVE_INFINITY,
  );
  const additionalTextHeight = Math.max(
    0,
    textareaHeight - initialTextareaHeight,
  );
  const requestedPaperHeight = minimumHeight + additionalTextHeight;
  const paperHeight = Math.min(requestedPaperHeight, maximumHeight);
  const paperStyles = getComputedStyle(letterPaper);
  const verticalPadding =
    parseFloat(paperStyles.paddingTop) + parseFloat(paperStyles.paddingBottom);
  const availableTextHeight = Math.max(
    initialTextareaHeight,
    paperHeight - letterHeading.offsetHeight - verticalPadding,
  );

  cartaTextarea.style.height = `${Math.min(textareaHeight, availableTextHeight)}px`;
  letterPaper.style.height = `${paperHeight}px`;

  const limitExceeded = requestedPaperHeight > maximumHeight;
  if (limitExceeded && letterLimitMessage.hidden) {
    letterLimitMessage.hidden = false;
    letterLimitMessage.classList.remove("active");
    void letterLimitMessage.offsetWidth;
    letterLimitMessage.classList.add("active");
  } else if (!limitExceeded) {
    letterLimitMessage.hidden = true;
    letterLimitMessage.classList.remove("active");
  }
}

cartaTextarea.addEventListener("input", resizeLetterPaper);
window.addEventListener("resize", resizeLetterPaper);
resizeLetterPaper();
