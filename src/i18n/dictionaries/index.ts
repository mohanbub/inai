import { en } from "./en";
import { ta } from "./ta";
import type { Dictionary } from "../types";
import type { Language } from "@/types/domain";

export const dictionaries: Record<Language, Dictionary> = { en, ta };
export type { Dictionary };
