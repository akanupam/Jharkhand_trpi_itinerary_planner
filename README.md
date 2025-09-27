
# Jharkhand Travel Planner

A comprehensive travel itinerary planning service for Jharkhand tourism that helps users plan sustainable trips with AI-powered recommendations.

## Features

- AI-powered itinerary generation using Google Gemini API
- Interactive map with marked locations
- Sustainable travel recommendations with carbon footprint calculations
- Hotel and attraction recommendations
- Transportation mode suggestions

## Prerequisites

- A web server (can use Live Server extension in VS Code)
- Google Gemini API key
- Google Maps API key

## Installation

1. Clone or download the project
2. Create a `config/config.js` file with your API keys:

```javascript
const CONFIG = {
    GEMINI_API_KEY: 'your_gemini_api_key_here',
    GOOGLE_MAPS_API_KEY: 'your_google_maps_api_key_here'
};