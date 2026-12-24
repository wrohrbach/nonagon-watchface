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
        type: "toggle",
        messageKey: "IsAnalog",
        label: "Analog watchface",
        defaultValue: false
      }
    ]
  },
  {
    type: "submit",
    defaultValue: "Save Settings"
  }
];
