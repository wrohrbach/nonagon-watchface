const Clay = require("@rebble/clay");
const clayConfig = require("./config");
const clay = new Clay(clayConfig);

Pebble.addEventListener("ready",
    function(e) {
        console.log("Nonagon infinity opens the door!");
    }
);
