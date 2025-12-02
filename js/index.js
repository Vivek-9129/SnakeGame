// js/index.js
// Integrated game startup with difficulty selection + start button.
// This is your original game engine code with small adjustments:
//  - game doesn't start until Start is clicked
//  - speed is set by difficulty
//  - Start resets game state and allows audio to play (user gesture)

document.addEventListener('DOMContentLoaded', () => {
  // DOM refs
  const board = document.getElementById('board');
  const scoreBox = document.getElementById('scoreBox');
  const hiscoreBox = document.getElementById('hiscoreBox');
  const controlsPanel = document.getElementById('controlsPanel');
  const startBtn = document.getElementById('startBtn');

  // Sounds (ensure files exist at this path)
  const foodSound = new Audio('music/food.mp3');
  const gameOverSound = new Audio('music/gameover.mp3');
  const moveSound = new Audio('music/move.mp3');
  const musicSound = new Audio('music/music.mp3');
  musicSound.loop = true;

  // Game state variables (initial)
  let inputDir = {x:0, y:0};
  let speed = 5;                // ticks per second (will be set by difficulty)
  let score = 0;
  let lastPaintTime = 0;
  let snakeArr = [{x:13,y:15}];
  let food = {x:6, y:7};
  let hiscoreval = 0;
  let gameRunning = false;      // game starts only after Start button pressed

  // Difficulty mapping (ticks per second)
  const speedMap = {
    'easy': 6,
    'medium': 10,
    'fast': 15
  };
  let selectedDifficulty = 'easy';

  // load hiscore
  const saved = localStorage.getItem("hiscore");
  if (saved === null) {
    hiscoreval = 0;
    localStorage.setItem("hiscore", JSON.stringify(hiscoreval));
  } else {
    hiscoreval = JSON.parse(saved);
    hiscoreBox.innerHTML = "HiScore: " + hiscoreval;
  }

  // wire up difficulty radio buttons
  document.querySelectorAll('input[name="difficulty"]').forEach(r => {
    r.addEventListener('change', (e) => {
      selectedDifficulty = e.target.value;
      startBtn.textContent = `Start Game (${capitalize(selectedDifficulty)})`;
    });
  });

  // Start button: hide controls, show board, set speed and start game loop
  startBtn.addEventListener('click', () => {
    // set actual game speed before starting
    speed = speedMap[selectedDifficulty] || speedMap.medium;

    // hide controls, show board
    controlsPanel.style.display = 'none';
    board.style.display = 'grid';

    // ensure board grid template (your engine expects 18x18)
    board.style.gridTemplateRows = 'repeat(18, 1fr)';
    board.style.gridTemplateColumns = 'repeat(18, 1fr)';

    // reset & initialize game state
    resetGameState();

    // attempt to play music (user gesture allows autoplay)
    musicSound.play().catch(()=>{/* ignore autoplay errors */});

    // mark running and start RAF loop
    gameRunning = true;
    lastPaintTime = 0; // reset timing so first frame draws immediately
    window.requestAnimationFrame(main);
  });

  // helper: capitalize
  function capitalize(s){ return s.charAt(0).toUpperCase() + s.slice(1); }

  // Reset game state to initial positions
  function resetGameState(){
    inputDir = {x:0, y:0};
    score = 0;
    scoreBox.innerHTML = "Score: " + score;
    snakeArr = [{x:13,y:15}];
    // pick random food
    let a = 2, b = 16;
    food = {x: Math.round(a + (b-a) * Math.random()), y: Math.round(a + (b-a) * Math.random())};
  }

  // Main rendering loop (same concept as original)
  function main(ctime) {
    if(!gameRunning) return; // in case stopped
    window.requestAnimationFrame(main);
    if((ctime - lastPaintTime)/1000 < 1/speed) {
      return;
    }
    lastPaintTime = ctime;
    gameEngine();
  }

  // collision detection (same as your original)
  function isCollide(snake) {
    // If you bump into yourself 
    for (let i = 1; i < snake.length; i++) {
        if(snake[i].x === snake[0].x && snake[i].y === snake[0].y){
            return true;
        }
    }
    // If you bump into the wall
    if(snake[0].x >= 18 || snake[0].x <=0 || snake[0].y >= 18 || snake[0].y <=0){
        return true;
    }      
    return false;
  }

  // game engine (based on your original code)
  function gameEngine(){
    // Part 1: Updating the snake array & Food
    if(isCollide(snakeArr)){
        gameOverSound.play();
        musicSound.pause();
        inputDir =  {x: 0, y: 0}; 
        alert("Game Over. Press any key to play again!");
        snakeArr = [{x: 13, y: 15}];
        musicSound.play().catch(()=>{});
        score = 0; 
        scoreBox.innerHTML = "Score: " + score;
        return;
    }

    // If you have eaten the food, increment the score and regenerate the food
    if(snakeArr[0].y === food.y && snakeArr[0].x ===food.x){
        foodSound.play();
        score += 1;
        if(score>hiscoreval){
            hiscoreval = score;
            localStorage.setItem("hiscore", JSON.stringify(hiscoreval));
            hiscoreBox.innerHTML = "HiScore: " + hiscoreval;
        }
        scoreBox.innerHTML = "Score: " + score;
        snakeArr.unshift({x: snakeArr[0].x + inputDir.x, y: snakeArr[0].y + inputDir.y});
        let a = 2;
        let b = 16;
        food = {x: Math.round(a + (b-a)* Math.random()), y: Math.round(a + (b-a)* Math.random())}
    }

    // Moving the snake
    for (let i = snakeArr.length - 2; i>=0; i--) { 
        snakeArr[i+1] = {...snakeArr[i]};
    }
    snakeArr[0].x += inputDir.x;
    snakeArr[0].y += inputDir.y;

    // Part 2: Display the snake and Food
    board.innerHTML = "";
    snakeArr.forEach((e, index)=>{
        const snakeElement = document.createElement('div');
        snakeElement.style.gridRowStart = e.y;
        snakeElement.style.gridColumnStart = e.x;
        if(index === 0){
            snakeElement.classList.add('head');
        } else {
            snakeElement.classList.add('snake');
        }
        board.appendChild(snakeElement);
    });

    // Display the food
    const foodElement = document.createElement('div');
    foodElement.style.gridRowStart = food.y;
    foodElement.style.gridColumnStart = food.x;
    foodElement.classList.add('food');
    board.appendChild(foodElement);
  }

  /* Key controls: keep the same behavior, but only effective once game started.
     We still listen for keys, and initial arrow press starts movement.
  */
  window.addEventListener('keydown', e => {
    // allow play-on-first-key if board is visible
    if(!gameRunning) return;

    // start movement on key press if currently stationary
    if(inputDir.x === 0 && inputDir.y === 0) {
      inputDir = {x: 0, y: 1}; // start moving downwards by default
    }
    moveSound.play();

    switch (e.key) {
      case "ArrowUp":
        inputDir.x = 0; inputDir.y = -1;
        break;
      case "ArrowDown":
        inputDir.x = 0; inputDir.y = 1;
        break;
      case "ArrowLeft":
        inputDir.x = -1; inputDir.y = 0;
        break;
      case "ArrowRight":
        inputDir.x = 1; inputDir.y = 0;
        break;
      default:
        break;
    }
  });

}); // DOMContentLoaded
