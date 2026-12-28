import Poco from "commodetto/Poco";
import parseBMF from "commodetto/parseBMF";
import parseRLE from "commodetto/parseRLE";
import Battery from "embedded:sensor/Battery";
import Health from "pebble/health";
import Message from "pebble/message";

// #region Constants, Images, and Colors

const render = new Poco(screen);

// Define colors
const black = render.makeColor(0, 0, 0);
const white = render.makeColor(255, 255, 255);
const amber = render.makeColor(255, 170, 0);
const red = render.makeColor(255, 0, 0);
const green = render.makeColor(0, 170, 0);

// pixel constants
const margin = 8;

const DEFAULT_SETTINGS = {
    backgroundColor: { r: 0, g: 0, b: 0 },
    mainTextColor: { r: 255, g: 255, b: 255 },
    hourHandColor: { r: 255, g: 255, b: 255 },
    minuteHandColor: { r: 255, g: 255, b: 255 },
    secondHandColor: { r: 255, g: 255, b: 255 },
    isAnalog: false,
    showSeconds: true,
    use24Hour: !watch.hour12,
    showBatteryIcon: true,
    showBatteryPercent: false,
    showWeather: true,
    weatherLocationMode: "current",
    weatherLocation: "",
    weatherUnit: "F",
    weatherRefreshMinutes: 30,
    weatherTemperature: null,
    weatherCondition: null,
    weatherUpdatedMinutes: 0,
    weatherIsDay: true,
    fonts: {
      mainFont: {
        name: "ShareTechMono-Regular",
        size: 30
      },
      subFont: {
        name: "ShareTechMono-Regular",
        size: 18
      }
    }
};
let settings = loadSettings();
let stepCount = null;
let lastStepCountMinute;
let stepCountQueryFailed = false;
let lastWeatherRequestAt = 0;
let pendingWeatherRequest;

const MESSAGE_KEYS = [
  "BackgroundColor", "MainTextColor", "ShowBatteryIcon", "IsAnalog", "ShowSeconds",
  "HourHandColor", "MinuteHandColor", "SecondHandColor", "ShowWeather",
  "WeatherLocationMode", "WeatherLocation", "WeatherUnit", "WeatherRefreshMinutes",
  "WeatherRequest", "WeatherTemperature", "WeatherCondition", "WeatherUpdatedMinutes",
  "WeatherIsDay"
];

// Hand customization settings (width = exact pixel thickness: e.g. 2, 3, or 1)
const HAND_CONFIG = {
  hour:   { lengthRatio: 0.56, width: 2, tailLength: 12, color: render.makeColor(settings.hourHandColor.r, settings.hourHandColor.g, settings.hourHandColor.b) },
  minute: { lengthRatio: 0.84, width: 3, tailLength: 12, color: render.makeColor(settings.minuteHandColor.r, settings.minuteHandColor.g, settings.minuteHandColor.b) },
  second: { lengthRatio: 0.90, width: 1, tailLength: 16, color: render.makeColor(settings.secondHandColor.r, settings.secondHandColor.g, settings.secondHandColor.b) }
};

// Dynamic colors and images per settings
const batteryIcon = new Poco.PebbleBitmap(4);
const chargingBatteryIcon = new Poco.PebbleBitmap(5);
let backgroundImage = settings.isAnalog ? new Poco.PebbleBitmap(2) : new Poco.PebbleBitmap(3);
let backgroundColor = render.makeColor(settings.backgroundColor.r, settings.backgroundColor.g, settings.backgroundColor.b);
let mainTextColor = render.makeColor(settings.mainTextColor.r, settings.mainTextColor.g, settings.mainTextColor.b);

// Fonts
const mainFont = getFont(settings.fonts.mainFont.name, settings.fonts.mainFont.size);
const subFont = getFont(settings.fonts.subFont.name, settings.fonts.subFont.size);
// #endregion

// #region Battery Info
let batteryPercent = 100;
let isCharging = false;

const battery = new Battery({
    onSample() {
    const sample = this.sample();
    batteryPercent = sample.percent;
    isCharging = sample.charging === true;
        draw();
    }
});

const batterySample = battery.sample();
batteryPercent = batterySample.percent;
isCharging = batterySample.charging === true;
// #endregion

// #region Helper functions
  // #region Font functions
  // Load a custom font from BMF resources
  function getFont(name, size) {
      const font = parseBMF(new Resource(`${name}-${size}.fnt`));
      font.bitmap = parseRLE(new Resource(`${name}-${size}-alpha.bm4`));
      return font;
  }
  // #endregion

  // #region Common functions
  function updateDisplayConfig() {
      // Colors
      backgroundColor = render.makeColor(settings.backgroundColor.r, settings.backgroundColor.g, settings.backgroundColor.b);
      mainTextColor = render.makeColor(settings.mainTextColor.r, settings.mainTextColor.g, settings.mainTextColor.b);
      HAND_CONFIG.hour.color = render.makeColor(settings.hourHandColor.r, settings.hourHandColor.g, settings.hourHandColor.b);
      HAND_CONFIG.minute.color = render.makeColor(settings.minuteHandColor.r, settings.minuteHandColor.g, settings.minuteHandColor.b);
      HAND_CONFIG.second.color = render.makeColor(settings.secondHandColor.r, settings.secondHandColor.g, settings.secondHandColor.b);

      // Images
      backgroundImage = settings.isAnalog ? new Poco.PebbleBitmap(2) : new Poco.PebbleBitmap(3);
    }

  // Draw a crisp bar hand with a 1px black border around all sides
  function drawHand(centerX, centerY, angleRadians, length, width, tailLength, color) {
    // 1. Solid black border (+2px wider, +1px longer on tip and tail)
    drawHandCore(centerX, centerY, angleRadians, length + 1, tailLength + 1, width + 2, black);

    // 2. Crisp inner bar
    drawHandCore(centerX, centerY, angleRadians, length, tailLength, width, color);
  }

  // Helper: draw a crisp bar of exact pixel width using parallel native drawLine passes
  function drawHandCore(centerX, centerY, angleRadians, length, tailLength, width, color) {
    const sinAngle = Math.sin(angleRadians);
    const cosAngle = Math.cos(angleRadians);
    const perpendicularX = cosAngle;
    const perpendicularY = sinAngle;

    const tailX = centerX - sinAngle * tailLength;
    const tailY = centerY + cosAngle * tailLength;
    const tipX = centerX + sinAngle * length;
    const tipY = centerY - cosAngle * length;

    // Step by 0.5px increments across the width so diagonal angles never leave gaps
    const halfWidth = (width - 1) / 2;
    for (let lateralOffset = -halfWidth; lateralOffset <= halfWidth + 0.01; lateralOffset += 0.5) {
      const offsetX = perpendicularX * lateralOffset;
      const offsetY = perpendicularY * lateralOffset;
      render.drawLine(
        Math.round(tailX + offsetX),
        Math.round(tailY + offsetY),
        Math.round(tipX + offsetX),
        Math.round(tipY + offsetY),
        color
      );
    }
  }

  // Check if battery-saving mode should be active (<= 20% battery OR 10 PM – 6 AM)
  function isBatterySaverActive(now) {
    const hour = now.getHours();
    const isOvernight = hour >= 22 || hour < 6;
    const isLowBattery = batteryPercent <= 20;
    return isLowBattery || isOvernight;
  }

  function shouldShowSecondHand(now) {
    return settings.isAnalog &&
      settings.showSeconds &&
      !isBatterySaverActive(now);
  }

    function requestWeather(now, force = false) {
      if (!settings.showWeather) return;

      const currentTime = now.getTime();
      if (!force && currentTime - lastWeatherRequestAt < settings.weatherRefreshMinutes * 60000) return;
      lastWeatherRequestAt = currentTime;

      pendingWeatherRequest = new Map([
        ["WeatherRequest", 1],
        ["WeatherLocationMode", settings.weatherLocationMode],
        ["WeatherLocation", settings.weatherLocation],
        ["WeatherUnit", settings.weatherUnit]
      ]);
    }

  function updateStepCount(now) {
    const minute = Math.floor(now.getTime() / 60000);
    if (minute === lastStepCountMinute) return;
    lastStepCountMinute = minute;

    try {
      stepCount = Health.metric.query({ metric: "step count" }) ?? 0;
      stepCountQueryFailed = false;
    } catch (error) {
      stepCount = null;
      if (!stepCountQueryFailed) {
        console.log("Failed to query step count:", error);
      }
      stepCountQueryFailed = true;
    }
  }
  // #endregion

  // #region Settings

  function loadSettings() {
      try {
          const serialized = localStorage.getItem("settings");
          if (!serialized) return normalizeSettings();
          return normalizeSettings(JSON.parse(serialized));
      } catch (error) {
          console.log("Failed to load settings:", error);
          return normalizeSettings();
      }
  }

  function normalizeSettings(stored) {
      if (stored !== undefined &&
          (stored === null || typeof stored !== "object" || Array.isArray(stored))) {
          console.log("Invalid saved settings; using defaults");
          stored = {};
      }

      const saved = stored ?? {};
      const savedFonts = saved.fonts && typeof saved.fonts === "object" && !Array.isArray(saved.fonts)
          ? saved.fonts
          : {};

      return {
          ...DEFAULT_SETTINGS,
          backgroundColor: normalizeColor(saved.backgroundColor, DEFAULT_SETTINGS.backgroundColor, "backgroundColor"),
          mainTextColor: normalizeColor(saved.mainTextColor, DEFAULT_SETTINGS.mainTextColor, "mainTextColor"),
          hourHandColor: normalizeColor(saved.hourHandColor, DEFAULT_SETTINGS.hourHandColor, "hourHandColor"),
          minuteHandColor: normalizeColor(saved.minuteHandColor, DEFAULT_SETTINGS.minuteHandColor, "minuteHandColor"),
          secondHandColor: normalizeColor(saved.secondHandColor, DEFAULT_SETTINGS.secondHandColor, "secondHandColor"),
          isAnalog: normalizeBoolean(saved.isAnalog, DEFAULT_SETTINGS.isAnalog, "isAnalog"),
          showSeconds: normalizeBoolean(saved.showSeconds, DEFAULT_SETTINGS.showSeconds, "showSeconds"),
          use24Hour: normalizeBoolean(saved.use24Hour, DEFAULT_SETTINGS.use24Hour, "use24Hour"),
          showBatteryIcon: normalizeBoolean(saved.showBatteryIcon, DEFAULT_SETTINGS.showBatteryIcon, "showBatteryIcon"),
          showBatteryPercent: normalizeBoolean(saved.showBatteryPercent, DEFAULT_SETTINGS.showBatteryPercent, "showBatteryPercent"),
            showWeather: normalizeBoolean(saved.showWeather, DEFAULT_SETTINGS.showWeather, "showWeather"),
            weatherLocationMode: saved.weatherLocationMode === "saved" ? "saved" : "current",
            weatherLocation: typeof saved.weatherLocation === "string" ? saved.weatherLocation.slice(0, 24) : "",
            weatherUnit: saved.weatherUnit === "C" ? "C" : "F",
            weatherRefreshMinutes: [15, 30, 60].includes(Number(saved.weatherRefreshMinutes))
              ? Number(saved.weatherRefreshMinutes)
              : DEFAULT_SETTINGS.weatherRefreshMinutes,
            weatherTemperature: Number.isInteger(saved.weatherTemperature) ? saved.weatherTemperature : null,
            weatherCondition: Number.isInteger(saved.weatherCondition) && saved.weatherCondition >= 0 && saved.weatherCondition <= 5
              ? saved.weatherCondition
              : null,
            weatherUpdatedMinutes: Number.isInteger(saved.weatherUpdatedMinutes) ? saved.weatherUpdatedMinutes : 0,
            weatherIsDay: saved.weatherIsDay !== false,
          fonts: {
              mainFont: normalizeFont(savedFonts.mainFont, DEFAULT_SETTINGS.fonts.mainFont, "mainFont"),
              subFont: normalizeFont(savedFonts.subFont, DEFAULT_SETTINGS.fonts.subFont, "subFont")
          }
      };
  }

  function normalizeColor(value, fallback, name) {
      if (value === undefined) return { ...fallback };
      if (value && typeof value === "object" &&
          ["r", "g", "b"].every(channel =>
              Number.isInteger(value[channel]) && value[channel] >= 0 && value[channel] <= 255)) {
          return { r: value.r, g: value.g, b: value.b };
      }
      console.log(`Invalid saved setting '${name}'; using default`);
      return { ...fallback };
  }

  function normalizeBoolean(value, fallback, name) {
      if (value === undefined) return fallback;
      if (typeof value === "boolean") return value;
      console.log(`Invalid saved setting '${name}'; using default`);
      return fallback;
  }

  function normalizeFont(value, fallback, name) {
      if (value === undefined) return { ...fallback };
      if (value && typeof value === "object" &&
          value.name === fallback.name && value.size === fallback.size) {
          return { ...fallback };
      }
      console.log(`Invalid saved setting '${name}'; using default`);
      return { ...fallback };
  }

  function saveSettings() {
      localStorage.setItem("settings", JSON.stringify(settings));
  }

  const message = new Message({
    keys: MESSAGE_KEYS,
    onWritable() {
      if (!pendingWeatherRequest) return;
      this.write(pendingWeatherRequest);
      pendingWeatherRequest = undefined;
    },
    onReadable() {
      const msg = this.read();
      let weatherSettingsChanged = false;
        
        const bg = msg.get("BackgroundColor");
        if (bg !== undefined) {
            settings.backgroundColor = { r: (bg >> 16) & 0xFF, g: (bg >> 8) & 0xFF, b: bg & 0xFF };
        }

        const mt = msg.get("MainTextColor");
        if (mt !== undefined) {
            settings.mainTextColor = { r: (mt >> 16) & 0xFF, g: (mt >> 8) & 0xFF, b: mt & 0xFF };
        }

        const sb = msg.get("ShowBatteryIcon");
        if (sb !== undefined) {
            settings.showBatteryIcon = sb === 1;
        }

        const showWeather = msg.get("ShowWeather");
        if (showWeather !== undefined) {
          settings.showWeather = showWeather === 1;
          weatherSettingsChanged = true;
        }

        const locationMode = msg.get("WeatherLocationMode");
        if (locationMode !== undefined) {
          settings.weatherLocationMode = locationMode === "saved" ? "saved" : "current";
          weatherSettingsChanged = true;
        }

        const location = msg.get("WeatherLocation");
        if (location !== undefined) {
            settings.weatherLocation = typeof location === "string" ? location.slice(0, 24) : "";
          weatherSettingsChanged = true;
        }

        const unit = msg.get("WeatherUnit");
        if (unit !== undefined) {
          settings.weatherUnit = unit === "C" ? "C" : "F";
          weatherSettingsChanged = true;
        }

        const refreshMinutes = Number(msg.get("WeatherRefreshMinutes"));
        if ([15, 30, 60].includes(refreshMinutes)) {
          settings.weatherRefreshMinutes = refreshMinutes;
          weatherSettingsChanged = true;
        }

        const weatherTemperature = msg.get("WeatherTemperature");
        const weatherCondition = msg.get("WeatherCondition");
        const weatherUpdatedMinutes = msg.get("WeatherUpdatedMinutes");
        const weatherIsDay = msg.get("WeatherIsDay");
        if (Number.isInteger(weatherTemperature) && Number.isInteger(weatherCondition) &&
          weatherCondition >= 0 && weatherCondition <= 5 && Number.isInteger(weatherUpdatedMinutes) &&
          (weatherIsDay === 0 || weatherIsDay === 1)) {
          settings.weatherTemperature = weatherTemperature;
          settings.weatherCondition = weatherCondition;
          settings.weatherUpdatedMinutes = weatherUpdatedMinutes;
            settings.weatherIsDay = weatherIsDay === 1;
        }

        const ia = msg.get("IsAnalog");
        if (ia !== undefined) {
            settings.isAnalog = ia === 1;
        }

        const showSeconds = msg.get("ShowSeconds");
        if (showSeconds !== undefined) {
            settings.showSeconds = showSeconds === 1;
        }

        settings.use24Hour = !watch.hour12;
        
        const hh = msg.get("HourHandColor");
        if (hh !== undefined) {
            settings.hourHandColor = { r: (hh >> 16) & 0xFF, g: (hh >> 8) & 0xFF, b: hh & 0xFF };
        }
        
        const mm = msg.get("MinuteHandColor");
        if (mm !== undefined) {
            settings.minuteHandColor = { r: (mm >> 16) & 0xFF, g: (mm >> 8) & 0xFF, b: mm & 0xFF };
        }

        const ss = msg.get("SecondHandColor");
        if (ss !== undefined) {
            settings.secondHandColor = { r: (ss >> 16) & 0xFF, g: (ss >> 8) & 0xFF, b: ss & 0xFF };
        }

        saveSettings();
        updateDisplayConfig();
        if (weatherSettingsChanged && settings.showWeather) requestWeather(new Date(), true);
        draw();
    }
  });

  // #endregion
// #endregion

let lastDate = new Date();
let activeTickEvent;

function updateTickSubscription(now) {
  const nextTickEvent = shouldShowSecondHand(now) ? "secondchange" : "minutechange";

  if (nextTickEvent === activeTickEvent) return;

  if (activeTickEvent) {
    watch.removeEventListener(activeTickEvent, draw);
  }
  watch.addEventListener(nextTickEvent, draw);
  activeTickEvent = nextTickEvent;
}

function draw(event) {
  const now = event?.date ?? lastDate;
  if (event?.date) lastDate = event.date;

  requestWeather(now);
  updateStepCount(now);
  updateTickSubscription(now);
  const saverActive = isBatterySaverActive(now);
  const showSecondHand = shouldShowSecondHand(now);

  let hours = now.getHours();
  if (settings.isAnalog) {
    hours = hours % 12;
  } else if (!settings.use24Hour) {
    hours = hours % 12 || 12;
  }

  const minutes = now.getMinutes();
  const seconds = now.getSeconds();
  const cx = render.width / 2;
  const cy = render.height / 2;

  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const dateText = `${days[now.getDay()]} ${now.getDate()}`;

  render.begin();

  // 1. Solid color backdrop
  render.fillRectangle(backgroundColor, 0, 0, render.width, render.height);

  // 2. Centered transparent bitmap
  const bgX = Math.round((render.width - backgroundImage.width) / 2);
  const bgY = Math.round((render.height - backgroundImage.height) / 2) - 3;
  render.drawBitmap(backgroundImage, bgX, bgY);

  // 3. Date (bottom right), Steps (bottom left), Battery (top right)
  const dateWidth = render.getTextWidth(dateText, subFont);
  const dateX = render.width - (dateWidth + margin); 
  const dateY = render.height - (subFont.height + margin - 2);
  render.drawText(dateText, subFont, black, dateX + 1, dateY + 1);
  render.drawText(dateText, subFont, mainTextColor, dateX, dateY);

  const stepsText = stepCount === null ? "--" : `${stepCount}`;
  const stepsX = margin;
  render.drawText(stepsText, subFont, black, stepsX + 1, dateY + 1);
  render.drawText(stepsText, subFont, mainTextColor, stepsX, dateY);

  if (settings.showWeather && settings.weatherTemperature !== null && settings.weatherCondition !== null) {
    const ageMinutes = Math.floor(now.getTime() / 60000) - settings.weatherUpdatedMinutes;
    const isWeatherStale = ageMinutes > Math.max(settings.weatherRefreshMinutes * 2, 60);
    const weatherColor = isWeatherStale ? amber : mainTextColor;
    const weatherX = margin;
    const weatherY = margin;
    const weatherText = `${settings.weatherTemperature}${settings.weatherUnit}${isWeatherStale ? "!" : ""}`;

    if (settings.weatherCondition === 0 && !settings.weatherIsDay) {
      drawMoonIcon(weatherX, weatherY, weatherColor);
    } else {
      drawWeatherIcon(settings.weatherCondition, weatherX, weatherY, weatherColor);
    }
    render.drawText(weatherText, subFont, black, weatherX + 21, weatherY + 1);
    render.drawText(weatherText, subFont, weatherColor, weatherX + 20, weatherY);
  }

  if (settings.showBatteryIcon) {
    const activeBatteryIcon = isCharging ? chargingBatteryIcon : batteryIcon;
    const batX = render.width - margin - activeBatteryIcon.width;
    const batY = margin;
    const barWidth = activeBatteryIcon.width - 8;
    const barHeight = activeBatteryIcon.height - 4;
    
    // Choose color based on battery level
    let barColor;
    
    if (batteryPercent <= 20) {
        barColor = red;
    } else if (batteryPercent <= 40) {
        barColor = amber;
    } else {
        barColor = green;
    }

    // Draw filled portion
    const fillWidth = Math.max(Math.floor((batteryPercent * barWidth) / 100), 2);
    render.fillRectangle(barColor, batX + 3, batY + 1, fillWidth, barHeight);

    render.drawBitmap(activeBatteryIcon, batX, batY);
  } else {  
    
    const batteryText = `${batteryPercent}%`;
    const batColor = batteryPercent <= 20 ? red : batteryPercent <= 40 ? amber : mainTextColor;

    const batWidth = render.getTextWidth(batteryText, subFont);
    const batX = render.width - (batWidth + margin);
    const batY = margin;
    render.drawText(batteryText, subFont, black, batX + 1, batY + 1);
    render.drawText(batteryText, subFont, batColor, batX, batY);
  }

  if (settings.isAnalog) 
  {
    // Get center and max radius
    const maxRadius = Math.min(cx, cy);

    const secondAngle = (seconds / 60) * Math.PI * 2;
    const minuteAngle = (minutes / 60) * Math.PI * 2;
    const hourAngle = ((hours + minutes / 60) / 12) * Math.PI * 2;

    // 4. Crisp Bar Hands
    drawHand(
      cx, cy, hourAngle,
      maxRadius * HAND_CONFIG.hour.lengthRatio,
      HAND_CONFIG.hour.width,
      HAND_CONFIG.hour.tailLength,
      HAND_CONFIG.hour.color
    );
    drawHand(
      cx, cy, minuteAngle,
      maxRadius * HAND_CONFIG.minute.lengthRatio,
      HAND_CONFIG.minute.width,
      HAND_CONFIG.minute.tailLength,
      HAND_CONFIG.minute.color
    );

    if (showSecondHand) {
        drawHand(
          cx, cy, secondAngle,
          maxRadius * HAND_CONFIG.second.lengthRatio,
          HAND_CONFIG.second.width,
          HAND_CONFIG.second.tailLength,
          HAND_CONFIG.second.color
        );
    }

    // 5. Crisp circular center hub
    render.drawCircle(black, cx, cy, 6, 0, 360);
    render.drawCircle(showSecondHand ? HAND_CONFIG.second.color : HAND_CONFIG.minute.color, cx, cy, 5, 0, 360);
    render.drawCircle(backgroundColor, cx, cy, 3, 0, 360);
  }
  else
  {
    // digital time
    const timeText = `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}`;
    const timeX = cx - render.getTextWidth(timeText, mainFont)/2;
    const timeY = cy - mainFont.height/2;
    render.drawText(timeText, mainFont, black, timeX + 1, timeY + 1);
    render.drawText(timeText, mainFont, mainTextColor, timeX, timeY);
  }

  render.end();
}

function drawWeatherIcon(condition, x, y, color) {
  if (condition === 0) {
    render.drawCircle(color, x + 8, y + 8, 3, 0, 360);
    render.drawLine(x + 8, y, x + 8, y + 3, color, 1);
    render.drawLine(x + 8, y + 13, x + 8, y + 16, color, 1);
    render.drawLine(x, y + 8, x + 3, y + 8, color, 1);
    render.drawLine(x + 13, y + 8, x + 16, y + 8, color, 1);
    render.drawLine(x + 2, y + 2, x + 4, y + 4, color, 1);
    render.drawLine(x + 12, y + 12, x + 14, y + 14, color, 1);
    render.drawLine(x + 12, y + 4, x + 14, y + 2, color, 1);
    render.drawLine(x + 2, y + 14, x + 4, y + 12, color, 1);
    return;
  }

  render.drawCircle(color, x + 5, y + 8, 3, 180, 360);
  render.drawCircle(color, x + 9, y + 6, 4, 180, 360);
  render.drawCircle(color, x + 13, y + 8, 3, 180, 360);
  render.drawLine(x + 2, y + 8, x + 16, y + 8, color, 1);

  if (condition === 2) {
    render.drawLine(x + 5, y + 10, x + 4, y + 14, color, 1);
    render.drawLine(x + 10, y + 10, x + 9, y + 14, color, 1);
    render.drawLine(x + 14, y + 10, x + 13, y + 14, color, 1);
  } else if (condition === 3) {
    render.drawLine(x + 5, y + 11, x + 5, y + 15, color, 1);
    render.drawLine(x + 3, y + 13, x + 7, y + 13, color, 1);
    render.drawLine(x + 10, y + 11, x + 10, y + 15, color, 1);
    render.drawLine(x + 8, y + 13, x + 12, y + 13, color, 1);
  } else if (condition === 4) {
    render.drawLine(x + 10, y + 10, x + 7, y + 13, color, 1);
    render.drawLine(x + 7, y + 13, x + 10, y + 13, color, 1);
    render.drawLine(x + 10, y + 13, x + 8, y + 16, color, 1);
  } else if (condition === 5) {
    render.drawLine(x + 3, y + 11, x + 15, y + 11, color, 1);
    render.drawLine(x + 1, y + 14, x + 13, y + 14, color, 1);
  }
}

function drawMoonIcon(x, y, color) {
  const points = [
    [11, 1], [7, 2], [4, 5], [2, 8], [4, 11], [7, 14],
    [11, 15], [9, 12], [8, 9], [8, 7], [9, 4], [11, 1]
  ];
  for (let index = 0; index < points.length - 1; index++) {
    const start = points[index];
    const end = points[index + 1];
    render.drawLine(x + start[0], y + start[1], x + end[0], y + end[1], color, 1);
  }
}

draw();
