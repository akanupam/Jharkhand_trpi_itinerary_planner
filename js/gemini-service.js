// Gemini API Service
class GeminiService {
    constructor(apiKey) {
        this.apiKey = apiKey;
        // this.apiUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
    }
    async loadPlaces() {
    try {
        const response = await fetch("data/places.json");
        this.places = await response.json();
        console.log("✅ Places loaded:", this.places);
    } catch (err) {
        console.error("⚠️ Failed to load places.json, fallbacking...", err);
        this.places = null;
    }
    }

    getPlacesForInterests(interests, duration) {
    if (!this.places) return [];

    const selected = [];
    const mapping = {
        nature: ["nature_wildlife", "hill_stations", "waterfalls"],
        adventure: ["hill_stations", "waterfalls", "nature_wildlife"],
        spiritual: ["religious_sites"],
        culture: ["cultural_sites", "religious_sites"],
        photography: ["waterfalls", "cultural_sites", "hill_stations"],
        food: ["cultural_sites"]
    };

    const categories = new Set();
    interests.forEach(int => {
        if (mapping[int]) mapping[int].forEach(c => categories.add(c));
    });

    categories.forEach(cat => {
        const catPlaces = this.places.jharkhand_destinations[cat];
        if (catPlaces) selected.push(...catPlaces);
    });

    // Limit ~2 attractions per day
    return selected.slice(0, duration * 2);
}
    /**
     * Main function to generate itinerary using Gemini API
     */
async generateItinerary(travelData) {
    if (!this.apiKey) {
        console.warn("⚠️ No Gemini API key provided, falling back to static itinerary");
        return this.getFallbackItinerary(travelData);
    }

    try {
        const prompt = this.createPrompt(travelData);

        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${this.apiKey}`,
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt }] }],
                    generationConfig: { maxOutputTokens: 1024, temperature: 0.7 }
                })
            }
        );

        if (!response.ok) throw new Error("Gemini API request failed");
        const data = await response.json();

        // Parse Gemini LLM's text output into structured days
        return this.parseItineraryResponse(data);
    } catch (err) {
        console.error("LLM call failed, using fallback:", err.message);
        return this.getFallbackItinerary(travelData);
    }
}
    /**
     * Creates a natural language prompt for Gemini
     */
 createPrompt(travelData) {
    return `
Plan a trip in Jharkhand for ${travelData.people} people.
- Start: ${travelData.startingPoint}
- Destination: ${travelData.destination}
- Duration: ${travelData.duration} days
- Interests: ${travelData.interests.join(", ")}
- Budget: ${travelData.budget}

Return a **structured day-wise itinerary**, formatted like:

Day 1:
Morning: <place + activity + meal suggestion>
Afternoon: <place + activity>
Evening: <place + activity>
Local Tip: <unique useful tip>

Day 2:
...
`;
}
    /**
     * Maps internal budget codes to human readable
     */
    getBudgetInfo(budgetType) {
        const ranges = {
            'budget': 'Budget: ₹500 - ₹1500 per person/day',
            'moderate': 'Moderate: ₹1500 - ₹3000 per person/day',
            'comfort': 'Comfort: ₹3000 - ₹5000 per person/day',
            'luxury': 'Luxury: ₹5000+ per person/day'
        };
        return ranges[budgetType] || 'Moderate';
    }

    /**
     * Try to parse the Gemini response
     */
 parseItineraryResponse(data) {
    try {
        const text = data.candidates[0].content.parts[0].text;
        const itinerary = [];

        const daySections = text.split(/Day\s+\d+:/i);
        let i = 1;

        daySections.forEach(section => {
            if (section.trim()) {
                const lines = section.split("\n").filter(Boolean);
                itinerary.push({
                    title: `Day ${i}`,
                    activities: lines.map(line => {
                        const [time, activity] = line.split(":");
                        return {
                            time: time?.trim() || "Activity",
                            activity: activity?.trim() || line.trim()
                        };
                    })
                });
                i++;
            }
        });
        return { itinerary };
    } catch (err) {
        console.warn("Failed to parse Gemini response → fallback", err.message);
        return this.getFallbackItinerary({});
    }
}
    /**
     * Break Gemini response into "Day 1 / Day 2" sections
     */
    structureItinerary(text) {
        const days = [];
        const lines = text.split('\n');
        let currentDay = null;

        lines.forEach(line => {
            if (/Day\s*\d+/i.test(line)) {
                currentDay = { title: line.trim(), activities: [] };
                days.push(currentDay);
            } else if (currentDay && line.trim()) {
                currentDay.activities.push(line.trim());
            }
        });

        return days.length ? days : [{ title: "Overview", activities: [text] }];
    }

    /**
     * Fallback itinerary if API fails
     */
    getFallbackItinerary(travelData) {
        return {
            success: true,
            itinerary: this.generateFallbackItinerary(travelData),
            hotels: this.getFallbackHotels(travelData),
            transport: this.getFallbackTransport(travelData),
            carbonFootprint: this.calculateCarbonFootprint(travelData)
        };
    }

    /**
     * Very simple fallback days/activities
     */
generateFallbackItinerary(travelData) {
    const allAttractions = this.getPlacesForInterests(travelData.interests, travelData.duration);

    // Sort attractions by distance from Ranchi (or other nearest hub)
    const attractions = allAttractions.sort((a, b) => a.distance_from_ranchi_km - b.distance_from_ranchi_km);

    const days = [];
    const used = new Set();
    let pointer = 0;

    for (let i = 1; i <= travelData.duration; i++) {
        const dayPlan = {
            title: `Day ${i}`,
            activities: []
        };

        // Morning food variation
        const breakfastOptions = [
            "🍵 Start with Dhuska + aloo curry breakfast",
            "☕ Enjoy Poha & Chai from street stalls",
            "🥞 Hotel breakfast buffet to fuel up"
        ];
        const breakfast = breakfastOptions[i % breakfastOptions.length];
        dayPlan.activities.push({ time: "🌅 Morning", activity: breakfast });

        // Pick attractions close to each other
        let todaysAttractions = [];

        if (i === 1) {
            // Keep day 1 light — within ~50 km around Ranchi
            todaysAttractions = attractions.filter(
                place => place.distance_from_ranchi_km <= 50 && !used.has(place.name)
            ).slice(0, 2);
        } else if (i === travelData.duration) {
            // Last day: something lighter (closer to city)
            todaysAttractions = attractions.filter(
                place => place.distance_from_ranchi_km <= 60 && !used.has(place.name)
            ).slice(0, 2);
        } else {
            // Middle days can have longer drives (Netarhat, Betla etc.)
            todaysAttractions = attractions.filter(
                place => place.distance_from_ranchi_km > 60 && !used.has(place.name)
            ).slice(0, 2);
        }

        todaysAttractions.forEach((place, idx) => {
            used.add(place.name);
            dayPlan.activities.push({
                time: idx === 0 ? "🌞 Afternoon" : "🌆 Evening",
                activity: `Visit ${place.name} (${place.location})`,
                description: `Highlights: ${place.highlights.join(", ")} — ~${place.distance_from_ranchi_km} km from Ranchi`
            });
        });

        // Dinner variation
        const dinnerOptions = [
            "🍲 Dinner: Rustic Jharkhand thali",
            "🥘 Dinner: Rugra curry + local rice",
            "🍛 Dinner: Bamboo shoot curry"
        ];
        dayPlan.activities.push({ time: "🍽️ Dinner", activity: dinnerOptions[i % dinnerOptions.length] });

        // Travel tip variation
        const tipsPool = [
            "💡 Carry cash, ATMs may not work in remote spots",
            "♻️ Carry a reusable bottle and avoid plastic waste",
            "🎁 Bargain politely when buying handicrafts",
            "🌦️ Weather turns quickly, keep an umbrella",
            "📸 Best photography hour = golden hour"
        ];
        dayPlan.activities.push({ time: "💡 Tip", activity: tipsPool[i % tipsPool.length] });

        days.push(dayPlan);
    }

    return days;
}

    /**
     * Provide fallback hotels based on budget
     */
    getFallbackHotels(travelData) {
        const hotels = {
            'budget': [
                { name: 'Hotel Midtown', price: '₹800/night', rating: '3.5' },
                { name: 'Sunrise Lodge', price: '₹1200/night', rating: '3.7' }
            ],
            'moderate': [
                { name: 'Hotel Capitol Residency', price: '₹2500/night', rating: '4.0' },
                { name: 'Maplewood Hotel', price: '₹2200/night', rating: '3.9' }
            ],
            'comfort': [
                { name: 'Radisson Blu Ranchi', price: '₹4500/night', rating: '4.4' },
                { name: 'Green Horizon', price: '₹4000/night', rating: '4.2' }
            ],
            'luxury': [
                { name: 'Le Lac Sarovar', price: '₹6500/night', rating: '4.7' },
                { name: 'Chanakya BNR Hotel', price: '₹7000/night', rating: '4.8' }
            ]
        };
        return hotels[travelData.budget] || hotels['moderate'];
    }

    /**
     * Transport fallback options with sustainability
     */
    getFallbackTransport() {
        return [
            { type: "Bus", icon: "🚌", eco: true, note: "Economical & Eco-friendly" },
            { type: "Train", icon: "🚆", eco: true, note: "Fast & Sustainable" },
            { type: "Car Rental", icon: "🚗", eco: false, note: "Flexible but high carbon" }
        ];
    }

    /**
     * Carbon calculation
     */
    calculateCarbonFootprint(travelData) {
    const distance = 100 * travelData.duration; // Assume ~100km/day average

    // Emission factors per km (per person)
    const factors = { bus: 0.08, train: 0.04, car: 0.2 }; // kg CO2/km-person
    const people = parseInt(travelData.people);

    // Transportation choice → pick lowest sustainable
    const busCO2 = (distance * factors.bus * people).toFixed(1);
    const trainCO2 = (distance * factors.train * people).toFixed(1);
    const carCO2 = (distance * factors.car * people).toFixed(1);

    const hotel = 15 * travelData.duration * people; // kg CO2/night/person
    const food = 2 * travelData.duration * people;   // kg CO2 for meals/day/person

    return {
        transportModes: {
            Bus: `${busCO2} kg CO₂`,
            Train: `${trainCO2} kg CO₂`,
            Car: `${carCO2} kg CO₂`
        },
        accommodation: `${hotel.toFixed(1)} kg CO₂`,
        food: `${food.toFixed(1)} kg CO₂`,
        total: `${(parseFloat(busCO2) + hotel + food).toFixed(1)} kg CO₂ (if using bus)`,
        waterFootprint: `${(50 * people * travelData.duration).toFixed(1)} L`,
        wasteTips: [
            "Bring reusable bottles (avoid 5+ plastic bottles/day)",
            "Use cloth bags for shopping",
            "Compost food waste where possible"
        ],
        ecoTips: [
            "Prefer train > bus > car for lowest emissions",
            "Stay at eco-certified hotels",
            "Avoid disposable cutlery",
            "Travel in groups when possible to reduce per-person footprint"
        ]
    };
}
}

// Expose globally (so itinerary.js can use it)
window.GeminiService = GeminiService;
