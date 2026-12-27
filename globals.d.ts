interface PebbleWatch {
  addEventListener(
    event: 'secondchange' | 'minutechange' | 'hourchange' | 'daychange' | 'battery' | 'tap' | 'focus' | 'appmessage',
    callback: (event?: any) => void
  ): void;
  removeEventListener(
    event: 'secondchange' | 'minutechange' | 'hourchange' | 'daychange' | 'battery' | 'tap' | 'focus' | 'appmessage',
    callback: (event?: any) => void
  ): void;
  [key: string]: any;
}

declare const watch: PebbleWatch;

declare module "commodetto/Poco" {
  interface PebbleBitmap {
    readonly width: number;
    readonly height: number;
  }
}
