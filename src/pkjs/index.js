const Clay = require("@rebble/clay");
const clayConfig = require("./config");
const clay = new Clay(clayConfig);


const moddableProxy = require("@moddable/pebbleproxy");
Pebble.addEventListener("ready",
    function(e) {
        console.log("Nonagon infinity opens the door!");
    }
);
Pebble.addEventListener('appmessage', moddableProxy.appMessageReceived);
