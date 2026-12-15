export type NameLanguageMode = 'english' | 'native';

export interface LocalizedNamePair {
  en: string;
  native: string;
}

export interface NamePool {
  maleFirst: LocalizedNamePair[];
  femaleFirst: LocalizedNamePair[];
  lastNames: LocalizedNamePair[];
}

export interface CountryNameDataset {
  code: string;
  name: string;
  nativeLanguageCode: string;
  nativeLanguageName: string;
  maleFirst: LocalizedNamePair[];
  femaleFirst: LocalizedNamePair[];
  lastNames: LocalizedNamePair[];
}

export function p(items: [string, string][]): LocalizedNamePair[] {
  return items.map(([en, native]) => ({ en, native }));
}

export function same(items: string[]): LocalizedNamePair[] {
  return items.map((val) => ({ en: val, native: val }));
}
