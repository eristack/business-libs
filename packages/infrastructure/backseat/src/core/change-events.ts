export type BackseatChangeEventType =
  | "insert"
  | "update"
  | "delete"
  | "reset"
  | "seed";

export type BackseatChangeEvent = {
  collection: string;
  type: BackseatChangeEventType;
  id?: string;
};

export type BackseatChangeListener = (event: BackseatChangeEvent) => void;

export type BackseatChangeEmitter = (event: BackseatChangeEvent) => void;