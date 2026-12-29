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
        description: "Shows an analog clock if enabled. Otherwise the digital clock is shown.",
        defaultValue: false
      },
      {
        type: "toggle",
        messageKey: "ShowSeconds",
        label: "Show Seconds",
        description: "Show seconds. Currently only for showing the analog second hand.",
        defaultValue: true,
        attributes: {
          "data-indent": "32px"
        }
      },
      {
        type: "slider",
        messageKey: "HourHandWidth",
        label: "Hour Hand Width",
        description: "Width in pixels; widths of 3 or more have a pointed tip.",
        min: 1,
        max: 12,
        step: 1,
        defaultValue: 2,
        attributes: {
          "data-indent": "32px"
        }
      },
      {
        type: "slider",
        messageKey: "MinuteHandWidth",
        label: "Minute Hand Width",
        description: "Width in pixels; widths of 3 or more have a pointed tip.",
        min: 1,
        max: 12,
        step: 1,
        defaultValue: 3,
        attributes: {
          "data-indent": "32px"
        }
      },
      {
        type: "slider",
        messageKey: "SecondHandWidth",
        label: "Second Hand Width",
        description: "Width in pixels; widths of 3 have a pointed tip.",
        min: 1,
        max: 3,
        step: 1,
        defaultValue: 1,
        attributes: {
          "data-indent": "32px"
        }
      },
      {
        type: "color",
        messageKey: "HourHandColor",
        defaultValue: "0xFFFFFF",
        label: "Hour Hand Color",
        attributes: {
          "data-indent": "32px"
        }
      },
      {
        type: "color",
        messageKey: "MinuteHandColor",
        defaultValue: "0xFFFFFF",
        label: "Minute Hand Color",
        attributes: {
          "data-indent": "32px"
        }
      },
      {
        type: "color",
        messageKey: "SecondHandColor",
        defaultValue: "0xFFFFFF",
        label: "Second Hand Color",
        attributes: {
          "data-indent": "32px"
        }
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
        label: "Use Low-Battery Trigger",
        "attributes": {
          "data-indent": "32px"
        }
      },
      {
        type: "slider",
        messageKey: "BatterySaverBatteryThreshold",
        label: "Low-Battery Threshold",
        description: "Activate at or below this battery level.",
        min: 5,
        max: 50,
        step: 5,
        defaultValue: 20,
        attributes: {
          "data-indent": "64px"
        }
      },
      {
        type: "toggle",
        messageKey: "BatterySaverTimeTriggerEnabled",
        defaultValue: true,
        label: "Use Time Schedule",
        "attributes": {
          "data-indent": "32px"
        }
      },
      {
        type: "input",
        messageKey: "BatterySaverStartTime",
        defaultValue: "22:00",
        label: "Start Time",
        description: "Local time to start battery saver mode.",
        "attributes": {
          "type": "time",
          "data-indent": "64px"
        }
      },
      {
        type: "input",
        messageKey: "BatterySaverEndTime",
        defaultValue: "06:00",
        label: "End Time",
        description: "Local time to end battery saver mode.",
        "attributes": {
          "type": "time",
          "data-indent": "64px"
        }
      }
    ]
  },
  {
    type: "submit",
    defaultValue: "Save Settings"
  }
];
