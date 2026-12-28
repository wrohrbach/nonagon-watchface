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
        defaultValue: 3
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
    type: "submit",
    defaultValue: "Save Settings"
  }
];
