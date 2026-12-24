import Poco from "commodetto/Poco";
import Battery from "embedded:sensor/Battery";

const render = new Poco(screen);

// Load your transparent background bitmap (Resource ID 1)
const background = new Poco.PebbleBitmap(1);

// Load compiled PDC vector hands (Resource IDs 2, 3, 4)
const hourHand = new Poco.PebbleDrawCommandImage(2);
const minuteHand = new Poco.PebbleDrawCommandImage(3);
const secondHand = new Poco.PebbleDrawCommandImage(4);

// Define colors
const darkGray = render.makeColor(64, 64, 64);
const black = render.makeColor(0, 0, 0);
const white = render.makeColor(255, 255, 255);
const green = render.makeColor(85, 255, 85);
const red = render.makeColor(255, 30, 30);
const amber = render.makeColor(255, 170, 0);

const subFont = new render.Font(5, 18);

// pixel constants
const margin = 8;

const battery = new Battery({
  onSample() {
    batteryLevel = this.sample().percent;
    draw();
  }
});

let batteryLevel = battery.sample().percent;
let currentTickEvent = null;

// Rotate a PDC vector hand around its pivot point and center it on (cx, cy)
/**
 * @param {import("commodetto/Poco").PebbleDrawCommandImage} pdc
 * @param {number} cx
 * @param {number} cy
 * @param {number} angleRad
 * @param {number} pivotX
 * @param {number} pivotY
 */
function drawVectorHand(pdc, cx, cy, angleRad, pivotX, pivotY) {
  const rotated = pdc.clone().rotate(-angleRad, pivotX, pivotY);
  render.drawDCI(rotated, Math.round(cx - pivotX), Math.round(cy - pivotY));
}

// Check if battery-saving mode should be active (<= 20% battery OR 10 PM – 6 AM)
/**
 * @param {{ getHours: () => any; }} now
 */
function isBatterySaverActive(now) {
  const hour = now.getHours();
  const isOvernight = hour >= 22 || hour < 6;
  const isLowBattery = batteryLevel <= 20;
  return isLowBattery || isOvernight;
}

// Switch between per-second and per-minute updates dynamically
/**
 * @param {boolean} saverActive
 */
function syncTickRate(saverActive) {
  const desiredEvent = saverActive ? "minutechange" : "secondchange";

  if (currentTickEvent === desiredEvent) return;

  if (currentTickEvent) {
    watch.removeEventListener(currentTickEvent, draw);
  }

  watch.addEventListener(desiredEvent, draw);
  currentTickEvent = desiredEvent;
}

/**
 * @param {{ date: Date; } | undefined} [event]
 */
function draw(event) {
  const now = event?.date ?? new Date();
  const saverActive = isBatterySaverActive(now);

  // Ensure the listener matches the current power state
  syncTickRate(saverActive);

  const hours = now.getHours() % 12;
  const minutes = now.getMinutes();
  const seconds = now.getSeconds();

  // Screen center and max radius
  const cx = render.width / 2;
  const cy = render.height / 2;

  // Calculate angles in radians (0 = 12 o'clock)
  const secondAngle = (seconds / 60) * Math.PI * 2;
  const minuteAngle = (minutes / 60) * Math.PI * 2;
  const hourAngle = ((hours + minutes / 60) / 12) * Math.PI * 2;

  // Format Date and Battery
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const dateText = `${days[now.getDay()]} ${now.getDate()}`;
  const batteryText = `${batteryLevel}%`;
  const batColor = batteryLevel <= 10 ? red : batteryLevel <=20 ? amber : green;

  render.begin();

  // 1. Solid black backdrop
  render.fillRectangle(black, 0, 0, render.width, render.height);

  // 2. Centered transparent bitmap
  const bgX = Math.round((render.width - background.width) / 2);
  const bgY = Math.round((render.height - background.height) / 2) - 3;
  render.drawBitmap(background, bgX, bgY);

  // 4. Date (bottom right) and Battery (top right)
  const dateWidth = render.getTextWidth(dateText, subFont);
  const dateX = render.width - (dateWidth + margin); 
  const dateY = render.height - (subFont.height + margin - 2);
  render.drawText(dateText, subFont, black, dateX + 1, dateY + 1);
  render.drawText(dateText, subFont, red, dateX, dateY);

  const batWidth = render.getTextWidth(batteryText, subFont);
  const batX = render.width - (batWidth + margin);
  const batY = margin;
  render.drawText(batteryText, subFont, black, batX + 1, batY + 1);
  render.drawText(batteryText, subFont, batColor, batX, batY);

  // 5. PDC Vector Needles: Hour & Minute
  drawVectorHand(hourHand, cx, cy, hourAngle, 9, 58);
  drawVectorHand(minuteHand, cx, cy, minuteAngle, 7, 84);

  // 6. Thin Red Second Hand (sweeps on top of hour & minute hands)
  if (!saverActive) {
    drawVectorHand(secondHand, cx, cy, secondAngle, 6, 90);
  }

  // 7. Crisp circular center hub (drawn natively on top of all 3 hands)
  render.drawCircle(black, cx, cy, 6, 0, 360);
  render.drawCircle(red, cx, cy, 5, 0, 360);

  render.end();
}

draw();
