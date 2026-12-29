const WEATHER_SOURCE = { category: "weather", item: "location" };
const WEATHER_PROPERTIES = ["temperature", "condition", "condition_code", "sunrise", "sunset"];
const CONDITIONS = {
    sun: 1,
    partly_cloudy: 2,
    cloudy: 3,
    light_rain: 4,
    heavy_rain: 5,
    light_snow: 6,
    heavy_snow: 7,
    rain_and_snow: 8
};
const CONDITION_TEXT_MATCHERS = [
    { code: 9, pattern: /\b(?:thunder(?:storms?|y)?|lightning)\b/ },
    { code: 12, pattern: /\bhail(?:stones?)?\b/ },
    { code: 11, pattern: /\b(?:sleet|freezing rain|ice pellets?|wintry mix)\b/ },
    { code: 10, pattern: /\b(?:drizzle|sprinkles?)\b/ },
    { code: 13, pattern: /\b(?:fog|mist|haze)\b/ },
    { code: 14, pattern: /\b(?:smoke|smog)\b/ },
    { code: 16, pattern: /\b(?:dust|sandstorm|blowing sand)\b/ },
    { code: 15, pattern: /\b(?:wind(?:y|s)?|gust(?:y|s)?)\b/ }
];

function messageForWeather(envelope) {
    const instance = envelope && envelope.instances && envelope.instances[0];
    const properties = instance && instance.properties;
    const temperature = properties && properties.temperature &&
        properties.temperature.numericValue;
    const condition = properties && properties.condition_code &&
        properties.condition_code.longText && properties.condition_code.longText.text;
    const conditionText = properties && properties.condition &&
        properties.condition.shortText && properties.condition.shortText.text;
    const sunrise = properties && properties.sunrise &&
        properties.sunrise.timestamp && properties.sunrise.timestamp.value;
    const sunset = properties && properties.sunset &&
        properties.sunset.timestamp && properties.sunset.timestamp.value;

    if (!temperature || typeof temperature.value !== "number" ||
        (temperature.unit !== "°C" && temperature.unit !== "°F")) {
        return {
            WeatherTemperature: "--",
            WeatherConditionCode: 0,
            WeatherSunrise: 0,
            WeatherSunset: 0
        };
    }

    const conditionCode = conditionCodeFromText(conditionText) || CONDITIONS[condition] || 0;
    return {
        WeatherTemperature: `${Math.round(temperature.value)}${temperature.unit}`,
        WeatherConditionCode: conditionCode,
        WeatherSunrise: Number.isInteger(sunrise) && sunrise > 0 ? sunrise : 0,
        WeatherSunset: Number.isInteger(sunset) && sunset > 0 ? sunset : 0
    };
}

function conditionCodeFromText(text) {
    if (typeof text !== "string") return 0;
    const normalized = text.toLowerCase();
    for (let i = 0; i < CONDITION_TEXT_MATCHERS.length; i++) {
        if (CONDITION_TEXT_MATCHERS[i].pattern.test(normalized)) {
            return CONDITION_TEXT_MATCHERS[i].code;
        }
    }
    return 0;
}

function sourceAvailable(pebble) {
    if (typeof pebble.enumeratePlugins !== "function" ||
        typeof pebble.subscribeToSource !== "function") {
        return false;
    }

    const plugins = pebble.enumeratePlugins() || [];
    return plugins.some(plugin =>
        (plugin.sources || []).some(source =>
            source.category === WEATHER_SOURCE.category &&
            (source.items || []).indexOf(WEATHER_SOURCE.item) !== -1
        )
    );
}

function sendWeather(proxy, envelope) {
    proxy.sendAppMessage(messageForWeather(envelope));
}

function start(pebble, proxy) {
    try {
        if (!sourceAvailable(pebble)) {
            console.log("Weather: no plugin serves weather/location");
            sendWeather(proxy);
            return;
        }

        pebble.subscribeToSource({
            category: WEATHER_SOURCE.category,
            item: WEATHER_SOURCE.item,
            properties: WEATHER_PROPERTIES,
            onData(envelope) {
                sendWeather(proxy, envelope);
            },
            onError(error) {
                const code = error && error.code ? error.code : "UNKNOWN";
                const detail = error && error.message ? ` (${error.message})` : "";
                console.log(`Weather plugin error: ${code}${detail}`);
                sendWeather(proxy);
            }
        });
    } catch (error) {
        console.log("Weather: failed to subscribe to weather/location:", error);
        sendWeather(proxy);
    }
}

module.exports = { conditionCodeFromText, messageForWeather, sourceAvailable, start };
