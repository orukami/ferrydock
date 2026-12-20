export type StatusRemote =
  | { name: string; type: string; primary: boolean; status: 'available'; location: string }
  | { name: string; type: string; primary: boolean; status: 'unavailable'; reason: string };
