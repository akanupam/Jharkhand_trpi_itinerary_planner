let map;
let markers = [];

function initMap() {
    // Basic map setup (center Ranchi by default)
    map = new google.maps.Map(document.getElementById("map"), {
        center: { lat: 23.3441, lng: 85.3096 }, // Ranchi coords
        zoom: 7
    });
}

/**
 * Add markers for itinerary
 * @param {Object[]} attractions - list of attractions with lat/lng
 * @param {Object[]} hotels - list of hotels with lat/lng
 * @param {Object} startingPoint - starting location lat/lng
 */
function plotItineraryOnMap(startingPoint, attractions, hotels, endPoint) {
    clearMarkers();

    const bounds = new google.maps.LatLngBounds();
    const routePath = [];

    // Add starting point (red marker)
    if (startingPoint) {
        addMarker(startingPoint, "Starting Point", "red", bounds);
        routePath.push({ lat: startingPoint.lat, lng: startingPoint.lng });
    }

    // Add attractions (blue markers)
    if (attractions && attractions.length) {
        attractions.forEach(a => {
            addMarker(a, a.name, "blue", bounds);
            if (a.lat && a.lng) routePath.push({ lat: a.lat, lng: a.lng });
        });
    }

    // Add hotels (green markers)
    if (hotels && hotels.length) {
        hotels.forEach(h => {
            addMarker(h, h.name, "green", bounds);
            if (h.lat && h.lng) routePath.push({ lat: h.lat, lng: h.lng });
        });
    }

    // Add end point (purple marker 🎯)
    if (endPoint) {
        addMarker(endPoint, "End Point", "purple", bounds);
        routePath.push({ lat: endPoint.lat, lng: endPoint.lng });
    }

    // Draw polyline 🛣️
    if (routePath.length > 1) {
        const tripPath = new google.maps.Polyline({
            path: routePath,
            geodesic: true,
            strokeColor: "#FF5733",
            strokeOpacity: 0.8,
            strokeWeight: 4,
            map: map
        });
    }

    // Fit map bounds
    if (!bounds.isEmpty()) map.fitBounds(bounds);
}

function addMarker(place, title, color, bounds) {
    if (!place || typeof place.lat !== "number" || typeof place.lng !== "number") {
        console.warn("⚠️ Skipping invalid place:", place);
        return;
    }

    const marker = new google.maps.Marker({
        position: { lat: place.lat, lng: place.lng },
        map,
        title,
        icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 8,
            fillColor: color,
            fillOpacity: 1,
            strokeColor: "#fff",
            strokeWeight: 2
        }
    });

    markers.push(marker);
    bounds.extend(marker.position);
}
function clearMarkers() {
    markers.forEach(m => m.setMap(null));
    markers = [];
}

// Expose plotting function
window.plotItineraryOnMap = plotItineraryOnMap;
window.initMap = initMap;