/* ==========================================
   HYGIENEOS - SMART HYGIENE MONITORING SYSTEM
========================================== */


let inspections = [];

let dashboardChart = null;
let analyticsChart = null;

let audioContext = null;
let alarmInterval = null;

let alarmSilenced = false;


/* QUOTES */

const positiveQuotes = [

    "A clean environment is a healthy environment. Keep it shining!",

    "Great hygiene today creates a healthier tomorrow.",

    "Small acts of cleanliness make a big difference.",

    "Your surroundings reflect your commitment to health.",

    "Clean habits. Healthy communities. Brighter futures.",

    "Excellent work! Keep your environment safe and clean.",

    "Prevention begins with cleanliness. Keep up the good work!"

];


const moderateQuotes = [

    "A little improvement today can prevent bigger problems tomorrow.",

    "Every clean-up action is a step towards a healthier community.",

    "Awareness is the first step towards prevention."

];


const highQuotes = [

    "Act now. Protect the environment and the people around you.",

    "Every warning is an opportunity to prevent a bigger problem.",

    "A safer environment begins with immediate corrective action."

];


/* ==========================================
   STARTUP
========================================== */

document.addEventListener("DOMContentLoaded", function () {

    stopAlarm();

    deactivateStatus();

    try {

        inspections =
            JSON.parse(localStorage.getItem("hygieneInspections")) || [];

    } catch (error) {

        inspections = [];

    }


    document.getElementById("currentDate").textContent =
        new Date().toLocaleDateString("en-IN", {

            day: "numeric",
            month: "short",
            year: "numeric"

        });


    updateDashboard();

    updateRecords();

    updateChart();

    updateAnalyticsChart();

});


/* ==========================================
   NAVIGATION
========================================== */

function showSection(sectionId, button = null) {

    document.querySelectorAll(".page-section").forEach(section => {

        section.classList.remove("active");

    });


    const selected = document.getElementById(sectionId);

    if (selected) {

        selected.classList.add("active");

    }


    document.querySelectorAll(".nav-item").forEach(item => {

        item.classList.remove("active");

    });


    if (button) {

        button.classList.add("active");

    } else {

        document.querySelectorAll(".nav-item").forEach(item => {

            if (item.getAttribute("onclick")?.includes(sectionId)) {

                item.classList.add("active");

            }

        });

    }


    const titles = {

        dashboard: "Dashboard",
        inspection: "New Inspection",
        intelligence: "Health Risk Intelligence",
        records: "Inspection Records",
        analytics: "Analytics",
        about: "About Project"

    };


    document.getElementById("pageTitle").textContent =
        titles[sectionId] || "HYGIENEOS";

}


/* ==========================================
   INSPECTION FORM
========================================== */

document.getElementById("inspectionForm").addEventListener(
    "submit",
    function (event) {

        event.preventDefault();


        const data = {

            id: Date.now(),

            location:
                document.getElementById("location").value.trim(),

            ph:
                Number(document.getElementById("ph").value),

            dustbin:
                Number(document.getElementById("dustbin").value),

            temperature:
                Number(document.getElementById("temperature").value),

            humidity:
                Number(document.getElementById("humidity").value),

            cleanliness:
                document.getElementById("cleanliness").value,

            stagnant:
                document.getElementById("stagnant").value,

            observations:
                document.getElementById("observations").value.trim(),

            date:
                new Date().toLocaleString("en-IN")

        };


        /* VALIDATION */

        if (

            data.ph < 0 ||
            data.ph > 14 ||

            data.dustbin < 0 ||
            data.dustbin > 100 ||

            data.humidity < 0 ||
            data.humidity > 100

        ) {

            alert("Please enter valid inspection values.");

            return;

        }


        /* ANALYSE */

        data.risk = getOverallRisk(data);

        data.reasons = analyseInspection(data);


        /* SAVE */

        inspections.unshift(data);

        localStorage.setItem(
            "hygieneInspections",
            JSON.stringify(inspections)
        );


        /* UPDATE */

        updateDashboard();

        updateRecords();

        updateChart();

        updateAnalyticsChart();


        /* SHOW RESULT */

        if (data.risk === "LOW") {

            showLowRisk();

        }

        else if (data.risk === "MODERATE") {

            showModerateRisk();

        }

        else {

            showHighRisk();

        }


        this.reset();

    }

);


/* ==========================================
   RISK ANALYSIS
========================================== */

function analyseInspection(data) {

    let reasons = [];


    if (data.ph < 6.5 || data.ph > 8.5) {

        reasons.push(
            "Water pH is outside the prototype's reference range."
        );

    }


    if (data.dustbin >= 80) {

        reasons.push(
            "Dustbin fill level requires attention."
        );

    }


    if (data.temperature > 35) {

        reasons.push(
            "Environmental temperature is elevated."
        );

    }


    if (data.humidity > 75) {

        reasons.push(
            "Relative humidity is elevated."
        );

    }


    if (data.cleanliness === "attention") {

        reasons.push(
            "Cleanliness needs improvement."
        );

    }


    if (data.cleanliness === "dirty") {

        reasons.push(
            "Very dirty surroundings were reported."
        );

    }


    if (data.stagnant === "yes") {

        reasons.push(
            "Stagnant water was reported."
        );

    }


    if (reasons.length === 0) {

        reasons.push(
            "No concerning conditions were identified by the entered prototype rules."
        );

    }


    return reasons;

}


/* ==========================================
   OVERALL RISK CLASSIFICATION
========================================== */

function getOverallRisk(data) {

    let high = false;

    let moderate = false;


    /* HIGH RISK */

    if (data.ph < 6.5 || data.ph > 8.5) {

        high = true;

    }


    if (data.dustbin >= 90) {

        high = true;

    }


    if (data.temperature > 38) {

        high = true;

    }


    if (data.humidity > 85) {

        high = true;

    }


    if (data.cleanliness === "dirty") {

        high = true;

    }


    if (data.stagnant === "yes") {

        high = true;

    }


    /* MODERATE RISK */

    if (data.dustbin >= 80 && data.dustbin < 90) {

        moderate = true;

    }


    if (data.temperature > 35 && data.temperature <= 38) {

        moderate = true;

    }


    if (data.humidity > 75 && data.humidity <= 85) {

        moderate = true;

    }


    if (data.cleanliness === "attention") {

        moderate = true;

    }


    if (high) {

        return "HIGH";

    }


    if (moderate) {

        return "MODERATE";

    }


    return "LOW";

}


/* ==========================================
   RANDOM QUOTE
========================================== */

function randomQuote(array) {

    return array[
        Math.floor(Math.random() * array.length)
    ];

}


/* ==========================================
   LOW RISK - FULL GREEN SCREEN
========================================== */

function showLowRisk() {

    stopAlarm();

    alarmSilenced = false;


    /* REMOVE OLD EFFECTS */

    document.body.classList.remove("critical-mode");

    document.body.classList.remove("healthy-mode");


    /* APPLY FULL GREEN EFFECT */

    document.body.classList.add("healthy-mode");


    const overlay =
        document.getElementById("statusOverlay");

    const box =
        document.getElementById("statusBox");


    box.className = "status-box";


    document.getElementById("statusLight").style.background =
        "#18a66a";


    document.getElementById("statusIcon").textContent = "✓";


    document.getElementById("statusLabel").textContent =
        "LOW RISK · HEALTHY";


    document.getElementById("statusTitle").textContent =
        "Excellent Work!";


    document.getElementById("statusMessage").textContent =
        "Wonderful! The entered observations indicate satisfactory hygiene conditions. Keep maintaining these healthy practices.";


    document.getElementById("statusQuote").textContent =
        randomQuote(positiveQuotes);


    document.getElementById("statusRecommendations").innerHTML =

        "✓ Maintain regular cleaning.<br>" +

        "✓ Continue proper hand hygiene.<br>" +

        "✓ Keep waste bins under control.<br>" +

        "✓ Check your surroundings regularly.";


    document.getElementById("statusAction").textContent =
        "Continue to Dashboard →";


    document.getElementById("overlaySilenceBtn").style.display =
        "none";


    document.getElementById("silenceAlarmBtn").style.display =
        "none";


    overlay.classList.add("show");

}


/* ==========================================
   MODERATE RISK - AMBER WARNING
========================================== */

function showModerateRisk() {

    stopAlarm();

    alarmSilenced = false;


    /* REMOVE RED AND GREEN EFFECTS */

    document.body.classList.remove("critical-mode");

    document.body.classList.remove("healthy-mode");


    const overlay =
        document.getElementById("statusOverlay");

    const box =
        document.getElementById("statusBox");


    box.className = "status-box moderate-mode";


    document.getElementById("statusLight").style.background =
        "#e9a323";


    document.getElementById("statusIcon").textContent = "⚠";


    document.getElementById("statusLabel").textContent =
        "MODERATE RISK · ATTENTION";


    document.getElementById("statusTitle").textContent =
        "Room for Improvement!";


    document.getElementById("statusMessage").textContent =
        "Some environmental conditions need attention. Take corrective action to maintain a healthier environment.";


    document.getElementById("statusQuote").textContent =
        randomQuote(moderateQuotes);


    document.getElementById("statusRecommendations").innerHTML =

        "• Improve cleaning frequency.<br>" +

        "• Empty waste bins when necessary.<br>" +

        "• Check damp and poorly ventilated areas.<br>" +

        "• Review the inspection observations.";


    document.getElementById("statusAction").textContent =
        "Review Dashboard →";


    document.getElementById("overlaySilenceBtn").style.display =
        "none";


    document.getElementById("silenceAlarmBtn").style.display =
        "none";


    overlay.classList.add("show");

}


/* ==========================================
   HIGH RISK - FULL RED SCREEN
========================================== */

function showHighRisk() {

    alarmSilenced = false;


    /* REMOVE GREEN EFFECT */

    document.body.classList.remove("healthy-mode");


    /* APPLY FULL RED EFFECT */

    activateCriticalMode();


    /* START SIREN */

    startAlarm();


    const overlay =
        document.getElementById("statusOverlay");

    const box =
        document.getElementById("statusBox");


    box.className = "status-box high-mode";


    document.getElementById("statusLight").style.background =
        "#e53945";


    document.getElementById("statusIcon").textContent = "!";


    document.getElementById("statusLabel").textContent =
        "HIGH RISK · CRITICAL ALERT";


    document.getElementById("statusTitle").textContent =
        "Immediate Attention Required!";


    document.getElementById("statusMessage").textContent =
        "Potentially concerning hygiene conditions have been identified. Please review the observations and take appropriate corrective action.";


    document.getElementById("statusQuote").textContent =
        randomQuote(highQuotes);


    document.getElementById("statusRecommendations").innerHTML =

        "⚠ Inspect the affected area immediately.<br>" +

        "⚠ Remove stagnant water if present.<br>" +

        "⚠ Arrange appropriate cleaning and waste disposal.<br>" +

        "⚠ Reassess the conditions after corrective action.";


    document.getElementById("statusAction").textContent =
        "View Critical Report";


    document.getElementById("overlaySilenceBtn").style.display =
        "block";


    document.getElementById("silenceAlarmBtn").style.display =
        "block";


    overlay.classList.add("show");

}


/* ==========================================
   RED SCREEN ACTIVATION
========================================== */

function activateCriticalMode() {

    document.body.classList.remove("healthy-mode");

    document.body.classList.add("critical-mode");

}


/* ==========================================
   REMOVE ALL COLOUR EFFECTS
========================================== */

function deactivateStatus() {

    document.body.classList.remove("critical-mode");

    document.body.classList.remove("healthy-mode");

    document.getElementById("statusOverlay").classList.remove("show");

}


/* ==========================================
   CLOSE RESULT
========================================== */

function dismissStatus() {

    stopAlarm();

    document.getElementById("statusOverlay").classList.remove("show");

    document.body.classList.remove("critical-mode");

    document.body.classList.remove("healthy-mode");

    document.getElementById("silenceAlarmBtn").style.display =
        "none";

}


/* ==========================================
   LOUD ALTERNATING EMERGENCY SIREN
========================================== */

function startAlarm() {

    if (alarmSilenced) return;

    stopAlarm();


    try {

        const AudioContextClass =
            window.AudioContext || window.webkitAudioContext;


        if (!AudioContextClass) {

            console.warn("Web Audio API is unavailable.");

            return;

        }


        if (!audioContext || audioContext.state === "closed") {

            audioContext = new AudioContextClass();

        }


        audioContext.resume().then(() => {

            if (alarmSilenced) return;

            let sirenHigh = false;


            function playSiren() {

                if (alarmSilenced || !audioContext) return;


                const oscillator =
                    audioContext.createOscillator();

                const gain =
                    audioContext.createGain();


                oscillator.type = "sawtooth";

                oscillator.frequency.value =
                    sirenHigh ? 1250 : 650;


                gain.gain.setValueAtTime(
                    0.0001,
                    audioContext.currentTime
                );


                gain.gain.exponentialRampToValueAtTime(
                    0.35,
                    audioContext.currentTime + 0.05
                );


                gain.gain.setValueAtTime(
                    0.35,
                    audioContext.currentTime + 0.55
                );


                gain.gain.exponentialRampToValueAtTime(
                    0.0001,
                    audioContext.currentTime + 0.7
                );


                oscillator.connect(gain);

                gain.connect(audioContext.destination);


                oscillator.start();

                oscillator.stop(
                    audioContext.currentTime + 0.72
                );


                sirenHigh = !sirenHigh;

            }


            playSiren();

            alarmInterval = setInterval(playSiren, 750);

        }).catch(error => {

            console.error("Audio could not start:", error);

        });


    } catch (error) {

        console.error("Alarm error:", error);

    }

}


/* ==========================================
   STOP ALARM
========================================== */

function stopAlarm() {

    if (alarmInterval) {

        clearInterval(alarmInterval);

        alarmInterval = null;

    }


    if (audioContext && audioContext.state === "running") {

        audioContext.suspend();

    }

}


/* ==========================================
   SILENCE ALARM
========================================== */

function silenceAlarm() {

    alarmSilenced = true;

    stopAlarm();


    const button =
        document.getElementById("silenceAlarmBtn");


    button.textContent = "✓ Alarm Silenced";

    button.style.background = "#e5f8ef";

    button.style.color = "#138956";

}


/* ==========================================
   DASHBOARD
========================================== */

function updateDashboard() {

    const total = inspections.length;

    const low =
        inspections.filter(i => i.risk === "LOW").length;

    const moderate =
        inspections.filter(i => i.risk === "MODERATE").length;

    const high =
        inspections.filter(i => i.risk === "HIGH").length;


    document.getElementById("totalInspections").textContent =
        total;

    document.getElementById("lowCount").textContent =
        low;

    document.getElementById("moderateCount").textContent =
        moderate;

    document.getElementById("highCount").textContent =
        high;


    const latest =
        document.getElementById("latestInspection");


    if (inspections.length === 0) {

        latest.className = "empty-state";

        latest.innerHTML = `

            <div class="empty-icon">▤</div>

            <p>No inspections recorded yet.</p>

            <small>
                Start your first inspection to see results here.
            </small>

        `;

    }

    else {

        const item = inspections[0];

        latest.className = "latest-card";

        latest.innerHTML = `

            <h4>${escapeHTML(item.location)}</h4>

            <p>
                <strong>Date:</strong>
                ${escapeHTML(item.date)}
            </p>

            <p>
                <strong>Water pH:</strong>
                ${item.ph}
            </p>

            <p>
                <strong>Dustbin:</strong>
                ${item.dustbin}%
            </p>

            <p>
                <strong>Temperature:</strong>
                ${item.temperature} °C
            </p>

            <p>
                <strong>Humidity:</strong>
                ${item.humidity}%
            </p>

            <p>
                <strong>Risk:</strong>
                ${getRiskBadge(item.risk)}
            </p>

        `;

    }

}


/* ==========================================
   RECORDS
========================================== */

function updateRecords() {

    const tbody =
        document.getElementById("recordsBody");


    if (inspections.length === 0) {

        tbody.innerHTML = `

            <tr>

                <td colspan="7" class="empty-table">

                    No inspection records available.

                </td>

            </tr>

        `;

        return;

    }


    tbody.innerHTML = inspections.map(item => `

        <tr>

            <td>${escapeHTML(item.location)}</td>

            <td>${escapeHTML(item.date)}</td>

            <td>${item.ph}</td>

            <td>${item.dustbin}%</td>

            <td>${item.temperature} °C</td>

            <td>${item.humidity}%</td>

            <td>${getRiskBadge(item.risk)}</td>

        </tr>

    `).join("");

}


/* ==========================================
   RISK BADGES
========================================== */

function getRiskBadge(risk) {

    if (risk === "LOW") {

        return `
            <span class="risk-badge badge-low">
                ● LOW
            </span>
        `;

    }


    if (risk === "MODERATE") {

        return `
            <span class="risk-badge badge-moderate">
                ● MODERATE
            </span>
        `;

    }


    return `
        <span class="risk-badge badge-high">
            ● HIGH
        </span>
    `;

}


/* ==========================================
   DASHBOARD CHART
========================================== */

function updateChart() {

    const canvas =
        document.getElementById("riskChart");


    if (!canvas || typeof Chart === "undefined") return;


    const low =
        inspections.filter(i => i.risk === "LOW").length;

    const moderate =
        inspections.filter(i => i.risk === "MODERATE").length;

    const high =
        inspections.filter(i => i.risk === "HIGH").length;


    if (dashboardChart) {

        dashboardChart.destroy();

    }


    dashboardChart = new Chart(canvas, {

        type: "doughnut",

        data: {

            labels: [
                "Low Risk",
                "Moderate Risk",
                "High Risk"
            ],

            datasets: [{

                data: [
                    low,
                    moderate,
                    high
                ],

                backgroundColor: [
                    "#18a66a",
                    "#e9a323",
                    "#e53945"
                ],

                borderWidth: 0,

                hoverOffset: 9

            }]

        },


        options: {

            responsive: true,

            maintainAspectRatio: false,

            cutout: "72%",

            plugins: {

                legend: {

                    position: "bottom",

                    labels: {

                        usePointStyle: true,

                        padding: 18,

                        font: {
                            size: 10
                        }

                    }

                }

            }

        }

    });

}


/* ==========================================
   ANALYTICS
========================================== */

function updateAnalyticsChart() {

    const canvas =
        document.getElementById("analyticsChart");


    if (!canvas || typeof Chart === "undefined") return;


    const low =
        inspections.filter(i => i.risk === "LOW").length;

    const moderate =
        inspections.filter(i => i.risk === "MODERATE").length;

    const high =
        inspections.filter(i => i.risk === "HIGH").length;


    document.getElementById("analyticsLow").textContent =
        low;

    document.getElementById("analyticsModerate").textContent =
        moderate;

    document.getElementById("analyticsHigh").textContent =
        high;


    if (analyticsChart) {

        analyticsChart.destroy();

    }


    analyticsChart = new Chart(canvas, {

        type: "bar",

        data: {

            labels: [
                "Low Risk",
                "Moderate Risk",
                "High Risk"
            ],

            datasets: [{

                label: "Inspection Reports",

                data: [
                    low,
                    moderate,
                    high
                ],

                backgroundColor: [
                    "#18a66a",
                    "#e9a323",
                    "#e53945"
                ],

                borderRadius: 8,

                barThickness: 55

            }]

        },


        options: {

            responsive: true,

            maintainAspectRatio: false,

            plugins: {

                legend: {
                    display: false
                }

            },

            scales: {

                y: {

                    beginAtZero: true,

                    ticks: {
                        precision: 0
                    }

                }

            }

        }

    });

}


/* ==========================================
   CSV EXPORT
========================================== */

function exportCSV() {

    if (inspections.length === 0) {

        alert(
            "No inspection records available to export."
        );

        return;

    }


    const headers = [

        "Location",
        "Date",
        "pH",
        "Dustbin",
        "Temperature",
        "Humidity",
        "Cleanliness",
        "Stagnant Water",
        "Risk",
        "Observations"

    ];


    const rows = inspections.map(item => [

        item.location,
        item.date,
        item.ph,
        item.dustbin,
        item.temperature,
        item.humidity,
        item.cleanliness,
        item.stagnant,
        item.risk,
        item.observations

    ]);


    const csv = [headers, ...rows]

        .map(row =>

            row.map(value =>

                `"${String(value ?? "").replace(/"/g, '""')}"`

            ).join(",")

        ).join("\n");


    const blob = new Blob([csv], {

        type: "text/csv;charset=utf-8;"

    });


    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = "HYGIENEOS_Inspection_Records.csv";

    link.click();

    URL.revokeObjectURL(url);

}


/* ==========================================
   RESET SYSTEM
========================================== */

function resetSystem() {

    const confirmation = confirm(

        "Are you sure you want to reset the entire HYGIENEOS system?\n\nThis will permanently clear all saved inspection records."

    );


    if (!confirmation) return;


    /* STOP ALL ALERTS */

    alarmSilenced = true;

    stopAlarm();

    deactivateStatus();


    /* CLEAR DATA */

    inspections = [];

    localStorage.removeItem("hygieneInspections");


    /* RESET FORM */

    document.getElementById("inspectionForm").reset();


    /* RESET BUTTON */

    const silenceButton =
        document.getElementById("silenceAlarmBtn");


    silenceButton.style.display = "none";

    silenceButton.textContent =
        "🔇 Silence Alarm";

    silenceButton.style.background =
        "#ffebeb";

    silenceButton.style.color =
        "#d32936";


    /* UPDATE ALL SECTIONS */

    updateDashboard();

    updateRecords();

    updateChart();

    updateAnalyticsChart();


    alarmSilenced = false;


    /* RETURN TO DASHBOARD */

    showSection("dashboard");


    alert(
        "HYGIENEOS has been successfully reset!"
    );

}


/* ==========================================
   HTML SECURITY
========================================== */

function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, function (character) {

        const entities = {

            "&": "&amp;",

            "<": "&lt;",

            ">": "&gt;",

            '"': "&quot;",

            "'": "&#039;"

        };

        return entities[character];

    });

}
