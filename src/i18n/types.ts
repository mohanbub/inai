import type { en } from "./dictionaries/en";

export type NestedStrings<T> = {
  [K in keyof T]: T[K] extends string ? string : NestedStrings<T[K]>;
};

export type Dictionary = NestedStrings<typeof en>;
