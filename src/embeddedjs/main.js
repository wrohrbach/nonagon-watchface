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
    hourHandWidth: 2,
    minuteHandWidth: 3,
    secondHandWidth: 1,
    use24Hour: !watch.hour12,
    showBatteryIcon: true,
    showBatteryPercent: false,
    batterySaverEnabled: true,
    batterySaverBatteryTriggerEnabled: true,
    batterySaverBatteryThreshold: 20,
    batterySaverTimeTriggerEnabled: true,
    batterySaverStartTime: 1320,
    batterySaverEndTime: 360,
    fonts: {
      digitalBoldFont: {
        name: "DSEG7Classic-Bold",
        size: 34
      },
      digitalRegularFont: {
        name: "DSEG7Classic-Regular",
        size: 30
      },
      subFont: {
        name: "DSEG14ClassicMini-Bold",
        size: 14
      },
      weatherFont: {
        name: "weathericons-regular-webfont",
        size: 20
      }
    }
};
let settings = loadSettings();
let stepCount = null;
let lastStepCountMinute;
let stepCountQueryFailed = false;
let weatherTemperature = "--";
let weatherConditionCode = 0;
let weatherSunrise = 0;
let weatherSunset = 0;

// Hand customization settings (width = exact pixel thickness: e.g. 2, 3, or 1)
const HAND_CONFIG = {
  hour:   { lengthRatio: 0.56, width: settings.hourHandWidth, tailLength: 12, color: render.makeColor(settings.hourHandColor.r, settings.hourHandColor.g, settings.hourHandColor.b) },
  minute: { lengthRatio: 0.84, width: settings.minuteHandWidth, tailLength: 12, color: render.makeColor(settings.minuteHandColor.r, settings.minuteHandColor.g, settings.minuteHandColor.b) },
  second: { lengthRatio: 0.90, width: settings.secondHandWidth, tailLength: 16, color: render.makeColor(settings.secondHandColor.r, settings.secondHandColor.g, settings.secondHandColor.b) }
};

// Dynamic colors and images per settings
const batteryIcon = new Poco.PebbleBitmap(4);
const chargingBatteryIcon = new Poco.PebbleBitmap(5);
let backgroundImage = settings.isAnalog ? new Poco.PebbleBitmap(2) : new Poco.PebbleBitmap(3);
let backgroundColor = render.makeColor(settings.backgroundColor.r, settings.backgroundColor.g, settings.backgroundColor.b);
let mainTextColor = render.makeColor(settings.mainTextColor.r, settings.mainTextColor.g, settings.mainTextColor.b);

// Fonts
const digitalRegularFont = getFont(settings.fonts.digitalRegularFont.name, settings.fonts.digitalRegularFont.size);
const digitalBoldFont = getFont(settings.fonts.digitalBoldFont.name, settings.fonts.digitalBoldFont.size);
const subFont = getFont(settings.fonts.subFont.name, settings.fonts.subFont.size);
const weatherFont = getFont(settings.fonts.weatherFont.name, settings.fonts.weatherFont.size);
const weatherGlyphs = {
  0: "\uF07B",
  1: { day: "\uF00D", night: "\uF02E" },
  2: "\uF041",
  3: "\uF013",
  4: "\uF01C",
  5: "\uF019",
  6: "\uF01B",
  7: "\uF01B",
  8: "\uF017",
  9: "\uF01E",
  10: "\uF01C",
  11: "\uF0B5",
  12: "\uF015",
  13: "\uF014",
  14: "\uF062",
  15: "\uF021",
  16: "\uF082"
};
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
      HAND_CONFIG.hour.width = settings.hourHandWidth;
      HAND_CONFIG.minute.width = settings.minuteHandWidth;
      HAND_CONFIG.second.width = settings.secondHandWidth;

      // Images
      backgroundImage = settings.isAnalog ? new Poco.PebbleBitmap(2) : new Poco.PebbleBitmap(3);
    }

  // Draw a crisp hand with a 1px black border around all sides
  function drawHand(centerX, centerY, angleRadians, length, width, tailLength, color) {
    const pointLength = width >= 3 ? width / 2 : 0;
    // 1. Solid black border (+2px wider, +1px longer on tip and tail)
    drawHandCore(centerX, centerY, angleRadians, length + 1, tailLength + 1, width + 2, black, pointLength);

    // 2. Crisp inner hand
    drawHandCore(centerX, centerY, angleRadians, length, tailLength, width, color, pointLength);
  }

  // Draw a hand body and, when requested, a tapered point at its tip.
  function drawHandCore(centerX, centerY, angleRadians, length, tailLength, width, color, pointLength) {
    const sinAngle = Math.sin(angleRadians);
    const cosAngle = Math.cos(angleRadians);
    const perpendicularX = cosAngle;
    const perpendicularY = sinAngle;

    const tailX = centerX - sinAngle * tailLength;
    const tailY = centerY + cosAngle * tailLength;
    const bodyLength = length - pointLength;
    const tipBaseX = centerX + sinAngle * bodyLength;
    const tipBaseY = centerY - cosAngle * bodyLength;

    // Step by 0.5px increments across the width so diagonal angles never leave gaps
    const halfWidth = (width - 1) / 2;
    for (let lateralOffset = -halfWidth; lateralOffset <= halfWidth + 0.01; lateralOffset += 0.5) {
      const offsetX = perpendicularX * lateralOffset;
      const offsetY = perpendicularY * lateralOffset;
      render.drawLine(
        Math.round(tailX + offsetX),
        Math.round(tailY + offsetY),
        Math.round(tipBaseX + offsetX),
        Math.round(tipBaseY + offsetY),
        color
      );
    }

    if (pointLength <= 0) return;

    const pointSteps = Math.ceil(pointLength * 2);
    for (let step = 1; step <= pointSteps; step++) {
      const distance = (pointLength * step) / pointSteps;
      const sliceHalfWidth = halfWidth * (1 - distance / pointLength);
      const sliceCenterX = tipBaseX + sinAngle * distance;
      const sliceCenterY = tipBaseY - cosAngle * distance;
      render.drawLine(
        Math.round(sliceCenterX - perpendicularX * sliceHalfWidth),
        Math.round(sliceCenterY - perpendicularY * sliceHalfWidth),
        Math.round(sliceCenterX + perpendicularX * sliceHalfWidth),
        Math.round(sliceCenterY + perpendicularY * sliceHalfWidth),
        color
      );
    }
  }

  // Battery saver is suspended while charging; either configured trigger can activate it.
  function isBatterySaverActive(now) {
    if (!settings.batterySaverEnabled || isCharging) return false;

    const minuteOfDay = now.getHours() * 60 + now.getMinutes();
    const startTime = settings.batterySaverStartTime;
    const endTime = settings.batterySaverEndTime;
    const isInTimeWindow = settings.batterySaverTimeTriggerEnabled &&
      startTime !== endTime &&
      (startTime < endTime
        ? minuteOfDay >= startTime && minuteOfDay < endTime
        : minuteOfDay >= startTime || minuteOfDay < endTime);
    const isLowBattery = settings.batterySaverBatteryTriggerEnabled &&
      batteryPercent <= settings.batterySaverBatteryThreshold;
    return isLowBattery || isInTimeWindow;
  }

  function shouldShowSecondHand(now) {
    return settings.isAnalog &&
      settings.showSeconds &&
      !isBatterySaverActive(now);
  }

  function isNightTime(now) {
    const nowSeconds = Math.floor(now.getTime() / 1000);
    if (weatherSunrise > 0 && weatherSunset > weatherSunrise) {
      return nowSeconds < weatherSunrise || nowSeconds >= weatherSunset;
    }

    const hour = now.getHours();
    return hour < 6 || hour >= 18;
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
          hourHandWidth: normalizeHandWidth(saved.hourHandWidth, DEFAULT_SETTINGS.hourHandWidth, "hourHandWidth"),
          minuteHandWidth: normalizeHandWidth(saved.minuteHandWidth, DEFAULT_SETTINGS.minuteHandWidth, "minuteHandWidth"),
          secondHandWidth: normalizeHandWidth(saved.secondHandWidth, DEFAULT_SETTINGS.secondHandWidth, "secondHandWidth", 3),
          use24Hour: normalizeBoolean(saved.use24Hour, DEFAULT_SETTINGS.use24Hour, "use24Hour"),
          showBatteryIcon: normalizeBoolean(saved.showBatteryIcon, DEFAULT_SETTINGS.showBatteryIcon, "showBatteryIcon"),
          showBatteryPercent: normalizeBoolean(saved.showBatteryPercent, DEFAULT_SETTINGS.showBatteryPercent, "showBatteryPercent"),
          batterySaverEnabled: normalizeBoolean(saved.batterySaverEnabled, DEFAULT_SETTINGS.batterySaverEnabled, "batterySaverEnabled"),
          batterySaverBatteryTriggerEnabled: normalizeBoolean(saved.batterySaverBatteryTriggerEnabled, DEFAULT_SETTINGS.batterySaverBatteryTriggerEnabled, "batterySaverBatteryTriggerEnabled"),
          batterySaverBatteryThreshold: normalizeBatterySaverThreshold(saved.batterySaverBatteryThreshold, DEFAULT_SETTINGS.batterySaverBatteryThreshold, "batterySaverBatteryThreshold"),
          batterySaverTimeTriggerEnabled: normalizeBoolean(saved.batterySaverTimeTriggerEnabled, DEFAULT_SETTINGS.batterySaverTimeTriggerEnabled, "batterySaverTimeTriggerEnabled"),
          batterySaverStartTime: normalizeBatterySaverTime(saved.batterySaverStartTime, DEFAULT_SETTINGS.batterySaverStartTime, "batterySaverStartTime"),
          batterySaverEndTime: normalizeBatterySaverTime(saved.batterySaverEndTime, DEFAULT_SETTINGS.batterySaverEndTime, "batterySaverEndTime"),
          fonts: {
              digitalRegularFont: normalizeFont(savedFonts.digitalRegularFont, DEFAULT_SETTINGS.fonts.digitalRegularFont, "digitalRegularFont"),
              digitalBoldFont: normalizeFont(savedFonts.digitalBoldFont, DEFAULT_SETTINGS.fonts.digitalBoldFont, "digitalBoldFont"),
              subFont: normalizeFont(savedFonts.subFont, DEFAULT_SETTINGS.fonts.subFont, "subFont"),
              weatherFont: normalizeFont(savedFonts.weatherFont, DEFAULT_SETTINGS.fonts.weatherFont, "weatherFont")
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

  function normalizeHandWidth(value, fallback, name, maxWidth = 12) {
      if (value === undefined) return fallback;
      if (Number.isInteger(value) && value >= 1 && value <= maxWidth) return value;
      console.log(`Invalid saved setting '${name}'; using default`);
      return fallback;
  }

  function normalizeBatterySaverThreshold(value, fallback, name) {
      if (value === undefined) return fallback;
      if (Number.isInteger(value) && value >= 5 && value <= 50 && value % 5 === 0) return value;
      console.log(`Invalid battery saver value '${name}'; using fallback`);
      return fallback;
  }

  function normalizeBatterySaverTime(value, fallback, name) {
      if (value === undefined) return fallback;
      if (typeof value === "string") {
          const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
          if (match) return Number(match[1]) * 60 + Number(match[2]);
      }
      if (Number.isInteger(value) && value >= 0 && value < 1440) return value;
      console.log(`Invalid battery saver value '${name}'; using fallback`);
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
    keys: [
      "BackgroundColor", "MainTextColor", "ShowBatteryIcon", "IsAnalog", "ShowSeconds",
      "HourHandColor", "MinuteHandColor", "SecondHandColor", "HourHandWidth",
      "MinuteHandWidth", "SecondHandWidth", "BatterySaverEnabled",
      "BatterySaverBatteryTriggerEnabled", "BatterySaverBatteryThreshold",
      "BatterySaverTimeTriggerEnabled", "BatterySaverStartTime", "BatterySaverEndTime",
      "WeatherTemperature", "WeatherConditionCode", "WeatherSunrise", "WeatherSunset"
    ],
    onReadable() {
      const msg = this.read();
        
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

        const ia = msg.get("IsAnalog");
        if (ia !== undefined) {
            settings.isAnalog = ia === 1;
        }

        const showSeconds = msg.get("ShowSeconds");
        if (showSeconds !== undefined) {
            settings.showSeconds = showSeconds === 1;
        }

        const batterySaverEnabled = msg.get("BatterySaverEnabled");
        if (batterySaverEnabled !== undefined) {
            settings.batterySaverEnabled = batterySaverEnabled === 1;
        }

        const batterySaverBatteryTriggerEnabled = msg.get("BatterySaverBatteryTriggerEnabled");
        if (batterySaverBatteryTriggerEnabled !== undefined) {
            settings.batterySaverBatteryTriggerEnabled = batterySaverBatteryTriggerEnabled === 1;
        }

        const batterySaverBatteryThreshold = msg.get("BatterySaverBatteryThreshold");
        if (batterySaverBatteryThreshold !== undefined) {
            settings.batterySaverBatteryThreshold = normalizeBatterySaverThreshold(
              batterySaverBatteryThreshold,
              settings.batterySaverBatteryThreshold,
              "batterySaverBatteryThreshold"
            );
        }

        const batterySaverTimeTriggerEnabled = msg.get("BatterySaverTimeTriggerEnabled");
        if (batterySaverTimeTriggerEnabled !== undefined) {
            settings.batterySaverTimeTriggerEnabled = batterySaverTimeTriggerEnabled === 1;
        }

        const batterySaverStartTime = msg.get("BatterySaverStartTime");
        if (batterySaverStartTime !== undefined) {
            settings.batterySaverStartTime = normalizeBatterySaverTime(
              batterySaverStartTime,
              settings.batterySaverStartTime,
              "batterySaverStartTime"
            );
        }

        const batterySaverEndTime = msg.get("BatterySaverEndTime");
        if (batterySaverEndTime !== undefined) {
            settings.batterySaverEndTime = normalizeBatterySaverTime(
              batterySaverEndTime,
              settings.batterySaverEndTime,
              "batterySaverEndTime"
            );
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

        const hourHandWidth = msg.get("HourHandWidth");
        if (Number.isInteger(hourHandWidth) && hourHandWidth >= 1 && hourHandWidth <= 12) {
            settings.hourHandWidth = hourHandWidth;
        }

        const minuteHandWidth = msg.get("MinuteHandWidth");
        if (Number.isInteger(minuteHandWidth) && minuteHandWidth >= 1 && minuteHandWidth <= 12) {
            settings.minuteHandWidth = minuteHandWidth;
        }

        const secondHandWidth = msg.get("SecondHandWidth");
        if (Number.isInteger(secondHandWidth) && secondHandWidth >= 1 && secondHandWidth <= 3) {
            settings.secondHandWidth = secondHandWidth;
        }

        const temperature = msg.get("WeatherTemperature");
        if (typeof temperature === "string") {
            weatherTemperature = temperature;
        }

        const conditionCode = msg.get("WeatherConditionCode");
        if (Number.isInteger(conditionCode) && conditionCode >= 0 && conditionCode <= 16) {
            weatherConditionCode = conditionCode;
        }

        const sunrise = msg.get("WeatherSunrise");
        if (Number.isInteger(sunrise) && sunrise >= 0) {
            weatherSunrise = sunrise;
        }

        const sunset = msg.get("WeatherSunset");
        if (Number.isInteger(sunset) && sunset >= 0) {
            weatherSunset = sunset;
        }

        saveSettings();
        updateDisplayConfig();
        draw();
    }
  });

  // #endregion
// #endregion

// #region Tick handling
let lastDate = new Date();
let activeTickEvent;

function updateTickSubscription(now) {
  const nextTickEvent = shouldShowSecondHand(now) ? "secondchange" : "minutechange";
  if (nextTickEvent === activeTickEvent) return;

  if (!activeTickEvent) {
    activeTickEvent = nextTickEvent;
    watch.addEventListener(nextTickEvent, draw);
    return;
  }

  const previousTickEvent = activeTickEvent;
  activeTickEvent = nextTickEvent;
  setTimeout(() => {
    watch.removeEventListener(previousTickEvent, draw);
    watch.addEventListener(nextTickEvent, draw);
  }, 0);
}
// #endregion

// #region Draw
function draw(event) {
  const now = event?.date ?? lastDate;
  if (event?.date) lastDate = event.date;

  updateStepCount(now);
  updateTickSubscription(now);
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

  // 3. Weather (top left), Date (bottom right), Steps (bottom left), Battery (top right)
  const conditionGlyph = weatherGlyphs[weatherConditionCode] ?? weatherGlyphs[0];
  const weatherIcon = typeof conditionGlyph === "string"
    ? conditionGlyph
    : isNightTime(now) ? conditionGlyph.night : conditionGlyph.day;
  const weatherTemperatureX = margin + render.getTextWidth(weatherIcon, weatherFont) + 4;
  render.drawText(weatherIcon, weatherFont, black, margin + 1, margin + 1);
  render.drawText(weatherIcon, weatherFont, mainTextColor, margin, margin);
  render.drawText(weatherTemperature, subFont, black, weatherTemperatureX + 1, margin + 1);
  render.drawText(weatherTemperature, subFont, mainTextColor, weatherTemperatureX, margin);

  const dateWidth = render.getTextWidth(dateText, subFont);
  const dateX = render.width - (dateWidth + margin); 
  const dateY = render.height - (subFont.height + margin - 2);
  render.drawText(dateText, subFont, black, dateX + 1, dateY + 1);
  render.drawText(dateText, subFont, mainTextColor, dateX, dateY);

  const stepsText = stepCount === null ? "--" : `${stepCount}`;
  const stepsX = margin;
  render.drawText(stepsText, subFont, black, stepsX + 1, dateY + 1);
  render.drawText(stepsText, subFont, mainTextColor, stepsX, dateY);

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
    const hourText = hours.toString().padStart(2, "0");
    const minuteText = minutes.toString().padStart(2, "0");
    
    const hourX = cx - render.getTextWidth(hourText, digitalBoldFont) / 2;
    const hourY = cy - digitalBoldFont.height + 4;
    const minuteX = cx - render.getTextWidth(minuteText, digitalRegularFont) / 2;
    const minuteY = cy + 4;

    // hour text drop shadow
    render.drawText(hourText, digitalBoldFont, black, hourX + 1, hourY + 1);
    render.drawText(hourText, digitalBoldFont, mainTextColor, hourX, hourY);

    // minute text with drop shadow
    render.drawText(minuteText, digitalRegularFont, black, minuteX + 1, minuteY + 1);
    render.drawText(minuteText, digitalRegularFont, mainTextColor, minuteX, minuteY);
  }

  render.end();
}

draw();
// #endregion
