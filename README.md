# nonagon-watchface

A Pebble Alloy project — embedded JavaScript on the watch, powered by Moddable
XS, alongside C.

## Building & running

```sh
pebble build                          # build for all targetPlatforms
pebble install --emulator emery       # install on the emery emulator
pebble install --phone <ip>           # install to a paired phone
```

## Target platforms

Alloy targets the modern Pebble hardware: **emery** (Pebble Time 2) and
**gabbro** (Pebble Round 2). Other platforms are currently not supported.

## Weather

The watchface subscribes to the Pebble app's `weather/location` plugin source
and shows its current temperature and condition icon. The Pebble app must support
plugins and have a weather plugin enabled; location access may be requested by
the app. The clear-sky icon switches between day and night variants using the
plugin's sunrise and sunset times, with a local-time fallback when those times
are unavailable; other conditions use neutral icons.
The condition description also selects more specific icons for thunderstorms,
drizzle, sleet, hail, fog/mist/haze, smoke/smog, wind, and dust/sandstorms when
the plugin provides matching text. If no plugin data is available, the face
displays `--`.

## Battery saver

Battery saver hides the analog second hand and updates the face once per minute.
It can be disabled globally, or activated by either of two independently
configurable triggers: a low-battery threshold (default 20%) or a local-time
window (default 22:00–06:00, selectable in 15-minute increments). Charging
temporarily disables battery saver; if a trigger still applies after unplugging,
the saver turns back on.

## Project layout

```
src/c/mdbl.c                   C glue around the Moddable runtime
src/embeddedjs/main.js         JavaScript that runs on the watch
src/embeddedjs/manifest.json   Moddable manifest
src/pkjs/index.js              PebbleKit JS (phone-side) code
package.json                   Project metadata (UUID, platforms, resources)
wscript                        Build rules — usually no need to edit
```

## Documentation

Full SDK docs and tutorials: <https://developer.repebble.com>
