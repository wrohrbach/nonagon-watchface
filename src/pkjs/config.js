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
        messageKey: "IsAnalog",
        label: "Analog watchface",
        defaultValue: false
      },
      {
        type: "toggle",
        messageKey: "Use24Hour",
        label: "24-Hour digital clock",
        defaultValue: false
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
