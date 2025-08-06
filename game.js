// game.js

let bird, base, message, pipesContainer, background, gameOverMessage;
let birdTop = 200;
let gravityInterval, flapInterval, pipeInterval, collisionInterval;
let gameStarted = false;
let isGameOver = false;
let score = 0;
let highScore = localStorage.getItem("flappyHighScore") || 0;
let turn = 0;
const gravitySpeed = 2; // px per tick
const jumpHeight = 45;  // px
let isAudioEnabled = true;

window.onload = () => {
  bird = document.getElementById("bird");
  base = document.getElementById("base");
  message = document.getElementById("message");
  pipesContainer = document.getElementById("pipes-container");
  background = document.getElementById("background-layer");

  showStartMessage();

  document.addEventListener("keydown", (e) => {
    if (e.code === "Space") handleUserInput();
  });

  message.addEventListener("click", handleUserInput); 
};

const flapSound = new Audio("./flappy-bird-assets-master/audio/wing.wav");
const pointSound = new Audio("./flappy-bird-assets-master/audio/point.wav");
const hitSound = new Audio("./flappy-bird-assets-master/audio/hit.wav");
const dieSound = new Audio("./flappy-bird-assets-master/audio/die.wav");

// Global pipe & bird image path
let pipeSprite = "./flappy-bird-assets-master/sprites/pipe-green.png";
let birdColor = "blue"; // can be red, yellow, blue

function updateBirdSprite() {
  bird.src = `./flappy-bird-assets-master/sprites/${birdColor}bird-midflap.png`;
}

function updateBackground(bgFile) {
  background.style.backgroundImage = `url("./flappy-bird-assets-master/sprites/${bgFile}")`;
}

// Open/close settings
document.getElementById("settings-btn").onclick = () => {
  document.getElementById("settings-menu").style.display = "block";
};

document.getElementById("close-settings").onclick = () => {
  document.getElementById("settings-menu").style.display = "none";
};

// Dropdown handlers
document.getElementById("bg-select").onchange = (e) => {
  updateBackground(e.target.value);
};

document.getElementById("toggle-audio").onclick = () => {
  isAudioEnabled = !isAudioEnabled;
  document.getElementById("toggle-audio").textContent = isAudioEnabled ? "Mute Audio" : "Unmute Audio";
};

document.getElementById("pipe-select").onchange = (e) => {
  pipeSprite = e.target.value;
  const pipes = document.querySelectorAll(".pipe");
  pipes.forEach((pipe) => {
    pipe.src = pipeSprite;
  });
};

document.getElementById("bird-select").onchange = (e) => {
  birdColor = e.target.value;
  updateBirdSprite();
};

function getRemPixels() {
  return parseFloat(getComputedStyle(document.documentElement).fontSize);
}

function showStartMessage() {
  message.style.display = "block";
  resetGame();
}

function handleUserInput() {
  if (!gameStarted) {
    startGame();
  } else if (!isGameOver) {
    birdJump();
  }
}

function startGame() {
  gameStarted = true;
  message.style.display = "none";
  bird.style.visibility = "unset";
  document.addEventListener("click", handleUserInput); 
  startGravity();
  startFlap();
  startPipeGeneration();
  startCollisionCheck();
}

function startGravity() {
  gravityInterval = setInterval(() => {
    const baseTop = base.getBoundingClientRect().top;
    const birdRect = bird.getBoundingClientRect();
    if (birdRect.bottom + birdRect.height + gravitySpeed < baseTop) {
      birdTop += gravitySpeed;
      bird.style.top = birdTop + "px";
    } else {
      gameOver();
    }
  }, 20);
}

function birdJump() {
  if (isAudioEnabled) {
    flapSound.currentTime = 0; // rewind to start so it can play again fast
    flapSound.play();
  };
  birdTop = Math.max(0, birdTop - jumpHeight);
  bird.style.top = birdTop + "px";
}

function startFlap() {
  const frames = [
    `./flappy-bird-assets-master/sprites/${birdColor}bird-midflap.png`,
    `./flappy-bird-assets-master/sprites/${birdColor}bird-upflap.png`,
    `./flappy-bird-assets-master/sprites/${birdColor}bird-midflap.png`,
    `./flappy-bird-assets-master/sprites/${birdColor}bird-downflap.png`,
    `./flappy-bird-assets-master/sprites/${birdColor}bird-midflap.png`
  ];
  let frameIndex = 0;

  flapInterval = setInterval(() => {
    bird.src = frames[frameIndex];
    frameIndex = (frameIndex + 1) % frames.length;
  }, 110);
}

function startPipeGeneration() {
  let currentDelay = 2000;         // Start delay in ms
  const minDelay = 900;            // Minimum delay allowed
  const delayStep = 20;            // How much delay reduces per step

  function generatePipe() {
    if (isGameOver) return;

    const pipeGap = window.innerHeight * 0.25;
    const topHeight = Math.floor(Math.random() * (window.innerHeight * 0.35)) + window.innerHeight * 0.1;
    const bottomHeight = window.innerHeight - topHeight - pipeGap;

    const topPipe = document.createElement("img");
    topPipe.src = pipeSprite;
    topPipe.className = "pipe top";
    topPipe.style.top = "0px";
    topPipe.style.height = `${topHeight}px`;
    topPipe.style.right = "0";
    topPipe.style.animation = "movePipe 5s linear forwards";

    const bottomPipe = document.createElement("img");
    bottomPipe.src = pipeSprite;
    bottomPipe.className = "pipe bottom";
    bottomPipe.style.bottom = "0px";
    bottomPipe.style.height = `${bottomHeight}px`;
    bottomPipe.style.right = "0";
    bottomPipe.style.animation = "movePipe 5s linear forwards";

    pipesContainer.appendChild(topPipe);
    pipesContainer.appendChild(bottomPipe);

    topPipe.dataset.scored = "false";
    bottomPipe.dataset.scored = "false";

    // Make it harder: reduce delay gradually
    currentDelay = Math.max(minDelay, currentDelay - delayStep);

    // Schedule next pipe
    pipeInterval = setTimeout(generatePipe, currentDelay);
  }

  generatePipe(); // Start the loop
}

function startCollisionCheck() {
  collisionInterval = setInterval(() => {
    const birdRect = bird.getBoundingClientRect();
    const pipes = document.querySelectorAll(".pipe");

    pipes.forEach((pipe) => {
      const pipeRect = pipe.getBoundingClientRect();

      // Remove pipe if off screen
      if (pipeRect.right < 0) {
        pipe.remove();
      }

      // Score if bird passes pipe
      if (
        pipe.classList.contains("top") &&
        pipe.dataset.scored === "false" &&
        birdRect.left > pipeRect.right
      ) {
        score++;
        pipe.dataset.scored = "true";
        updateScore();
      }

      // Collision
      if (
        birdRect.left < pipeRect.right &&
        birdRect.right > pipeRect.left &&
        birdRect.top < pipeRect.bottom &&
        birdRect.bottom > pipeRect.top
      ) {
        if (isAudioEnabled) {
          hitSound.currentTime = 0;
          hitSound.play();
        };        
        gameOver();
      }
    });
  }, 30);
}

function updateScore() {
  const scoreContainer = document.getElementById("score-images");
  scoreContainer.innerHTML = ""; // Clear previous digits
  if (isAudioEnabled) {
    pointSound.currentTime = 0;
    pointSound.play();
  };  

  const digits = score.toString().split("");
  digits.forEach(d => {
    const digitImg = document.createElement("img");
    digitImg.src = `./flappy-bird-assets-master/sprites/${d}.png`;
    digitImg.alt = d;
    scoreContainer.appendChild(digitImg);
  });
}

function gameOver() {
  if (isGameOver) return;
  isGameOver = true;

  clearInterval(gravityInterval);
  clearInterval(flapInterval);
  clearInterval(pipeInterval);
  clearInterval(collisionInterval);

  // Pause all pipes at current position
  const pipes = document.querySelectorAll(".pipe");
  pipes.forEach(pipe => {
    const computedStyle = window.getComputedStyle(pipe);
    const currentRight = computedStyle.getPropertyValue("right");

    pipe.style.animation = "none"; // stop animation
    pipe.style.right = currentRight; // fix its current position
    pipe.style.position = "absolute";
  });

  if (score > highScore) {
    highScore = score;
    localStorage.setItem("flappyHighScore", highScore);
  }

  // Drop bird fast to base
  const dropInterval = setInterval(() => {
    const baseTop = base.getBoundingClientRect().top;
    const birdRect = bird.getBoundingClientRect();
    if (birdTop + birdRect.height + 5 < baseTop) {
      birdTop += 10;
      bird.style.top = birdTop + "px";
    } else {
      clearInterval(dropInterval);
    }
  }, 20);

  if (isAudioEnabled) {
    dieSound.currentTime = 0;
    dieSound.play();
  };  

  // Show game over message
  showGameOverUI();
}

function showGameOverUI() {
  const msg = document.createElement("div");
  msg.innerHTML = `
    <div style="
      position: absolute; 
      top: 30%; 
      left: 50%; 
      transform: translateX(-50%);
      text-align: center; 
      z-index: 6; 
      color: white;
      font-size: 26px; 
      font-weight: bold;
      background: rgba(0, 0, 0, 0.6); 
      padding: 20px;
      border-radius: 10px;">
      <img src="./flappy-bird-assets-master/sprites/gameover.png" alt="Game Over" />
      <div>Your Score: ${score}</div>
      <div>High Score: ${highScore}</div>
      <button id="replay" style="margin-top: 10px; padding: 10px 20px; font-size: 16px; cursor: pointer;">Replay</button>
    </div>
  `;
  document.body.appendChild(msg);

  document.getElementById("replay").onclick = () => {
    msg.remove();
    resetGame();
  };
}

function resetGame() {
  score = 0;
  isGameOver = false;
  gameStarted = false;
  birdTop = 200;
  bird.style.top = birdTop + "px";
  pipesContainer.innerHTML = "";

  const scoreContainer = document.getElementById("score-images").querySelectorAll("img");
  scoreContainer.forEach((scoreImg) => {
    scoreImg.remove();
  });
}
