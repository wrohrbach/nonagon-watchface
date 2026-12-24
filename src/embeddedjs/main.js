import Poco from "commodetto/Poco";
import Battery from "embedded:sensor/Battery";
import Health from "pebble/health";
import Message from "pebble/message";

const render = new Poco(screen);

// Digital or analog watchface
// Load saved preference on startup (defaults to false = Digital mode)
let isAnalog = localStorage.getItem("isAnalog") === "true";

// Dynamically load background based on mode
let background = isAnalog ? new Poco.PebbleBitmap(2) : new Poco.PebbleBitmap(3);

// Define colors
const black = render.makeColor(0, 0, 0);
const darkGray = render.makeColor(64, 64, 64);
const white = render.makeColor(255, 255, 255);
const accent = render.makeColor(85, 255, 170);
const red = render.makeColor(255, 0, 0);
const amber = render.makeColor(255, 170, 0);
const backgroundColor = black;

// pixel constants
const margin = 8;

// Hand customization settings (width = exact pixel thickness: 2, 3, or 4)
const HAND_CONFIG = {
  hour:   { lengthRatio: 0.56, width: 2, tailLength: 12, color: white },
  minute: { lengthRatio: 0.84, width: 3, tailLength: 12, color: white },
  second: { lengthRatio: 0.90, width: 1, tailLength: 16, color: white }
};

// @ts-ignore: Poco accepts a numeric Resource ID at runtime
const mainFont = new render.Font(4);
// @ts-ignore: Poco accepts a numeric Resource ID at runtime
const subFont = new render.Font(5);

const battery = new Battery({
  onSample() {
    batteryLevel = this.sample().percent;
    draw();
  }
});

let batteryLevel = battery.sample().percent;

const message = new Message({
  keys: ["IsAnalog"],
  onReadable() {
    const msg = this.read();
    const analogSetting = msg.get("IsAnalog");
    if (analogSetting !== undefined) {
      isAnalog = analogSetting === 1;
      localStorage.setItem("isAnalog", String(isAnalog));
      background = isAnalog ? new Poco.PebbleBitmap(2) : new Poco.PebbleBitmap(3);
      draw();
    }
  }
});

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
  const isLowBattery = batteryLevel <= 20;
  return isLowBattery || isOvernight || !isAnalog;
}

function getStepCount() {
  try {
    return Health.metric.query({ metric: "step count" }) ?? 0;
  } catch {
    return 0;
  }
}

function draw(event) {
  const now = event?.date ?? new Date();
  const saverActive = isBatterySaverActive(now);

  let hours = isAnalog ? (now.getHours() % 12) : (now.getHours() % 12 || 12);;
  const minutes = now.getMinutes();
  const seconds = now.getSeconds();

  // In battery-saver mode, ignore ticks except at the top of each minute (0s)
  if (saverActive && event && seconds !== 0) return;

  // Get center and max radius
  const cx = render.width / 2;
  const cy = render.height / 2;
  const maxRadius = Math.min(cx, cy);

  const secondAngle = (seconds / 60) * Math.PI * 2;
  const minuteAngle = (minutes / 60) * Math.PI * 2;
  const hourAngle = ((hours + minutes / 60) / 12) * Math.PI * 2;

  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const dateText = `${days[now.getDay()]} ${now.getDate()}`;
  const batteryText = `${batteryLevel}%`;
  const batColor = batteryLevel <= 20 ? amber : white;

  render.begin();

  // 1. Solid color backdrop
  render.fillRectangle(backgroundColor, 0, 0, render.width, render.height);

  // 2. Centered transparent bitmap
  const bgX = Math.round((render.width - background.width) / 2);
  const bgY = Math.round((render.height - background.height) / 2) - 3;
  render.drawBitmap(background, bgX, bgY);

  // 3. Date (bottom right), Steps (bottom left), Battery (top right)
  const dateWidth = render.getTextWidth(dateText, subFont);
  const dateX = render.width - (dateWidth + margin); 
  const dateY = render.height - (subFont.height + margin - 2);
  render.drawText(dateText, subFont, black, dateX + 1, dateY + 1);
  render.drawText(dateText, subFont, white, dateX, dateY);

  const stepsText = `${getStepCount().toLocaleString()}`;
  const stepsX = margin;
  render.drawText(stepsText, subFont, black, stepsX + 1, dateY + 1);
  render.drawText(stepsText, subFont, white, stepsX, dateY);

  const batWidth = render.getTextWidth(batteryText, subFont);
  const batX = render.width - (batWidth + margin);
  const batY = margin;
  render.drawText(batteryText, subFont, black, batX + 1, batY + 1);
  render.drawText(batteryText, subFont, batColor, batX, batY);

  if (isAnalog) 
  {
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

    if (!saverActive) {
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
    render.drawCircle(white, cx, cy, 5, 0, 360);
    render.drawCircle(black, cx, cy, 3, 0, 360);
  }
  else
  {
    // digital time
    const timeText = `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}`;
    render.drawText(timeText, mainFont, white, cx - render.getTextWidth(timeText, mainFont)/2, cy - mainFont.height/2);
  }

  render.end();
}

watch.addEventListener("secondchange", draw);
draw();
