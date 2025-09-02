/* Detona Ralph - engine.js
   🔨🤖🔧 by HTML + CSS + Javascript
*/
(() => {
  "use strict";

  // ---------- state ----------
  const state = {
    view: {
      squares: Array.from(document.querySelectorAll(".square")),
      scoreEl: document.getElementById("score"),
      livesEl: document.getElementById("lives"),
      timeEl: document.getElementById("time-left"),
      startBtn: document.getElementById("start-button"),
      resetBtn: document.getElementById("reset-button"),
    },
    values: {
      score: 0,
      lives: 3,
      time: 60,              // segundos
      running: false,
      enemyIndex: -1,
      moveMs: 900,           // velocidade inicial
      moveTimer: null,
      tickTimer: null,
      minMoveMs: 350,        // limite superior da dificuldade
      speedStep: 50,         // quanto acelera a cada "degrau"
      speedEvery: 5,         // acelera a cada X pontos
      audioCtx: null
    }
  };

  // ---------- util ----------
  const rand = (n) => Math.floor(Math.random() * n);

  function setText(el, v){ el.textContent = String(v); }

  function enableBoard(enabled){
    state.view.squares.forEach(sq => {
      sq.disabled = !enabled;
      sq.setAttribute("tabindex", enabled ? "0" : "-1");
    });
  }

  function beep(type = "hit"){
    try {
      if (!state.values.audioCtx) {
        state.values.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      }
      const ctx = state.values.audioCtx;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.connect(g).connect(ctx.destination);

      if (type === "hit") { o.frequency.value = 880; g.gain.value = 0.03; }
      else if (type === "miss") { o.frequency.value = 220; g.gain.value = 0.025; }
      else { o.frequency.value = 120; g.gain.value = 0.035; }

      o.type = "square";
      o.start();
      setTimeout(() => { o.stop(); }, 120);
    } catch { /* sem áudio, sem crise */ }
  }

  // ---------- core mechanics ----------
  function placeEnemy() {
    // limpa anterior
    if (state.values.enemyIndex >= 0) {
      state.view.squares[state.values.enemyIndex].classList.remove("enemy");
    }
    // escolhe diferente do anterior
    let idx;
    do { idx = rand(state.view.squares.length); }
    while (idx === state.values.enemyIndex);

    state.values.enemyIndex = idx;
    state.view.squares[idx].classList.add("enemy");
  }

  function moveEnemyLoop() {
    clearInterval(state.values.moveTimer);
    state.values.moveTimer = setInterval(() => {
      if (!state.values.running) return;
      placeEnemy();
    }, state.values.moveMs);
  }

  function countdownLoop() {
    clearInterval(state.values.tickTimer);
    state.values.tickTimer = setInterval(() => {
      if (!state.values.running) return;
      state.values.time -= 1;
      setText(state.view.timeEl, state.values.time);
      if (state.values.time <= 0) {
        endGame("time");
      }
    }, 1000);
  }

  function addScore(amt=1){
    state.values.score += amt;
    setText(state.view.scoreEl, state.values.score);

    // acelera gradualmente
    if (state.values.score % state.values.speedEvery === 0) {
      state.values.moveMs = Math.max(state.values.minMoveMs, state.values.moveMs - state.values.speedStep);
      moveEnemyLoop(); // reinicia intervalo com a nova velocidade
    }
  }

  function loseLife(amt=1){
    state.values.lives = Math.max(0, state.values.lives - amt);
    setText(state.view.livesEl, state.values.lives);
    if (state.values.lives <= 0) endGame("lives");
  }

  function handleSquareClick(e){
    if (!state.values.running) return;
    const sq = e.currentTarget;

    if (sq.classList.contains("enemy")) {
      // ACERTO
      sq.classList.add("hit");
      beep("hit");
      addScore(1);
      // respawna instantaneamente pra manter o ritmo
      placeEnemy();
      setTimeout(() => sq.classList.remove("hit"), 180);
    } else {
      // ERRO
      sq.classList.add("miss");
      beep("miss");
      loseLife(1);
      setTimeout(() => sq.classList.remove("miss"), 200);
    }
  }

  // ---------- game lifecycle ----------
  function startGame(){
    if (state.values.running) return;

    // reset parcial se for primeira vez
    if (Number(state.view.timeEl.textContent) <= 0 || Number(state.view.livesEl.textContent) <= 0) {
      hardReset();
    }

    state.values.running = true;
    state.view.startBtn.disabled = true;
    state.view.resetBtn.disabled = false;
    enableBoard(true);

    placeEnemy();
    moveEnemyLoop();
    countdownLoop();
  }

  function hardReset(){
    // limpar timers
    clearInterval(state.values.moveTimer);
    clearInterval(state.values.tickTimer);

    // reset valores
    state.values.running = false;
    state.values.score = 0;
    state.values.lives = 3;
    state.values.time = 60;
    state.values.moveMs = 900;

    // UI
    setText(state.view.scoreEl, state.values.score);
    setText(state.view.livesEl, state.values.lives);
    setText(state.view.timeEl, state.values.time);

    // limpar classes
    state.view.squares.forEach(sq => sq.classList.remove("enemy","hit","miss"));

    state.values.enemyIndex = -1;
    enableBoard(false);

    state.view.startBtn.disabled = false;
    state.view.resetBtn.disabled = true;
  }

  function endGame(reason){
    if (!state.values.running) return;
    state.values.running = false;

    clearInterval(state.values.moveTimer);
    clearInterval(state.values.tickTimer);
    enableBoard(false);

    // tira o inimigo
    if (state.values.enemyIndex >= 0) {
      state.view.squares[state.values.enemyIndex].classList.remove("enemy");
    }

    // feedback
    const msg =
      reason === "time"  ? "⏳ Tempo esgotado!" :
      reason === "lives" ? "💀 Você perdeu todas as vidas!" :
      "Fim de jogo!";
    beep("end");

    setTimeout(() => {
      alert(`${msg}\n\nPontuação final: ${state.values.score}`);
    }, 50);

    state.view.startBtn.disabled = false;
    state.view.resetBtn.disabled = false;
  }

  // ---------- init ----------
  function bindEvents(){
    state.view.squares.forEach(sq => sq.addEventListener("click", handleSquareClick));
    state.view.startBtn.addEventListener("click", startGame);
    state.view.resetBtn.addEventListener("click", hardReset);

    // acessibilidade: espaço/enter = clique
    state.view.squares.forEach(sq => {
      sq.addEventListener("keydown", (e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          sq.click();
        }
      });
    });
  }

  function init(){
    bindEvents();
    hardReset(); // estado inicial da UI
  }

  // go!
  init();
})();
