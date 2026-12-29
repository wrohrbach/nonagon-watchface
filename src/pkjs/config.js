const batterySaverTimeOptions = Array.from({ length: 24 }, (_, index) => {
  const minutes = index * 60;
  const hoursText = Math.floor(minutes / 60).toString().padStart(2, "0");
  const minutesText = (minutes % 60).toString().padStart(2, "0");
  return {
    label: `${hoursText}:${minutesText}`,
    value: String(minutes)
  };
});

module.exports = [
  {
    type: "heading",
    defaultValue: "Nonagon Watchface Settings"
  },
  {
    type: "section",
    items: [
      {
        type: "heading",
        defaultValue: "Display"
      },
      {
        type: "color",
        messageKey: "BackgroundColor",
        defaultValue: "0x000000",
        label: "Background Color"
      },
      {
        type: "color",
        messageKey: "MainTextColor",
        defaultValue: "0xFFFFFF",
        label: "Text Color"
      },
      {
        type: "toggle",
        messageKey: "ShowBatteryIcon",
        defaultValue: true,
        label: "Show Battery Icon",
        description: "Show battery level as an icon. Otherwise, battery level will be shown as percentage text."
      }
    ]
  },
  {
    type: "section",
    items: [
      {
        type: "heading",
        defaultValue: "Clock"
      },
      {
        type: "toggle",
        messageKey: "IsAnalog",
        label: "Analog Watchface",
        description: "24-Hour digital clock will follow system settings",
        defaultValue: false
      },
      {
        type: "toggle",
        messageKey: "ShowSeconds",
        label: "Show Seconds",
        description: "Show seconds. Currently only for showing the analog second hand.",
        defaultValue: true
      },
      {
        type: "slider",
        messageKey: "HourHandWidth",
        label: "Hour Hand Width",
        description: "Width in pixels; widths of 3 or more have a pointed tip.",
        min: 1,
        max: 12,
        step: 1,
        defaultValue: 2
      },
      {
        type: "slider",
        messageKey: "MinuteHandWidth",
        label: "Minute Hand Width",
        description: "Width in pixels; widths of 3 or more have a pointed tip.",
        min: 1,
        max: 12,
        step: 1,
        defaultValue: 3
      },
      {
        type: "slider",
        messageKey: "SecondHandWidth",
        label: "Second Hand Width",
        description: "Width in pixels; widths of 3 have a pointed tip.",
        min: 1,
        max: 3,
        step: 1,
        defaultValue: 1
      },
      {
        type: "color",
        messageKey: "HourHandColor",
        defaultValue: "0xFFFFFF",
        label: "Hour Hand Color"
      },
      {
        type: "color",
        messageKey: "MinuteHandColor",
        defaultValue: "0xFFFFFF",
        label: "Minute Hand Color"
      },
      {
        type: "color",
        messageKey: "SecondHandColor",
        defaultValue: "0xFFFFFF",
        label: "Second Hand Color"
      }
    ]
  },
  {
    type: "section",
    items: [
      {
        type: "heading",
        defaultValue: "Battery Saver"
      },
      {
        type: "text",
        defaultValue: "Hides the analog second hand and updates once per minute when a selected trigger is active. Charging temporarily disables battery saver."
      },
      {
        type: "toggle",
        messageKey: "BatterySaverEnabled",
        defaultValue: true,
        label: "Enable Battery Saver"
      },
      {
        type: "toggle",
        messageKey: "BatterySaverBatteryTriggerEnabled",
        defaultValue: true,
        label: "Use Low-Battery Trigger"
      },
      {
        type: "slider",
        messageKey: "BatterySaverBatteryThreshold",
        label: "Low-Battery Threshold",
        description: "Activate at or below this battery level.",
        min: 5,
        max: 50,
        step: 5,
        defaultValue: 20
      },
      {
        type: "toggle",
        messageKey: "BatterySaverTimeTriggerEnabled",
        defaultValue: true,
        label: "Use Time Schedule"
      },
      {
        type: "select",
        messageKey: "BatterySaverStartTime",
        serializeValueAs: "integer",
        defaultValue: "1320",
        label: "Start Time",
        description: "Local time, in 60-minute increments.",
        options: batterySaverTimeOptions
      },
      {
        type: "select",
        messageKey: "BatterySaverEndTime",
        serializeValueAs: "integer",
        defaultValue: "360",
        label: "End Time",
        options: batterySaverTimeOptions
      }
    ]
  },
  {
    type: "submit",
    defaultValue: "Save Settings"
  }
];
