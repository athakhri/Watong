// ==========================================================================
// WATONG — Warung Tongkrongan
// Webcam CCTV (Cam 1 & Cam 2) + Optional Grup List + Open/Close Status
// ==========================================================================

let isWatongOpen = true;
let showGrupList = true;
let searchQuery = "";
let activePopupCam = null;
let activeFsCam = null;
let webcamStreams = { 1: null, 2: null };

let grups = [
  {
    id: 1,
    name: "Grup Kopi Malam",
    desc: "Nongkrong santai, ngopi bareng, dan ngobrol santai.",
    zone: "Area Utama",
    status: "SEDANG NONGKRONG",
    banner: "banner-purple",
    checkIn: "19:30"
  },
  {
    id: 2,
    name: "Grup Anak Kost",
    desc: "Cari Wi-Fi sambil nugas dan makan bareng.",
    zone: "Area Utama",
    status: "DISKUSI / MABAR",
    banner: "banner-purple",
    checkIn: "20:05"
  },
  {
    id: 3,
    name: "Grup Teras Santai",
    desc: "Duduk di area teras depan menikmati suasana malam.",
    zone: "Area Teras",
    status: "BARU DATANG",
    banner: "banner-emerald",
    checkIn: "20:40"
  }
];

const htmlEl = document.documentElement;
const themeToggle = document.getElementById("themeToggle");
const toggleOpenCloseBtn = document.getElementById("toggleOpenCloseBtn");
const navStatusBtnText = document.getElementById("navStatusBtnText");
const heroLiveStatus = document.getElementById("heroLiveStatus");
const heroStatusDot = document.getElementById("heroStatusDot");
const heroStatusText = document.getElementById("heroStatusText");
const closedBanner = document.getElementById("closedBanner");
const footerStatus = document.getElementById("footerStatus");

const grupListEl = document.getElementById("grupList");
const grupSearchEl = document.getElementById("grupSearch");
const toggleGrupVisibility = document.getElementById("toggleGrupVisibility");
const grupBoardWrap = document.getElementById("grupBoardWrap");
const grupHiddenNotice = document.getElementById("grupHiddenNotice");
const addGrupTopBtn = document.getElementById("addGrupTopBtn");
const addGrupBottomBtn = document.getElementById("addGrupBottomBtn");

const cctvPopupModal = document.getElementById("cctvPopupModal");
const popupCctvTitle = document.getElementById("popupCctvTitle");
const cctvFsOverlay = document.getElementById("cctvFullscreenOverlay");
const fsCamTitle = document.getElementById("fsCamTitle");

const checkinModal = document.getElementById("checkinModal");
const checkinForm = document.getElementById("checkinForm");

// ==========================================================================
// Theme Switcher (Purple & White <-> Purple & Dark)
// ==========================================================================
const savedTheme = localStorage.getItem("watong-theme") || "light";
htmlEl.setAttribute("data-theme", savedTheme);

themeToggle.addEventListener("click", () => {
  const next = htmlEl.getAttribute("data-theme") === "light" ? "dark" : "light";
  htmlEl.setAttribute("data-theme", next);
  localStorage.setItem("watong-theme", next);
});

// ==========================================================================
// Open / Close (Tutup & Tidak Menerima Tamu) Status Control
// ==========================================================================
function updateOpenCloseUI() {
  if (isWatongOpen) {
    heroLiveStatus.classList.remove("status-closed");
    heroStatusDot.classList.remove("closed");
    heroStatusText.textContent = "BUKA • Watong Menerima Tamu";
    closedBanner.hidden = true;
    navStatusBtnText.textContent = "Set Tutup";
    toggleOpenCloseBtn.classList.remove("is-closed");
    footerStatus.textContent = "Status: Buka (Menerima Tamu)";
    addGrupTopBtn.disabled = false;
    addGrupBottomBtn.disabled = false;
  } else {
    heroLiveStatus.classList.add("status-closed");
    heroStatusDot.classList.add("closed");
    heroStatusText.textContent = "TUTUP • Tidak Menerima Tamu";
    closedBanner.hidden = false;
    navStatusBtnText.textContent = "Set Buka";
    toggleOpenCloseBtn.classList.add("is-closed");
    footerStatus.textContent = "Status: Tutup (Tidak Menerima Tamu)";
    addGrupTopBtn.disabled = true;
    addGrupBottomBtn.disabled = true;
  }
}

toggleOpenCloseBtn.addEventListener("click", () => {
  isWatongOpen = !isWatongOpen;
  updateOpenCloseUI();
});

// ==========================================================================
// Optional Grup List Rendering (No capacity / individual headcount shown)
// ==========================================================================
function buildGrupInitials(name) {
  const clean = name.replace(/^Grup\s+/i, "").trim();
  const ch = clean.charAt(0).toUpperCase() || "G";
  return `<span class="stack-dot">${ch}</span><span class="stack-dot">•</span><span class="stack-dot">•</span>`;
}

function renderGrups() {
  const q = searchQuery.trim().toLowerCase();
  const filtered = grups.filter(
    (g) =>
      !q ||
      g.name.toLowerCase().includes(q) ||
      g.desc.toLowerCase().includes(q) ||
      g.zone.toLowerCase().includes(q)
  );

  if (filtered.length === 0) {
    grupListEl.innerHTML = `<div style="grid-column: 1 / -1; text-align: center; padding: 28px; color: var(--text-muted);">Belum ada grup yang diinput oleh pemilik Watong.</div>`;
    return;
  }

  grupListEl.innerHTML = filtered
    .map(
      (g) => `
      <article class="grup-card">
        <div class="grup-card-banner ${g.banner}">${g.status}</div>
        <div class="grup-card-body">
          <h3>${g.name}</h3>
          <p>${g.desc}</p>

          <div class="grup-mid-row">
            <div class="avatar-stack" title="${g.name}">
              ${buildGrupInitials(g.name)}
            </div>
            <span class="grup-status-badge">${g.zone}</span>
          </div>

          <div class="grup-card-footer">
            <span>🕒 Masuk ${g.checkIn}</span>
            <button type="button" class="btn-remove-grup" data-remove-grup="${g.id}">Hapus</button>
          </div>
        </div>
      </article>`
    )
    .join("");
}

toggleGrupVisibility.addEventListener("change", () => {
  showGrupList = toggleGrupVisibility.checked;
  grupBoardWrap.hidden = !showGrupList;
  grupHiddenNotice.hidden = showGrupList;
});

grupListEl.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-remove-grup]");
  if (!btn) return;
  const id = Number(btn.getAttribute("data-remove-grup"));
  grups = grups.filter((g) => g.id !== id);
  renderGrups();
});

grupSearchEl.addEventListener("input", (e) => {
  searchQuery = e.target.value;
  renderGrups();
});

// ==========================================================================
// Input Grup Modal
// ==========================================================================
function openCheckinModal() {
  if (!isWatongOpen) return;
  checkinModal.hidden = false;
  document.getElementById("grupNameInput").focus();
}

function closeCheckinModal() {
  checkinModal.hidden = true;
}

addGrupTopBtn.addEventListener("click", openCheckinModal);
addGrupBottomBtn.addEventListener("click", openCheckinModal);
document.getElementById("closeCheckinBtn").addEventListener("click", closeCheckinModal);
document.getElementById("cancelCheckinBtn").addEventListener("click", closeCheckinModal);

checkinForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const statusVal = document.getElementById("grupStatusInput").value;
  const bannerMap = {
    "SEDANG NONGKRONG": "banner-purple",
    "BARU DATANG": "banner-emerald",
    "DISKUSI / MABAR": "banner-amber"
  };
  const now = new Date();
  const timeStr = now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });

  grups.push({
    id: Date.now(),
    name: document.getElementById("grupNameInput").value.trim(),
    desc: document.getElementById("grupDescInput").value.trim(),
    zone: document.getElementById("grupZoneInput").value,
    status: statusVal,
    banner: bannerMap[statusVal] || "banner-purple",
    checkIn: timeStr
  });

  checkinForm.reset();
  closeCheckinModal();
  renderGrups();
});

// ==========================================================================
// Webcam Input for CAM 01 & CAM 02 + Fallback Canvas + Pop-Up + Fullscreen
// ==========================================================================
const startWebcamBtn = document.getElementById("startWebcamBtn");
const video1 = document.getElementById("webcamVideo1");
const video2 = document.getElementById("webcamVideo2");
const canvas1 = document.getElementById("cctvCanvas1");
const canvas2 = document.getElementById("cctvCanvas2");
const popupVideo = document.getElementById("popupWebcamVideo");
const popupCanvas = document.getElementById("cctvPopupCanvas");
const fsVideo = document.getElementById("fsWebcamVideo");
const fsCanvas = document.getElementById("cctvFsCanvas");

async function activateWebcams() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    alert("Browser tidak mendukung akses webcam.");
    return;
  }

  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const videoInputs = devices.filter((d) => d.kind === "videoinput");

    // Primary webcam stream for CAM 01
    const stream1 = await navigator.mediaDevices.getUserMedia({
      video: videoInputs[0]?.deviceId ? { deviceId: { exact: videoInputs[0].deviceId } } : true,
      audio: false
    });
    webcamStreams[1] = stream1;
    video1.srcObject = stream1;
    video1.hidden = false;
    canvas1.hidden = true;
    document.getElementById("cam1Badge").textContent = "CAM 01 • WEBCAM LIVE";
    document.getElementById("cam1Desc").textContent = "Webcam aktif — menampilkan siaran langsung Area Utama.";

    // Secondary webcam stream for CAM 02 (uses 2nd camera if available, else clones primary webcam as example)
    if (videoInputs.length > 1) {
      const stream2 = await navigator.mediaDevices.getUserMedia({
        video: { deviceId: { exact: videoInputs[1].deviceId } },
        audio: false
      });
      webcamStreams[2] = stream2;
    } else {
      webcamStreams[2] = stream1.clone();
    }
    video2.srcObject = webcamStreams[2];
    video2.hidden = false;
    canvas2.hidden = true;
    document.getElementById("cam2Badge").textContent = "CAM 02 • WEBCAM LIVE";
    document.getElementById("cam2Desc").textContent =
      videoInputs.length > 1
        ? "Webcam ke-2 aktif — menampilkan Area Teras."
        : "Contoh feed Webcam aktif — menampilkan Area Teras.";

    startWebcamBtn.textContent = "✓ Webcam Aktif";
    startWebcamBtn.classList.add("active");
  } catch (err) {
    alert("Izin webcam ditolak atau tidak ada webcam terdeteksi. Menampilkan mode standby.");
  }
}

startWebcamBtn.addEventListener("click", activateWebcams);

function drawStandbyScene(canvas, camIndex, tick) {
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#1a1233");
  grad.addColorStop(1, "#090612");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = "rgba(167, 139, 250, 0.14)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 8; i++) {
    const x = (w / 8) * i;
    ctx.beginPath();
    ctx.moveTo(w / 2 + (x - w / 2) * 0.45, h * 0.42);
    ctx.lineTo(x, h);
    ctx.stroke();
  }

  ctx.fillStyle = "rgba(245, 243, 255, 0.72)";
  ctx.font = "600 15px Plus Jakarta Sans, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`CAM 0${camIndex} — Klik "Aktifkan Webcam" untuk siaran langsung`, w / 2, h / 2);

  ctx.fillStyle = "rgba(255, 255, 255, 0.03)";
  const scanY = (tick * 2.2) % h;
  ctx.fillRect(0, scanY, w, 3);
}

let frameTick = 0;
function animateStandby() {
  frameTick++;
  if (!webcamStreams[1]) drawStandbyScene(canvas1, 1, frameTick);
  if (!webcamStreams[2]) drawStandbyScene(canvas2, 2, frameTick);
  if (activePopupCam && !cctvPopupModal.hidden && !webcamStreams[activePopupCam]) {
    drawStandbyScene(popupCanvas, activePopupCam, frameTick);
  }
  if (activeFsCam && !cctvFsOverlay.hidden && !webcamStreams[activeFsCam]) {
    drawStandbyScene(fsCanvas, activeFsCam, frameTick);
  }
  requestAnimationFrame(animateStandby);
}

function updateClock() {
  const now = new Date();
  const str =
    now.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    }) + " WIB";
  document.getElementById("cctvClock").textContent = str;
  document.getElementById("fsClock").textContent = str;
}

// Pop-Up Modal
function openPopup(cam) {
  activePopupCam = cam;
  popupCctvTitle.textContent = cam === 1 ? "CAM 01 — Angle Kamera 1" : "CAM 02 — Angle Kamera 2";
  if (webcamStreams[cam]) {
    popupVideo.srcObject = webcamStreams[cam];
    popupVideo.hidden = false;
    popupCanvas.hidden = true;
  } else {
    popupVideo.hidden = true;
    popupCanvas.hidden = false;
  }
  cctvPopupModal.hidden = false;
}

function closePopup() {
  cctvPopupModal.hidden = true;
  popupVideo.srcObject = null;
  activePopupCam = null;
}

document.querySelectorAll("[data-popup]").forEach((btn) => {
  btn.addEventListener("click", () => openPopup(Number(btn.getAttribute("data-popup"))));
});

document.getElementById("closePopupCctvBtn").addEventListener("click", closePopup);

document.getElementById("popupToFullscreenBtn").addEventListener("click", () => {
  const cam = activePopupCam || 1;
  closePopup();
  openFullscreenLandscape(cam);
});

// Fullscreen Landscape
async function openFullscreenLandscape(cam) {
  activeFsCam = cam;
  fsCamTitle.textContent =
    cam === 1 ? "CAM 01 — Angle Kamera 1 (Landscape)" : "CAM 02 — Angle Kamera 2 (Landscape)";

  if (webcamStreams[cam]) {
    fsVideo.srcObject = webcamStreams[cam];
    fsVideo.hidden = false;
    fsCanvas.hidden = true;
  } else {
    fsVideo.hidden = true;
    fsCanvas.hidden = false;
  }
  cctvFsOverlay.hidden = false;

  try {
    if (cctvFsOverlay.requestFullscreen) {
      await cctvFsOverlay.requestFullscreen();
    }
    if (screen.orientation && screen.orientation.lock) {
      await screen.orientation.lock("landscape").catch(() => {});
    }
  } catch {
    // Fallback overlay remains active
  }
}

async function exitFullscreenLandscape() {
  cctvFsOverlay.hidden = true;
  fsVideo.srcObject = null;
  activeFsCam = null;
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock();
  } catch {
    // Ignore
  }
}

document.querySelectorAll("[data-fullscreen]").forEach((btn) => {
  btn.addEventListener("click", () => openFullscreenLandscape(Number(btn.getAttribute("data-fullscreen"))));
});

document.getElementById("exitFullscreenBtn").addEventListener("click", exitFullscreenLandscape);

document.addEventListener("fullscreenchange", () => {
  if (!document.fullscreenElement && !cctvFsOverlay.hidden) {
    cctvFsOverlay.hidden = true;
    fsVideo.srcObject = null;
    activeFsCam = null;
  }
});

[cctvPopupModal, checkinModal].forEach((modal) => {
  modal.addEventListener("click", (e) => {
    if (e.target === modal) {
      modal.hidden = true;
      if (modal === cctvPopupModal) {
        popupVideo.srcObject = null;
        activePopupCam = null;
      }
    }
  });
});

// Init
updateOpenCloseUI();
renderGrups();
updateClock();
setInterval(updateClock, 1000);
animateStandby();
