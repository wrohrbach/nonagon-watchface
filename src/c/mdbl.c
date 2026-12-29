#include <pebble.h>

static Window *s_window;

int main(void) {
  s_window = window_create();
  if (!s_window) {
    return 1;
  }
  window_stack_push(s_window, true);

  ModdableCreationRecord cr = {
    .recordSize = sizeof(cr),
    .stack = 8 * 1024,
    .slot = 24 * 1024,
    .chunk = 8 * 1024,
  };
#ifdef PBL_DEBUG
  cr.flags = kModdableCreationFlagDebug | kModdableCreationFlagLogInstrumentation;
#endif
  moddable_createMachine(&cr);

  return 0;
}
