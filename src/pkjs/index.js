const Clay = require("@rebble/clay");
const clayConfig = require("./config");
const customClay = require("./custom-clay");
const clay = new Clay(clayConfig, customClay);

const moddableProxy = require("@moddable/pebbleproxy");
const weather = require("./weather");

Pebble.addEventListener("ready",
    function(e) {
        console.log("Nonagon infinity opens the door!");
        moddableProxy.readyReceived();
        weather.start(Pebble, moddableProxy);
    }
);
Pebble.addEventListener('appmessage', moddableProxy.appMessageReceived);
