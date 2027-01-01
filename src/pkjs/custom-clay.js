module.exports = function() {
  const clayConfig = this;

  clayConfig.on(clayConfig.EVENTS.AFTER_BUILD, function() {
    const analogWatchface = clayConfig.getItemByMessageKey("IsAnalog");
    const batterySaver = clayConfig.getItemByMessageKey("BatterySaverEnabled");
    const batteryTrigger = clayConfig.getItemByMessageKey("BatterySaverBatteryTriggerEnabled");
    const timeTrigger = clayConfig.getItemByMessageKey("BatterySaverTimeTriggerEnabled");

    const indentTargets = clayConfig.$rootContainer[0].querySelectorAll("[data-indent]");
    for (let i = 0; i < indentTargets.length; i++) {
        const element = indentTargets[i].closest(".component");
        element.style.paddingLeft = indentTargets[i].getAttribute("data-indent");
        element.style.boxSizing = "border-box";
    }

    function setVisibility(isVisible, messageKeys) {
      const method = isVisible ? "show" : "hide";
      messageKeys.forEach(function(messageKey) {
        clayConfig.getItemByMessageKey(messageKey)[method]();
      });
    }

    function updateAnalogFields() {
      setVisibility(analogWatchface.get(), [
        "ShowSeconds",
        "HourHandWidth",
        "MinuteHandWidth",
        "SecondHandWidth",
        "HourHandColor",
        "MinuteHandColor",
        "SecondHandColor"
      ]);
    }

    function updateBatterySaverFields() {
      setVisibility(batterySaver.get(), [
        "BatterySaverBatteryTriggerEnabled",
        "BatterySaverTimeTriggerEnabled"
      ]);
      updateBatteryFields();
      updateTimeFields();
    }

    function updateBatteryFields() {
      setVisibility(batterySaver.get() && batteryTrigger.get(), [
        "BatterySaverBatteryThreshold"
      ]);
    }

    function updateTimeFields() {
      setVisibility(batterySaver.get() && timeTrigger.get(), [
        "BatterySaverStartTime",
        "BatterySaverEndTime"
      ]);
    }

    updateAnalogFields();
    updateBatterySaverFields();
    analogWatchface.on("change", updateAnalogFields);
    batterySaver.on("change", updateBatterySaverFields);
    batteryTrigger.on("change", updateBatteryFields);
    timeTrigger.on("change", updateTimeFields);
  });
};
