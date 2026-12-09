// ========== 资源与基础状态 ==========
const MAPS = [
  { preview: "https://res.cloudinary.com/wrxwpknn/image/upload/v1796633607/map1.webp", bg: "https://res.cloudinary.com/wrxwpknn/image/upload/v1796742874/grass.webp", name: "地图一" },
  { preview: "https://res.cloudinary.com/wrxwpknn/image/upload/v1796632803/map2.webp", bg: "https://res.cloudinary.com/wrxwpknn/image/upload/v1796632770/jungle.webp", name: "地图二" }
];

let currentPage = "select"; // select / game
let currentMapIdx = 0;
let score = 0;
let bugs = [];
let swipeBaseX = null;
let fistFrames = 0;
let gameOver = false;

// DOM 元素
const video = document.getElementById("video");
const handCanvas = document.getElementById("handCanvas");
const handCtx = handCanvas.getContext("2d");
const selectPage = document.getElementById("selectPage");
const gamePage = document.getElementById("gamePage");
const selectMapImg = document.getElementById("selectMapImg");
const mapIndicator = document.getElementById("mapIndicator");
const gameBg = document.getElementById("gameBg");
const scoreBoard = document.getElementById("scoreBoard");
const gameCanvas = document.getElementById("gameCanvas");
const gameCtx = gameCanvas.getContext("2d");
const cursorCanvas = document.getElementById("cursorCanvas");
const cursorCtx = cursorCanvas.getContext("2d");
const modal = document.getElementById("modal");
const modalTitle = document.getElementById("modalTitle");

// 适配画布尺寸
function resizeCanvas() {
  handCanvas.width = 180;
  handCanvas.height = 140;
  gameCanvas.width = window.innerWidth;
  gameCanvas.height = window.innerHeight;
  cursorCanvas.width = window.innerWidth;
  cursorCanvas.height = window.innerHeight;
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

// ========== 页面切换 ==========
function showSelectPage() {
  currentPage = "select";
  gamePage.classList.remove("active");
  selectPage.classList.add("active");
  modal.classList.remove("show");
  updatePreview();
}

function updatePreview() {
  const map = MAPS[currentMapIdx];
  selectMapImg.src = map.preview;
  mapIndicator.textContent = map.name;
}

function startGame() {
  gameOver = false;
  score = 0;
  bugs = [];
  swipeBaseX = null;
  fistFrames = 0;
  modal.classList.remove("show");
  gameBg.src = MAPS[currentMapIdx].bg;
  scoreBoard.textContent = "分数：0";
  selectPage.classList.remove("active");
  gamePage.classList.add("active");
  currentPage = "game";
  // 开局生成一批虫子
  for (let i = 0; i < 10; i++) spawnBug();
  gameLoop();
}

function showResult(isWin) {
  gameOver = true;
  modalTitle.textContent = isWin ? "恭喜通关！" : "游戏失败";
  modal.classList.add("show");
}

// 按钮事件
document.getElementById("backMapBtn").onclick = () => {
  showSelectPage();
};
document.getElementById("retryBtn").onclick = () => {
  startGame();
};

// ========== 虫子逻辑 ==========
function spawnBug(forceType) {
  let type;
  if (forceType) {
    type = forceType;
  } else {
    type = Math.random() < 0.65 ? "pest" : "good"; // 害虫占比
  }
  bugs.push({
    x: Math.random() * gameCanvas.width,
    y: Math.random() * gameCanvas.height,
    r: 14 + Math.random() * 8,
    type: type,
    vx: (Math.random() - 0.5) * 2.2,
    vy: (Math.random() - 0.5) * 2.2,
    angle: Math.random() * Math.PI * 2,
    wing: Math.random() * Math.PI * 2
  });
}

function drawBugs() {
  gameCtx.clearRect(0, 0, gameCanvas.width, gameCanvas.height);
  bugs.forEach(bug => {
    // 移动 + 边缘反弹
    bug.x += bug.vx;
    bug.y += bug.vy;
    if (bug.x < bug.r) { bug.x = bug.r; bug.vx *= -1; }
    if (bug.x > gameCanvas.width - bug.r) { bug.x = gameCanvas.width - bug.r; bug.vx *= -1; }
    if (bug.y < bug.r) { bug.y = bug.r; bug.vy *= -1; }
    if (bug.y > gameCanvas.height - bug.r) { bug.y = gameCanvas.height - bug.r; bug.vy *= -1; }
    // 朝向速度方向，翅膀扇动
    bug.angle = Math.atan2(bug.vy, bug.vx);
    bug.wing += 0.35;

    const R = bug.r;
    const isPest = bug.type === "pest";
    const bodyColor = isPest ? "#c62828" : "#2e7d32";
    const darkColor = isPest ? "#7f1616" : "#1b4d22";

    gameCtx.save();
    gameCtx.translate(bug.x, bug.y);
    gameCtx.rotate(bug.angle);

    // 翅膀（半透明，随相位扇动）
    const wingOpen = 0.5 + Math.sin(bug.wing) * 0.4;
    gameCtx.fillStyle = "rgba(255,255,255,0.35)";
    gameCtx.beginPath();
    gameCtx.ellipse(-R * 0.2, -R * 0.9 * wingOpen, R * 0.55, R * 0.7, -0.5, 0, Math.PI * 2);
    gameCtx.fill();
    gameCtx.beginPath();
    gameCtx.ellipse(-R * 0.2, R * 0.9 * wingOpen, R * 0.55, R * 0.7, 0.5, 0, Math.PI * 2);
    gameCtx.fill();

    // 腿
    gameCtx.strokeStyle = darkColor;
    gameCtx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      gameCtx.beginPath();
      gameCtx.moveTo(i * R * 0.4, -R * 0.3);
      gameCtx.lineTo(i * R * 0.6, -R * 1.1);
      gameCtx.moveTo(i * R * 0.4, R * 0.3);
      gameCtx.lineTo(i * R * 0.6, R * 1.1);
      gameCtx.stroke();
    }

    // 身体（椭圆）
    gameCtx.beginPath();
    gameCtx.ellipse(0, 0, R, R * 0.75, 0, 0, Math.PI * 2);
    gameCtx.fillStyle = bodyColor;
    gameCtx.fill();
    gameCtx.strokeStyle = darkColor;
    gameCtx.lineWidth = 1.5;
    gameCtx.stroke();

    // 背甲条纹
    gameCtx.strokeStyle = darkColor;
    gameCtx.beginPath();
    gameCtx.moveTo(-R * 0.3, -R * 0.6);
    gameCtx.lineTo(-R * 0.3, R * 0.6);
    gameCtx.moveTo(R * 0.2, -R * 0.6);
    gameCtx.lineTo(R * 0.2, R * 0.6);
    gameCtx.stroke();

    // 头部
    gameCtx.beginPath();
    gameCtx.arc(R * 0.8, 0, R * 0.4, 0, Math.PI * 2);
    gameCtx.fillStyle = darkColor;
    gameCtx.fill();

    // 触角
    gameCtx.strokeStyle = darkColor;
    gameCtx.lineWidth = 2;
    gameCtx.beginPath();
    gameCtx.moveTo(R * 0.9, -R * 0.2);
    gameCtx.lineTo(R * 1.4, -R * 0.7);
    gameCtx.moveTo(R * 0.9, R * 0.2);
    gameCtx.lineTo(R * 1.4, R * 0.7);
    gameCtx.stroke();

    gameCtx.restore();
  });
}

function killCheck(tipX, tipY) {
  if (gameOver) return;
  bugs = bugs.filter(bug => {
    const dist = Math.hypot(bug.x - tipX, bug.y - tipY);
    if (dist < bug.r + 18) {
      score += bug.type === "pest" ? 1 : -1;
      scoreBoard.textContent = "分数：" + score;
      if (score < 0) showResult(false);
      else if (score >= 30) showResult(true);
      return false;
    }
    return true;
  });
}

function gameLoop() {
  if (currentPage !== "game" || gameOver) return;
  drawBugs();
  // 保持场上虫子数量，并保证始终有足够害虫
  const pestCount = bugs.filter(b => b.type === "pest").length;
  if (bugs.length < 10) {
    if (pestCount < 3) spawnBug("pest");
    else spawnBug();
  }
  requestAnimationFrame(gameLoop);
}

// ========== 手势识别 ==========
// 精确握拳判定：四指必须全部蜷曲——指尖缩回、到手腕距离不大于 PIP 关节到手腕距离
// 伸直的手指指尖离手腕明显更远，据此排除“伸手指/半张手”被误判成握拳
function isFist(landmarks) {
  const wrist = landmarks[0];
  // 四指：[指尖 tip, 第二关节 PIP, 指根 MCP]
  const fingers = [
    [8, 6, 5],
    [12, 10, 9],
    [16, 14, 13],
    [20, 18, 17]
  ];
  let folded = 0;
  fingers.forEach(([tip, pip]) => {
    const dTip = Math.hypot(
      landmarks[tip].x - wrist.x,
      landmarks[tip].y - wrist.y
    );
    const dPip = Math.hypot(
      landmarks[pip].x - wrist.x,
      landmarks[pip].y - wrist.y
    );
    // 蜷曲：指尖缩回掌心，离手腕不再比 PIP 关节远
    if (dTip <= dPip * 1.05) folded++;
  });
  return folded === 4;
}

function onHandResults(results) {
  handCtx.clearRect(0, 0, handCanvas.width, handCanvas.height);
  cursorCtx.clearRect(0, 0, cursorCanvas.width, cursorCanvas.height);
  if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
    swipeBaseX = null;
    fistFrames = 0;
    return;
  }
  const lm = results.multiHandLandmarks[0];

  // 映射到游戏画布坐标（视频镜像，x 翻转）
  const tip = lm[8];
  const canvasX = (1 - tip.x) * gameCanvas.width;
  const canvasY = tip.y * gameCanvas.height;

  // 小窗指尖点
  handCtx.beginPath();
  handCtx.arc((1 - tip.x) * 180, tip.y * 140, 6, 0, Math.PI * 2);
  handCtx.fillStyle = "#fff";
  handCtx.fill();

  const fist = isFist(lm);

  // 全屏光标：伸出食指=白色圆环，握拳=绿色圆环
  cursorCtx.beginPath();
  cursorCtx.arc(canvasX, canvasY, 18, 0, Math.PI * 2);
  cursorCtx.fillStyle = fist ? "rgba(67,160,71,0.25)" : "rgba(255,255,255,0.25)";
  cursorCtx.fill();
  cursorCtx.lineWidth = 3;
  cursorCtx.strokeStyle = fist ? "#43a047" : "#ffffff";
  cursorCtx.stroke();
  cursorCtx.beginPath();
  cursorCtx.arc(canvasX, canvasY, 5, 0, Math.PI * 2);
  cursorCtx.fillStyle = fist ? "#43a047" : "#ffffff";
  cursorCtx.fill();

  // ---- 选择页逻辑 ----
  if (currentPage === "select") {
    // 用镜像后的画面横坐标判断方向（和用户看到的左右一致）
    const viewX = 1 - tip.x;
    if (swipeBaseX === null) swipeBaseX = viewX;
    const dx = viewX - swipeBaseX;
    if (dx > 0.1) {
      // 画面向右滑 → 切到下一图
      if (currentMapIdx === 0) {
        currentMapIdx = 1;
        updatePreview();
      }
      swipeBaseX = viewX; // 触发后重置基准
    } else if (dx < -0.1) {
      // 画面向左滑 → 切回上一图
      if (currentMapIdx === 1) {
        currentMapIdx = 0;
        updatePreview();
      }
      swipeBaseX = viewX;
    }
    // 没达到阈值时不重置基准，让位移持续累计，避免每帧重置导致滑不动

    // 握拳确认进入：必须连续 8 帧保持握拳才触发，中途松手立即清零，避免误触
    if (fist) {
      fistFrames++;
      if (fistFrames >= 8) {
        fistFrames = 0;
        startGame();
      }
    } else {
      fistFrames = 0;
    }
  } else {
    killCheck(canvasX, canvasY);
  }
}

// 初始化摄像头 + MediaPipe
async function initHandTracking() {
  const hands = new Hands({
    locateFile: (file) => `https://fastly.jsdelivr.net/npm/@mediapipe/hands/${file}`
  });
  hands.setOptions({
    maxNumHands: 1,
    modelComplexity: 0,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5
  });
  hands.onResults(onHandResults);

  const camera = new Camera(video, {
    onFrame: async () => { await hands.send({ image: video }); },
    width: 640,
    height: 480
  });
  camera.start();
}

showSelectPage();
initHandTracking();
