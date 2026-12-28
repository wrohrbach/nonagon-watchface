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
      },
      {
        type: "toggle",
        messageKey: "ShowWeather",
        defaultValue: true,
        label: "Show Weather"
      },
      {
        type: "select",
        messageKey: "WeatherLocationMode",
        defaultValue: "current",
        label: "Weather Location",
        options: [
          { label: "Current Location", value: "current" },
          { label: "Saved City or ZIP", value: "saved" }
        ]
      },
      {
        type: "input",
        messageKey: "WeatherLocation",
        defaultValue: "",
        label: "Saved City or ZIP",
        description: "Used when Saved City or ZIP is selected.",
        attributes: {
          placeholder: "City or ZIP code",
          maxlength: 24
        }
      },
      {
        type: "select",
        messageKey: "WeatherUnit",
        defaultValue: "F",
        label: "Temperature Unit",
        options: [
          { label: "Fahrenheit", value: "F" },
          { label: "Celsius", value: "C" }
        ]
      },
      {
        type: "select",
        messageKey: "WeatherRefreshMinutes",
        defaultValue: "30",
        serializeValueAs: "integer",
        label: "Weather Refresh",
        options: [
          { label: "Every 15 minutes", value: "15" },
          { label: "Every 30 minutes", value: "30" },
          { label: "Every 60 minutes", value: "60" }
        ]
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
