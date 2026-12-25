/* =========================================================
   AquaEx — Uygulama Mantığı, Rol Yönetimi & Canvas Motoru
   MBIL 211 Final Sürümü (v200)
   ========================================================= */

const SCHEMA_VERSION = "aquaex_v200_roles_2026";
const ADMIN_EMAIL = "admin@aquaex.tr";
// Güvenlik: Parolayı açık metin olarak koda YAZMA.
// Canlıya almadan önce aşağıda anlatılan DevTools komutuyla SHA-256 hash'ini üretip buraya yapıştır.
const ADMIN_PASS_SHA256 = "f0f14bb981e7d19795c9b386193e020ffbcee2695eac6f45d120254c4b2eac24";
const DEMO_HOBICI_EMAIL = "hobici@aquaex.tr";

const STORAGE_KEYS = {
    schema: "aquaex_schema_v",
    theme: "aquaex_theme",
    listings: "aquaex_listings",
    offers: "aquaex_offers",
    questions: "aquaex_questions",
    users: "aquaex_users",
    session: "aquaex_session",
    favorites: "aquaex_favorites",
    photos: "aquaex_user_custom_photos"
};

function safeGetStorage(key) {
    try { return localStorage.getItem(key); } catch { return null; }
}

function safeSetStorage(key, value) {
    try {
        localStorage.setItem(key, value);
        return true;
    } catch {
        return false;
    }
}

function safeRemoveStorage(key) {
    try { localStorage.removeItem(key); } catch {}
}

function escAttr(str) {
    return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

async function sha256Hex(text) {
    if (!window.crypto || !window.crypto.subtle) {
        return null;
    }
    const data = new TextEncoder().encode(String(text));
    const buf = await window.crypto.subtle.digest("SHA-256", data);
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
}

function nowTimeStr() {
    return new Date().toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
}

function parseNumericPrice(priceStr, fallback = 0) {
    const clean = String(priceStr || "").replace(/\./g, "").replace(/,/g, "");
    const match = clean.match(/\d+/);
    return match ? parseInt(match[0], 10) : fallback;
}

if (safeGetStorage(STORAGE_KEYS.schema) !== SCHEMA_VERSION) {
    safeSetStorage(STORAGE_KEYS.schema, SCHEMA_VERSION);
    safeRemoveStorage(STORAGE_KEYS.listings);
    safeRemoveStorage(STORAGE_KEYS.offers);
    safeRemoveStorage(STORAGE_KEYS.questions);
    safeRemoveStorage(STORAGE_KEYS.users);
    safeRemoveStorage(STORAGE_KEYS.session);
}

// =========================================================
// HTML5 CANVAS İLE HER İLANA ÖZEL CANLI GÖRSEL ÜRETİCİ
// =========================================================
function generateListingCanvasImage(speciesKey, bg1, bg2, accent, label, badgeText) {
    const canvas = document.createElement("canvas");
    canvas.width = 560;
    canvas.height = 322;
    const ctx = canvas.getContext("2d");
    ctx.scale(0.7, 0.7);

    const bgGrad = ctx.createLinearGradient(0, 0, 800, 460);
    bgGrad.addColorStop(0, bg1);
    bgGrad.addColorStop(1, bg2);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 800, 460);

    const glow = ctx.createRadialGradient(400, 225, 20, 400, 225, 290);
    glow.addColorStop(0, accent + "44");
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 800, 460);

    ctx.save();
    for (let i = 0; i < 4; i++) {
        const rayGrad = ctx.createLinearGradient(140 + i * 160, 0, 220 + i * 160, 320);
        rayGrad.addColorStop(0, "rgba(186, 230, 253, 0.14)");
        rayGrad.addColorStop(1, "rgba(186, 230, 253, 0)");
        ctx.fillStyle = rayGrad;
        ctx.beginPath();
        ctx.moveTo(110 + i * 165, 0);
        ctx.lineTo(185 + i * 165, 0);
        ctx.lineTo(295 + i * 165, 340);
        ctx.lineTo(185 + i * 165, 340);
        ctx.closePath();
        ctx.fill();
    }
    ctx.restore();

    ctx.fillStyle = "rgba(3, 12, 20, 0.45)";
    ctx.beginPath();
    ctx.moveTo(0, 370);
    ctx.quadraticCurveTo(220, 338, 420, 365);
    ctx.quadraticCurveTo(620, 390, 800, 355);
    ctx.lineTo(800, 460);
    ctx.lineTo(0, 460);
    ctx.closePath();
    ctx.fill();

    const bubbles = [[110, 130, 8], [135, 95, 5], [685, 115, 10], [655, 155, 6], [210, 80, 4], [590, 85, 5]];
    bubbles.forEach(([bx, by, br]) => {
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(186, 230, 253, 0.22)";
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
    });

    drawSpeciesMotif(ctx, speciesKey, accent);

    ctx.fillStyle = "rgba(4, 16, 26, 0.75)";
    roundRect(ctx, 28, 26, 265, 34, 10);
    ctx.fill();
    ctx.strokeStyle = "rgba(103, 232, 249, 0.4)";
    ctx.lineWidth = 1.3;
    ctx.stroke();

    ctx.fillStyle = "#67e8f9";
    ctx.font = "700 14px monospace";
    ctx.textAlign = "left";
    ctx.fillText(badgeText, 42, 48);

    ctx.fillStyle = "rgba(4, 16, 26, 0.78)";
    roundRect(ctx, 120, 380, 560, 46, 12);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
    ctx.stroke();

    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 20px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(String(label || "").slice(0, 36), 400, 410);

    return canvas.toDataURL("image/jpeg", 0.86);
}

function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
}

function drawSpeciesMotif(ctx, key, accent) {
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (key === "shrimpBlue" || key === "shrimpRed") {
        const isRed = key === "shrimpRed";
        ctx.fillStyle = isRed ? "#ef4444" : "#2563eb";
        ctx.beginPath();
        ctx.moveTo(235, 235);
        ctx.quadraticCurveTo(320, 175, 435, 198);
        ctx.quadraticCurveTo(515, 215, 565, 258);
        ctx.lineTo(600, 238);
        ctx.lineTo(588, 272);
        ctx.lineTo(608, 294);
        ctx.lineTo(558, 282);
        ctx.quadraticCurveTo(490, 248, 415, 238);
        ctx.quadraticCurveTo(325, 228, 255, 266);
        ctx.closePath();
        ctx.fill();

        if (isRed) {
            ctx.fillStyle = "rgba(255,255,255,0.92)";
            roundRect(ctx, 318, 190, 24, 48, 8); ctx.fill();
            roundRect(ctx, 388, 195, 24, 46, 8); ctx.fill();
            roundRect(ctx, 458, 208, 22, 42, 8); ctx.fill();
        }
        ctx.strokeStyle = isRed ? "#fca5a5" : "#67e8f9";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(235, 235); ctx.quadraticCurveTo(165, 195, 105, 215);
        ctx.moveTo(235, 242); ctx.quadraticCurveTo(160, 225, 100, 250);
        ctx.moveTo(330, 238); ctx.lineTo(318, 280);
        ctx.moveTo(365, 236); ctx.lineTo(355, 280);
        ctx.moveTo(400, 238); ctx.lineTo(392, 280);
        ctx.stroke();

        ctx.fillStyle = "#091118";
        ctx.beginPath(); ctx.arc(265, 228, 5, 0, Math.PI * 2); ctx.fill();
    } else if (key === "goldfish") {
        ctx.fillStyle = "#fb923c";
        ctx.beginPath();
        ctx.moveTo(465, 222);
        ctx.quadraticCurveTo(560, 145, 592, 185);
        ctx.quadraticCurveTo(548, 232, 592, 292);
        ctx.quadraticCurveTo(545, 322, 465, 250);
        ctx.fill();

        ctx.fillStyle = "#f97316";
        ctx.beginPath(); ctx.ellipse(385, 235, 88, 62, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(254, 215, 170, 0.5)";
        ctx.beginPath(); ctx.ellipse(395, 246, 66, 40, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.beginPath(); ctx.arc(325, 222, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#091118";
        ctx.beginPath(); ctx.arc(323, 222, 5, 0, Math.PI * 2); ctx.fill();
    } else if (key === "betta") {
        ctx.fillStyle = "rgba(239, 68, 68, 0.85)";
        ctx.beginPath();
        ctx.moveTo(400, 230);
        ctx.quadraticCurveTo(525, 120, 565, 230);
        ctx.quadraticCurveTo(525, 340, 400, 230);
        ctx.fill();
        ctx.fillStyle = "#dc2626";
        ctx.beginPath(); ctx.ellipse(348, 230, 62, 25, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.beginPath(); ctx.arc(304, 225, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#091118";
        ctx.beginPath(); ctx.arc(303, 225, 2.8, 0, Math.PI * 2); ctx.fill();
    } else if (key === "discus") {
        ctx.fillStyle = "#ea580c";
        ctx.beginPath(); ctx.arc(400, 230, 88, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#f97316";
        ctx.beginPath(); ctx.arc(400, 230, 76, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "rgba(154, 52, 18, 0.45)";
        ctx.lineWidth = 6;
        [355, 385, 415, 445].forEach(x => {
            ctx.beginPath(); ctx.moveTo(x, 155); ctx.lineTo(x, 305); ctx.stroke();
        });
        ctx.fillStyle = "#ef4444";
        ctx.beginPath(); ctx.arc(342, 218, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#091118";
        ctx.beginPath(); ctx.arc(340, 218, 4, 0, Math.PI * 2); ctx.fill();
    } else if (key === "angelfish") {
        ctx.fillStyle = "#f59e0b";
        ctx.beginPath(); ctx.moveTo(385, 180); ctx.lineTo(432, 92); ctx.lineTo(436, 192); ctx.fill();
        ctx.fillStyle = "#1e293b";
        ctx.beginPath(); ctx.moveTo(385, 280); ctx.lineTo(432, 365); ctx.lineTo(436, 268); ctx.fill();
        ctx.fillStyle = "#f8fafc";
        ctx.beginPath(); ctx.moveTo(328, 230); ctx.lineTo(415, 160); ctx.lineTo(446, 230); ctx.lineTo(415, 300); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#dc2626";
        ctx.beginPath(); ctx.arc(358, 224, 6, 0, Math.PI * 2); ctx.fill();
    } else if (key === "tetra") {
        [[-40, -25], [60, 28]].forEach(([dx, dy]) => {
            ctx.fillStyle = "#1e3a8a";
            ctx.beginPath(); ctx.ellipse(370 + dx, 230 + dy, 54, 18, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = "#22d3ee"; ctx.lineWidth = 6;
            ctx.beginPath(); ctx.moveTo(328 + dx, 225 + dy); ctx.lineTo(415 + dx, 225 + dy); ctx.stroke();
            ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 6;
            ctx.beginPath(); ctx.moveTo(364 + dx, 235 + dy); ctx.lineTo(418 + dx, 235 + dy); ctx.stroke();
            ctx.fillStyle = "#fff";
            ctx.beginPath(); ctx.arc(332 + dx, 226 + dy, 4, 0, Math.PI * 2); ctx.fill();
        });
    } else if (key === "cichlid") {
        ctx.fillStyle = accent;
        ctx.beginPath(); ctx.ellipse(395, 230, 96, 38, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(15, 23, 42, 0.75)";
        ctx.beginPath(); ctx.moveTo(335, 195); ctx.lineTo(465, 188); ctx.lineTo(480, 208); ctx.lineTo(345, 210); ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.beginPath(); ctx.arc(328, 222, 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#091118";
        ctx.beginPath(); ctx.arc(326, 222, 3.5, 0, Math.PI * 2); ctx.fill();
    } else if (key === "pleco") {
        ctx.fillStyle = "#fde047";
        ctx.beginPath(); ctx.moveTo(340, 208); ctx.quadraticCurveTo(392, 148, 446, 212); ctx.fill();
        ctx.fillStyle = "#eab308";
        ctx.beginPath();
        ctx.moveTo(270, 250); ctx.quadraticCurveTo(338, 195, 448, 214);
        ctx.lineTo(548, 185); ctx.lineTo(536, 230); ctx.lineTo(556, 272);
        ctx.lineTo(448, 254); ctx.quadraticCurveTo(338, 265, 270, 250);
        ctx.fill();
        ctx.fillStyle = "#38bdf8";
        ctx.beginPath(); ctx.arc(305, 232, 6, 0, Math.PI * 2); ctx.fill();
    } else if (key === "axolotl") {
        ctx.strokeStyle = "#ec4899"; ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(335, 208); ctx.lineTo(356, 176);
        ctx.moveTo(342, 216); ctx.lineTo(368, 190);
        ctx.moveTo(346, 226); ctx.lineTo(374, 208);
        ctx.stroke();
        ctx.fillStyle = "#f9a8d4";
        ctx.beginPath(); ctx.ellipse(400, 240, 88, 32, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fbcfe8";
        ctx.beginPath(); ctx.arc(316, 235, 32, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#091118";
        ctx.beginPath(); ctx.arc(302, 228, 4, 0, Math.PI * 2); ctx.fill();
    } else if (key === "loach") {
        ctx.fillStyle = "#f97316";
        ctx.beginPath();
        ctx.moveTo(275, 240); ctx.quadraticCurveTo(375, 180, 495, 230);
        ctx.lineTo(545, 200); ctx.lineTo(535, 235); ctx.lineTo(545, 270);
        ctx.lineTo(495, 245); ctx.quadraticCurveTo(375, 270, 275, 240);
        ctx.fill();
        ctx.strokeStyle = "#091118"; ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.moveTo(332, 214); ctx.lineTo(346, 256);
        ctx.moveTo(396, 204); ctx.lineTo(410, 258);
        ctx.moveTo(460, 218); ctx.lineTo(472, 250);
        ctx.stroke();
    } else if (key === "gourami") {
        ctx.fillStyle = accent;
        ctx.beginPath(); ctx.ellipse(395, 230, 86, 44, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#fde68a"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(370, 272); ctx.quadraticCurveTo(345, 328, 315, 342); ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.beginPath(); ctx.arc(332, 222, 6, 0, Math.PI * 2); ctx.fill();
    } else if (key === "livebearer") {
        ctx.fillStyle = "#dc2626";
        ctx.beginPath(); ctx.moveTo(405, 234); ctx.lineTo(498, 180); ctx.lineTo(498, 288); ctx.fill();
        ctx.fillStyle = "#ef4444";
        ctx.beginPath(); ctx.ellipse(355, 234, 54, 22, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fca5a5";
        ctx.beginPath(); ctx.arc(320, 229, 5, 0, Math.PI * 2); ctx.fill();
    } else if (key === "tank") {
        ctx.fillStyle = "#0e293d"; ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 4;
        roundRect(ctx, 275, 130, 250, 135, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#1e293b"; ctx.strokeStyle = "#475569"; ctx.lineWidth = 3;
        roundRect(ctx, 275, 265, 250, 95, 4); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "rgba(16, 185, 129, 0.5)";
        ctx.fillRect(282, 236, 236, 24);
    } else if (key === "filter") {
        ctx.fillStyle = "#1e293b"; ctx.strokeStyle = "#475569"; ctx.lineWidth = 4;
        roundRect(ctx, 340, 150, 120, 190, 18); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#10b981";
        roundRect(ctx, 334, 138, 132, 36, 10); ctx.fill();
        ctx.strokeStyle = "#34d399"; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.moveTo(368, 138); ctx.lineTo(368, 92); ctx.lineTo(415, 92); ctx.stroke();
        ctx.strokeStyle = "#22d3ee";
        ctx.beginPath(); ctx.moveTo(432, 138); ctx.lineTo(432, 100); ctx.lineTo(475, 100); ctx.stroke();
    } else if (key === "led") {
        ctx.fillStyle = "#e2e8f0";
        roundRect(ctx, 245, 150, 310, 18, 6); ctx.fill();
        ctx.fillStyle = "rgba(34, 211, 238, 0.18)";
        ctx.beginPath(); ctx.moveTo(265, 168); ctx.lineTo(535, 168); ctx.lineTo(575, 315); ctx.lineTo(225, 315); ctx.fill();
    } else if (key === "co2") {
        ctx.fillStyle = "#334155"; ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 4;
        roundRect(ctx, 330, 160, 76, 185, 22); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#f8fafc";
        ctx.beginPath(); ctx.arc(426, 142, 18, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(468, 142, 18, 0, Math.PI * 2); ctx.fill();
    } else if (key === "heater") {
        ctx.fillStyle = "#1e293b"; ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 3;
        roundRect(ctx, 384, 110, 32, 240, 16); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = "#fb923c"; ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(392, 220); ctx.lineTo(408, 235); ctx.lineTo(392, 250);
        ctx.lineTo(408, 265); ctx.lineTo(392, 280); ctx.lineTo(408, 295);
        ctx.stroke();
    } else if (key === "feeder") {
        ctx.fillStyle = "#1e293b"; ctx.strokeStyle = "#64748b"; ctx.lineWidth = 4;
        roundRect(ctx, 315, 160, 170, 95, 16); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#0f172a"; ctx.strokeStyle = "#22d3ee"; ctx.lineWidth = 2;
        roundRect(ctx, 340, 180, 75, 38, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#fbbf24";
        ctx.beginPath(); ctx.arc(445, 282, 4, 0, Math.PI * 2); ctx.arc(458, 300, 4, 0, Math.PI * 2); ctx.fill();
    } else if (key === "sand") {
        ctx.fillStyle = "#1e293b";
        ctx.beginPath();
        ctx.moveTo(230, 270); ctx.quadraticCurveTo(320, 240, 415, 264); ctx.quadraticCurveTo(495, 278, 570, 254);
        ctx.lineTo(570, 350); ctx.lineTo(230, 350); ctx.fill();
    } else if (key === "wood") {
        ctx.strokeStyle = "#92400e"; ctx.lineWidth = 18;
        ctx.beginPath();
        ctx.moveTo(265, 300); ctx.quadraticCurveTo(345, 250, 415, 220); ctx.lineTo(525, 140);
        ctx.moveTo(415, 220); ctx.lineTo(545, 210);
        ctx.stroke();
        ctx.fillStyle = "#10b981";
        ctx.beginPath(); ctx.ellipse(425, 210, 45, 18, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#34d399";
        ctx.beginPath(); ctx.ellipse(485, 170, 34, 14, 0, 0, Math.PI * 2); ctx.fill();
    } else if (key === "plant") {
        ctx.fillStyle = "#10b981";
        ctx.beginPath(); ctx.moveTo(350, 315); ctx.quadraticCurveTo(325, 230, 285, 190); ctx.quadraticCurveTo(345, 200, 375, 260); ctx.fill();
        ctx.fillStyle = "#34d399";
        ctx.beginPath(); ctx.moveTo(395, 315); ctx.quadraticCurveTo(395, 210, 395, 160); ctx.quadraticCurveTo(435, 200, 420, 275); ctx.fill();
        ctx.fillStyle = "#059669";
        ctx.beginPath(); ctx.moveTo(430, 315); ctx.quadraticCurveTo(465, 230, 515, 195); ctx.quadraticCurveTo(465, 250, 445, 310); ctx.fill();
    } else if (key === "stone") {
        ctx.fillStyle = "#475569";
        ctx.beginPath(); ctx.moveTo(285, 310); ctx.lineTo(335, 190); ctx.lineTo(395, 215); ctx.lineTo(415, 310); ctx.fill();
        ctx.fillStyle = "#64748b";
        ctx.beginPath(); ctx.moveTo(395, 310); ctx.lineTo(445, 170); ctx.lineTo(505, 210); ctx.lineTo(525, 310); ctx.fill();
    }

    ctx.restore();
}

// =========================================================
// VARSAYILAN KULLANICILAR, İLANLAR, TEKLİFLER & SORULAR
// =========================================================
const DEFAULT_USERS = [
    { id: "user-admin", name: "Sistem Yöneticisi", email: ADMIN_EMAIL, role: "admin", city: "Antalya", createdAt: "2026-10-01", isProtected: true },
    { id: "user-hobici-1", name: "Enes Ç. • Üretici", email: DEMO_HOBICI_EMAIL, role: "hobici", city: "Antalya / Muratpaşa", createdAt: "2026-10-05", isDemo: true },
    { id: "user-hobici-2", name: "Selin D. • Aquascape", email: "selin@aquaex.tr", role: "hobici", city: "Bursa / Nilüfer", createdAt: "2026-10-12" },
    { id: "user-hobici-3", name: "Mert A. • Bitkili", email: "mert@aquaex.tr", role: "hobici", city: "İstanbul / Kadıköy", createdAt: "2026-10-18" }
];

const OWNER_MAP = {
    "aqua-1": "user-hobici-1",
    "aqua-11": "user-hobici-1",
    "aqua-29": "user-hobici-1",
    "aqua-4": "user-hobici-3",
    "aqua-5": "user-hobici-2"
};

const RAW_DEFAULT_LISTINGS = [
    { id: "aqua-1", title: "Mavi Melek Karides (10 Adet Genç Damızlık Koloni)", category: "canli", type: "satilik-takasli", condition: "Genç Damızlık", delivery: "Canlı Gönderim", city: "Antalya / Muratpaşa", seller: "Enes Ç. • Üretici", price: "550 TL (10 Adet)", numericPrice: 550, description: "Kendi bitkili nano tankımda ürettiğim yüksek grade koyu kobalt Mavi Melek Neocaridina karidesler. Yavru ve yumurtalı dişiler mevcuttur.", image: generateListingCanvasImage("shrimpBlue", "#082f49", "#0f4c81", "#38bdf8", "Mavi Melek Karides (Neocaridina)", "CANLI • NEOCARIDINA"), ph: 7.2, temp: "23°C", waterType: "Tatlı Su", diet: "Hepçil", tankSize: "20L+ Nano", temperament: "Barışçıl" },
    { id: "aqua-2", title: "Tül Kuyruk & Ryukin Japon Balığı (4'lü Seçme Grup)", category: "canli", type: "satilik-takasli", condition: "6-8 cm Formlu", delivery: "Elden Teslim", city: "Antalya / Konyaaltı", seller: "Burak K. • Hobici", price: "520 TL (4 Adet)", numericPrice: 520, description: "6-8 cm gövde boyunda, kuyruk formları düzgün 2 adet Tül Kuyruk ve 2 adet Calico Ryukin Japon balığı. Şelale filtre ile takas olabilir.", image: generateListingCanvasImage("goldfish", "#431407", "#7c2d12", "#fb923c", "Tül Kuyruk & Ryukin Japon", "SOĞUK SU • JAPON BALIĞI"), ph: 7.3, temp: "20°C", waterType: "Soğuk Su", diet: "Hepçil", tankSize: "80L+ Tank", temperament: "Barışçıl" },
    { id: "aqua-3", title: "Extra Clear Cam Akvaryum + Mobilya + LED (80x40x45 cm)", category: "ekipman", type: "satilik", condition: "Temiz İkinci El", delivery: "Elden Teslim", city: "Ankara / Keçiören", seller: "Hakan T. • Hobici", price: "6.850 TL", numericPrice: 6850, description: "8 mm rodajlı camdan imal 144 litre akvaryum, su dayanımlı MDF dolabı ve armatürüyle birlikte satılıktır. Silikonlarında kaçak yoktur.", image: generateListingCanvasImage("tank", "#082f49", "#155e75", "#22d3ee", "144L Extra Clear Mobilyalı Tank", "EKİPMAN • 80x40x45 CM"), ph: "N/A", temp: "N/A", waterType: "Tatlı Su", diet: "Ekipman", tankSize: "144 Litre", temperament: "Elden Teslim" },
    { id: "aqua-4", title: "Eheim Classic 250 (2213) Dış Filtre — Dolu Sepet & Musluklu", category: "ekipman", type: "satilik", condition: "Dolu Sepet", delivery: "Elden / Kargo", city: "İstanbul / Kadıköy", seller: "Mert A. • Bitkili", price: "4.250 TL", numericPrice: 4250, description: "Orijinal Alman üretimi Eheim 2213. Çift musluk takımı, Eheim Substrat Pro biyolojik medyası ve seramik halkaları içindedir.", image: generateListingCanvasImage("filter", "#064e3b", "#0f766e", "#34d399", "Eheim Classic 250 (2213)", "EKİPMAN • DIŞ FİLTRE"), ph: "N/A", temp: "N/A", waterType: "N/A", diet: "Ekipman", tankSize: "250L Kapasite", temperament: "Kargo / Elden" },
    { id: "aqua-5", title: "Java Moss & Christmas Moss Sarılı Doğal Yati Kökü (25 cm)", category: "bitki", type: "takasli", condition: "Yosunsuz Tanktan", delivery: "Elden / Kargo", city: "Bursa / Nilüfer", seller: "Selin D. • Aquascape", price: "380 TL / Karides Takas", numericPrice: 380, description: "Budama fazlası sağlıklı yosunların sarıldığı batmış Yati kökü. Yosunsuz CO2'li tanktan çıkmadır. Karides takası önceliklidir.", image: generateListingCanvasImage("wood", "#064e3b", "#14532d", "#34d399", "Moss Sarılı Yati Kökü (25 cm)", "BİTKİ & HARDSCAPE"), ph: 6.9, temp: "23°C", waterType: "Tatlı Su", diet: "Bitki", tankSize: "Tüm Tanklar", temperament: "Low-Tech" },
    { id: "aqua-6", title: "Halfmoon Plakat Red Dragon Erkek Betta (Özel Seçim)", category: "canli", type: "satilik-takasli", condition: "4,5 Aylık Erkek", delivery: "Canlı Gönderim", city: "İzmir / Karşıyaka", seller: "Cemil S. • Üretici", price: "550 TL", numericPrice: 550, description: "4,5 aylık genç damızlık erkek HMPK Red Dragon. Yüzgeç yırtığı yoktur. Canlı artemia ve Hikari Bio-Gold ile beslenmektedir.", image: generateListingCanvasImage("betta", "#4c0519", "#881337", "#fb7185", "HMPK Red Dragon Erkek Betta", "CANLI • LABİRENTLİ"), ph: 6.8, temp: "26°C", waterType: "Tatlı Su", diet: "Etçil", tankSize: "25L+ Tekli", temperament: "Bölgeci" },
    { id: "aqua-7", title: "Sarı Prenses & İceman Ciklet Kolonisi (2 Erkek 6 Dişi)", category: "canli", type: "satilik-takasli", condition: "Yavru Veren Koloni", delivery: "Elden Teslim", city: "Ankara / Yenimahalle", seller: "Oğuzhan Y. • Malawi", price: "1.200 TL (8 Adet)", numericPrice: 1200, description: "7-9 cm boylarında, ağızda düzenli yumurta tutan oturmuş Malawi kolonisi. 200W Eheim ısıtıcı ile takas değerlendirilir.", image: generateListingCanvasImage("cichlid", "#422006", "#713f12", "#facc15", "Sarı Prenses & İceman Kolonisi", "CANLI • MALAWİ CİKLET"), ph: 8.1, temp: "25°C", waterType: "Tatlı Su", diet: "Hepçil", tankSize: "150L+ Tank", temperament: "Yarı Agresif" },
    { id: "aqua-8", title: "Red Melon Discus (9-10 cm Yuvarlak Formlu Damızlık Adayı)", category: "canli", type: "satilik", condition: "9-10 cm Seçme", delivery: "Canlı Gönderim", city: "İstanbul / Üsküdar", seller: "Tarık B. • Discus", price: "2.150 TL", numericPrice: 2150, description: "Dinlendirilmiş çeşme suyuna adapte olmuş, göz-vücut oranı kusursuz Red Melon Discus. İştahı yerinde ve sağlıklıdır.", image: generateListingCanvasImage("discus", "#431407", "#9a3412", "#fb923c", "Red Melon Discus (9-10 cm)", "CANLI • GÜNEY AMERİKA"), ph: 6.6, temp: "29°C", waterType: "Tatlı Su", diet: "Etçil", tankSize: "180L+ Grup", temperament: "Barışçıl" },
    { id: "aqua-9", title: "Chili Rasbora (Boraras brigittae — 12'li Nano Sürü)", category: "canli", type: "satilik-takasli", condition: "Karides Dostu", delivery: "Canlı Gönderim", city: "İzmir / Bornova", seller: "Deniz K. • Nano", price: "680 TL (12 Adet)", numericPrice: 680, description: "Karides tankları için en güvenli mikro sürü balığıdır; yavru karideslere dahi dokunmaz. Bucephalandra takası olur.", image: generateListingCanvasImage("tetra", "#4c0519", "#9f1239", "#f43f5e", "Chili Rasbora (12'li Sürü)", "CANLI • NANO SÜRÜ"), ph: 6.4, temp: "25°C", waterType: "Tatlı Su", diet: "Hepçil", tankSize: "30L+ Bitkili", temperament: "Çok Barışçıl" },
    { id: "aqua-10", title: "Albino Pembe Aksolotl (16 cm Sağlıklı Soğuk Su Amfibisi)", category: "canli", type: "satilik", condition: "16 cm Sağlıklı", delivery: "Elden Teslim", city: "Antalya / Kepez", seller: "Emre V. • Egzotik", price: "2.350 TL", numericPrice: 2350, description: "Solungaç tüyleri gür ve sağlıklı pembe albino aksolotl. Kesinlikle ısıtıcısız (16-19°C) ve ince silis kumlu tankta bakılmalıdır.", image: generateListingCanvasImage("axolotl", "#4a044e", "#86198f", "#f472b6", "Albino Pembe Aksolotl (16 cm)", "SOĞUK SU • AMFİBİ"), ph: 7.4, temp: "18°C", waterType: "Soğuk Su", diet: "Etçil", tankSize: "70L+ Soğuk", temperament: "Tek Tür" },
    { id: "aqua-11", title: "SunSun HW-603B Mini Dış Filtre (40-70L Tanklar İçin)", category: "ekipman", type: "satilik-takasli", condition: "Sessiz Çalışır", delivery: "Elden / Kargo", city: "Antalya / Muratpaşa", seller: "Enes Ç. • Üretici", price: "1.350 TL", numericPrice: 1350, description: "Nano ve orta boy bitkili akvaryumlarda debisi yormayan sessiz dış filtre. Orijinal süngerleri ve boruları tamdır.", image: generateListingCanvasImage("filter", "#0c4a6e", "#155e75", "#22d3ee", "SunSun HW-603B Mini Dış Filtre", "EKİPMAN • 400 L/SAAT"), ph: "N/A", temp: "N/A", waterType: "N/A", diet: "Ekipman", tankSize: "40-70 Litre", temperament: "Kargo / Elden" },
    { id: "aqua-12", title: "Chihiros B60 Bitkili Akvaryum LED Aydınlatma (Bluetooth)", category: "ekipman", type: "satilik", condition: "Kutulu • 60 cm", delivery: "Elden / Kargo", city: "Kocaeli / İzmit", seller: "Sinan G. • Planted", price: "3.950 TL", numericPrice: 3950, description: "Telefon uygulamasından gün doğumu/batımı ve ışık şiddeti ayarlanabilen 60 cm Chihiros B serisi armatür.", image: generateListingCanvasImage("led", "#1e3a8a", "#0e7490", "#38bdf8", "Chihiros B60 Bluetooth LED", "EKİPMAN • AYDINLATMA"), ph: "N/A", temp: "N/A", waterType: "N/A", diet: "Ekipman", tankSize: "60-75 cm Tank", temperament: "Kargo / Elden" },
    { id: "aqua-13", title: "Anubias Nana Petite & Bucephalandra Rizom Paketi (5 Kök)", category: "bitki", type: "satilik-takasli", condition: "Budama Fazlası", delivery: "Elden / Kargo", city: "Eskişehir / Odunpazarı", seller: "Zeynep M. • Bitkili", price: "520 TL (5 Kök)", numericPrice: 520, description: "3 rizom Anubias Nana Petite ve 2 rizom Bucephalandra Wavy Green. Kuma gömülmeden taş veya köke tutturularak bakılır.", image: generateListingCanvasImage("plant", "#064e3b", "#047857", "#34d399", "Anubias & Bucephalandra (5 Kök)", "BİTKİ • RİZOMLU TÜR"), ph: 6.8, temp: "24°C", waterType: "Tatlı Su", diet: "Bitki", tankSize: "Tüm Tanklar", temperament: "Low-Tech" },
    { id: "aqua-14", title: "15 kg Yıkanmış Siyah Bazalt Akvaryum Kumu (1-2 mm)", category: "ekipman", type: "satilik", condition: "Yıkanmış Hazır", delivery: "Elden Teslim", city: "Samsun / Atakum", seller: "Yusuf E. • Hobici", price: "380 TL (15 kg)", numericPrice: 380, description: "Bitki köklerinin rahat tutunduğu, salınım yapmayan 1-2 mm tane kalınlığında siyah bazalt kum.", image: generateListingCanvasImage("sand", "#1e293b", "#334155", "#94a3b8", "15 kg Siyah Bazalt Kum (1-2 mm)", "EKİPMAN • TABAN KUMU"), ph: "N/A", temp: "N/A", waterType: "N/A", diet: "Ekipman", tankSize: "60-80 cm Taban", temperament: "Elden Teslim" },
    { id: "aqua-15", title: "Doğal Dallı Mangrow & Driftwood Kökü (32 cm Hardscape)", category: "ekipman", type: "takasli", condition: "Su İçi Batmış", delivery: "Elden / Kargo", city: "Muğla / Bodrum", seller: "Arda P. • Biyotop", price: "650 TL / Tetra Takas", numericPrice: 650, description: "6 aydır akvaryumda kullanılan, batma sorunu olmayan doğal dallı kök. Üzerine moss sarmaya çok uygundur.", image: generateListingCanvasImage("wood", "#451a03", "#78350f", "#f59e0b", "Doğal Mangrow Kökü (32 cm)", "HARDSCAPE • DOĞAL KÖK"), ph: "N/A", temp: "N/A", waterType: "Tatlı Su", diet: "Ekipman", tankSize: "50L+ Tank", temperament: "Kargo / Elden" },
    { id: "aqua-16", title: "2.67 Litre Tüplü CO2 Sistemi + İnce Ayar Regülatör + Selenoid", category: "ekipman", type: "satilik", condition: "Dolu Tüp • Tam Set", delivery: "Elden / Kargo", city: "Mersin / Yenişehir", seller: "Volkan K. • Planted", price: "5.400 TL (Tam Set)", numericPrice: 5400, description: "Tarihi güncel dolu 2.67L çelik tüp, çift göstergeli regülatör, selenoid valf ve cam difüzör dahil eksiksiz CO2 seti.", image: generateListingCanvasImage("co2", "#0f172a", "#1e3a8a", "#38bdf8", "2.67L Tüplü CO2 Tam Set", "EKİPMAN • CO2 SİSTEMİ"), ph: "N/A", temp: "N/A", waterType: "N/A", diet: "Ekipman", tankSize: "High-Tech Tank", temperament: "Elden / Kargo" },
    { id: "aqua-17", title: "Eheim Everyday Otomatik Yemleme Makinesi (Dijital)", category: "ekipman", type: "satilik-takasli", condition: "Sıfır Ayarında", delivery: "Elden / Kargo", city: "Gaziantep / Şahinbey", seller: "Selçuk D. • Hobici", price: "2.250 TL", numericPrice: 2250, description: "Havalandırma fanı sayesinde yemleri nemlendirmeden günde 4 öğüne kadar yemleme yapar. Pilleri yeni takılmıştır.", image: generateListingCanvasImage("feeder", "#164e63", "#0f766e", "#fbbf24", "Eheim Otomatik Yemleme Makinesi", "EKİPMAN • OTOMASYON"), ph: "N/A", temp: "N/A", waterType: "N/A", diet: "Ekipman", tankSize: "Tüm Tanklar", temperament: "Kargo / Elden" },
    { id: "aqua-18", title: "Melek Balığı (Koi & Marble Eş Tutmuş Damızlık Çift)", category: "canli", type: "satilik-takasli", condition: "Kanıtlı Eş Çift", delivery: "Elden Teslim", city: "Antalya / Muratpaşa", seller: "Furkan Ö. • Üretici", price: "750 TL (Eş Çift)", numericPrice: 750, description: "Bitki yapraklarına düzenli yumurta dizen kanıtlı eş çift. Yüzgeç uçları kırılmamış sağlıklı bireylerdir.", image: generateListingCanvasImage("angelfish", "#1e293b", "#0e7490", "#f59e0b", "Koi & Marble Melek Eş Çift", "CANLI • MELEK BALIĞI"), ph: 6.8, temp: "26°C", waterType: "Tatlı Su", diet: "Hepçil", tankSize: "100L+ Yüksek", temperament: "Yarı Barışçıl" },
    { id: "aqua-19", title: "Full Red Albino Lepistes (2 Erkek 4 Dişi Genç Damızlık)", category: "canli", type: "satilik", condition: "Özel Irk • Saf Kan", delivery: "Canlı Gönderim", city: "Ankara / Çankaya", seller: "Barış M. • Özel Irk", price: "540 TL (6 Adet)", numericPrice: 540, description: "Kırma olmayan, kırmızı gözlü ve kambursuz genç damızlık Full Red Albino lepistesler.", image: generateListingCanvasImage("livebearer", "#4c0519", "#9f1239", "#fb7185", "Full Red Albino Lepistes (6'lı)", "CANLI • CANLI DOĞURAN"), ph: 7.3, temp: "24°C", waterType: "Tatlı Su", diet: "Hepçil", tankSize: "40L+ Bitkili", temperament: "Barışçıl" },
    { id: "aqua-20", title: "Kardinal & Neon Tetra Karma Sürü (15 Adet Tam Boy)", category: "canli", type: "satilik-takasli", condition: "Karantinalı Sürü", delivery: "Canlı Gönderim", city: "İstanbul / Beşiktaş", seller: "Melis T. • Planted", price: "650 TL (15'li Sürü)", numericPrice: 650, description: "Karantina süreci tamamlanmış, fosforlu renkleri oturmuş 15 adet tam boy tetra sürüsü.", image: generateListingCanvasImage("tetra", "#0c4a6e", "#1d4ed8", "#22d3ee", "Kardinal & Neon Tetra (15 Adet)", "CANLI • SÜRÜ BALIĞI"), ph: 6.5, temp: "24°C", waterType: "Tatlı Su", diet: "Hepçil", tankSize: "50L+ Bitkili", temperament: "Çok Barışçıl" },
    { id: "aqua-21", title: "L144 Mavi Göz Tül Kuyruk Cüce Vatoz (Damızlık Erkek 9 cm)", category: "canli", type: "satilik", condition: "Damızlık Erkek", delivery: "Canlı Gönderim", city: "İzmir / Buca", seller: "Serkan K. • Vatoz", price: "1.150 TL", numericPrice: 1150, description: "Bıyıkları tam çıkmış, küp tutan ve daha önce 3 kez yavru bakmış çalışkan L144 tül erkek.", image: generateListingCanvasImage("pleco", "#422006", "#854d0e", "#eab308", "L144 Mavi Göz Tül Cüce Vatoz", "CANLI • ALGAE EATER"), ph: 7.0, temp: "25°C", waterType: "Tatlı Su", diet: "Otçul", tankSize: "50L+ Küplü", temperament: "Barışçıl" },
    { id: "aqua-22", title: "Kribensis Cüce Ciklet Çifti (Yavru Gezdiren Eş)", category: "canli", type: "satilik-takasli", condition: "Yavru Gezdiren Eş", delivery: "Elden Teslim", city: "Bursa / Osmangazi", seller: "Tolga H. • Biyotop", price: "480 TL (Çift)", numericPrice: 480, description: "Hindistan cevizi kabuğunda düzenli üreyen, renkleri kıpkırmızı oturmuş Batı Afrika cüce cikleti.", image: generateListingCanvasImage("cichlid", "#4a044e", "#701a75", "#e879f9", "Kribensis Cüce Ciklet Çifti", "CANLI • CÜCE CİKLET"), ph: 6.9, temp: "25°C", waterType: "Tatlı Su", diet: "Hepçil", tankSize: "60L+ Tank", temperament: "Korumacı" },
    { id: "aqua-23", title: "Kırmızı Wag Plati & Ay Kuyruk Moli Grubu (8 Adet)", category: "canli", type: "satilik", condition: "Dayanıklı Grup", delivery: "Elden Teslim", city: "Adana / Çukurova", seller: "Nihat A. • Hobici", price: "360 TL (8 Adet)", numericPrice: 360, description: "Yeni kurulan akvaryumlara dayanıklı, hareketli ve renkli canlı doğuran grubu.", image: generateListingCanvasImage("livebearer", "#064e3b", "#115e59", "#fb923c", "Kırmızı Wag Plati & Ay Moli", "CANLI • CANLI DOĞURAN"), ph: 7.4, temp: "25°C", waterType: "Tatlı Su", diet: "Hepçil", tankSize: "50L+ Tank", temperament: "Barışçıl" },
    { id: "aqua-24", title: "Makrakanta / Clown Loach (2 Adet — 8 cm Salyangoz Avcısı)", category: "canli", type: "satilik-takasli", condition: "8 cm Salyangoz Avcısı", delivery: "Elden Teslim", city: "Antalya / Konyaaltı", seller: "Onur B. • Hobici", price: "850 TL (2 Adet)", numericPrice: 850, description: "Bitkili tanklardaki adi salyangoz ve minare salyangoz sorununu kısa sürede çözen sağlıklı Makrakantalar.", image: generateListingCanvasImage("loach", "#431407", "#9a3412", "#f97316", "Makrakanta / Clown Loach (2'li)", "CANLI • SALYANGOZ AVCISI"), ph: 7.0, temp: "26°C", waterType: "Tatlı Su", diet: "Etçil", tankSize: "120L+ Tank", temperament: "Barışçıl" },
    { id: "aqua-25", title: "German Blue Ramirezi (Eş Tutmuş Genç Çift)", category: "canli", type: "satilik", condition: "Eş Tutmuş Çift", delivery: "Canlı Gönderim", city: "Eskişehir / Tepebaşı", seller: "Eren K. • Hobici", price: "680 TL (Çift)", numericPrice: 680, description: "Yumuşak ve temiz suda mavi benekleri parlayan, bitkilere dokunmayan zarif cüce ciklet çifti.", image: generateListingCanvasImage("cichlid", "#0c4a6e", "#0369a1", "#38bdf8", "German Blue Ramirezi Çifti", "CANLI • CÜCE CİKLET"), ph: 6.3, temp: "27°C", waterType: "Tatlı Su", diet: "Hepçil", tankSize: "50L+ Tank", temperament: "Barışçıl" },
    { id: "aqua-26", title: "Mavi İncili (Pearl) Gurami Çifti (9-10 cm Damızlık)", category: "canli", type: "satilik-takasli", condition: "9-10 cm Damızlık", delivery: "Elden Teslim", city: "Kocaeli / Gebze", seller: "İsmail D. • Hobici", price: "480 TL (Çift)", numericPrice: 480, description: "Erkeğinin boğaz altı turuncu renk almış damızlık İnci Gurami çifti. Sakin karma akvaryumlara çok yakışır.", image: generateListingCanvasImage("gourami", "#083344", "#0e7490", "#67e8f9", "Mavi İncili (Pearl) Gurami Çifti", "CANLI • LABİRENTLİ"), ph: 7.0, temp: "25°C", waterType: "Tatlı Su", diet: "Hepçil", tankSize: "80L+ Bitkili", temperament: "Sakin" },
    { id: "aqua-27", title: "Kırmızı Burun Tetra (Hemigrammus bleheri — 10'lu Sürü)", category: "canli", type: "satilik-takasli", condition: "Tam Sürü Formu", delivery: "Canlı Gönderim", city: "Mersin / Mezitli", seller: "Caner U. • Aquascape", price: "580 TL (10 Adet)", numericPrice: 580, description: "Akvaryumda en sıkı sürü disiplinine sahip türdür; birbirlerinden hiç ayrılmazlar.", image: generateListingCanvasImage("tetra", "#4c0519", "#881337", "#fb7185", "Kırmızı Burun Tetra (10'lu Sürü)", "CANLI • SÜRÜ BALIĞI"), ph: 6.5, temp: "25°C", waterType: "Tatlı Su", diet: "Hepçil", tankSize: "60L+ Bitkili", temperament: "Çok Barışçıl" },
    { id: "aqua-28", title: "Kristal Kırmızı Karides / CRS (8 Adet S-SS Grade Koloni)", category: "canli", type: "satilik-takasli", condition: "RO Suda Yetişmiş", delivery: "Canlı Gönderim", city: "İstanbul / Ataşehir", seller: "Kerem Y. • Caridina", price: "880 TL (8 Adet)", numericPrice: 880, description: "Aktif toprak ve RO + GH+ mineral ile kurulu tanktan çıkma safkan Crystal Red Shrimp (CRS) koloni.", image: generateListingCanvasImage("shrimpRed", "#4c0519", "#9f1239", "#ef4444", "Kristal Kırmızı Karides (CRS)", "CANLI • CARIDINA"), ph: 6.2, temp: "22°C", waterType: "Tatlı Su", diet: "Hepçil", tankSize: "30L+ Caridina", temperament: "Çok Barışçıl" },
    { id: "aqua-29", title: "Monte Carlo Taban & Rotala H'ra Budama Paketi (20 Dal)", category: "bitki", type: "satilik-takasli", condition: "Yosunsuz Budama", delivery: "Elden / Kargo", city: "Antalya / Muratpaşa", seller: "Enes Ç. • Üretici", price: "360 TL (Komple Paket)", numericPrice: 360, description: "1 porsiyon sık dokulu Micranthemum Monte Carlo ve 20 dal kızıl uçlu Rotala H'ra. Salyangoz ve yosun içermez.", image: generateListingCanvasImage("plant", "#064e3b", "#065f46", "#34d399", "Monte Carlo & Rotala H'ra Paketi", "BİTKİ • TABAN & ARKA PLAN"), ph: 6.7, temp: "24°C", waterType: "Tatlı Su", diet: "Bitki", tankSize: "40L+ Bitkili", temperament: "Low-Tech" },
    { id: "aqua-30", title: "Eheim Jager 200W Termostatlı Akvaryum Isıtıcısı (Alman)", category: "ekipman", type: "satilik", condition: "Kalibrasyonlu", delivery: "Elden / Kargo", city: "Ankara / Etimesgut", seller: "Murat Ç. • Hobici", price: "1.450 TL", numericPrice: 1450, description: "300-400 litreye kadar tankları hassas sabit sıcaklıkta tutan, kuru çalışma emniyetli orijinal Eheim Jager ısıtıcı.", image: generateListingCanvasImage("heater", "#1e293b", "#0f766e", "#fb923c", "Eheim Jager 200W Isıtıcı", "EKİPMAN • TERMOSTAT"), ph: "N/A", temp: "18-34°C", waterType: "N/A", diet: "Ekipman", tankSize: "300-400 Litre", temperament: "Kargo / Elden" },
    { id: "aqua-31", title: "Cüce Gurami (Flame Dwarf Gourami — Genç Damızlık Çift)", category: "canli", type: "satilik-takasli", condition: "Canlı Turuncu Form", delivery: "Canlı Gönderim", city: "İzmir / Göztepe", seller: "Alper T. • Bitkili", price: "520 TL (Çift)", numericPrice: 520, description: "Bitkili akvaryumların üst ve orta katmanında gezinen, tetralarla ve karideslerle uyumlu cüce gurami çifti.", image: generateListingCanvasImage("gourami", "#431407", "#9a3412", "#fb923c", "Flame Dwarf Gourami Çifti", "CANLI • CÜCE GURAMİ"), ph: 6.8, temp: "25°C", waterType: "Tatlı Su", diet: "Hepçil", tankSize: "40L+ Bitkili", temperament: "Barışçıl" },
    { id: "aqua-32", title: "Seiryu Kaya & Teraryum/Paludaryum Hardscape Seti (6 kg)", category: "bitki", type: "takasli", condition: "Doğal Damarlı Kaya", delivery: "Elden / Kargo", city: "Bursa / Nilüfer", seller: "Emirhan G. • Teraryum", price: "850 TL / Ekipman Takas", numericPrice: 850, description: "Iwagumi akvaryum veya nemli teraryum/paludaryum kurulumları için seçilmiş 5 parça damarlı doğal Seiryu kayası.", image: generateListingCanvasImage("stone", "#1e293b", "#0e7490", "#94a3b8", "Seiryu Kaya Hardscape Seti (6 kg)", "HARDSCAPE • IWAGUMI"), ph: 7.4, temp: "22°C", waterType: "Tatlı Su", diet: "Hardscape", tankSize: "Tüm Tanklar", temperament: "Low-Tech" }
];

function buildDefaultListings() {
    return RAW_DEFAULT_LISTINGS.map(item => ({
        ...item,
        ownerId: OWNER_MAP[item.id] || "community",
        status: "published"
    }));
}

const DEFAULT_OFFERS = [
    {
        id: "offer-init-1",
        listingId: "aqua-1",
        ownerId: "user-hobici-1",
        senderUserId: "community",
        targetTitle: "Mavi Melek Karides (10 Adet Genç Damızlık Koloni)",
        senderName: "Canberk K. (Antalya)",
        contact: "0532 *** 48 12",
        notes: "Elimde 2 büyük öbek sağlıklı Christmas Moss ve 1 adet Anubias Nana var, üzerine 200 TL fark vererek elden takas yapabiliriz.",
        status: "Beklemede",
        date: "14:20"
    },
    {
        id: "offer-init-2",
        listingId: "aqua-12",
        ownerId: "community",
        senderUserId: "user-hobici-1",
        targetTitle: "Chihiros B60 Bitkili Akvaryum LED Aydınlatma (Bluetooth)",
        senderName: "Enes Ç. • Üretici",
        contact: "hobici@aquaex.tr",
        notes: "3.750 TL nakit olarak hemen alabilirim, anlaşmalı kargo kodum mevcut.",
        status: "Kabul Edildi",
        date: "Dün"
    },
    {
        id: "offer-init-3",
        listingId: "aqua-5",
        ownerId: "user-hobici-2",
        senderUserId: "community",
        targetTitle: "Java Moss & Christmas Moss Sarılı Doğal Yati Kökü (25 cm)",
        senderName: "Seda M. (Bursa)",
        contact: "0544 *** 90 33",
        notes: "8 adet Kiraz Karides ve 3 kök Bucephalandra ile takas düşünür müsünüz?",
        status: "Beklemede",
        date: "Dün"
    }
];

const DEFAULT_QUESTIONS = {
    "aqua-1": [
        { id: "q-init-1", authorName: "Bora S.", text: "Şehir dışına strafor kutu ve ısıtıcı ped ile gönderim yapıyor musunuz?", time: "13:10", answer: "Evet, strafor kutu + cep sobası ile otobüs firmasıyla sorunsuz gönderim yapıyorum." },
        { id: "q-init-2", authorName: "Meltem Y.", text: "Çeşme suyunda yaşarlar mı yoksa RO su mu gerekiyor?", time: "11:45", answer: "Dinlendirilmiş Antalya çeşme suyunda (TDS ~240) ürüyorlar, ekstra RO gerekmez." }
    ],
    "aqua-4": [
        { id: "q-init-3", authorName: "Kadir T.", text: "Pervane milinde ses veya musluk contalarında sızdırma var mı?", time: "16:05", answer: "Hiçbir ses veya kaçak yok, contaları geçen ay orijinal Eheim silikon gres ile bakımdan geçti." }
    ],
    "aqua-8": [
        { id: "q-init-4", authorName: "Ceyhun A.", text: "Kuru yem alıyorlar mı yoksa sadece dana yüreği mi veriyorsunuz?", time: "09:30", answer: "Tetra Discus granül ve Sera Diskus yemlerini iştahla tüketiyorlar." }
    ]
};

// =========================================================
// UYGULAMA DURUMU (STATE)
// =========================================================
let stateUsers = [];
let stateListings = [];
let stateOffers = [];
let questionsMap = {};
let customPhotosObj = {};
let favoriteIds = [];
let compareIds = [];
let currentUser = null;

let activeCategoryTab = "hepsi";
let activeQuickPill = "all";
let compatPh = null;
let activeAdminTab = "ilanlar";
let viewMode = "grid";
let activeDetailId = null;
let pendingDeleteId = null;
let pendingTradeId = null;
let activeCardReplaceId = null;
let currentCompressedDataUrl = "";
let toastTimer = null;
let isAppInitialized = false;

// =========================================================
// YETKİ & ROL YARDIMCILARI
// =========================================================
function isAdmin() {
    return Boolean(currentUser && currentUser.role === "admin");
}

function isHobici() {
    return Boolean(currentUser && currentUser.role === "hobici");
}

function canViewListing(item) {
    if (!item) return false;
    if ((item.status || "published") === "published") return true;
    if (isAdmin()) return true;
    return Boolean(currentUser && item.ownerId === currentUser.id);
}

function canModifyListing(item) {
    if (!item || !currentUser) return false;
    if (isAdmin()) return true;
    return item.ownerId === currentUser.id;
}

function getVisibleOffersForCurrentUser() {
    if (!currentUser) return [];
    if (isAdmin()) return stateOffers;
    return stateOffers.filter(o => o.ownerId === currentUser.id || o.senderUserId === currentUser.id);
}

function getMyListingsCount() {
    if (!currentUser) return 0;
    return stateListings.filter(i => i.ownerId === currentUser.id).length;
}

function loadJson(key, fallback) {
    const raw = safeGetStorage(key);
    if (!raw) return fallback;
    try {
        const parsed = JSON.parse(raw);
        return parsed ?? fallback;
    } catch {
        return fallback;
    }
}

// =========================================================
// TEMA & BAŞLANGIÇ
// =========================================================
window.setTheme = function(themeName) {
    const allowed = ["reef", "ocean", "coral"];
    const next = allowed.includes(themeName) ? themeName : "reef";
    document.documentElement.setAttribute("data-theme", next);
    safeSetStorage(STORAGE_KEYS.theme, next);
    document.querySelectorAll(".theme-btn").forEach(btn => {
        const active = btn.dataset.themeBtn === next;
        btn.className = active
            ? "theme-btn px-2 py-1 rounded-lg text-[10px] sm:text-[11px] font-bold text-cyan-200 bg-cyan-500/30"
            : "theme-btn px-2 py-1 rounded-lg text-[10px] sm:text-[11px] font-medium text-slate-300 hover:text-white";
    });
};

function initApp() {
    if (isAppInitialized) return;
    isAppInitialized = true;

    setTheme(safeGetStorage(STORAGE_KEYS.theme) || "reef");

    customPhotosObj = { ...(window.DEFAULT_PHOTOS || {}), ...loadJson(STORAGE_KEYS.photos, {}) };
    favoriteIds = loadJson(STORAGE_KEYS.favorites, []);
    if (!Array.isArray(favoriteIds)) favoriteIds = [];

    const storedUsers = loadJson(STORAGE_KEYS.users, null);
    stateUsers = Array.isArray(storedUsers) && storedUsers.length > 0 ? storedUsers : [...DEFAULT_USERS];
    if (!storedUsers) safeSetStorage(STORAGE_KEYS.users, JSON.stringify(stateUsers));

    const storedListings = loadJson(STORAGE_KEYS.listings, null);
    stateListings = Array.isArray(storedListings) && storedListings.length > 0
        ? storedListings.map(item => ({ ...item, status: item.status || "published", ownerId: item.ownerId || "community" }))
        : buildDefaultListings();
    if (!storedListings) safeSetStorage(STORAGE_KEYS.listings, JSON.stringify(stateListings));

    const storedOffers = loadJson(STORAGE_KEYS.offers, null);
    stateOffers = Array.isArray(storedOffers) ? storedOffers : [...DEFAULT_OFFERS];
    if (!storedOffers) safeSetStorage(STORAGE_KEYS.offers, JSON.stringify(stateOffers));

    const storedQs = loadJson(STORAGE_KEYS.questions, null);
    questionsMap = storedQs && typeof storedQs === "object" ? storedQs : JSON.parse(JSON.stringify(DEFAULT_QUESTIONS));
    if (!storedQs) safeSetStorage(STORAGE_KEYS.questions, JSON.stringify(questionsMap));

    const savedSession = loadJson(STORAGE_KEYS.session, null);
    if (savedSession && savedSession.id) {
        const match = stateUsers.find(u => u.id === savedSession.id);
        if (match) currentUser = { id: match.id, name: match.name, email: match.email, role: match.role, city: match.city };
    }

    document.getElementById("fav-count-label").textContent = favoriteIds.length;
    updateAuthUI();
    populateCityFilter();
    updateCounts();
    renderListings();
    setupEvents();
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initApp);
} else {
    initApp();
}

// =========================================================
// OTURUM & ARAYÜZ GÜNCELLEME (MİSAFİR / HOBİCİ / ADMİN)
// =========================================================
function saveUsers() {
    safeSetStorage(STORAGE_KEYS.users, JSON.stringify(stateUsers));
    updateAdminStats();
}

function saveListings() {
    safeSetStorage(STORAGE_KEYS.listings, JSON.stringify(stateListings));
    populateCityFilter();
    updateCounts();
    updateAdminStats();
}

function saveOffers() {
    safeSetStorage(STORAGE_KEYS.offers, JSON.stringify(stateOffers));
    updateOfferBadge();
    updateAdminStats();
}

function saveQuestions() {
    safeSetStorage(STORAGE_KEYS.questions, JSON.stringify(questionsMap));
    updateAdminStats();
}

function setSession(userObj) {
    if (!userObj) {
        currentUser = null;
        safeRemoveStorage(STORAGE_KEYS.session);
        const mineBox = document.getElementById("filter-mine-only");
        if (mineBox) mineBox.checked = false;
    } else {
        currentUser = {
            id: userObj.id,
            name: userObj.name,
            email: userObj.email,
            role: userObj.role,
            city: userObj.city || "Antalya"
        };
        safeSetStorage(STORAGE_KEYS.session, JSON.stringify(currentUser));
    }
    updateAuthUI();
    populateCityFilter();
    updateCounts();
    renderListings();
}

function updateOfferBadge() {
    const count = getVisibleOffersForCurrentUser().length;
    document.getElementById("badge-offer-count").textContent = count;
}

function updateAdminStats() {
    const publishedCount = stateListings.filter(i => (i.status || "published") === "published").length;
    const pendingCount = stateListings.filter(i => i.status === "pending").length;
    const totalQuestions = Object.values(questionsMap).reduce((sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0), 0);

    document.getElementById("admin-stat-published").textContent = publishedCount;
    document.getElementById("admin-stat-pending").textContent = pendingCount;
    document.getElementById("admin-stat-offers").textContent = stateOffers.length;
    document.getElementById("admin-stat-questions").textContent = totalQuestions;
    document.getElementById("admin-stat-users").textContent = stateUsers.length;
}

function updateAuthUI() {
    const btnAuth = document.getElementById("btn-open-auth");
    const userMenu = document.getElementById("user-menu-area");
    const roleBadge = document.getElementById("user-role-badge");
    const displayName = document.getElementById("user-display-name");
    const btnAdmin = document.getElementById("btn-open-admin");
    const btnOffers = document.getElementById("btn-view-offers");
    const adminBanner = document.getElementById("admin-banner");
    const hobiciBanner = document.getElementById("hobici-banner");
    const hobiciName = document.getElementById("hobici-banner-name");
    const myCount = document.getElementById("my-count-label");

    if (!currentUser) {
        btnAuth.classList.remove("hidden");
        userMenu.classList.add("hidden");
        userMenu.classList.remove("flex");
        btnAdmin.classList.add("hidden");
        btnAdmin.classList.remove("flex");
        btnOffers.classList.add("hidden");
        btnOffers.classList.remove("flex");
        adminBanner.classList.add("hidden");
        hobiciBanner.classList.add("hidden");
    } else {
        btnAuth.classList.add("hidden");
        userMenu.classList.remove("hidden");
        userMenu.classList.add("flex");
        btnOffers.classList.remove("hidden");
        btnOffers.classList.add("flex");
        displayName.textContent = currentUser.name;

        if (isAdmin()) {
            roleBadge.textContent = "Admin";
            roleBadge.className = "text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 border border-amber-400/40";
            btnAdmin.classList.remove("hidden");
            btnAdmin.classList.add("flex");
            adminBanner.classList.remove("hidden");
            hobiciBanner.classList.add("hidden");
        } else {
            roleBadge.textContent = "Hobici";
            roleBadge.className = "text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-400/20 text-emerald-300 border border-emerald-400/40";
            btnAdmin.classList.add("hidden");
            btnAdmin.classList.remove("flex");
            adminBanner.classList.add("hidden");
            hobiciBanner.classList.remove("hidden");
            hobiciName.textContent = currentUser.name;
            myCount.textContent = getMyListingsCount();
        }
    }

    updateOfferBadge();
    updateAdminStats();
}

window.switchAuthTab = function(tab) {
    const isLogin = tab === "login";
    document.getElementById("form-login").classList.toggle("hidden", !isLogin);
    document.getElementById("form-register").classList.toggle("hidden", isLogin);

    const loginBtn = document.getElementById("auth-tab-login");
    const regBtn = document.getElementById("auth-tab-register");
    loginBtn.className = isLogin
        ? "py-1.5 rounded-lg text-xs font-bold bg-cyan-500/25 text-cyan-200"
        : "py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white";
    regBtn.className = !isLogin
        ? "py-1.5 rounded-lg text-xs font-bold bg-emerald-500/25 text-emerald-200"
        : "py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white";
};

function openAuthModal(tab = "login", notice = "") {
    resetPasswordVisibility();
    switchAuthTab(tab);
    document.getElementById("modal-auth").classList.remove("hidden");
    if (notice) showToast(notice, "warning");
}

function closeAuthModal() {
    resetPasswordVisibility();
    document.getElementById("modal-auth").classList.add("hidden");
}

function resetPasswordVisibility() {
    const passInput = document.getElementById("login-password");
    const toggleBtn = document.getElementById("btn-toggle-login-pass");
    if (passInput) passInput.type = "password";
    if (toggleBtn) toggleBtn.innerHTML = '<i class="fa-regular fa-eye"></i>';
}

function requireAuth(message) {
    if (currentUser) return true;
    openAuthModal("login", message || "Bu işlem için önce giriş yapmalısınız.");
    return false;
}

// =========================================================
// SAYAÇLAR, ŞEHİRLER & VİTRİN RENDER
// =========================================================
function updateCounts() {
    const visible = stateListings.filter(canViewListing);
    document.getElementById("cnt-all").textContent = visible.length;
    document.getElementById("cnt-canli").textContent = visible.filter(i => i.category === "canli").length;
    document.getElementById("cnt-bitki").textContent = visible.filter(i => i.category === "bitki").length;
    document.getElementById("cnt-ekipman").textContent = visible.filter(i => i.category === "ekipman").length;

    const swapCount = visible.filter(i => i.type === "takasli" || i.type === "satilik-takasli").length;
    const shipCount = visible.filter(i => (i.delivery || "").includes("Kargo") || (i.delivery || "").includes("Gönderim")).length;
    document.getElementById("kpi-swap").textContent = swapCount;
    document.getElementById("kpi-ship").textContent = shipCount;

    const myCount = document.getElementById("my-count-label");
    if (myCount) myCount.textContent = getMyListingsCount();
}

function populateCityFilter() {
    const sel = document.getElementById("filter-city");
    const cur = sel.value;
    const visible = stateListings.filter(canViewListing);
    const cities = [...new Set(visible.map(i => String(i.city || "").split("/")[0].trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, "tr"));
    document.getElementById("top-stats-cities").textContent = cities.length;
    sel.innerHTML = `<option value="hepsi">Tüm Şehirler (${cities.length})</option>` +
        cities.map(c => `<option value="${escAttr(c)}">${escAttr(c)}</option>`).join("");
    if ([...sel.options].some(o => o.value === cur)) sel.value = cur;
}

window.setViewMode = function(mode) {
    viewMode = mode === "list" ? "list" : "grid";
    const gBtn = document.getElementById("btn-view-grid");
    const lBtn = document.getElementById("btn-view-list");
    gBtn.className = viewMode === "grid" ? "px-2.5 py-1 rounded-lg bg-cyan-400/25 text-cyan-200 text-xs" : "px-2.5 py-1 rounded-lg text-slate-400 hover:text-white text-xs";
    lBtn.className = viewMode === "list" ? "px-2.5 py-1 rounded-lg bg-cyan-400/25 text-cyan-200 text-xs" : "px-2.5 py-1 rounded-lg text-slate-400 hover:text-white text-xs";
    renderListings();
};

function renderListings() {
    const grid = document.getElementById("listings-grid");
    const empty = document.getElementById("empty-state");
    const search = document.getElementById("filter-search").value.toLowerCase().trim();
    const city = document.getElementById("filter-city").value;
    const type = document.getElementById("filter-type").value;
    const water = document.getElementById("filter-water").value;
    const maxPh = parseFloat(document.getElementById("filter-ph").value);
    const favOnly = document.getElementById("filter-fav-only").checked;
    const mineOnly = Boolean(currentUser && document.getElementById("filter-mine-only")?.checked);
    const sortBy = document.getElementById("sort-select").value;

    let list = stateListings.filter(item => {
        if (!canViewListing(item)) return false;
        if (mineOnly && item.ownerId !== currentUser.id) return false;
        if (activeCategoryTab !== "hepsi" && item.category !== activeCategoryTab) return false;
        if (activeQuickPill === "takas" && !(item.type === "takasli" || item.type === "satilik-takasli")) return false;
        if (activeQuickPill === "kargo" && !((item.delivery || "").includes("Kargo") || (item.delivery || "").includes("Gönderim"))) return false;
        if (activeQuickPill === "nano" && !(parseInt((/^(\d+)\s*L/i.exec(item.tankSize || "") || [])[1], 10) <= 40)) return false;
        if (activeQuickPill === "lowtech" && !/(Low-Tech|CO2 Gerekmez)/i.test(item.temperament || "")) return false;

        if (search) {
            const hay = `${item.title} ${item.city} ${item.description} ${item.seller || ""}`.toLowerCase();
            if (!hay.includes(search)) return false;
        }
        if (city !== "hepsi" && String(item.city || "").split("/")[0].trim() !== city) return false;
        if (type !== "hepsi" && item.type !== type) return false;
        if (water !== "hepsi" && item.waterType !== "N/A" && item.waterType !== water) return false;
        if (!isNaN(maxPh) && item.ph !== "N/A") {
            const itemPh = parseFloat(item.ph);
            if (!isNaN(itemPh) && itemPh > maxPh) return false;
        }
        if (compatPh !== null && item.ph !== "N/A") {
            const p = parseFloat(item.ph);
            if (!isNaN(p) && Math.abs(p - compatPh) > 0.5) return false;
        }
        if (favOnly && !favoriteIds.includes(item.id)) return false;
        return true;
    });

    if (sortBy === "price-asc") list.sort((a, b) => (a.numericPrice || 0) - (b.numericPrice || 0));
    else if (sortBy === "price-desc") list.sort((a, b) => (b.numericPrice || 0) - (a.numericPrice || 0));
    else if (sortBy === "ph-asc") list.sort((a, b) => (parseFloat(a.ph) || 99) - (parseFloat(b.ph) || 99));

    document.getElementById("result-count").textContent = `${list.length} ilan listeleniyor`;

    document.querySelectorAll(".cat-btn").forEach(btn => {
        const active = btn.dataset.cat === activeCategoryTab;
        btn.className = active
            ? "cat-btn px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold bg-gradient-to-r from-cyan-400/25 to-emerald-400/20 text-cyan-200 border border-cyan-300/45 flex items-center gap-1.5 sm:gap-2"
            : "cat-btn px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-semibold btn-glass text-slate-200 flex items-center gap-1.5 sm:gap-2";
    });

    document.querySelectorAll(".quick-pill").forEach(btn => {
        const active = btn.dataset.quick === activeQuickPill;
        btn.className = active
            ? "quick-pill px-2.5 py-1 rounded-lg text-[11px] font-bold bg-cyan-400/25 text-cyan-200 border border-cyan-300/40"
            : "quick-pill px-2.5 py-1 rounded-lg text-[11px] font-medium btn-glass text-slate-300";
    });

    grid.className = viewMode === "grid"
        ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5"
        : "flex flex-col gap-3.5";

    if (list.length === 0) {
        grid.innerHTML = "";
        empty.classList.remove("hidden");
        return;
    }
    empty.classList.add("hidden");

    grid.innerHTML = list.map(item => {
        const safeId = escAttr(item.id);
        const imgSrc = customPhotosObj[item.id] || item.image || generateListingCanvasImage("tetra", "#082f49", "#155e75", "#22d3ee", item.title, String(item.city || "TR").toUpperCase());
        const isFav = favoriteIds.includes(item.id);
        const isComp = compareIds.includes(item.id);
        const editable = canModifyListing(item);
        const isPending = item.status === "pending";
        const isOwn = Boolean(currentUser && item.ownerId === currentUser.id);
        const catLabel = item.category === "canli" ? "Canlı" : item.category === "bitki" ? "Bitki" : "Ekipman";
        const typeLabel = item.type === "takasli" ? "Takaslı" : item.type === "satilik" ? "Satılık" : "Satılık / Takas";
        const qCount = (questionsMap[item.id] || []).length;
        const iconBtnSize = editable ? "w-6 h-6 sm:w-7 sm:h-7" : "w-7 h-7";

        const ownerButtons = editable ? `
            <button onclick="openEditModal('${safeId}')" class="${iconBtnSize} rounded-lg bg-slate-950/85 border border-white/15 flex items-center justify-center text-[10px] sm:text-[11px] text-slate-200 hover:text-amber-300" title="İlanı Düzenle"><i class="fa-solid fa-pen"></i></button>
            <button onclick="triggerCardImageReplace('${safeId}')" class="${iconBtnSize} rounded-lg bg-slate-950/85 border border-white/15 flex items-center justify-center text-[10px] sm:text-[11px] text-slate-200 hover:text-cyan-300" title="Fotoğraf Yükle"><i class="fa-solid fa-camera"></i></button>
            <button onclick="promptDelete('${safeId}')" class="${iconBtnSize} rounded-lg bg-slate-950/85 border border-white/15 flex items-center justify-center text-[10px] sm:text-[11px] text-slate-300 hover:text-rose-400" title="Sil"><i class="fa-solid fa-trash-can"></i></button>
        ` : "";

        const pendingBadge = isPending
            ? `<span class="bg-amber-500/90 text-slate-950 text-[9px] font-extrabold px-1.5 py-0.5 rounded uppercase">İncelemede</span>`
            : "";

        const tradeActionBtn = isOwn
            ? `<button onclick="openEditModal('${safeId}')" class="px-3 py-1.5 rounded-lg bg-amber-400/20 border border-amber-400/40 text-amber-200 font-bold text-xs">Düzenle</button>`
            : `<button onclick="openTradeModal('${safeId}')" class="px-3 py-1.5 rounded-lg btn-primary-glow text-slate-950 font-extrabold text-xs">Teklif</button>`;

        if (viewMode === "list") {
            return `
                <article onclick="openDetailModal('${safeId}')" class="card-surface rounded-2xl overflow-hidden flex flex-col sm:flex-row cursor-pointer group ${isPending ? "opacity-90 border-amber-400/50" : ""}">
                    <div class="relative w-full sm:w-64 h-44 sm:h-auto shrink-0 bg-slate-950 overflow-hidden">
                        <img src="${imgSrc}" alt="${escAttr(item.title)}" class="w-full h-full object-cover group-hover:scale-105 transition duration-500">
                        <div class="absolute top-2.5 left-2.5 flex flex-wrap gap-1 max-w-[90%]">
                            <span class="bg-slate-950/85 text-cyan-300 border border-cyan-400/30 text-[10px] font-semibold px-2 py-0.5 rounded">${catLabel}</span>
                            <span class="bg-slate-950/85 text-emerald-300 border border-emerald-400/30 text-[10px] font-semibold px-2 py-0.5 rounded">${typeLabel}</span>
                            ${pendingBadge}
                        </div>
                    </div>
                    <div class="p-4 flex-1 flex flex-col justify-between gap-3 min-w-0">
                        <div class="flex flex-wrap items-start justify-between gap-2">
                            <div class="space-y-1 min-w-0 flex-1">
                                <div class="flex flex-wrap items-center gap-2 text-[10px] font-mono">
                                    <span class="text-amber-300 bg-amber-400/15 border border-amber-400/25 px-1.5 py-0.5 rounded">${escAttr(item.condition || "Hobici İlanı")}</span>
                                    <span class="text-slate-300"><i class="fa-solid fa-location-dot text-cyan-300 mr-1"></i>${escAttr(item.city)}</span>
                                    <span class="text-slate-300"><i class="fa-solid fa-truck-fast text-emerald-300 mr-1"></i>${escAttr(item.delivery || "Elden / Kargo")}</span>
                                </div>
                                <h3 class="font-bold text-white text-sm sm:text-base group-hover:text-cyan-300 transition">${escAttr(item.title)}</h3>
                                <p class="text-xs text-slate-300/80 line-clamp-2">${escAttr(item.description)}</p>
                            </div>
                            <div class="flex gap-1 shrink-0" onclick="event.stopPropagation()">
                                <button onclick="toggleCompare('${safeId}')" class="${iconBtnSize} rounded-lg bg-slate-950/80 border border-white/15 flex items-center justify-center text-[11px] ${isComp ? "text-cyan-300 border-cyan-400" : "text-slate-300"}" title="Karşılaştır"><i class="fa-solid fa-scale-balanced"></i></button>
                                <button onclick="toggleFavorite('${safeId}')" class="${iconBtnSize} rounded-lg bg-slate-950/80 border border-white/15 flex items-center justify-center text-[11px] ${isFav ? "text-rose-400" : "text-slate-300"}" title="Kaydet"><i class="fa-${isFav ? "solid" : "regular"} fa-bookmark"></i></button>
                                ${ownerButtons}
                            </div>
                        </div>
                        <div class="flex flex-wrap items-center justify-between gap-2.5 pt-2.5 border-t border-white/10" onclick="event.stopPropagation()">
                            <div class="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-slate-200">
                                <span>pH: <strong class="text-cyan-300">${escAttr(item.ph)}</strong></span>
                                <span>Isı: <strong class="text-emerald-300">${escAttr(item.temp)}</strong></span>
                                <span>Hacim: <strong class="text-white">${escAttr(item.tankSize)}</strong></span>
                                <span class="text-cyan-200/70 font-sans">${escAttr(item.seller)}</span>
                            </div>
                            <div class="flex items-center gap-2 shrink-0">
                                <span class="font-mono text-sm font-extrabold text-emerald-300">${escAttr(item.price)}</span>
                                <button onclick="openDetailModal('${safeId}')" class="px-3 py-1.5 rounded-lg btn-glass text-slate-100 text-xs">Detay${qCount > 0 ? ` (${qCount})` : ""}</button>
                                ${tradeActionBtn}
                            </div>
                        </div>
                    </div>
                </article>
            `;
        }

        return `
            <article onclick="openDetailModal('${safeId}')" class="card-surface rounded-2xl overflow-hidden flex flex-col cursor-pointer group ${isPending ? "border-amber-400/50" : ""}">
                <div class="relative h-48 bg-slate-950 overflow-hidden">
                    <img src="${imgSrc}" alt="${escAttr(item.title)}" class="w-full h-full object-cover group-hover:scale-105 transition duration-500">
                    <div class="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-transparent"></div>

                    <div class="absolute top-2 left-2 flex flex-wrap gap-1 max-w-[52%]">
                        <span class="bg-slate-950/85 text-cyan-300 border border-cyan-400/30 text-[9px] sm:text-[10px] font-bold px-1.5 sm:px-2 py-0.5 rounded">${catLabel}</span>
                        <span class="bg-slate-950/85 text-emerald-300 border border-emerald-400/30 text-[9px] sm:text-[10px] font-semibold px-1.5 sm:px-2 py-0.5 rounded">${typeLabel}</span>
                        ${pendingBadge}
                    </div>

                    <div class="absolute top-2 right-2 flex gap-1" onclick="event.stopPropagation()">
                        <button onclick="toggleCompare('${safeId}')" class="${iconBtnSize} rounded-lg bg-slate-950/85 border border-white/15 flex items-center justify-center text-[10px] sm:text-[11px] ${isComp ? "text-cyan-300 border-cyan-400" : "text-slate-200 hover:text-white"}" title="Karşılaştır"><i class="fa-solid fa-scale-balanced"></i></button>
                        <button onclick="toggleFavorite('${safeId}')" class="${iconBtnSize} rounded-lg bg-slate-950/85 border border-white/15 flex items-center justify-center text-[10px] sm:text-[11px] ${isFav ? "text-rose-400" : "text-slate-200 hover:text-white"}" title="Kaydet"><i class="fa-${isFav ? "solid" : "regular"} fa-bookmark"></i></button>
                        ${ownerButtons}
                    </div>

                    <div class="absolute bottom-2 left-3 right-3 flex justify-between items-center gap-2 text-[11px] text-slate-100">
                        <span class="font-medium truncate"><i class="fa-solid fa-location-dot text-cyan-300 mr-1"></i>${escAttr(item.city)}</span>
                        <span class="text-[10px] text-cyan-100 bg-slate-950/80 border border-white/10 px-2 py-0.5 rounded shrink-0 max-w-[46%] truncate">${escAttr(item.seller || "Hobici")}</span>
                    </div>
                </div>

                <div class="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div class="space-y-1.5">
                        <div class="flex items-center justify-between gap-2 text-[10px] font-mono">
                            <span class="text-amber-300 bg-amber-400/15 border border-amber-400/25 px-1.5 py-0.5 rounded truncate">${escAttr(item.condition || "Hobici İlanı")}</span>
                            <span class="text-cyan-200/80 shrink-0"><i class="fa-solid fa-truck-fast text-emerald-300 mr-1"></i>${escAttr(item.delivery || "Elden / Kargo")}</span>
                        </div>
                        <h3 class="font-bold text-white text-sm leading-snug group-hover:text-cyan-300 transition line-clamp-2">${escAttr(item.title)}</h3>
                        <p class="text-xs text-slate-300/80 line-clamp-2">${escAttr(item.description)}</p>
                    </div>

                    <div class="grid grid-cols-3 gap-1.5 p-2 bg-black/30 rounded-xl border border-white/10 font-mono text-[10px]">
                        <div><span class="text-[9px] text-slate-400 block font-sans">pH / Isı</span><span class="text-cyan-300 font-semibold">${item.ph === "N/A" ? "Ekipman" : escAttr(item.ph) + " • " + escAttr(item.temp)}</span></div>
                        <div><span class="text-[9px] text-slate-400 block font-sans">Su</span><span class="text-white truncate block">${escAttr(item.waterType)}</span></div>
                        <div><span class="text-[9px] text-slate-400 block font-sans">Hacim</span><span class="text-emerald-300 truncate block">${escAttr(item.tankSize || "-")}</span></div>
                    </div>

                    <div class="pt-2.5 border-t border-white/10 flex items-center justify-between gap-2" onclick="event.stopPropagation()">
                        <span class="font-mono text-xs font-extrabold text-emerald-300 truncate">${escAttr(item.price)}</span>
                        <div class="flex gap-1.5 shrink-0">
                            <button onclick="openDetailModal('${safeId}')" class="px-2.5 py-1.5 rounded-lg btn-glass text-slate-100 text-xs flex items-center gap-1">
                                <span>Detay</span>
                                ${qCount > 0 ? `<span class="font-mono text-[10px] text-cyan-300">(${qCount})</span>` : ""}
                            </button>
                            ${tradeActionBtn}
                        </div>
                    </div>
                </div>
            </article>
        `;
    }).join("");
}

// =========================================================
// FAVORİ, KARŞILAŞTIRMA & HESAPLAYICI
// =========================================================
window.toggleFavorite = function(id) {
    favoriteIds = favoriteIds.includes(id) ? favoriteIds.filter(x => x !== id) : [...favoriteIds, id];
    safeSetStorage(STORAGE_KEYS.favorites, JSON.stringify(favoriteIds));
    document.getElementById("fav-count-label").textContent = favoriteIds.length;
    renderListings();
};

function updateCompareBar() {
    const bar = document.getElementById("compare-bar");
    document.getElementById("compare-count").textContent = compareIds.length;
    if (compareIds.length === 0) {
        bar.classList.add("hidden");
        bar.classList.remove("flex");
    } else {
        bar.classList.remove("hidden");
        bar.classList.add("flex");
    }
}

window.toggleCompare = function(id) {
    if (compareIds.includes(id)) compareIds = compareIds.filter(x => x !== id);
    else if (compareIds.length < 3) compareIds.push(id);
    else return showToast("En fazla 3 ilan karşılaştırılabilir.", "warning");
    updateCompareBar();
    renderListings();
};

window.clearCompare = function() {
    compareIds = [];
    updateCompareBar();
    renderListings();
};

window.openCompareModal = function() {
    const items = compareIds.map(id => stateListings.find(x => x.id === id)).filter(Boolean);
    if (items.length === 0) return showToast("Karşılaştırmak için en az 1 ilan seçin.", "warning");
    const phs = items.map(i => parseFloat(i.ph)).filter(v => !isNaN(v));
    const waters = [...new Set(items.map(i => i.waterType).filter(w => w && w !== "N/A"))];
    let msg = `<span class="text-emerald-300 font-bold">Parametreler Uyumlu:</span> Seçilen ilanlar aynı akvaryum koşullarında bir arada kullanılabilir.`;
    if (waters.length > 1) {
        msg = `<span class="text-rose-400 font-bold">Su Tipi Uyumsuz:</span> ${escAttr(waters.join(" ve "))} türleri aynı tankta bakılamaz.`;
    } else if (phs.length >= 2 && Math.max(...phs) - Math.min(...phs) > 0.8) {
        msg = `<span class="text-amber-300 font-bold">pH Farkı Var:</span> Türler arasında ${(Math.max(...phs) - Math.min(...phs)).toFixed(1)} pH farkı bulunuyor.`;
    }

    document.getElementById("compare-verdict").innerHTML = msg;
    document.getElementById("compare-table-container").innerHTML = `
        <table class="w-full text-left text-xs border-collapse">
            <thead><tr class="border-b border-white/10 text-slate-300"><th class="py-2 pr-2">Özellik</th>${items.map(i => `<th class="py-2 px-2 text-white">${escAttr(i.title)}</th>`).join("")}</tr></thead>
            <tbody class="divide-y divide-white/10 font-mono">
                <tr><td class="py-2 pr-2 font-sans text-slate-400">Fiyat</td>${items.map(i => `<td class="py-2 px-2 text-emerald-300">${escAttr(i.price)}</td>`).join("")}</tr>
                <tr><td class="py-2 pr-2 font-sans text-slate-400">pH / Isı</td>${items.map(i => `<td class="py-2 px-2 text-cyan-300">${escAttr(i.ph)} / ${escAttr(i.temp)}</td>`).join("")}</tr>
                <tr><td class="py-2 pr-2 font-sans text-slate-400">Su Tipi</td>${items.map(i => `<td class="py-2 px-2 text-slate-100">${escAttr(i.waterType)}</td>`).join("")}</tr>
                <tr><td class="py-2 pr-2 font-sans text-slate-400">Hacim</td>${items.map(i => `<td class="py-2 px-2">${escAttr(i.tankSize || "-")}</td>`).join("")}</tr>
                <tr><td class="py-2 pr-2 font-sans text-slate-400">Durum / Mizaç</td>${items.map(i => `<td class="py-2 px-2 text-amber-300">${escAttr(i.temperament || i.condition)}</td>`).join("")}</tr>
            </tbody>
        </table>
    `;
    document.getElementById("modal-compare").classList.remove("hidden");
};
window.closeCompareModal = () => document.getElementById("modal-compare").classList.add("hidden");

window.calculateTankVolume = function() {
    const l = Math.max(0, +document.getElementById("calc-l").value || 0);
    const w = Math.max(0, +document.getElementById("calc-w").value || 0);
    const h = Math.max(0, +document.getElementById("calc-h").value || 0);
    if (!l || !w || !h) {
        return showToast("Lütfen geçerli uzunluk, genişlik ve yükseklik girin.", "warning");
    }
    const gross = Math.round((l * w * h) / 1000);
    const net = Math.round(gross * 0.85);
    const note = net >= 150
        ? "Discus, Malawi ciklet kolonisi veya büyük karma tanklar için uygundur."
        : net >= 70
            ? "Melek çifti, 15-20'li sürü tetraları veya soğuk su aksolotl için uygundur."
            : "Nano karides, Betta veya küçük canlı doğuran grupları için uygundur.";
    document.getElementById("calc-result").innerHTML = `<div class="flex justify-between"><span class="text-slate-400">Hacim:</span><span class="font-mono font-bold text-cyan-300">${gross} L brüt • ~${net} L net</span></div><p class="text-slate-200">${note}</p>`;
};

// =========================================================
// DETAY & SORU-CEVAP MODALI
// =========================================================
window.openDetailModal = function(id) {
    const item = stateListings.find(x => x.id === id);
    if (!item || !canViewListing(item)) return;
    activeDetailId = id;

    document.getElementById("detail-img").src = customPhotosObj[item.id] || item.image;
    document.getElementById("detail-title").textContent = item.title;
    document.getElementById("detail-price").textContent = item.price;
    document.getElementById("detail-seller").textContent = `${item.seller || "Hobici"} • ${item.city}`;
    document.getElementById("detail-desc").textContent = item.description;
    document.getElementById("detail-ph").textContent = item.ph;
    document.getElementById("detail-temp").textContent = item.temp;
    document.getElementById("detail-tank").textContent = item.tankSize || "-";
    document.getElementById("detail-temperament").textContent = item.temperament || item.condition;

    document.getElementById("detail-badges").innerHTML = `
        <span class="bg-slate-950/85 text-cyan-300 border border-cyan-400/30 text-[10px] px-2 py-0.5 rounded">${escAttr(item.waterType)}</span>
        <span class="bg-slate-950/85 text-amber-300 border border-amber-400/30 text-[10px] px-2 py-0.5 rounded">${escAttr(item.condition || "Hobici")}</span>
        <span class="bg-slate-950/85 text-emerald-300 border border-emerald-400/30 text-[10px] px-2 py-0.5 rounded">${escAttr(item.delivery || "Elden / Kargo")}</span>
        ${item.status === "pending" ? `<span class="bg-amber-500 text-slate-950 text-[10px] font-extrabold px-2 py-0.5 rounded">İncelemede</span>` : ""}
    `;

    const editable = canModifyListing(item);
    const editBtn = document.getElementById("detail-edit-btn");
    const delBtn = document.getElementById("detail-delete-btn");
    const tradeBtn = document.getElementById("detail-trade-btn");
    const isOwn = Boolean(currentUser && item.ownerId === currentUser.id);

    editBtn.classList.toggle("hidden", !editable);
    delBtn.classList.toggle("hidden", !editable);
    editBtn.onclick = () => { closeDetailModal(); openEditModal(item.id); };
    delBtn.onclick = () => { closeDetailModal(); promptDelete(item.id); };

    if (isOwn) {
        tradeBtn.textContent = "Kendi İlanınız";
        tradeBtn.disabled = true;
        tradeBtn.className = "px-4 py-2 rounded-lg btn-glass text-slate-400 font-semibold cursor-not-allowed";
        tradeBtn.onclick = null;
    } else {
        tradeBtn.textContent = "Teklif Gönder";
        tradeBtn.disabled = false;
        tradeBtn.className = "px-4 py-2 rounded-lg btn-primary-glow text-slate-950 font-extrabold";
        tradeBtn.onclick = () => { closeDetailModal(); openTradeModal(item.id); };
    }

    renderDetailQuestions(id);
    document.getElementById("modal-detail").classList.remove("hidden");
};
window.closeDetailModal = () => document.getElementById("modal-detail").classList.add("hidden");

function renderDetailQuestions(id) {
    const item = stateListings.find(x => x.id === id);
    const canAnswer = item ? canModifyListing(item) : false;
    const qs = questionsMap[id] || [];
    const container = document.getElementById("detail-questions-list");

    if (qs.length === 0) {
        container.innerHTML = `<p class="text-[11px] text-slate-400">Henüz soru sorulmamış. İlk soruyu siz sorabilirsiniz.</p>`;
        return;
    }

    container.innerHTML = qs.map((q, idx) => {
        const qId = escAttr(q.id || `q-${idx}`);
        const answerBlock = q.answer
            ? `<p class="text-slate-300 pl-3 border-l-2 border-emerald-400/60"><strong class="text-emerald-300">Satıcı Cevabı:</strong> ${escAttr(q.answer)}</p>`
            : canAnswer
                ? `<form onsubmit="submitQuestionAnswer(event, '${escAttr(id)}', '${qId}')" class="flex gap-1.5 pt-1">
                        <input type="text" required placeholder="Cevabınızı yazın..." class="flex-1 input-glass rounded-lg px-2.5 py-1 text-[11px] text-white">
                        <button type="submit" class="px-2.5 py-1 rounded-lg bg-emerald-500/25 border border-emerald-400/40 text-emerald-200 text-[11px] font-semibold">Yanıtla</button>
                   </form>`
                : "";
        const delBtn = isAdmin()
            ? `<button type="button" onclick="deleteQuestion('${escAttr(id)}', '${qId}')" class="text-rose-400 hover:text-rose-300 text-[10px] shrink-0" title="Soruyu Sil"><i class="fa-solid fa-trash-can"></i></button>`
            : "";

        return `
            <div class="p-2.5 rounded-lg bg-black/30 border border-white/10 space-y-1.5">
                <div class="flex justify-between items-start gap-2">
                    <span class="text-slate-100"><strong class="text-cyan-300">${escAttr(q.authorName || "Soru")}:</strong> ${escAttr(q.text)}</span>
                    <div class="flex items-center gap-2 shrink-0">
                        <span class="font-mono text-[10px] text-slate-400">${escAttr(q.time)}</span>
                        ${delBtn}
                    </div>
                </div>
                ${answerBlock}
            </div>
        `;
    }).join("");
}

window.submitQuestionAnswer = function(e, listingId, qId) {
    e.preventDefault();
    const item = stateListings.find(x => x.id === listingId);
    if (!canModifyListing(item)) return showToast("Bu soruyu yanıtlama yetkiniz yok.", "error");
    const inp = e.target.querySelector("input");
    const val = inp ? inp.value.trim() : "";
    if (!val) return;
    const list = questionsMap[listingId] || [];
    const target = list.find((q, idx) => (q.id || `q-${idx}`) === qId);
    if (target) {
        target.answer = val;
        saveQuestions();
        renderDetailQuestions(listingId);
        if (isAdminPanelOpen()) renderAdminTab();
        showToast("Yanıtınız kaydedildi.");
    }
};

window.deleteQuestion = function(listingId, qId) {
    if (!isAdmin()) return showToast("Bu işlem yalnızca yöneticiler içindir.", "error");
    const list = questionsMap[listingId] || [];
    questionsMap[listingId] = list.filter((q, idx) => (q.id || `q-${idx}`) !== qId);
    if (questionsMap[listingId].length === 0) delete questionsMap[listingId];
    saveQuestions();
    if (activeDetailId === listingId) renderDetailQuestions(listingId);
    renderListings();
    if (isAdminPanelOpen()) renderAdminTab();
    showToast("Soru silindi.");
};

// =========================================================
// İLAN CRUD (EKLE, DÜZENLE, FOTO, SİL)
// =========================================================
window.openEditModal = function(id) {
    const item = stateListings.find(x => x.id === id);
    if (!item) return;
    if (!requireAuth("İlan düzenlemek için giriş yapmalısınız.")) return;
    if (!canModifyListing(item)) return showToast("Yalnızca kendi ilanınızı düzenleyebilirsiniz.", "error");

    document.getElementById("edit-id").value = item.id;
    document.getElementById("edit-title").value = item.title;
    document.getElementById("edit-city").value = item.city;
    document.getElementById("edit-category").value = item.category;
    document.getElementById("edit-type").value = item.type;
    document.getElementById("edit-price").value = item.price;
    document.getElementById("edit-condition").value = item.condition || "";
    document.getElementById("edit-delivery").value = item.delivery || "Elden / Kargo";
    document.getElementById("edit-ph").value = item.ph;
    document.getElementById("edit-temp").value = item.temp;
    document.getElementById("edit-water").value = item.waterType;
    document.getElementById("edit-tank").value = item.tankSize || "";
    document.getElementById("edit-desc").value = item.description;
    document.getElementById("modal-edit").classList.remove("hidden");
};
window.closeEditModal = () => document.getElementById("modal-edit").classList.add("hidden");

window.triggerCardImageReplace = function(id) {
    const item = stateListings.find(x => x.id === id);
    if (!item) return;
    if (!requireAuth("Fotoğraf güncellemek için giriş yapmalısınız.")) return;
    if (!canModifyListing(item)) return showToast("Yalnızca kendi ilanınızın fotoğrafını değiştirebilirsiniz.", "error");
    activeCardReplaceId = id;
    document.getElementById("global-card-file-input").click();
};

window.promptDelete = function(id) {
    const item = stateListings.find(x => x.id === id);
    if (!item) return;
    if (!requireAuth("İlan silmek için giriş yapmalısınız.")) return;
    if (!canModifyListing(item)) return showToast("Yalnızca kendi ilanınızı silebilirsiniz.", "error");
    pendingDeleteId = id;
    document.getElementById("delete-item-title").textContent = `"${item.title}" yayından kaldırılacak.`;
    document.getElementById("modal-delete").classList.remove("hidden");
};

// =========================================================
// TEKLİFLER & TAKAS AKIŞI
// =========================================================
window.openTradeModal = function(id) {
    const item = stateListings.find(x => x.id === id);
    if (!item) return;
    if (!requireAuth("Teklif göndermek için giriş yapmalısınız.")) return;
    if (item.ownerId === currentUser.id) return showToast("Kendi ilanınıza teklif gönderemezsiniz.", "warning");

    pendingTradeId = item.id;
    document.getElementById("trade-target-title").textContent = item.title;
    document.getElementById("trade-sender-name").value = currentUser.name;
    document.getElementById("trade-sender-contact").value = currentUser.email;
    document.getElementById("modal-trade").classList.remove("hidden");
};

window.appendTradeChip = function(text) {
    const box = document.getElementById("trade-notes");
    box.value = box.value.trim() ? `${box.value.trim()} + ${text}` : `Teklifim: ${text}`;
    box.focus();
};

window.setOfferStatus = function(offerId, status) {
    const idx = stateOffers.findIndex(o => o.id === offerId);
    if (idx === -1) return;
    const offer = stateOffers[idx];
    if (!isAdmin() && (!currentUser || offer.ownerId !== currentUser.id)) {
        return showToast("Bu teklifi yalnızca ilan sahibi veya yönetici güncelleyebilir.", "error");
    }
    offer.status = status;
    saveOffers();
    renderOffersList();
    if (isAdminPanelOpen()) renderAdminTab();
    showToast(`Teklif durumu: ${status}`);
};

window.deleteOffer = function(offerId) {
    if (!isAdmin()) return showToast("Teklif silme yalnızca yöneticiler içindir.", "error");
    stateOffers = stateOffers.filter(o => o.id !== offerId);
    saveOffers();
    renderOffersList();
    if (isAdminPanelOpen()) renderAdminTab();
    showToast("Teklif silindi.");
};

function renderOffersList() {
    const box = document.getElementById("offers-container");
    const summary = document.getElementById("offers-summary-label");
    const visible = getVisibleOffersForCurrentUser();

    if (summary) {
        summary.textContent = isAdmin()
            ? `Yönetici görünümü: Tüm platformda ${visible.length} teklif`
            : `Size gelen ve gönderdiğiniz ${visible.length} teklif`;
    }

    if (visible.length === 0) {
        box.innerHTML = `<p class="text-center py-6 text-slate-400">Henüz teklif bulunmuyor.</p>`;
        return;
    }

    box.innerHTML = visible.map(o => {
        const statusColor = o.status === "Kabul Edildi" ? "text-emerald-300" : o.status === "Reddedildi" ? "text-rose-400" : "text-amber-300";
        const canAct = isAdmin() || (currentUser && o.ownerId === currentUser.id);
        const directionBadge = currentUser && o.senderUserId === currentUser.id
            ? `<span class="text-[9px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-200 border border-cyan-400/30">Gönderilen</span>`
            : `<span class="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-200 border border-emerald-400/30">Gelen</span>`;

        return `
            <div class="p-3 bg-black/30 rounded-xl border border-white/10 space-y-1.5">
                <div class="flex flex-wrap justify-between items-center gap-2 text-[10px]">
                    <div class="flex items-center gap-1.5 min-w-0">
                        ${!isAdmin() ? directionBadge : ""}
                        <span class="text-cyan-300 font-semibold truncate">${escAttr(o.targetTitle)}</span>
                    </div>
                    <span class="font-mono ${statusColor} shrink-0">${escAttr(o.date)} • ${escAttr(o.status || "Beklemede")}</span>
                </div>
                <p class="text-slate-100 leading-relaxed">${escAttr(o.notes)}</p>
                <div class="flex flex-wrap justify-between items-center gap-2 pt-1.5 border-t border-white/10 text-[11px] text-slate-300">
                    <span>${escAttr(o.senderName)} (${escAttr(o.contact)})</span>
                    ${canAct ? `
                        <div class="flex gap-1">
                            <button onclick="setOfferStatus('${escAttr(o.id)}', 'Kabul Edildi')" class="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] hover:bg-emerald-500/30">Kabul</button>
                            <button onclick="setOfferStatus('${escAttr(o.id)}', 'Reddedildi')" class="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px] hover:bg-rose-500/30">Red</button>
                            ${isAdmin() ? `<button onclick="deleteOffer('${escAttr(o.id)}')" class="px-2 py-0.5 rounded bg-white/5 text-slate-300 text-[10px] hover:text-rose-300" title="Sil"><i class="fa-solid fa-trash-can"></i></button>` : ""}
                        </div>
                    ` : `<span class="text-[10px] text-slate-400">Satıcı yanıtı bekleniyor</span>`}
                </div>
            </div>
        `;
    }).join("");
}

// =========================================================
// ADMİN YÖNETİM PANELİ
// =========================================================
function isAdminPanelOpen() {
    return !document.getElementById("modal-admin").classList.contains("hidden");
}

function openAdminPanel() {
    if (!isAdmin()) return showToast("Yönetim paneli yalnızca yöneticilere açıktır.", "error");
    document.getElementById("modal-admin").classList.remove("hidden");
    renderAdminTab();
}

window.adminSwitchTab = function(tab) {
    activeAdminTab = tab;
    document.querySelectorAll(".admin-tab-btn").forEach(btn => {
        const active = btn.dataset.adminTab === tab;
        btn.className = active
            ? "admin-tab-btn px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-400/20 text-amber-200 border border-amber-400/40"
            : "admin-tab-btn px-3 py-1.5 rounded-lg text-xs font-medium btn-glass text-slate-200";
    });
    renderAdminTab();
};

window.adminToggleListingStatus = function(id) {
    if (!isAdmin()) return;
    const item = stateListings.find(x => x.id === id);
    if (!item) return;
    item.status = item.status === "pending" ? "published" : "pending";
    saveListings();
    renderListings();
    renderAdminTab();
    showToast(item.status === "published" ? "İlan yayına alındı." : "İlan incelemeye alındı.", "info");
};

window.toggleUserRole = function(userId) {
    if (!isAdmin()) return;
    if (userId === currentUser.id) return showToast("Kendi rolünüzü değiştiremezsiniz.", "warning");
    const u = stateUsers.find(x => x.id === userId);
    if (!u || u.isProtected || u.isDemo) return showToast("Bu hesap korumalıdır.", "warning");
    u.role = u.role === "admin" ? "hobici" : "admin";
    saveUsers();
    renderAdminTab();
    showToast(`${u.name} yeni rolü: ${u.role.toUpperCase()}`);
};

window.deleteUser = function(userId) {
    if (!isAdmin()) return;
    if (userId === currentUser.id) return showToast("Aktif yönetici hesabını silemezsiniz.", "warning");
    const u = stateUsers.find(x => x.id === userId);
    if (!u || u.isProtected || u.isDemo) return showToast("Bu hesap korumalıdır, silinemez.", "warning");
    stateUsers = stateUsers.filter(x => x.id !== userId);
    saveUsers();
    renderAdminTab();
    showToast("Kullanıcı hesabı silindi.");
};

function renderAdminTab() {
    const container = document.getElementById("admin-tab-content");
    const q = (document.getElementById("admin-filter-input").value || "").toLowerCase().trim();

    if (activeAdminTab === "ilanlar") {
        const rows = stateListings.filter(i =>
            !q || `${i.title} ${i.city} ${i.seller} ${i.status}`.toLowerCase().includes(q)
        );
        if (rows.length === 0) {
            container.innerHTML = `<p class="text-slate-400 py-6 text-center">Eşleşen ilan bulunamadı.</p>`;
            return;
        }
        container.innerHTML = `
            <table class="w-full text-left border-collapse min-w-[640px]">
                <thead>
                    <tr class="border-b border-white/10 text-slate-300 text-[11px]">
                        <th class="py-2 pr-2">Başlık</th>
                        <th class="py-2 px-2">Satıcı / Şehir</th>
                        <th class="py-2 px-2">Fiyat</th>
                        <th class="py-2 px-2">Durum</th>
                        <th class="py-2 pl-2 text-right">İşlem</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-white/10">
                    ${rows.map(i => {
                        const pending = i.status === "pending";
                        const sid = escAttr(i.id);
                        return `
                            <tr class="hover:bg-white/5">
                                <td class="py-2 pr-2 font-semibold text-white max-w-[240px] truncate">${escAttr(i.title)}</td>
                                <td class="py-2 px-2 text-slate-300">${escAttr(i.seller)} • ${escAttr(i.city)}</td>
                                <td class="py-2 px-2 font-mono text-emerald-300 whitespace-nowrap">${escAttr(i.price)}</td>
                                <td class="py-2 px-2 whitespace-nowrap">
                                    <span class="px-2 py-0.5 rounded text-[10px] font-bold ${pending ? "bg-amber-400/20 text-amber-300 border border-amber-400/35" : "bg-emerald-400/20 text-emerald-300 border border-emerald-400/35"}">
                                        ${pending ? "İncelemede" : "Yayında"}
                                    </span>
                                </td>
                                <td class="py-2 pl-2 text-right whitespace-nowrap space-x-1">
                                    <button onclick="adminToggleListingStatus('${sid}')" class="px-2 py-1 rounded btn-glass text-[10px] ${pending ? "text-emerald-300" : "text-amber-300"}">${pending ? "Yayınla" : "İncele"}</button>
                                    <button onclick="openEditModal('${sid}')" class="px-2 py-1 rounded btn-glass text-cyan-200 text-[10px]" title="Düzenle"><i class="fa-solid fa-pen"></i></button>
                                    <button onclick="openDetailModal('${sid}')" class="px-2 py-1 rounded btn-glass text-slate-200 text-[10px]" title="Görüntüle"><i class="fa-solid fa-eye"></i></button>
                                    <button onclick="promptDelete('${sid}')" class="px-2 py-1 rounded bg-rose-500/20 text-rose-300 text-[10px]" title="Sil"><i class="fa-solid fa-trash-can"></i></button>
                                </td>
                            </tr>
                        `;
                    }).join("")}
                </tbody>
            </table>
        `;
    } else if (activeAdminTab === "teklifler") {
        const rows = stateOffers.filter(o =>
            !q || `${o.targetTitle} ${o.senderName} ${o.notes} ${o.status}`.toLowerCase().includes(q)
        );
        if (rows.length === 0) {
            container.innerHTML = `<p class="text-slate-400 py-6 text-center">Kayıtlı teklif yok.</p>`;
            return;
        }
        container.innerHTML = rows.map(o => `
            <div class="p-3 bg-black/30 rounded-xl border border-white/10 space-y-1.5">
                <div class="flex flex-wrap justify-between gap-2 text-[11px]">
                    <strong class="text-cyan-300">${escAttr(o.targetTitle)}</strong>
                    <span class="font-mono text-amber-300">${escAttr(o.status || "Beklemede")} • ${escAttr(o.date)}</span>
                </div>
                <p class="text-slate-200">${escAttr(o.notes)}</p>
                <div class="flex flex-wrap justify-between items-center gap-2 pt-1 text-[10px] text-slate-400 border-t border-white/10">
                    <span>${escAttr(o.senderName)} (${escAttr(o.contact)})</span>
                    <div class="flex gap-1">
                        <button onclick="setOfferStatus('${escAttr(o.id)}','Kabul Edildi')" class="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">Kabul</button>
                        <button onclick="setOfferStatus('${escAttr(o.id)}','Reddedildi')" class="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300">Red</button>
                        <button onclick="deleteOffer('${escAttr(o.id)}')" class="px-2 py-0.5 rounded bg-white/10 text-slate-300 hover:text-rose-300">Sil</button>
                    </div>
                </div>
            </div>
        `).join("");
    } else if (activeAdminTab === "sorular") {
        const flat = [];
        Object.entries(questionsMap).forEach(([listingId, arr]) => {
            const listing = stateListings.find(l => l.id === listingId);
            (arr || []).forEach((itemQ, idx) => {
                flat.push({
                    listingId,
                    listingTitle: listing ? listing.title : listingId,
                    qId: itemQ.id || `q-${idx}`,
                    authorName: itemQ.authorName || "Hobici",
                    text: itemQ.text,
                    answer: itemQ.answer || "",
                    time: itemQ.time || ""
                });
            });
        });
        const rows = flat.filter(x => !q || `${x.listingTitle} ${x.text} ${x.authorName} ${x.answer}`.toLowerCase().includes(q));
        if (rows.length === 0) {
            container.innerHTML = `<p class="text-slate-400 py-6 text-center">Kayıtlı soru yok.</p>`;
            return;
        }
        container.innerHTML = rows.map(row => `
            <div class="p-3 bg-black/30 rounded-xl border border-white/10 space-y-1.5">
                <div class="flex flex-wrap justify-between gap-2 text-[11px]">
                    <span class="text-cyan-300 font-semibold">${escAttr(row.listingTitle)}</span>
                    <span class="font-mono text-slate-400">${escAttr(row.time)}</span>
                </div>
                <p class="text-slate-100"><strong>${escAttr(row.authorName)}:</strong> ${escAttr(row.text)}</p>
                ${row.answer ? `<p class="text-emerald-300 text-[11px]">↳ ${escAttr(row.answer)}</p>` : `<p class="text-amber-300 text-[10px]">Henüz yanıtlanmadı</p>`}
                <div class="flex justify-end gap-1.5 pt-1">
                    <button onclick="openDetailModal('${escAttr(row.listingId)}')" class="px-2 py-0.5 rounded btn-glass text-cyan-200 text-[10px]">İlana Git</button>
                    <button onclick="deleteQuestion('${escAttr(row.listingId)}','${escAttr(row.qId)}')" class="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px]">Sil</button>
                </div>
            </div>
        `).join("");
    } else if (activeAdminTab === "kullanicilar") {
        const rows = stateUsers.filter(u => !q || `${u.name} ${u.email} ${u.city} ${u.role}`.toLowerCase().includes(q));
        container.innerHTML = `
            <table class="w-full text-left border-collapse min-w-[580px]">
                <thead>
                    <tr class="border-b border-white/10 text-slate-300 text-[11px]">
                        <th class="py-2 pr-2">Kullanıcı</th>
                        <th class="py-2 px-2">E-posta</th>
                        <th class="py-2 px-2">Şehir</th>
                        <th class="py-2 px-2">Rol</th>
                        <th class="py-2 px-2">İlan</th>
                        <th class="py-2 pl-2 text-right">İşlem</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-white/10">
                    ${rows.map(u => {
                        const count = stateListings.filter(l => l.ownerId === u.id).length;
                        const isAdm = u.role === "admin";
                        return `
                            <tr class="hover:bg-white/5">
                                <td class="py-2 pr-2 font-semibold text-white">${escAttr(u.name)}</td>
                                <td class="py-2 px-2 font-mono text-slate-300">${escAttr(u.email)}</td>
                                <td class="py-2 px-2 text-slate-300">${escAttr(u.city || "-")}</td>
                                <td class="py-2 px-2"><span class="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${isAdm ? "bg-amber-400/20 text-amber-300" : "bg-emerald-400/20 text-emerald-300"}">${escAttr(u.role)}</span></td>
                                <td class="py-2 px-2 font-mono text-cyan-300">${count}</td>
                                <td class="py-2 pl-2 text-right whitespace-nowrap space-x-1">
                                    ${u.isProtected || u.isDemo
                                        ? `<span class="text-[10px] text-slate-400">Korumalı</span>`
                                        : `<button onclick="toggleUserRole('${escAttr(u.id)}')" class="px-2 py-1 rounded btn-glass text-cyan-200 text-[10px]">Rol Değiştir</button>
                                           <button onclick="deleteUser('${escAttr(u.id)}')" class="px-2 py-1 rounded bg-rose-500/20 text-rose-300 text-[10px]">Sil</button>`}
                                </td>
                            </tr>
                        `;
                    }).join("")}
                </tbody>
            </table>
        `;
    }
}

// =========================================================
// FİLTRE SIFIRLAMA & GÖRSEL SIKIŞTIRMA
// =========================================================
window.resetAllFilters = function() {
    activeCategoryTab = "hepsi";
    activeQuickPill = "all";
    compatPh = null;
    document.getElementById("filter-search").value = "";
    document.getElementById("filter-city").value = "hepsi";
    document.getElementById("filter-type").value = "hepsi";
    document.getElementById("filter-water").value = "hepsi";
    document.getElementById("filter-ph").value = 9.0;
    document.getElementById("ph-value-display").textContent = "9.0";
    document.getElementById("filter-fav-only").checked = false;
    const mineBox = document.getElementById("filter-mine-only");
    if (mineBox) mineBox.checked = false;
    document.getElementById("sort-select").value = "default";
    renderListings();
};

function compressImg(file, cb) {
    const r = new FileReader();
    r.onload = e => {
        const img = new Image();
        img.onload = () => {
            const c = document.createElement("canvas");
            let w = img.width, h = img.height, max = 600;
            if (w > h && w > max) { h = Math.round(h * max / w); w = max; }
            else if (h > max) { w = Math.round(w * max / h); h = max; }
            c.width = w; c.height = h;
            c.getContext("2d").drawImage(img, 0, 0, w, h);
            cb(c.toDataURL("image/jpeg", 0.72));
        };
        img.onerror = () => showToast("Geçersiz dosya: lütfen bir fotoğraf seçin.", "error");
        img.src = e.target.result;
    };
    r.readAsDataURL(file);
}

// =========================================================
// OLAY DİNLEYİCİLERİ
// =========================================================
function setupEvents() {
    // Kategoriler & Hızlı etiketler
    document.querySelectorAll(".cat-btn").forEach(btn =>
        btn.addEventListener("click", () => { activeCategoryTab = btn.dataset.cat; renderListings(); })
    );
    document.querySelectorAll(".quick-pill").forEach(btn =>
        btn.addEventListener("click", () => { activeQuickPill = btn.dataset.quick; renderListings(); })
    );

    // Filtreler
    ["filter-city", "filter-type", "filter-water", "filter-fav-only", "sort-select", "filter-mine-only"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener("change", renderListings);
    });
    document.getElementById("filter-search").addEventListener("input", renderListings);
    document.getElementById("filter-ph").addEventListener("input", e => {
        document.getElementById("ph-value-display").textContent = (+e.target.value).toFixed(1);
        renderListings();
    });
    document.getElementById("btn-clear-filters").addEventListener("click", () => {
        resetAllFilters();
        showToast("Filtreler temizlendi.", "info");
    });

    // Araç modalları
    document.getElementById("btn-open-calc").addEventListener("click", () => document.getElementById("modal-calc").classList.remove("hidden"));
    document.getElementById("btn-open-compat").addEventListener("click", () => document.getElementById("modal-compat").classList.remove("hidden"));
    document.getElementById("btn-close-compat").addEventListener("click", () => document.getElementById("modal-compat").classList.add("hidden"));
    document.getElementById("btn-apply-compat").addEventListener("click", () => {
        const w = document.getElementById("compat-water").value;
        const rawPh = parseFloat(document.getElementById("compat-ph").value);
        const clampedPh = isNaN(rawPh) ? 7.0 : Math.min(9.0, Math.max(5.5, rawPh));
        compatPh = clampedPh;
        document.getElementById("filter-water").value = w;
        document.getElementById("filter-ph").value = 9.0;
        document.getElementById("ph-value-display").textContent = "9.0";
        document.getElementById("modal-compat").classList.add("hidden");
        renderListings();
        showToast(`${w}, pH ${clampedPh.toFixed(1)} ± 0.5 uyumlu ilanlar listelendi.`);
    });

    // Giriş / Kayıt / Çıkış
    document.getElementById("btn-open-auth").addEventListener("click", () => openAuthModal("login"));
    document.getElementById("btn-close-auth").addEventListener("click", closeAuthModal);
    document.getElementById("btn-toggle-login-pass").addEventListener("click", () => {
        const inp = document.getElementById("login-password");
        const icon = document.querySelector("#btn-toggle-login-pass i");
        const show = inp.type === "password";
        inp.type = show ? "text" : "password";
        if (icon) icon.className = show ? "fa-regular fa-eye-slash" : "fa-regular fa-eye";
    });

    document.getElementById("btn-demo-hobici").addEventListener("click", () => {
        const demo = stateUsers.find(u => u.email === DEMO_HOBICI_EMAIL);
        if (!demo) return showToast("Demo Hobici hesabı bulunamadı.", "error");
        setSession(demo);
        closeAuthModal();
        showToast(`Demo Hobici olarak giriş yapıldı: ${demo.name}`);
    });

    document.getElementById("btn-logout").addEventListener("click", () => {
        setSession(null);
        document.getElementById("modal-admin").classList.add("hidden");
        document.getElementById("modal-offers-list").classList.add("hidden");
        showToast("Oturum kapatıldı.", "info");
    });

    document.getElementById("form-login").addEventListener("submit", async e => {
        e.preventDefault();
        const email = document.getElementById("login-email").value.trim().toLowerCase();
        const pass = document.getElementById("login-password").value;

        if (email === ADMIN_EMAIL) {
            if (!ADMIN_PASS_SHA256) {
                return showToast("Admin hash tanımlı değil. app.js içindeki ADMIN_PASS_SHA256 değerini ayarlayın.", "warning");
            }
            const digest = await sha256Hex(pass);
            if (!digest) {
                return showToast("Güvenli doğrulama için Live Server veya HTTPS (GitHub Pages) kullanın.", "warning");
            }
            if (digest !== ADMIN_PASS_SHA256.toLowerCase()) {
                return showToast("E-posta veya parola hatalı.", "error");
            }
            const adminUser = stateUsers.find(u => u.email === ADMIN_EMAIL) || DEFAULT_USERS[0];
            setSession(adminUser);
            e.target.reset();
            closeAuthModal();
            showToast("Yönetici (Admin) girişi başarılı.");
            return;
        }

        if (email === DEMO_HOBICI_EMAIL) {
            return showToast("Demo Hobici için aşağıdaki 'Demo Hobici' butonunu kullanın.", "info");
        }

        const user = stateUsers.find(u => u.email.toLowerCase() === email);
        if (!user || !user.passwordHash) {
            return showToast("E-posta veya parola hatalı.", "error");
        }
        const digest = await sha256Hex(pass);
        if (!digest) {
            return showToast("Güvenli doğrulama için Live Server veya HTTPS (GitHub Pages) kullanın.", "warning");
        }
        if (digest !== user.passwordHash) {
            return showToast("E-posta veya parola hatalı.", "error");
        }
        setSession(user);
        e.target.reset();
        closeAuthModal();
        showToast(`Hoş geldin ${user.name}!`);
    });

    document.getElementById("form-register").addEventListener("submit", async e => {
        e.preventDefault();
        const name = document.getElementById("reg-name").value.trim();
        const city = document.getElementById("reg-city").value.trim();
        const email = document.getElementById("reg-email").value.trim().toLowerCase();
        const pass = document.getElementById("reg-password").value;
        const pass2 = document.getElementById("reg-password-confirm").value;

        if (pass.length < 6) return showToast("Parola en az 6 karakter olmalıdır.", "warning");
        if (pass !== pass2) return showToast("Parolalar eşleşmiyor.", "error");
        if (stateUsers.some(u => u.email.toLowerCase() === email)) {
            return showToast("Bu e-posta adresi zaten kayıtlı.", "error");
        }
        const digest = await sha256Hex(pass);
        if (!digest) {
            return showToast("Kayıt için Live Server veya HTTPS (GitHub Pages) üzerinden açın.", "warning");
        }

        const newUser = {
            id: "user-" + Date.now(),
            name,
            email,
            city,
            role: "hobici",
            passwordHash: digest,
            createdAt: new Date().toISOString().slice(0, 10)
        };
        stateUsers.push(newUser);
        saveUsers();
        setSession(newUser);
        e.target.reset();
        closeAuthModal();
        showToast(`Hobici hesabın oluşturuldu: ${newUser.name}`);
    });

    // Admin Paneli
    document.getElementById("btn-open-admin").addEventListener("click", openAdminPanel);
    document.getElementById("btn-admin-banner-panel").addEventListener("click", openAdminPanel);
    document.getElementById("btn-close-admin").addEventListener("click", () => document.getElementById("modal-admin").classList.add("hidden"));
    document.querySelectorAll(".admin-tab-btn").forEach(btn =>
        btn.addEventListener("click", () => adminSwitchTab(btn.dataset.adminTab))
    );
    document.getElementById("admin-filter-input").addEventListener("input", renderAdminTab);

    document.getElementById("btn-repair-data").addEventListener("click", () => {
        if (!isAdmin()) return showToast("Bu işlem yalnızca yöneticiler içindir.", "error");
        stateListings = buildDefaultListings();
        stateOffers = [...DEFAULT_OFFERS];
        questionsMap = JSON.parse(JSON.stringify(DEFAULT_QUESTIONS));
        saveListings();
        saveOffers();
        saveQuestions();
        resetAllFilters();
        if (isAdminPanelOpen()) renderAdminTab();
        showToast("32 ilan, teklifler ve sorular varsayılana sıfırlandı.");
    });

    // Soru sorma
    document.getElementById("form-detail-question").addEventListener("submit", e => {
        e.preventDefault();
        if (!requireAuth("Soru sormak için önce giriş yapmalısınız.")) return;
        const inp = document.getElementById("detail-question-input");
        if (!inp.value.trim() || !activeDetailId) return;
        if (!questionsMap[activeDetailId]) questionsMap[activeDetailId] = [];
        questionsMap[activeDetailId].unshift({
            id: "q-" + Date.now(),
            authorName: currentUser.name,
            text: inp.value.trim(),
            time: nowTimeStr()
        });
        saveQuestions();
        inp.value = "";
        renderDetailQuestions(activeDetailId);
        renderListings();
        showToast("Sorunuz satıcıya iletildi.");
    });

    // Kart fotoğraf değiştirme
    document.getElementById("global-card-file-input").addEventListener("change", e => {
        const f = e.target.files[0];
        if (!f || !activeCardReplaceId) return;
        compressImg(f, url => {
            customPhotosObj[activeCardReplaceId] = url;
            const ok = safeSetStorage(STORAGE_KEYS.photos, JSON.stringify(customPhotosObj));
            if (!ok) showToast("Tarayıcı depolama alanı dolu; daha küçük bir fotoğraf deneyin.", "warning");
            renderListings();
            if (ok) showToast("Fotoğraf güncellendi.");
            activeCardReplaceId = null;
            e.target.value = "";
        });
    });

    // Yeni ilan ekleme
    document.getElementById("btn-open-add-modal").addEventListener("click", () => {
        if (!requireAuth("Yeni ilan eklemek için önce giriş yapmalısınız.")) return;
        document.getElementById("modal-add").classList.remove("hidden");
    });
    document.querySelectorAll(".btn-close-modal").forEach(b =>
        b.addEventListener("click", () => document.getElementById("modal-add").classList.add("hidden"))
    );
    document.getElementById("add-file-input").addEventListener("change", e => {
        currentCompressedDataUrl = "";
        document.getElementById("img-preview-box").classList.add("hidden");
        if (e.target.files[0]) {
            compressImg(e.target.files[0], url => {
                currentCompressedDataUrl = url;
                document.getElementById("img-preview-src").src = url;
                document.getElementById("img-preview-box").classList.remove("hidden");
            });
        }
    });

    document.getElementById("form-add-listing").addEventListener("submit", e => {
        e.preventDefault();
        if (!requireAuth("İlan yayınlamak için giriş yapmalısınız.")) return;
        const title = document.getElementById("add-title").value.trim();
        const city = document.getElementById("add-city").value.trim();
        const category = document.getElementById("add-category").value;
        const type = document.getElementById("add-type").value;
        const price = document.getElementById("add-price").value.trim();
        const condition = document.getElementById("add-condition").value.trim() || "Hobici İlanı";
        const delivery = document.getElementById("add-delivery").value;
        const ph = document.getElementById("add-ph").value.trim() || "N/A";
        const temp = document.getElementById("add-temp").value.trim() || "N/A";
        const waterType = document.getElementById("add-water").value;
        const tankSize = document.getElementById("add-tank").value.trim() || "Standart";
        const description = document.getElementById("add-desc").value.trim();

        if (!title || !city || !price || !description) return showToast("Lütfen zorunlu alanları doldurun.", "warning");

        const newId = "aqua-" + Date.now();
        if (currentCompressedDataUrl) {
            customPhotosObj[newId] = currentCompressedDataUrl;
            const ok = safeSetStorage(STORAGE_KEYS.photos, JSON.stringify(customPhotosObj));
            if (!ok) showToast("Fotoğraf kaydedilemedi (depolama limiti), varsayılan görsel kullanılacak.", "warning");
        }
        const artKey = category === "bitki" ? "plant" : category === "ekipman" ? "filter" : "tetra";
        stateListings.unshift({
            id: newId,
            ownerId: currentUser.id,
            status: "published",
            title,
            category,
            type,
            condition,
            delivery,
            city,
            seller: currentUser.name,
            price,
            numericPrice: parseNumericPrice(price, 0),
            description,
            image: generateListingCanvasImage(artKey, "#082f49", "#155e75", "#22d3ee", title, city.toUpperCase()),
            ph,
            temp,
            waterType,
            diet: "Hobici",
            tankSize,
            temperament: condition
        });
        saveListings();
        renderListings();
        if (isAdminPanelOpen()) renderAdminTab();
        e.target.reset();
        currentCompressedDataUrl = "";
        document.getElementById("img-preview-box").classList.add("hidden");
        document.getElementById("modal-add").classList.add("hidden");
        showToast("Yeni ilan yayınlandı.");
    });

    // İlan düzenleme
    document.getElementById("form-edit-listing").addEventListener("submit", e => {
        e.preventDefault();
        const id = document.getElementById("edit-id").value;
        const idx = stateListings.findIndex(x => x.id === id);
        if (idx === -1) return;
        if (!canModifyListing(stateListings[idx])) return showToast("Düzenleme yetkiniz yok.", "error");

        const price = document.getElementById("edit-price").value.trim();
        if (["edit-title", "edit-city", "edit-price", "edit-desc"].some(f => !document.getElementById(f).value.trim())) {
            return showToast("Lütfen zorunlu alanları doldurun.", "warning");
        }
        stateListings[idx] = {
            ...stateListings[idx],
            title: document.getElementById("edit-title").value.trim(),
            city: document.getElementById("edit-city").value.trim(),
            category: document.getElementById("edit-category").value,
            type: document.getElementById("edit-type").value,
            price,
            numericPrice: parseNumericPrice(price, stateListings[idx].numericPrice),
            condition: document.getElementById("edit-condition").value.trim() || "Hobici İlanı",
            delivery: document.getElementById("edit-delivery").value,
            ph: document.getElementById("edit-ph").value.trim() || "N/A",
            temp: document.getElementById("edit-temp").value.trim() || "N/A",
            waterType: document.getElementById("edit-water").value,
            tankSize: document.getElementById("edit-tank").value.trim() || "Standart",
            description: document.getElementById("edit-desc").value.trim()
        };
        saveListings();
        renderListings();
        if (isAdminPanelOpen()) renderAdminTab();
        closeEditModal();
        showToast("İlan başarıyla güncellendi.");
    });

    // İlan silme onayı
    document.getElementById("btn-cancel-delete").addEventListener("click", () => {
        pendingDeleteId = null;
        document.getElementById("modal-delete").classList.add("hidden");
    });
    document.getElementById("btn-confirm-delete").addEventListener("click", () => {
        if (pendingDeleteId) {
            const target = stateListings.find(x => x.id === pendingDeleteId);
            if (!target || !canModifyListing(target)) {
                document.getElementById("modal-delete").classList.add("hidden");
                pendingDeleteId = null;
                return showToast("Silme yetkiniz yok.", "error");
            }
            stateListings = stateListings.filter(x => x.id !== pendingDeleteId);
            favoriteIds = favoriteIds.filter(x => x !== pendingDeleteId);
            compareIds = compareIds.filter(x => x !== pendingDeleteId);
            delete customPhotosObj[pendingDeleteId];
            safeSetStorage(STORAGE_KEYS.favorites, JSON.stringify(favoriteIds));
            safeSetStorage(STORAGE_KEYS.photos, JSON.stringify(customPhotosObj));
            document.getElementById("fav-count-label").textContent = favoriteIds.length;
            updateCompareBar();
            saveListings();
            renderListings();
            if (isAdminPanelOpen()) renderAdminTab();
            showToast("İlan kaldırıldı.");
            pendingDeleteId = null;
        }
        document.getElementById("modal-delete").classList.add("hidden");
    });

    // Teklif gönderme & listeleme
    document.querySelectorAll(".btn-close-trade").forEach(b =>
        b.addEventListener("click", () => document.getElementById("modal-trade").classList.add("hidden"))
    );
    document.getElementById("form-trade-offer").addEventListener("submit", e => {
        e.preventDefault();
        if (!requireAuth("Teklif göndermek için giriş yapmalısınız.")) return;
        const target = stateListings.find(x => x.id === pendingTradeId);
        if (!target) return showToast("İlan bulunamadı.", "error");

        stateOffers.unshift({
            id: "offer-" + Date.now(),
            listingId: target.id,
            ownerId: target.ownerId,
            senderUserId: currentUser.id,
            targetTitle: target.title,
            senderName: document.getElementById("trade-sender-name").value.trim(),
            contact: document.getElementById("trade-sender-contact").value.trim(),
            notes: document.getElementById("trade-notes").value.trim(),
            status: "Beklemede",
            date: nowTimeStr()
        });
        saveOffers();
        e.target.reset();
        document.getElementById("modal-trade").classList.add("hidden");
        showToast("Teklif gönderildi.");
    });

    document.getElementById("btn-view-offers").addEventListener("click", () => {
        if (!requireAuth("Teklifleri görmek için giriş yapmalısınız.")) return;
        renderOffersList();
        document.getElementById("modal-offers-list").classList.remove("hidden");
    });
    document.getElementById("btn-close-offers-modal").addEventListener("click", () =>
        document.getElementById("modal-offers-list").classList.add("hidden")
    );

    // Arka plana tıklayınca & ESC tuşuyla modal kapatma
    document.querySelectorAll(".modal-bg").forEach(bg => {
        bg.addEventListener("click", e => {
            if (e.target === bg) {
                if (bg.id === "modal-auth") closeAuthModal();
                else bg.classList.add("hidden");
            }
        });
    });

    document.addEventListener("keydown", e => {
        if (e.key !== "Escape") return;
        const openModals = [...document.querySelectorAll(".modal-bg:not(.hidden)")];
        const top = openModals[openModals.length - 1];
        if (top) {
            if (top.id === "modal-auth") closeAuthModal();
            else top.classList.add("hidden");
        }
    });
}

// =========================================================
// BİLDİRİM (TOAST)
// =========================================================
function showToast(msg, type = "success") {
    const t = document.getElementById("toast");
    const icon = document.getElementById("toast-icon");
    document.getElementById("toast-msg").textContent = msg;

    const map = {
        success: { icon: "fa-solid fa-circle-check text-emerald-300 shrink-0", border: "border-cyan-400/50" },
        error: { icon: "fa-solid fa-circle-xmark text-rose-400 shrink-0", border: "border-rose-400/50" },
        warning: { icon: "fa-solid fa-triangle-exclamation text-amber-300 shrink-0", border: "border-amber-400/50" },
        info: { icon: "fa-solid fa-circle-info text-cyan-300 shrink-0", border: "border-cyan-400/50" }
    };
    const cfg = map[type] || map.success;
    icon.className = cfg.icon;
    t.classList.remove("border-cyan-400/50", "border-rose-400/50", "border-amber-400/50");
    t.classList.add(cfg.border);

    t.classList.remove("translate-y-24", "opacity-0");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        t.classList.add("translate-y-24", "opacity-0");
    }, 3000);
}