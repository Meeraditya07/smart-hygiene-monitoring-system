/* ==========================================
   SMART HYGIENE MONITORING SYSTEM
   Interactive Digital Prototype
========================================== */


/* INITIAL READINGS */

let readings = {
    handwash: 12,
    water: 7.2,
    dustbin: 35,
    temperature: 28,
    humidity: 60
};

let historyRecords = JSON.parse(
    localStorage.getItem("hygieneHistory") || "[]"
);

let activityRecords = [];

let soundEnabled = false;
let alarmSilenced = false;

let audioContext = null;
let lastAlertSignature = "";

let dustbinChart = null;
let environmentChart = null;

let chartLabels = [];
let dustbinData = [];
let temperatureData = [];
let humidityData = [];


/* CLOCK */

function updateClock() {
    const now = new Date();

    document.getElementById("clock").textContent =
        now.toLocaleTimeString("en-IN", {
            hour12: true
        });
}

setInterval(updateClock, 1000);
updateClock();


/* NAVIGATION */

function updateNavigation() {

    const hash = location.hash || "#dashboard";

    document.querySelectorAll(".page-section").forEach(section => {
        section.classList.toggle(
            "active",
            "#" + section.id === hash
        );
    });

    document.querySelectorAll(".nav-link").forEach(link => {
        link.classList.toggle(
            "active",
            link.getAttribute("href") === hash
        );
    });

    const titles = {
        "#dashboard": "Dashboard",
        "#monitoring": "Live Monitoring",
        "#alerts": "Alerts & Events",
        "#analytics": "Analytics",
        "#architecture": "System Architecture",
        "#about": "About Project"
    };

    document.getElementById("pageTitle").textContent =
        titles[hash] || "Dashboard";

    if (hash === "#analytics") {
        setTimeout(() => {
            if (dustbinChart) dustbinChart.resize();
            if (environmentChart) environmentChart.resize();
        }, 100);
    }
}

window.addEventListener("hashchange", updateNavigation);


/* AUDIO SYSTEM */

function getAudioContext() {

    if (!audioContext) {
        audioContext = new (
            window.AudioContext ||
            window.webkitAudioContext
        )();
    }

    if (audioContext.state === "suspended") {
        audioContext.resume();
    }

    return audioContext;
}


function playTone(frequency, duration, type = "sine", volume = 0.12) {

    if (!soundEnabled) return;

    const context = getAudioContext();

    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.type = type;
    oscillator.frequency.value = frequency;

    gain.gain.setValueAtTime(volume, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(
        0.001,
        context.currentTime + duration
    );

    oscillator.connect(gain);
    gain.connect(context.destination);

    oscillator.start();
    oscillator.stop(context.currentTime + duration);
}


function playCriticalSound() {

    if (!soundEnabled || alarmSilenced) return;

    playTone(880, 0.22, "square", 0.07);

    setTimeout(() => {
        if (!alarmSilenced) {
            playTone(660, 0.22, "square", 0.07);
        }
    }, 260);

    setTimeout(() => {
        if (!alarmSilenced) {
            playTone(880, 0.22, "square", 0.07);
        }
    }, 520);
}


function playWarningSound() {

    if (!soundEnabled || alarmSilenced) return;

    playTone(520, 0.3, "triangle", 0.08);

    setTimeout(() => {
        if (!alarmSilenced) {
            playTone(420, 0.3, "triangle", 0.08);
        }
    }, 350);
}


function playHandwashSound() {

    if (!soundEnabled) return;

    playTone(740, 0.15, "sine", 0.08);

    setTimeout(() => {
        playTone(980, 0.2, "sine", 0.08);
    }, 170);
}


document.getElementById("soundToggle").addEventListener("click", () => {

    soundEnabled = !soundEnabled;

    document.getElementById("soundText").textContent =
        soundEnabled ? "Sound ON" : "Sound OFF";

    if (soundEnabled) {

        alarmSilenced = false;
        getAudioContext();

        playTone(650, 0.15, "sine", 0.08);

        showToast("Audio alerts enabled");

        if (getAlerts().some(alert => alert.level === "CRITICAL")) {
            playCriticalSound();
        }

    } else {

        silenceAlarm();
        showToast("Audio alerts disabled");
    }
});


function silenceAlarm() {

    alarmSilenced = true;

    if (audioContext && audioContext.state === "running") {
        audioContext.suspend();
    }

    showToast("Alarm silenced");
}


/* TIME */

function getTime() {

    return new Date().toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
    });
}


/* TOAST */

let toastTimer;

function showToast(message) {

    const toast = document.getElementById("toast");

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2800);
}


/* ACTIVITY RECORDS */

function addActivity(message, severity = "NORMAL") {

    activityRecords.unshift({
        message,
        severity,
        time: getTime()
    });

    activityRecords = activityRecords.slice(0, 8);

    renderActivity();
}


function renderActivity() {

    const container = document.getElementById("recentActivity");

    if (activityRecords.length === 0) {
        container.innerHTML =
            `<div class="empty-state">Waiting for system activity...</div>`;
        return;
    }

    container.innerHTML = activityRecords.map(item => {

        let color = "var(--green)";

        if (item.severity === "WARNING") color = "var(--amber)";
        if (item.severity === "CRITICAL") color = "var(--red)";

        return `
            <div class="activity-item">
                <span class="activity-indicator" style="background:${color}"></span>
                <div>
                    <strong>${item.message}</strong>
                    <small>${item.time}</small>
                </div>
            </div>
        `;

    }).join("");
}


/* ALERT ENGINE */

function getAlerts() {

    const alerts = [];

    if (readings.water < 6.5 || readings.water > 8.5) {

        alerts.push({
            module: "Water Quality",
            message: `Abnormal pH reading: ${readings.water}`,
            level: "CRITICAL"
        });

    }

    if (readings.dustbin >= 90) {

        alerts.push({
            module: "Dustbin",
            message: `Dustbin capacity is ${readings.dustbin}%`,
            level: "CRITICAL"
        });

    } else if (readings.dustbin >= 80) {

        alerts.push({
            module: "Dustbin",
            message: `Dustbin capacity is ${readings.dustbin}%`,
            level: "WARNING"
        });

    }

    if (readings.temperature > 38) {

        alerts.push({
            module: "Temperature",
            message: `High ambient temperature: ${readings.temperature}°C`,
            level: "CRITICAL"
        });

    } else if (readings.temperature > 35) {

        alerts.push({
            module: "Temperature",
            message: `Elevated ambient temperature: ${readings.temperature}°C`,
            level: "WARNING"
        });

    }

    if (readings.humidity > 85) {

        alerts.push({
            module: "Humidity",
            message: `High humidity reading: ${readings.humidity}%`,
            level: "CRITICAL"
        });

    } else if (readings.humidity > 75) {

        alerts.push({
            module: "Humidity",
            message: `Elevated humidity reading: ${readings.humidity}%`,
            level: "WARNING"
        });

    }

    return alerts;
}


/* SAVE HISTORY */

function saveRecord(module, message, level) {

    historyRecords.unshift({
        time: getTime(),
        module,
        message,
        level
    });

    historyRecords = historyRecords.slice(0, 200);

    localStorage.setItem(
        "hygieneHistory",
        JSON.stringify(historyRecords)
    );
}


function recordAlertChanges(alerts) {

    const signature = alerts
        .map(a => `${a.module}:${a.level}:${a.message}`)
        .sort()
        .join("|");

    if (signature === lastAlertSignature) return;

    const oldSignature = lastAlertSignature;

    lastAlertSignature = signature;

    if (alerts.length > 0) {

        alerts.forEach(alert => {

            saveRecord(
                alert.module,
                alert.message,
                alert.level
            );

        });

        if (alerts.some(a => a.level === "CRITICAL")) {

            alarmSilenced = false;

            if (soundEnabled) {
                playCriticalSound();
            }

        } else if (alerts.some(a => a.level === "WARNING")) {

            alarmSilenced = false;

            if (soundEnabled) {
                playWarningSound();
            }
        }

    } else if (oldSignature !== "") {

        saveRecord(
            "System",
            "All monitored parameters returned to normal.",
            "NORMAL"
        );

        alarmSilenced = false;

        if (audioContext && soundEnabled) {
            audioContext.resume();
        }
    }
}


/* SENSOR STATUS */

function setSensorStatus(cardId, statusId, level, label) {

    const card = document.getElementById(cardId);
    const badge = document.getElementById(statusId);

    card.classList.remove("critical-card", "warning-card");

    badge.className = "status-badge " + level.toLowerCase();
    badge.textContent = label;

    if (level === "CRITICAL") {
        card.classList.add("critical-card");
    }

    if (level === "WARNING") {
        card.classList.add("warning-card");
    }
}


/* UPDATE SENSOR DISPLAY */

function updateSensorDisplays() {

    document.getElementById("handwashValue").textContent =
        readings.handwash;

    document.getElementById("waterValue").textContent =
        readings.water.toFixed(1);

    document.getElementById("dustbinValue").textContent =
        readings.dustbin;

    document.getElementById("temperatureValue").textContent =
        readings.temperature;

    document.getElementById("humidityValue").textContent =
        readings.humidity;

    document.getElementById("handwashCount").textContent =
        readings.handwash;


    setSensorStatus(
        "handwashCard",
        "handwashStatus",
        "NORMAL",
        "TRACKING"
    );


    let waterLevel =
        readings.water < 6.5 || readings.water > 8.5
            ? "CRITICAL"
            : "NORMAL";

    setSensorStatus(
        "waterCard",
        "waterStatus",
        waterLevel,
        waterLevel
    );


    let dustbinLevel =
        readings.dustbin >= 90
            ? "CRITICAL"
            : readings.dustbin >= 80
                ? "WARNING"
                : "NORMAL";

    setSensorStatus(
        "dustbinCard",
        "dustbinStatus",
        dustbinLevel,
        dustbinLevel
    );

    const progress = document.getElementById("dustbinProgress");

    progress.style.width = readings.dustbin + "%";

    progress.style.background =
        dustbinLevel === "CRITICAL"
            ? "var(--red)"
            : dustbinLevel === "WARNING"
                ? "var(--amber)"
                : "var(--gold)";


    let tempLevel =
        readings.temperature > 38
            ? "CRITICAL"
            : readings.temperature > 35
                ? "WARNING"
                : "NORMAL";

    setSensorStatus(
        "temperatureCard",
        "temperatureStatus",
        tempLevel,
        tempLevel
    );


    let humidityLevel =
        readings.humidity > 85
            ? "CRITICAL"
            : readings.humidity > 75
                ? "WARNING"
                : "NORMAL";

    setSensorStatus(
        "humidityCard",
        "humidityStatus",
        humidityLevel,
        humidityLevel
    );

}


/* CURRENT ALERT DISPLAY */

function renderCurrentAlerts(alerts) {

    const container = document.getElementById("currentAlerts");

    if (alerts.length === 0) {

        container.innerHTML =
            `<div class="empty-state">
                ✓ No active alerts. All monitored conditions are normal.
            </div>`;

        return;
    }

    container.innerHTML = alerts.map(alert => {

        return `
            <div class="alert-row">
                <div>
                    <strong>${alert.module}</strong>
                    <small>${alert.message}</small>
                </div>
                <span class="alert-level ${alert.level}">
                    ${alert.level}
                </span>
            </div>
        `;

    }).join("");
}


/* HISTORY TABLE */

function renderHistory() {

    const tbody = document.getElementById("historyTable");

    if (historyRecords.length === 0) {

        tbody.innerHTML =
            `<tr><td colspan="4" class="empty-table">
                No records available.
            </td></tr>`;

        return;
    }

    tbody.innerHTML = historyRecords.map(record => {

        return `
            <tr>
                <td>${record.time}</td>
                <td>${record.module}</td>
                <td>${record.message}</td>
                <td>
                    <span class="alert-level ${record.level}">
                        ${record.level}
                    </span>
                </td>
            </tr>
        `;

    }).join("");
}


/* HEALTH SCORE */

function calculateHealth(alerts) {

    let score = 100;

    alerts.forEach(alert => {

        if (alert.level === "CRITICAL") {
            score -= 20;
        }

        if (alert.level === "WARNING") {
            score -= 10;
        }

    });

    return Math.max(0, score);
}


/* DASHBOARD UPDATE */

function updateDashboard() {

    updateSensorDisplays();

    const alerts = getAlerts();

    recordAlertChanges(alerts);

    renderCurrentAlerts(alerts);

    renderHistory();

    const criticalCount = alerts.filter(
        a => a.level === "CRITICAL"
    ).length;

    const warningCount = alerts.filter(
        a => a.level === "WARNING"
    ).length;

    document.getElementById("activeAlertCount").textContent =
        alerts.length.toString().padStart(2, "0");

    document.getElementById("alertPageActive").textContent =
        alerts.length;

    document.getElementById("criticalCount").textContent =
        historyRecords.filter(a => a.level === "CRITICAL").length;

    document.getElementById("totalRecords").textContent =
        historyRecords.length;


    const systemStatus = document.getElementById("systemStatus");

    const description = document.getElementById(
        "systemStatusDescription"
    );

    const banner = document.getElementById("emergencyBanner");

    const emergencyMessage = document.getElementById(
        "emergencyMessage"
    );


    if (criticalCount > 0) {

        systemStatus.textContent = "CRITICAL";
        systemStatus.style.color = "var(--red)";

        description.textContent =
            "Immediate attention required";

        banner.classList.add("show");

        document.body.classList.add("emergency-mode");

        emergencyMessage.textContent =
            alerts.filter(a => a.level === "CRITICAL")
                .map(a => a.module)
                .join(", ") + " requires attention.";

    } else if (warningCount > 0) {

        systemStatus.textContent = "WARNING";
        systemStatus.style.color = "var(--amber)";

        description.textContent =
            "Some readings require attention";

        banner.classList.remove("show");

        document.body.classList.remove("emergency-mode");

    } else {

        systemStatus.textContent = "NORMAL";
        systemStatus.style.color = "var(--green)";

        description.textContent =
            "All parameters within demo limits";

        banner.classList.remove("show");

        document.body.classList.remove("emergency-mode");
    }


    const score = calculateHealth(alerts);

    document.getElementById("healthValue").textContent =
        score + "%";

    document.getElementById("healthRing").style.background =
        `conic-gradient(
            ${score < 60 ? "var(--red)" : score < 90 ? "var(--amber)" : "var(--green)"}
            ${score}%,
            #e9edf3 ${score}%
        )`;

    document.getElementById("healthTitle").textContent =
        score === 100
            ? "Everything looks good"
            : score >= 60
                ? "Attention recommended"
                : "Critical conditions detected";

    document.getElementById("healthDescription").textContent =
        score === 100
            ? "All simulated monitoring parameters are within their configured demo ranges."
            : "One or more monitored readings are outside their configured demo ranges. Review the active alerts.";
}


/* SCENARIOS */

function simulateNormal() {

    readings = {
        ...readings,
        handwash: readings.handwash,
        water: 7.2,
        dustbin: 35,
        temperature: 28,
        humidity: 60
    };

    updateDashboard();

    addActivity(
        "Normal operating conditions restored",
        "NORMAL"
    );

    showToast("Normal conditions restored");
}


function simulateHandwash() {

    readings.handwash++;

    updateDashboard();

    addActivity(
        "New handwashing activity event recorded",
        "NORMAL"
    );

    saveRecord(
        "Handwashing",
        "New activity event recorded. Total: " + readings.handwash,
        "NORMAL"
    );

    if (soundEnabled) {
        playHandwashSound();
    }

    showToast("Handwashing event recorded");
}


function simulateWater() {

    readings.water = 9.4;

    updateDashboard();

    addActivity(
        "Abnormal water pH reading detected",
        "CRITICAL"
    );

    showToast("Water pH alert triggered");
}


function simulateDustbin() {

    readings.dustbin = 95;

    updateDashboard();

    addActivity(
        "Dustbin capacity reached critical level",
        "CRITICAL"
    );

    showToast("Dustbin critical alert triggered");
}


function simulateTemperature() {

    readings.temperature = 40;

    updateDashboard();

    addActivity(
        "Critical ambient temperature reading",
        "CRITICAL"
    );

    showToast("Temperature alert triggered");
}


function simulateHumidity() {

    readings.humidity = 90;

    updateDashboard();

    addActivity(
        "Critical humidity reading detected",
        "CRITICAL"
    );

    showToast("Humidity alert triggered");
}


/* CSV EXPORT */

function downloadCSV() {

    if (historyRecords.length === 0) {
        showToast("No records available to export");
        return;
    }

    const header = [
        "Time",
        "Module",
        "Event",
        "Severity"
    ];

    const rows = historyRecords.map(record => [
        record.time,
        record.module,
        record.message,
        record.level
    ]);

    const csv = [header, ...rows]
        .map(row =>
            row.map(value =>
                `"${String(value).replace(/"/g, '""')}"`
            ).join(",")
        )
        .join("\n");

    const blob = new Blob(
        [csv],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = "Smart_Hygiene_Monitoring_Records.csv";

    link.click();

    URL.revokeObjectURL(url);

    showToast("Monitoring records exported");
}


/* CLEAR HISTORY */

function clearHistory() {

    if (!confirm("Are you sure you want to clear all monitoring records?")) {
        return;
    }

    historyRecords = [];

    localStorage.removeItem("hygieneHistory");

    updateDashboard();

    showToast("Monitoring history cleared");
}


/* CHARTS */

function initializeCharts() {

    if (typeof Chart === "undefined") {
        showToast("Charts unavailable. Check your internet connection.");
        return;
    }

    Chart.defaults.font.family = "DM Sans";
    Chart.defaults.color = "#8994a5";

    chartLabels = ["09:00", "09:10", "09:20", "09:30", "09:40"];

    dustbinData = [20, 25, 28, 32, 35];

    temperatureData = [26, 27, 27, 28, 28];

    humidityData = [55, 57, 59, 60, 60];


    dustbinChart = new Chart(
        document.getElementById("dustbinChart"),
        {
            type: "line",

            data: {
                labels: chartLabels,

                datasets: [{
                    label: "Dustbin fill level (%)",
                    data: dustbinData,
                    borderColor: "#c8a45d",
                    backgroundColor: "rgba(200,164,93,.12)",
                    fill: true,
                    tension: .4,
                    borderWidth: 2,
                    pointRadius: 3
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        position: "bottom"
                    }
                },

                scales: {
                    y: {
                        beginAtZero: true,
                        max: 100
                    }
                }
            }
        }
    );


    environmentChart = new Chart(
        document.getElementById("environmentChart"),
        {
            type: "line",

            data: {
                labels: chartLabels,

                datasets: [
                    {
                        label: "Temperature (°C)",
                        data: temperatureData,
                        borderColor: "#c8a45d",
                        tension: .4,
                        borderWidth: 2
                    },

                    {
                        label: "Humidity (%)",
                        data: humidityData,
                        borderColor: "#294c7c",
                        tension: .4,
                        borderWidth: 2
                    }
                ]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        position: "bottom"
                    }
                }
            }
        }
    );

}


/* CHART DATA UPDATE */

function updateCharts() {

    if (!dustbinChart || !environmentChart) return;

    const time = new Date().toLocaleTimeString(
        "en-IN",
        {
            hour: "2-digit",
            minute: "2-digit"
        }
    );

    chartLabels.push(time);

    dustbinData.push(readings.dustbin);

    temperatureData.push(readings.temperature);

    humidityData.push(readings.humidity);

    if (chartLabels.length > 8) {
        chartLabels.shift();
        dustbinData.shift();
        temperatureData.shift();
        humidityData.shift();
    }

    dustbinChart.update("none");

    environmentChart.update("none");
}


/* AUTOMATIC DEMO UPDATES */

function automaticSimulation() {

    const alerts = getAlerts();

    if (alerts.length > 0) return;

    readings.dustbin = Math.min(
        79,
        readings.dustbin + Math.floor(Math.random() * 3)
    );

    readings.temperature = Math.max(
        25,
        Math.min(34, readings.temperature + (Math.random() > .5 ? 1 : -1))
    );

    readings.humidity = Math.max(
        45,
        Math.min(74, readings.humidity + (Math.random() > .5 ? 1 : -1))
    );

    updateDashboard();

    updateCharts();
}


/* INITIALIZATION */

document.addEventListener("DOMContentLoaded", () => {

    initializeCharts();

    updateNavigation();

    addActivity(
        "Monitoring dashboard initialized",
        "NORMAL"
    );

    updateDashboard();

    updateCharts();

    setInterval(automaticSimulation, 8000);

});
:root {
    --navy: #0b1730;
    --navy-light: #142747;
    --navy-soft: #1c3458;
    --gold: #c8a45d;
    --gold-light: #e0c486;
    --background: #f4f6fa;
    --white: #ffffff;
    --text: #18243a;
    --muted: #8490a3;
    --border: #e8ebf1;
    --green: #209b73;
    --red: #d94b55;
    --amber: #d99b35;
}

* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
}

html {
    scroll-behavior: smooth;
}

body {
    font-family: "DM Sans", sans-serif;
    background: var(--background);
    color: var(--text);
    overflow-x: hidden;
}

button, a {
    font-family: inherit;
}

button {
    cursor: pointer;
}

.app-shell {
    min-height: 100vh;
}


/* SIDEBAR */

.sidebar {
    position: fixed;
    top: 0;
    left: 0;
    width: 255px;
    height: 100vh;
    background: var(--navy);
    color: white;
    padding: 30px 19px;
    display: flex;
    flex-direction: column;
    z-index: 100;
}

.brand {
    display: flex;
    align-items: center;
    gap: 13px;
    padding: 0 8px 38px;
    border-bottom: 1px solid rgba(255,255,255,.1);
}

.brand-icon {
    width: 43px;
    height: 43px;
    border: 1px solid var(--gold);
    color: var(--gold);
    display: grid;
    place-items: center;
    font-size: 24px;
    border-radius: 12px;
}

.brand h2 {
    font-family: Manrope, sans-serif;
    font-size: 19px;
    letter-spacing: 1px;
}

.brand h2 span {
    color: var(--gold);
}

.brand p {
    font-size: 8px;
    letter-spacing: 2px;
    color: #93a2bb;
    margin-top: 4px;
}

.sidebar-label {
    font-size: 10px;
    letter-spacing: 2px;
    color: #72819a;
    padding: 32px 12px 13px;
    font-weight: 700;
}

.sidebar nav {
    display: flex;
    flex-direction: column;
    gap: 7px;
}

.nav-link {
    text-decoration: none;
    color: #aebbd0;
    padding: 14px 13px;
    border-radius: 8px;
    font-size: 13px;
    font-weight: 600;
    display: flex;
    gap: 13px;
    align-items: center;
    transition: .25s;
    border-left: 3px solid transparent;
}

.nav-link span {
    font-size: 18px;
    width: 22px;
    text-align: center;
}

.nav-link:hover {
    background: rgba(255,255,255,.07);
    color: white;
}

.nav-link.active {
    background: rgba(200,164,93,.12);
    color: var(--gold-light);
    border-left-color: var(--gold);
}

.sidebar-bottom {
    margin-top: auto;
}

.connection-card {
    background: rgba(255,255,255,.055);
    border: 1px solid rgba(255,255,255,.09);
    border-radius: 10px;
    padding: 15px;
}

.connection-top {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 9px;
    letter-spacing: 1px;
    color: var(--gold-light);
    font-weight: 700;
}

.connection-dot,
.clock-dot {
    width: 7px;
    height: 7px;
    background: #40c99b;
    border-radius: 50%;
    box-shadow: 0 0 10px #40c99b;
}

.connection-card p {
    font-size: 12px;
    margin-top: 12px;
    color: white;
}

.connection-card small {
    font-size: 10px;
    color: #91a0b8;
    display: block;
    margin-top: 5px;
}

.sidebar-footer {
    color: #8291aa;
    font-size: 9px;
    line-height: 1.8;
    letter-spacing: 1px;
    padding: 23px 5px 0;
}

.sidebar-footer span {
    color: var(--gold);
}


/* MAIN */

.main-content {
    margin-left: 255px;
    padding: 0 38px;
    min-height: 100vh;
    transition: .3s;
}

.topbar {
    height: 105px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 1px solid var(--border);
    margin-bottom: 30px;
}

.eyebrow {
    color: #9a8353;
    font-size: 9px;
    font-weight: 800;
    letter-spacing: 2px;
    margin-bottom: 8px;
}

.topbar h1 {
    font-family: Manrope, sans-serif;
    font-size: 25px;
    font-weight: 800;
    color: var(--navy);
}

.topbar-actions {
    display: flex;
    align-items: center;
    gap: 23px;
}

.system-clock {
    display: flex;
    gap: 9px;
    align-items: center;
    font-size: 12px;
    color: #69758a;
    font-weight: 700;
}

.sound-button {
    background: var(--navy);
    color: var(--gold-light);
    border: 1px solid var(--gold);
    padding: 10px 14px;
    border-radius: 7px;
    font-size: 11px;
    font-weight: 700;
    transition: .2s;
}

.sound-button:hover {
    background: var(--navy-light);
}

.profile {
    display: flex;
    align-items: center;
    gap: 10px;
}

.profile-avatar {
    width: 39px;
    height: 39px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: #e9e0cd;
    color: var(--navy);
    font-weight: 800;
    font-size: 12px;
}

.profile strong {
    display: block;
    font-size: 11px;
}

.profile small {
    display: block;
    color: var(--muted);
    font-size: 9px;
    margin-top: 3px;
}


/* SECTIONS */

.page-section {
    display: none;
    animation: fadeIn .35s ease;
}

.page-section.active {
    display: block;
}

@keyframes fadeIn {
    from {
        opacity: 0;
        transform: translateY(8px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}


/* HERO */

.hero-panel {
    min-height: 300px;
    background: linear-gradient(120deg, #0b1730, #183252);
    border-radius: 13px;
    padding: 43px 48px;
    color: white;
    display: flex;
    justify-content: space-between;
    align-items: center;
    position: relative;
    overflow: hidden;
}

.hero-panel::after {
    content: "";
    position: absolute;
    width: 400px;
    height: 400px;
    border: 1px solid rgba(200,164,93,.12);
    border-radius: 50%;
    right: 100px;
    top: -200px;
}

.hero-content {
    max-width: 540px;
    z-index: 2;
}

.hero-tag {
    display: inline-flex;
    gap: 9px;
    align-items: center;
    font-size: 9px;
    color: var(--gold-light);
    letter-spacing: 2px;
    font-weight: 700;
    margin-bottom: 23px;
}

.hero-tag span {
    width: 6px;
    height: 6px;
    background: var(--gold);
    border-radius: 50%;
}

.hero-content h2 {
    font-family: Manrope, sans-serif;
    font-size: 34px;
    line-height: 1.25;
    font-weight: 800;
}

.hero-content h2 span {
    color: var(--gold-light);
}

.hero-content p {
    color: #b6c2d3;
    font-size: 12px;
    line-height: 1.8;
    margin: 16px 0 23px;
    max-width: 470px;
}

.gold-button {
    display: inline-flex;
    align-items: center;
    gap: 24px;
    text-decoration: none;
    background: var(--gold);
    color: var(--navy);
    padding: 12px 17px;
    border-radius: 5px;
    font-size: 11px;
    font-weight: 800;
    transition: .2s;
}

.gold-button:hover {
    background: var(--gold-light);
    transform: translateY(-2px);
}

.hero-visual {
    position: relative;
    width: 220px;
    height: 220px;
    display: grid;
    place-items: center;
    flex-shrink: 0;
    margin-right: 45px;
}

.visual-orbit {
    position: absolute;
    border: 1px solid rgba(200,164,93,.45);
    border-radius: 50%;
}

.orbit-one {
    width: 180px;
    height: 180px;
}

.orbit-two {
    width: 135px;
    height: 135px;
    border-style: dashed;
}

.visual-core {
    width: 85px;
    height: 85px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: linear-gradient(135deg, #c8a45d, #f0d99f);
    color: var(--navy);
    font-size: 38px;
    box-shadow: 0 0 45px rgba(200,164,93,.25);
}

.visual-caption {
    position: absolute;
    bottom: -8px;
    text-align: center;
    color: var(--gold-light);
    letter-spacing: 3px;
    font-size: 8px;
    line-height: 1.6;
}


/* HEADINGS */

.section-heading {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin: 34px 0 20px;
}

.section-heading h2 {
    font-family: Manrope, sans-serif;
    font-size: 21px;
    color: var(--navy);
    font-weight: 800;
}

.section-description {
    color: var(--muted);
    font-size: 12px;
    line-height: 1.7;
    margin-top: 8px;
}

.live-label {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--green);
    background: #eaf7f1;
    padding: 9px 12px;
    border-radius: 5px;
    font-size: 9px;
    letter-spacing: 1px;
    font-weight: 800;
}

.live-label span {
    width: 7px;
    height: 7px;
    background: var(--green);
    border-radius: 50%;
    animation: pulse 1.5s infinite;
}

@keyframes pulse {
    50% { opacity: .3; }
}


/* OVERVIEW CARDS */

.overview-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 16px;
}

.overview-card {
    background: white;
    padding: 19px;
    border: 1px solid var(--border);
    border-radius: 9px;
    min-height: 145px;
    transition: .25s;
}

.overview-card:hover {
    transform: translateY(-3px);
    box-shadow: 0 9px 25px rgba(16,32,59,.06);
}

.overview-icon {
    width: 35px;
    height: 35px;
    display: grid;
    place-items: center;
    border-radius: 8px;
    font-size: 17px;
    margin-bottom: 15px;
}

.navy-icon {
    background: #eaf0fa;
    color: var(--navy);
}

.gold-icon {
    background: #f8f1e4;
    color: #a9853d;
}

.red-icon {
    background: #fff0f0;
    color: var(--red);
}

.green-icon {
    background: #eaf7f1;
    color: var(--green);
}

.overview-card p {
    font-size: 9px;
    color: #8a95a7;
    font-weight: 800;
    letter-spacing: 1px;
}

.overview-card h2 {
    font-size: 26px;
    color: var(--navy);
    margin: 5px 0;
    font-family: Manrope, sans-serif;
}

.overview-card small {
    font-size: 10px;
    color: #9aa3b1;
}


/* PANELS */

.dashboard-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 18px;
    margin-top: 20px;
}

.panel {
    background: white;
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 22px;
    margin-bottom: 20px;
}

.panel-heading {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;
}

.panel-heading h3 {
    font-family: Manrope, sans-serif;
    font-size: 15px;
    color: var(--navy);
}

.panel-heading a {
    color: #a9853d;
    text-decoration: none;
    font-size: 11px;
    font-weight: 700;
}

.mini-badge {
    background: #f8f1e4;
    color: #9d7b39;
    padding: 6px 9px;
    border-radius: 4px;
    font-size: 8px;
    letter-spacing: 1px;
    font-weight: 800;
}


/* HEALTH */

.health-content {
    display: flex;
    align-items: center;
    gap: 27px;
    min-height: 175px;
}

.health-ring {
    width: 145px;
    height: 145px;
    border-radius: 50%;
    background: conic-gradient(var(--green) 100%, #e9edf3 0);
    display: grid;
    place-items: center;
    flex-shrink: 0;
}

.health-ring-inner {
    width: 116px;
    height: 116px;
    border-radius: 50%;
    background: white;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
}

.health-ring-inner strong {
    font-family: Manrope, sans-serif;
    font-size: 29px;
    color: var(--navy);
}

.health-ring-inner span {
    font-size: 8px;
    letter-spacing: 1px;
    color: var(--muted);
}

.health-description h3 {
    font-size: 13px;
    color: var(--navy);
    margin-bottom: 9px;
}

.health-description p {
    color: #8792a4;
    font-size: 10px;
    line-height: 1.8;
}

.health-legend {
    display: flex;
    gap: 11px;
    margin-top: 16px;
    flex-wrap: wrap;
}

.health-legend span {
    font-size: 9px;
    color: #7f8998;
}

.legend-dot {
    width: 7px;
    height: 7px;
    display: inline-block;
    border-radius: 50%;
    margin-right: 4px;
}

.normal { background: var(--green); }
.warning { background: var(--amber); }
.critical { background: var(--red); }


/* ACTIVITY */

.activity-list {
    display: flex;
    flex-direction: column;
    gap: 13px;
}

.activity-item {
    display: flex;
    gap: 12px;
    align-items: flex-start;
    border-bottom: 1px solid #f0f2f5;
    padding-bottom: 11px;
}

.activity-indicator {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    margin-top: 5px;
    flex-shrink: 0;
}

.activity-item strong {
    font-size: 10px;
    color: var(--navy);
    display: block;
}

.activity-item small {
    color: #929dad;
    font-size: 9px;
    display: block;
    margin-top: 4px;
}

.empty-state {
    padding: 24px 10px;
    text-align: center;
    color: #98a2b1;
    font-size: 11px;
}


/* SENSOR CARDS */

.sensor-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 17px;
    margin-top: 25px;
}

.sensor-card {
    background: white;
    border: 1px solid var(--border);
    padding: 21px;
    border-radius: 10px;
    transition: .25s;
    position: relative;
    overflow: hidden;
}

.sensor-card:hover {
    transform: translateY(-3px);
    box-shadow: 0 10px 25px rgba(11,23,48,.07);
}

.sensor-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.sensor-icon {
    width: 39px;
    height: 39px;
    display: grid;
    place-items: center;
    border-radius: 9px;
    background: #f6f1e6;
    color: #a78647;
    font-size: 20px;
}

.status-badge {
    padding: 6px 8px;
    border-radius: 4px;
    font-size: 8px;
    letter-spacing: .8px;
    font-weight: 800;
    color: white;
}

.status-badge.normal {
    background: var(--green);
}

.status-badge.warning {
    background: var(--amber);
}

.status-badge.critical {
    background: var(--red);
}

.sensor-name {
    color: #8994a5;
    font-size: 9px;
    letter-spacing: 1.2px;
    font-weight: 800;
    margin-top: 20px;
}

.sensor-reading {
    display: flex;
    align-items: baseline;
    gap: 7px;
    margin: 8px 0;
}

.sensor-reading strong {
    font-family: Manrope, sans-serif;
    font-size: 36px;
    color: var(--navy);
}

.sensor-reading span {
    color: #929cac;
    font-size: 11px;
}

.sensor-description {
    color: #9aa4b2;
    font-size: 10px;
    margin-top: 7px;
}

.sensor-footer {
    border-top: 1px solid #eef0f4;
    padding-top: 12px;
    margin-top: 20px;
    color: #a48a57;
    font-size: 8px;
    font-weight: 800;
    letter-spacing: 1px;
}

.progress-track {
    height: 5px;
    background: #edf0f4;
    border-radius: 10px;
    margin-top: 13px;
    overflow: hidden;
}

.progress-fill {
    height: 100%;
    width: 35%;
    background: var(--gold);
    border-radius: 10px;
    transition: .4s;
}


/* SCENARIOS */

.demo-panel {
    margin-top: 25px;
}

.scenario-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 12px;
    margin-top: 20px;
}

.scenario-button {
    background: #f8f9fc;
    border: 1px solid #e9edf3;
    border-radius: 8px;
    padding: 17px;
    text-align: left;
    transition: .2s;
    color: var(--navy);
}

.scenario-button:hover {
    border-color: var(--gold);
    transform: translateY(-2px);
    background: #fffdf8;
}

.scenario-button > span {
    display: block;
    font-size: 20px;
    margin-bottom: 12px;
    color: #a88749;
}

.scenario-button strong {
    display: block;
    font-size: 11px;
}

.scenario-button small {
    display: block;
    font-size: 9px;
    color: #939eae;
    margin-top: 6px;
}

.normal-scenario > span { color: var(--green); }
.warning-scenario > span { color: var(--amber); }
.critical-scenario > span { color: var(--red); }

.simulation-note {
    margin-top: 18px;
    padding: 13px;
    background: #f6f8fb;
    border-radius: 6px;
    color: #8490a2;
    font-size: 10px;
    line-height: 1.6;
}

.simulation-note span {
    color: #ad8846;
    font-size: 14px;
    margin-right: 7px;
}


/* ALERTS */

.outline-button {
    background: white;
    border: 1px solid var(--gold);
    color: #94743c;
    padding: 10px 15px;
    border-radius: 5px;
    font-size: 10px;
    font-weight: 800;
}

.outline-button:hover {
    background: #faf5e9;
}

.alert-summary-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 15px;
    margin: 25px 0;
}

.alert-summary-card {
    background: white;
    padding: 19px;
    border: 1px solid var(--border);
    border-radius: 8px;
}

.alert-summary-card span {
    display: block;
    color: #929cac;
    font-size: 9px;
    font-weight: 800;
    letter-spacing: 1px;
}

.alert-summary-card strong {
    display: block;
    font-size: 28px;
    color: var(--navy);
    margin-top: 9px;
}

.alert-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    border-bottom: 1px solid #edf0f4;
    padding: 15px 0;
}

.alert-row:last-child {
    border-bottom: none;
}

.alert-row strong {
    display: block;
    color: var(--navy);
    font-size: 11px;
}

.alert-row small {
    display: block;
    color: #939dad;
    font-size: 9px;
    margin-top: 5px;
}

.alert-level {
    font-size: 8px;
    font-weight: 800;
    letter-spacing: 1px;
    padding: 7px 9px;
    border-radius: 4px;
    color: white;
    white-space: nowrap;
}

.alert-level.WARNING { background: var(--amber); }
.alert-level.CRITICAL { background: var(--red); }

.text-button {
    border: none;
    background: none;
    color: var(--red);
    font-size: 10px;
    font-weight: 700;
}

.table-wrapper {
    overflow-x: auto;
}

table {
    width: 100%;
    border-collapse: collapse;
    text-align: left;
}

th {
    color: #8994a5;
    font-size: 9px;
    letter-spacing: 1px;
    padding: 13px;
    background: #f8f9fb;
}

td {
    font-size: 10px;
    padding: 15px 13px;
    border-bottom: 1px solid #edf0f4;
    color: #667287;
}

.empty-table {
    text-align: center;
    padding: 30px;
    color: #9ba5b2;
}


/* ANALYTICS */

.analytics-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 18px;
    margin-top: 25px;
}

.chart-container {
    height: 280px;
    position: relative;
}


/* ARCHITECTURE */

.architecture-panel {
    padding: 35px 25px;
    margin-top: 25px;
}

.architecture-flow {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
}

.architecture-block {
    flex: 1;
    min-height: 210px;
    background: #f7f8fb;
    border: 1px solid #e7ebf1;
    border-radius: 9px;
    padding: 20px 13px;
    text-align: center;
}

.highlighted-block {
    background: var(--navy);
    border-color: var(--gold);
    color: white;
}

.architecture-icon {
    font-size: 26px;
    color: var(--gold);
    margin-bottom: 15px;
}

.architecture-block h3 {
    font-size: 10px;
    letter-spacing: 1px;
    margin-bottom: 15px;
    color: var(--navy);
}

.highlighted-block h3 {
    color: var(--gold-light);
}

.architecture-block p {
    font-size: 9px;
    color: #7c889b;
    margin: 10px 0;
}

.highlighted-block p {
    color: #c5cede;
}

.flow-arrow {
    font-size: 25px;
    color: var(--gold);
}

.architecture-note {
    background: #faf6ed;
    border-left: 3px solid var(--gold);
    padding: 15px;
    color: #7f7156;
    font-size: 10px;
    line-height: 1.7;
    margin-top: 25px;
}


/* ABOUT */

.about-panel {
    padding: 45px;
    text-align: center;
    max-width: 850px;
    margin: 25px auto;
}

.about-emblem {
    width: 70px;
    height: 70px;
    margin: 0 auto 23px;
    border-radius: 18px;
    display: grid;
    place-items: center;
    font-size: 35px;
    color: var(--gold);
    background: var(--navy);
}

.about-panel h2 {
    font-family: Manrope, sans-serif;
    color: var(--navy);
    font-size: 23px;
    margin-bottom: 20px;
}

.about-panel p {
    font-size: 12px;
    line-height: 2;
    color: #7e899b;
    margin: 12px auto;
    max-width: 700px;
}

.about-tags {
    display: flex;
    justify-content: center;
    gap: 10px;
    flex-wrap: wrap;
    margin-top: 25px;
}

.about-tags span {
    background: #f8f1e5;
    color: #98783f;
    border-radius: 4px;
    padding: 9px 12px;
    font-size: 9px;
    font-weight: 700;
}


/* EMERGENCY MODE */

.emergency-banner {
    display: none;
    background: #fff0f0;
    border: 1px solid #e8a0a0;
    border-left: 5px solid var(--red);
    padding: 17px;
    border-radius: 8px;
    align-items: center;
    gap: 15px;
    margin-bottom: 22px;
    animation: alertPulse 1.5s infinite;
}

.emergency-banner.show {
    display: flex;
}

.emergency-symbol {
    font-size: 25px;
    color: var(--red);
}

.emergency-banner strong {
    font-size: 12px;
    color: #b82e39;
    letter-spacing: .6px;
}

.emergency-banner p {
    font-size: 10px;
    color: #a75d63;
    margin-top: 5px;
}

.emergency-banner button {
    margin-left: auto;
    background: var(--red);
    color: white;
    border: none;
    border-radius: 5px;
    padding: 10px 13px;
    font-size: 9px;
    font-weight: 800;
}

body.emergency-mode {
    animation: screenFlash 1.5s infinite;
}

body.emergency-mode .sensor-card.critical-card {
    border: 1px solid #e36b72;
    box-shadow: 0 0 16px rgba(217,75,85,.18);
}

body.emergency-mode .main-content {
    background: linear-gradient(180deg, #fffafa, var(--background));
}

@keyframes screenFlash {
    50% {
        box-shadow: inset 0 0 0 5px rgba(217,75,85,.45);
    }
}

@keyframes alertPulse {
    50% { background: #ffe4e4; }
}


/* FOOTER */

.footer {
    border-top: 1px solid var(--border);
    margin-top: 35px;
    padding: 22px 0;
    display: flex;
    justify-content: space-between;
    color: #9ba4b2;
    font-size: 8px;
    letter-spacing: 1px;
}


/* TOAST */

.toast {
    position: fixed;
    right: 25px;
    bottom: 25px;
    background: var(--navy);
    color: white;
    border-left: 4px solid var(--gold);
    border-radius: 6px;
    padding: 14px 20px;
    font-size: 11px;
    opacity: 0;
    transform: translateY(15px);
    pointer-events: none;
    transition: .3s;
    z-index: 500;
    box-shadow: 0 8px 25px rgba(0,0,0,.15);
}

.toast.show {
    opacity: 1;
    transform: translateY(0);
}


/* MOBILE */

@media(max-width:1200px) {
    .overview-grid {
        grid-template-columns: repeat(2, 1fr);
    }

    .sensor-grid {
        grid-template-columns: repeat(2, 1fr);
    }

    .hero-visual {
        margin-right: 0;
    }
}

@media(max-width:900px) {
    .sidebar {
        width: 75px;
        padding: 25px 10px;
    }

    .brand {
        justify-content: center;
        padding: 0 0 30px;
    }

    .brand > div:last-child,
    .sidebar-label,
    .nav-link:not(.active)::after,
    .sidebar-bottom,
    .nav-link {
        font-size: 0;
    }

    .nav-link {
        justify-content: center;
        padding: 15px 5px;
    }

    .nav-link span {
        font-size: 19px;
    }

    .nav-link.active {
        border-left: 0;
    }

    .main-content {
        margin-left: 75px;
        padding: 0 22px;
    }

    .topbar-actions {
        gap: 10px;
    }

    .profile > div:last-child {
        display: none;
    }

    .architecture-flow {
        flex-wrap: wrap;
    }

    .architecture-block {
        min-width: 40%;
    }
}

@media(max-width:600px) {
    .main-content {
        padding: 0 13px;
    }

    .topbar {
        height: auto;
        padding: 20px 0;
        align-items: flex-start;
        gap: 15px;
    }

    .topbar h1 {
        font-size: 19px;
    }

    .topbar-actions {
        flex-wrap: wrap;
        justify-content: flex-end;
    }

    .system-clock {
        display: none;
    }

    .sound-button {
        padding: 8px;
        font-size: 9px;
    }

    .hero-panel {
        padding: 28px 22px;
    }

    .hero-content h2 {
        font-size: 25px;
    }

    .hero-visual {
        display: none;
    }

    .overview-grid,
    .sensor-grid,
    .dashboard-grid,
    .analytics-grid,
    .scenario-grid,
    .alert-summary-grid {
        grid-template-columns: 1fr;
    }

    .health-content {
        flex-direction: column;
        text-align: center;
    }

    .health-legend {
        justify-content: center;
    }

    .section-heading {
        align-items: flex-start;
        gap: 12px;
        flex-wrap: wrap;
    }

    .architecture-block {
        min-width: 100%;
    }

    .flow-arrow {
        transform: rotate(90deg);
        margin: 0 auto;
    }

    .footer {
        flex-direction: column;
        gap: 10px;
    }

    .about-panel {
        padding: 25px 15px;
    }
}
