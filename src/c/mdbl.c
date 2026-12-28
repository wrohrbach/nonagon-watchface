#include <pebble.h>

static Window *s_window;

int main(void) {
  s_window = window_create();
  if (!s_window) {
    return 1;
  }
  window_stack_push(s_window, true);

#ifdef PBL_DEBUG
  // Built with `pebble build --debug`: enable the xsbug JavaScript debugger.
  ModdableCreationRecord cr = {
    .recordSize = sizeof(cr),
    .flags = kModdableCreationFlagDebug,
  };
  moddable_createMachine(&cr);
#else
  moddable_createMachine(NULL);
#endif

  return 0;
}
