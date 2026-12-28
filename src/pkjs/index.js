const Clay = require("@rebble/clay");
const clayConfig = require("./config");
const clay = new Clay(clayConfig);


const moddableProxy = require("@moddable/pebbleproxy");
const WEATHER_KEYS = {
    request: "WeatherRequest",
    locationMode: "WeatherLocationMode",
    location: "WeatherLocation",
    unit: "WeatherUnit",
    temperature: "WeatherTemperature",
    condition: "WeatherCondition",
    updatedMinutes: "WeatherUpdatedMinutes",
    isDay: "WeatherIsDay"
};
const WEATHER_KEY_IDS = {
    request: 10013,
    locationMode: 10009,
    location: 10010,
    unit: 10011
};
let activeRequestId = 0;
let activeRequest;
let activeXhr;
let savedCoordinates;

Pebble.addEventListener("ready", function() {
    console.log("Nonagon Infinity opens the door!");
    moddableProxy.readyReceived();
});

Pebble.addEventListener("appmessage", function(event) {
    if (moddableProxy.appMessageReceived(event)) return;

    const payload = event.payload;
    const request = getPayloadValue(payload, WEATHER_KEYS.request, WEATHER_KEY_IDS.request);
    if (request !== 1) return;

    const requestId = ++activeRequestId;
    activeRequest = {
        locationMode: getPayloadValue(payload, WEATHER_KEYS.locationMode, WEATHER_KEY_IDS.locationMode) === "saved" ? "saved" : "current",
        location: typeof getPayloadValue(payload, WEATHER_KEYS.location, WEATHER_KEY_IDS.location) === "string"
            ? getPayloadValue(payload, WEATHER_KEYS.location, WEATHER_KEY_IDS.location).trim()
            : "",
        unit: getPayloadValue(payload, WEATHER_KEYS.unit, WEATHER_KEY_IDS.unit) === "C" ? "C" : "F"
    };

    if (activeXhr) {
        activeXhr.abort();
        activeXhr = undefined;
    }

    if (activeRequest.locationMode === "current") {
        getCurrentLocation(requestId);
    } else if (activeRequest.location) {
        getSavedLocation(requestId, activeRequest.location);
    } else {
        console.log("Weather needs a saved city or ZIP code.");
    }
});

function getPayloadValue(payload, name, id) {
    return payload[name] !== undefined ? payload[name] : payload[id];
}

function getCurrentLocation(requestId) {
    const geolocation = navigator.geolocation;
    if (!geolocation || typeof geolocation.watchPosition !== "function") {
        console.log("Phone location is unavailable.");
        return;
    }

    let locationWatch;
    let locationResolved = false;
    locationWatch = geolocation.watchPosition(
        position => {
            if (locationResolved) return;
            locationResolved = true;
            geolocation.clearWatch(locationWatch);
            if (requestId !== activeRequestId) return;
            getWeather(requestId, position.coords.latitude, position.coords.longitude);
        },
        error => {
            if (locationResolved) return;
            locationResolved = true;
            geolocation.clearWatch(locationWatch);
            if (requestId === activeRequestId) console.log("Weather location failed:", error);
        },
        { enableHighAccuracy: false, timeout: 15000, maximumAge: 0 }
    );
}

function getSavedLocation(requestId, location) {
    const cache = readSavedCoordinates();
    const normalizedLocation = location.toLowerCase();
    if (cache && cache.location === normalizedLocation && Number.isFinite(cache.latitude) && Number.isFinite(cache.longitude)) {
        getWeather(requestId, cache.latitude, cache.longitude);
        return;
    }

    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(location)}&count=1&language=en&format=json`;
    getJson(requestId, url, data => {
        const result = data.results && data.results[0];
        if (!result || !Number.isFinite(result.latitude) || !Number.isFinite(result.longitude)) {
            console.log("No weather location matched:", location);
            return;
        }

        savedCoordinates = {
            location: normalizedLocation,
            latitude: result.latitude,
            longitude: result.longitude
        };
        try {
            localStorage.setItem("weatherCoordinates", JSON.stringify(savedCoordinates));
        } catch (error) {
            console.log("Could not cache weather coordinates:", error);
        }
        getWeather(requestId, result.latitude, result.longitude);
    });
}

function readSavedCoordinates() {
    if (savedCoordinates) return savedCoordinates;
    try {
        savedCoordinates = JSON.parse(localStorage.getItem("weatherCoordinates") || "null");
    } catch (error) {
        savedCoordinates = null;
    }
    return savedCoordinates;
}

function getWeather(requestId, latitude, longitude) {
    const unit = activeRequest.unit === "F" ? "fahrenheit" : "celsius";
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m%2Cweather_code%2Cis_day&temperature_unit=${unit}`;
    getJson(requestId, url, data => {
        const current = data.current;
        if (!current || !Number.isFinite(current.temperature_2m) || !Number.isInteger(current.weather_code) ||
            (current.is_day !== 0 && current.is_day !== 1)) {
            console.log("Weather response was incomplete.");
            return;
        }

        Pebble.sendAppMessage({
            WeatherTemperature: Math.round(current.temperature_2m),
            WeatherCondition: mapWeatherCode(current.weather_code),
            WeatherUpdatedMinutes: Math.floor(Date.now() / 60000),
            WeatherIsDay: current.is_day
        }, undefined, error => console.log("Could not send weather to watch:", error));
    });
}

function getJson(requestId, url, onSuccess) {
    const xhr = new XMLHttpRequest();
    activeXhr = xhr;
    xhr.open("GET", url, true);
    xhr.timeout = 20000;
    xhr.onload = function() {
        if (requestId !== activeRequestId) return;
        activeXhr = undefined;
        if (xhr.status < 200 || xhr.status >= 300) {
            console.log("Weather request failed with status:", xhr.status);
            return;
        }
        try {
            onSuccess(JSON.parse(xhr.responseText));
        } catch (error) {
            console.log("Could not parse weather response:", error);
        }
    };
    xhr.onerror = function() {
        if (requestId === activeRequestId) {
            activeXhr = undefined;
            console.log("Weather network request failed.");
        }
    };
    xhr.ontimeout = function() {
        if (requestId === activeRequestId) {
            activeXhr = undefined;
            console.log("Weather request timed out.");
        }
    };
    xhr.send();
}

function mapWeatherCode(code) {
    if (code === 0) return 0;
    if (code === 45 || code === 48) return 5;
    if (code === 95 || code === 96 || code === 99) return 4;
    if ([71, 73, 75, 77, 85, 86].includes(code)) return 3;
    if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 2;
    return 1;
}
