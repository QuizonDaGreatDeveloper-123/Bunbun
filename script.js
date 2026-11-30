/* ==========================================================
   Love me, love me not  -  interaction logic
   ========================================================== */

(function () {
  "use strict";

  // How many petals a new flower can have (picked randomly each round)
  var MIN_PETALS = 7;
  var MAX_PETALS = 11;

  // true  = every petal must be picked in order (one glowing petal at a time)
  // false = only the very first petal is guided, then any petal works
  var GUIDE_EVERY_PETAL = true;

  // Page elements
  var stage    = document.getElementById("stage");
  var flower   = document.getElementById("flower");
  var phraseEl = document.getElementById("phrase");
  var countEl  = document.getElementById("count");
  var finalEl  = document.getElementById("final");
  var resetBtn = document.getElementById("reset");

  // Game state
  var total  = 0;   // petals on this flower
  var picked = 0;   // petals picked so far
  var round  = 0;   // increases every restart, so old timers can be ignored
  var petals = [];  // the petal buttons, in the order they must be picked

  function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  /* ---------- The key rule ----------
     We count backwards from the LAST petal. The last petal (0 left)
     is always "Love me", the one before it is "Love me not", and so on.
     That way the flower ends on "Love me" for ANY number of petals,
     and the phrases still alternate with every pick. */
  function phraseFor(petalsLeft) {
    return petalsLeft % 2 === 0 ? "Love me" : "Love me not";
  }

  /* ---------- Guided petal ----------
     Is the player still being guided right now? */
  function isGuided() {
    return picked < total && (GUIDE_EVERY_PETAL || picked === 0);
  }

  // Make only the next petal in line glow (or nothing, when not guided)
  function highlightNext() {
    for (var i = 0; i < petals.length; i++) {
      var isNext = isGuided() && i === picked;
      petals[i].classList.toggle("next", isNext);
      petals[i].parentNode.parentNode.classList.toggle("next", isNext);
    }
  }

  /* ---------- Build a fresh flower ---------- */
  function buildFlower() {
    round += 1;
    picked = 0;
    total = randomInt(MIN_PETALS, MAX_PETALS);
    petals = [];

    // Remove any petals left from the previous round
    var oldSlots = flower.querySelectorAll(".petal-slot");
    for (var i = 0; i < oldSlots.length; i++) {
      oldSlots[i].remove();
    }

    // Create the new petals, spaced evenly around the center
    for (var n = 0; n < total; n++) {
      var slot = document.createElement("div");
      slot.className = "petal-slot";

      var rot = document.createElement("div");
      rot.className = "petal-rot";
      rot.style.setProperty("--angle", (360 / total) * n + "deg");

      var petal = document.createElement("button");
      petal.type = "button";
      petal.className = "petal";
      petal.setAttribute("aria-label", "Pick petal " + (n + 1) + " of " + total);

      rot.appendChild(petal);
      slot.appendChild(rot);
      flower.appendChild(slot);

      attachPetal(slot, petal);
      petals.push(petal);
    }

    highlightNext();
  }

  function attachPetal(slot, petal) {
    petal.addEventListener("click", function (event) {
      pickPetal(slot, petal, event);
    });
  }

  /* ---------- Picking a petal ---------- */
  function pickPetal(slot, petal, event) {
    if (petal.disabled) return;

    // While guided, only the glowing petal works. Any other petal is ignored.
    if (isGuided() && petals[picked] !== petal) return;

    petal.disabled = true;

    picked += 1;
    var left = total - picked;
    var text = phraseFor(left);

    highlightNext();
    showPhrase(text);
    showCount(left);
    spawnHearts(petal, text === "Love me" ? 3 : 2);

    // Let the petal flutter away (random drift and spin)
    slot.style.setProperty("--dx", randomInt(-40, 40) + "px");
    slot.style.setProperty("--spin", randomInt(-120, 120) + "deg");
    slot.classList.add("falling");
    window.setTimeout(function () { slot.remove(); }, 850);

    // Keyboard users: move focus to the next petal so they can keep going
    if (event.detail === 0) {
      var next = flower.querySelector(".petal:not(:disabled)");
      if (next) next.focus();
    }

    // That was the last petal
    if (left === 0) {
      var thisRound = round;
      window.setTimeout(function () {
        if (thisRound === round) finish();
      }, 650);
    }
  }

  /* ---------- Text helpers ---------- */
  function showPhrase(text) {
    phraseEl.textContent = text;
    phraseEl.classList.toggle("yes", text === "Love me");
    phraseEl.classList.toggle("no", text === "Love me not");

    // Restart the little pop animation
    phraseEl.classList.remove("pop");
    void phraseEl.offsetWidth;
    phraseEl.classList.add("pop");
  }

  function showCount(left) {
    if (left > 0) {
      countEl.textContent = left + (left === 1 ? " petal left" : " petals left");
    } else {
      countEl.textContent = "";
    }
  }

  /* ---------- Floating hearts ---------- */
  function spawnHearts(fromElement, amount) {
    var rect = fromElement.getBoundingClientRect();
    var x = rect.left + rect.width / 2;
    var y = rect.top + rect.height * 0.3;

    for (var i = 0; i < amount; i++) {
      var heart = document.createElement("span");
      heart.className = "float-heart";
      heart.textContent = "\u2665\uFE0E";
      heart.style.left = x + randomInt(-14, 14) + "px";
      heart.style.top = y + "px";
      heart.style.setProperty("--dx", randomInt(-30, 30) + "px");
      heart.style.animationDelay = i * 0.12 + "s";
      document.body.appendChild(heart);

      window.setTimeout(removeElement.bind(null, heart), 1800);
    }
  }

  function removeElement(el) {
    el.remove();
  }

  /* ---------- The ending ---------- */
  function finish() {
    stage.classList.add("done");
    finalEl.hidden = false;
    resetBtn.textContent = "Play again";

    // A little burst of hearts from the middle of the flower
    var core = flower.querySelector(".core");
    spawnHearts(core, 6);
  }

  /* ---------- Restart ---------- */
  function restart() {
    stage.classList.remove("done");
    finalEl.hidden = true;
    resetBtn.textContent = "Start over";

    phraseEl.textContent = "Pick a petal";
    phraseEl.classList.remove("yes", "no", "pop");

    buildFlower();
    countEl.textContent = total + " petals";
  }

  resetBtn.addEventListener("click", restart);

  // Start the first round
  restart();
})();
