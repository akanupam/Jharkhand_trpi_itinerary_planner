document.addEventListener("DOMContentLoaded", async function () {
    const tripSummaryDiv = document.getElementById("trip-summary");
    const itineraryDetailsDiv = document.getElementById("itinerary-details");
    const hotelsListDiv = document.getElementById("hotels-list");
    const transportOptionsDiv = document.getElementById("transport-options");
    const carbonDiv = document.getElementById("carbon-footprint");

    // Retrieve travelData
    const travelData = JSON.parse(localStorage.getItem("travelData"));
    if (!travelData) {
        itineraryDetailsDiv.innerHTML =
            `<p style="color:red">⚠ No trip data found. Please go back to plan a new trip.</p>`;
        return;
    }

    // Load Gemini / fallback service
    const gemini = new GeminiService(CONFIG.GEMINI_API_KEY);
    await gemini.loadPlaces();
    const result = await gemini.generateItinerary(travelData);

    // ==============================
    // Render Itinerary
    // ==============================
    if (result.itinerary && result.itinerary.length) {
        itineraryDetailsDiv.innerHTML = result.itinerary
            .map(day => `
                <div class="day-card">
                    <div class="day-header"><h3>${day.title} 🗓️</h3></div>
                    <ul class="activity-list">
                        ${day.activities.map(act => `
                            <li class="activity-item">
                                <div class="activity-time">${act.time}</div>
                                <div class="activity-details">${act.activity}${act.description ? "<br><small>" + act.description + "</small>" : ""}</div>
                            </li>
                        `).join("")}
                    </ul>
                </div>
            `).join("");
    }

    // ==============================
    // Render Hotels
    // ==============================
    hotelsListDiv.innerHTML = (result.hotels || [])
        .map(h => `
            <div class="hotel-card">
                <div class="hotel-info">
                    <h4>${h.name}</h4>
                    <p>${h.location || ""}</p>
                </div>
                <div class="hotel-price">
                    <span class="rating">⭐ ${h.rating || "3.5"}</span>
                    <p class="price">${h.price || ""}</p>
                </div>
            </div>
        `).join("");

    // ==============================
    // Render Transport
    // ==============================
    transportOptionsDiv.innerHTML = (result.transport || [])
        .map(t => `
            <div class="transport-card">
                <div class="transport-icon">${t.icon}</div>
                <div class="transport-info">
                    <h4>${t.type}</h4>
                    <p>${t.description || t.note || ""}</p>
                </div>
                <div class="transport-eco">
                    ${t.eco ? '<span class="eco-badge">Eco</span>' : ''}
                </div>
            </div>
        `).join("");

    // ==============================
    // Render Sustainability + Tree Contribution CTA
    // ==============================
    if (result.carbonFootprint) {
        carbonDiv.innerHTML = `
            <h4>🚆 Transport Mode CO₂</h4>
            <ul>
                ${Object.entries(result.carbonFootprint.transportModes).map(
                    ([mode, val]) => `<li>${mode}: ${val}</li>`
                ).join("")}
            </ul>
            <p>🏨 Accommodation: ${result.carbonFootprint.accommodation}</p>
            <p>🍲 Food-related: ${result.carbonFootprint.food}</p>
            <p>💧 Water Footprint: ${result.carbonFootprint.waterFootprint}</p>
            <p><strong>Total Estimated: ${result.carbonFootprint.total}</strong></p>

            <h4>♻ Waste Tips</h4>
            <ul>${result.carbonFootprint.wasteTips.map(t => `<li>${t}</li>`).join("")}</ul>

            <h4>🌱 Eco Travel Tips</h4>
            <ul>${result.carbonFootprint.ecoTips.map(t => `<li>${t}</li>`).join("")}</ul>
        `;

        // Tree offset suggestion
        const kgCO2 = parseFloat(result.carbonFootprint.total) || 100;
        const treesNeeded = Math.ceil(kgCO2 / 20); // 1 tree absorbs ~20 kg CO2/year

        carbonDiv.innerHTML += `
            <div class="offset-section" style="margin-top:1rem; padding:1rem; border:1px solid #c8e6c9; border-radius:8px; background:#f1fdf2;">
                <h4>🌳 Offset Your Trip</h4>
                <p>Your trip created about <strong>${kgCO2} kg CO₂</strong>.</p>
                <p>Planting <strong>${treesNeeded} trees</strong> can offset this journey!</p>
                <button class="plant-trees-btn" onclick="offsetContribution(${treesNeeded}, 50)">
                    🌱 Contribute to Plant ${treesNeeded} Trees
                </button>
            </div>
        `;
    }
    const startingPoint = {
  name: travelData.startingPoint,
  lat: 23.3441,  // Ranchi fallback
  lng: 85.3096
};

// Example attractions (replace with parsed from places.json)
const attractions = [
  { name: "Hundru Falls", lat: 23.2964, lng: 85.5161 },
  { name: "Dassam Falls", lat: 23.1846, lng: 85.4834 }
];

const hotels = [
  { name: "Capitol Hill Hotel", lat: 23.3501, lng: 85.3199 }
];

const endPoint = {
  name: travelData.destination,
  lat: 24.4865,   // Deoghar example
  lng: 86.6995
};
    console.log("Start:", startingPoint);
console.log("Attractions:", attractions);
console.log("Hotels:", hotels);
console.log("End:", endPoint);

if (typeof plotItineraryOnMap === "function") {
    plotItineraryOnMap(startingPoint, attractions, hotels, endPoint);
}

    // ==============================
    // Clear localStorage after render
    // ==============================
    localStorage.removeItem("travelData");
    localStorage.removeItem("travelFormAutoSave");
});

// ==============================
// Razorpay Integration
// ==============================

function offsetContribution(trees, costPerTree = 50) {
    const totalAmount = trees * costPerTree * 100; // paise

    const options = {
        "key": "YOUR_RAZORPAY_KEY_ID", // from Razorpay
        "amount": totalAmount,
        "currency": "INR",
        "name": "Jharkhand Travel Planner",
        "description": `Contribution to plant ${trees} trees`,
        "handler": function (response) {
            alert(`✅ Payment Successful! ID: ${response.razorpay_payment_id}`);

            // Verify on backend
            fetch("http://localhost:5000/verify-payment", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    payment_id: response.razorpay_payment_id,
                    trees: trees,
                    amount: totalAmount
                })
            })
            .then(r => r.json())
            .then(res => {
                if (res.success) {
                    alert(res.message);
                } else {
                    alert("⚠ Payment verification failed. Contact support.");
                }
            });
        },
        "prefill": {
            "name": "Traveler",
            "email": "traveler@example.com",
            "contact": "9999999999"
        },
        "theme": {
            "color": "#388e3c"
        }
    };

    const rzp = new Razorpay(options);
    rzp.open();
}