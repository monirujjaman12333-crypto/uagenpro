/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserType, OSType, UserAgentItem, EngineSettings, ClientHintsData } from '../types';
import {
  type AndroidDeviceProfile,
  ANDROID_DEVICE_PROFILES,
  getAndroidDeviceProfile,
  getValidAndroidProfilesForManufacturer,
  getCompatibleAndroidProfiles,
  generateClientHints,
  validateDeviceProfileCombination,
  validateSpecificDeviceCombination,
  type ValidationResult
} from './deviceProfiles';

export type {
  AndroidDeviceProfile,
  ValidationResult
};
export {
  ANDROID_DEVICE_PROFILES,
  getAndroidDeviceProfile,
  getValidAndroidProfilesForManufacturer,
  getCompatibleAndroidProfiles,
  generateClientHints,
  validateDeviceProfileCombination,
  validateSpecificDeviceCombination
};

// Helper for generating random numbers in range
const getRandomInt = (min: number, max: number): number => {
  return Math.floor(Math.random() * (max - min + 1)) + min;
};

// Helper for picking a random element from an array
const pickRandom = <T>(arr: T[]): T => {
  return arr[Math.floor(Math.random() * arr.length)];
};

// Dedicated device model pools grouped by UI Manufacturer
export const DEVICE_MODELS: Record<string, string[]> = {
  Pixel: Object.values(ANDROID_DEVICE_PROFILES).filter(p => p.manufacturer === 'Google').map(p => p.modelCode),
  Samsung: Object.values(ANDROID_DEVICE_PROFILES).filter(p => p.manufacturer === 'Samsung').map(p => p.modelCode),
  OnePlus: Object.values(ANDROID_DEVICE_PROFILES).filter(p => p.manufacturer === 'OnePlus').map(p => p.modelCode),
  Nothing: Object.values(ANDROID_DEVICE_PROFILES).filter(p => p.manufacturer === 'Nothing').map(p => p.modelCode),
  Xiaomi: Object.values(ANDROID_DEVICE_PROFILES).filter(p => p.manufacturer === 'Xiaomi').map(p => p.modelCode),
  Sony: Object.values(ANDROID_DEVICE_PROFILES).filter(p => p.manufacturer === 'Sony').map(p => p.modelCode),
};

export const ANDROID_MODEL_NAMES: Record<string, string> = Object.fromEntries(
  Object.values(ANDROID_DEVICE_PROFILES).flatMap(p => [
    [p.modelCode, p.marketingName],
    [p.marketingName, p.marketingName]
  ])
);

export interface DeviceOSRange {
  launch: number;
  max: number;
}

export const DEVICE_OS_MAPPINGS: Record<string, DeviceOSRange> = Object.fromEntries(
  Object.values(ANDROID_DEVICE_PROFILES).flatMap(p => [
    [p.modelCode, { launch: Math.min(...p.androidVersions), max: Math.max(...p.androidVersions) }],
    [p.marketingName, { launch: Math.min(...p.androidVersions), max: Math.max(...p.androidVersions) }]
  ])
);

export const IPHONE_OS_MAPPINGS: Record<string, DeviceOSRange> = {
  'iPhone18,1': { launch: 26, max: 26 }, // iPhone 17 Pro
  'iPhone18,2': { launch: 26, max: 26 }, // iPhone 17 Pro Max
  'iPhone18,3': { launch: 26, max: 26 }, // iPhone 17
  'iPhone18,4': { launch: 26, max: 26 }, // iPhone 17 Air
  'iPhone17,1': { launch: 18, max: 26 }, // iPhone 16 Pro
  'iPhone17,2': { launch: 18, max: 26 }, // iPhone 16 Pro Max
  'iPhone17,3': { launch: 18, max: 26 }, // iPhone 16
  'iPhone17,4': { launch: 18, max: 26 }, // iPhone 16 Plus
  'iPhone16,1': { launch: 17, max: 26 }, // iPhone 15 Pro
  'iPhone16,2': { launch: 17, max: 26 }, // iPhone 15 Pro Max
  'iPhone15,4': { launch: 17, max: 26 }, // iPhone 15
  'iPhone15,5': { launch: 17, max: 26 }, // iPhone 15 Plus
  'iPhone15,2': { launch: 16, max: 26 }, // iPhone 14 Pro
  'iPhone15,3': { launch: 16, max: 26 }, // iPhone 14 Pro Max
  'iPhone14,7': { launch: 16, max: 26 }, // iPhone 14
  'iPhone14,8': { launch: 16, max: 26 }, // iPhone 14 Plus
  'iPhone14,2': { launch: 15, max: 26 }, // iPhone 13 Pro
  'iPhone14,5': { launch: 15, max: 26 }, // iPhone 13
  'iPhone13,2': { launch: 14, max: 26 }, // iPhone 12
};

export function getIosDeviceOSRange(model: string): DeviceOSRange {
  return IPHONE_OS_MAPPINGS[model] || { launch: 15, max: 26 };
}

export function getCompatibleIphoneModels(iosVer: number): string[] {
  const models = Object.keys(IPHONE_OS_MAPPINGS).filter((m) => {
    const range = IPHONE_OS_MAPPINGS[m];
    return iosVer >= range.launch && iosVer <= range.max;
  });
  return models.length > 0 ? models : ['iPhone15,2'];
}

export function getDeviceOSRange(model: string, manufacturer?: string): DeviceOSRange {
  const profile = getAndroidDeviceProfile(model);
  if (profile) {
    return {
      launch: Math.min(...profile.androidVersions),
      max: Math.max(...profile.androidVersions)
    };
  }
  if (model === 'auto' && manufacturer) {
    const manufacturers = manufacturer.split(',').map(m => m.trim()).filter(Boolean);
    const models: string[] = [];
    for (const m of manufacturers) {
      if (DEVICE_MODELS[m]) {
        models.push(...DEVICE_MODELS[m]);
      }
    }
    if (models.length > 0) {
      let minLaunch = 16;
      let maxMax = 10;
      models.forEach((m) => {
        const r = DEVICE_OS_MAPPINGS[m];
        if (r) {
          if (r.launch < minLaunch) minLaunch = r.launch;
          if (r.max > maxMax) maxMax = r.max;
        }
      });
      return { launch: minLaunch === 16 ? 10 : minLaunch, max: maxMax === 10 ? 16 : maxMax };
    }
  }
  return DEVICE_OS_MAPPINGS[model] || { launch: 10, max: 16 };
}

// Chrome Exact Lists requested by user
const CHROME_VERSIONS_149 = [
  '149.0.7827.54',
  '149.0.7827.103',
  '149.0.7827.115',
  '149.0.7827.156',
  '149.0.7827.197',
  '149.0.7827.201'
];
const CHROME_VERSIONS_150 = [
  '150.0.7871.24',
  '150.0.7871.47',
  '150.0.7871.60',
  '150.0.7871.88',
  '150.0.7871.102'
];
const CHROME_VERSIONS_151 = [
  '151.0.7915.28',
  '151.0.7915.45',
  '151.0.7915.68',
  '151.0.7915.82',
  '151.0.7915.105'
];
const CHROME_VERSIONS_152 = [
  '152.0.7960.32',
  '152.0.7960.55',
  '152.0.7960.74',
  '152.0.7960.91',
  '152.0.7960.112'
];

const CHROME_VERSIONS_155 = [
  '155.0.8092.24',
  '155.0.8092.45',
  '155.0.8092.68',
  '155.0.8092.82',
  '155.0.8092.105'
];
const CHROME_VERSIONS_156 = [
  '156.0.8137.32',
  '156.0.8137.55',
  '156.0.8137.74',
  '156.0.8137.91',
  '156.0.8137.112'
];
const CHROME_VERSIONS_157 = [
  '157.0.8181.24',
  '157.0.8181.45',
  '157.0.8181.68',
  '157.0.8181.91',
  '157.0.8181.120'
];
const CHROME_VERSIONS_158 = [
  '158.0.8226.24',
  '158.0.8226.45',
  '158.0.8226.68',
  '158.0.8226.85',
  '158.0.8226.110'
];
const CHROME_VERSIONS_159 = [
  '159.0.8270.32',
  '159.0.8270.55',
  '159.0.8270.78',
  '159.0.8270.94',
  '159.0.8270.115'
];
const CHROME_VERSIONS_160 = [
  '160.0.8315.22',
  '160.0.8315.48',
  '160.0.8315.65',
  '160.0.8315.89',
  '160.0.8315.112'
];

const ALL_CHROME_VERSIONS = [
  ...CHROME_VERSIONS_155,
  ...CHROME_VERSIONS_156,
  ...CHROME_VERSIONS_157,
  ...CHROME_VERSIONS_158,
  ...CHROME_VERSIONS_159,
  ...CHROME_VERSIONS_160
];

// Firefox Exact List requested by user
const FIREFOX_VERSIONS = [
  '149.0.2',
  '150.0',
  '150.0.1',
  '150.0.2',
  '150.0.3',
  '151.0',
  '151.0.1',
  '151.0.2',
  '151.0.3',
  '151.0.4',
  '152.0',
  '152.0.1',
  '152.0.2',
  '152.0.3',
  '152.0.4',
  '152.0.5'
];

// Edge Exact Lists requested by user
const EDGE_VERSIONS_149 = [
  '149.0.4022.52',
  '149.0.4022.62',
  '149.0.4022.69',
  '149.0.4022.80',
  '149.0.4022.96',
  '149.0.4022.98'
];
const EDGE_VERSIONS_150 = [
  '150.0.4078.5',
  '150.0.4078.24',
  '150.0.4078.36',
  '150.0.4078.42',
  '150.0.4078.46',
  '150.0.4078.48'
];
const EDGE_VERSIONS_151 = [
  '151.0.4132.22',
  '151.0.4132.35',
  '151.0.4132.48',
  '151.0.4132.55',
  '151.0.4132.61'
];
const EDGE_VERSIONS_152 = [
  '152.0.4188.16',
  '152.0.4188.29',
  '152.0.4188.42',
  '152.0.4188.54',
  '152.0.4188.67'
];

const EDGE_VERSIONS_155 = [
  '155.0.4354.16',
  '155.0.4354.29',
  '155.0.4354.42',
  '155.0.4354.54',
  '155.0.4354.67'
];
const EDGE_VERSIONS_156 = [
  '156.0.4410.16',
  '156.0.4410.29',
  '156.0.4410.42',
  '156.0.4410.54',
  '156.0.4410.67'
];
const EDGE_VERSIONS_157 = [
  '157.0.4465.16',
  '157.0.4465.29',
  '157.0.4465.42',
  '157.0.4465.54',
  '157.0.4465.67'
];
const EDGE_VERSIONS_158 = [
  '158.0.4520.16',
  '158.0.4520.29',
  '158.0.4520.42',
  '158.0.4520.54',
  '158.0.4520.67'
];
const EDGE_VERSIONS_159 = [
  '159.0.4576.16',
  '159.0.4576.29',
  '159.0.4576.42',
  '159.0.4576.54',
  '159.0.4576.67'
];
const EDGE_VERSIONS_160 = [
  '160.0.4632.16',
  '160.0.4632.29',
  '160.0.4632.42',
  '160.0.4632.54',
  '160.0.4632.67'
];

const ALL_EDGE_VERSIONS = [
  ...EDGE_VERSIONS_155,
  ...EDGE_VERSIONS_156,
  ...EDGE_VERSIONS_157,
  ...EDGE_VERSIONS_158,
  ...EDGE_VERSIONS_159,
  ...EDGE_VERSIONS_160
];

export function parseBrowserVersionList(versionOverride?: string): string[] {
  if (!versionOverride || versionOverride === 'auto') return [];
  return versionOverride
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
}

/**
 * Generates an exact Edge version from user-specified pools or dynamically for custom/future versions
 */
export function getEdgeVersion(randomize: boolean, versionOverride?: string): string {
  if (versionOverride && versionOverride !== 'auto') {
    const pool = parseBrowserVersionList(versionOverride);
    const trimmed = pool.length > 1
      ? (randomize ? pickRandom(pool) : pool[pool.length - 1])
      : (pool[0] || versionOverride.trim());
    if (/^\d+\.\d+\.\d+\.\d+$/.test(trimmed)) {
      return trimmed;
    }

    const major = parseInt(trimmed.split('.')[0], 10);
    if (!isNaN(major)) {
      if (major === 149) {
        return pickRandom(EDGE_VERSIONS_149);
      } else if (major === 150) {
        return pickRandom(EDGE_VERSIONS_150);
      } else if (major === 151) {
        return pickRandom(EDGE_VERSIONS_151);
      } else if (major === 152) {
        return randomize ? pickRandom(EDGE_VERSIONS_152) : EDGE_VERSIONS_152[EDGE_VERSIONS_152.length - 1];
      } else if (major === 155) {
        return randomize ? pickRandom(EDGE_VERSIONS_155) : EDGE_VERSIONS_155[EDGE_VERSIONS_155.length - 1];
      } else if (major === 156) {
        return randomize ? pickRandom(EDGE_VERSIONS_156) : EDGE_VERSIONS_156[EDGE_VERSIONS_156.length - 1];
      } else if (major === 157) {
        return randomize ? pickRandom(EDGE_VERSIONS_157) : EDGE_VERSIONS_157[EDGE_VERSIONS_157.length - 1];
      } else if (major === 158) {
        return randomize ? pickRandom(EDGE_VERSIONS_158) : EDGE_VERSIONS_158[EDGE_VERSIONS_158.length - 1];
      } else if (major === 159) {
        return randomize ? pickRandom(EDGE_VERSIONS_159) : EDGE_VERSIONS_159[EDGE_VERSIONS_159.length - 1];
      } else if (major === 160) {
        return randomize ? pickRandom(EDGE_VERSIONS_160) : EDGE_VERSIONS_160[EDGE_VERSIONS_160.length - 1];
      }

      // Dynamically calculate realistic Edge build & patch for any custom or future version
      const baseBranch = Math.round(4132 + (major - 151) * 55.5);
      const edgePatches = [16, 24, 29, 36, 42, 48, 54, 61, 67];
      const patch = randomize ? pickRandom(edgePatches) : 42;
      return `${major}.0.${baseBranch}.${patch}`;
    }
  }

  if (!randomize) {
    return ALL_EDGE_VERSIONS[ALL_EDGE_VERSIONS.length - 1]; // return latest
  }
  return pickRandom(ALL_EDGE_VERSIONS);
}

/**
 * Generates an exact Chrome version from user-specified pools, or dynamically for custom and future Chrome releases
 */
export function getChromeVersion(randomize: boolean, versionOverride?: string): string {
  if (versionOverride && versionOverride !== 'auto') {
    const pool = parseBrowserVersionList(versionOverride);
    const trimmed = pool.length > 1
      ? (randomize ? pickRandom(pool) : pool[pool.length - 1])
      : (pool[0] || versionOverride.trim());
    // Complete 4-part version provided by user (e.g. 152.0.7960.32 or 153.0.8004.12)
    if (/^\d+\.\d+\.\d+\.\d+$/.test(trimmed)) {
      return trimmed;
    }

    const major = parseInt(trimmed.split('.')[0], 10);
    if (!isNaN(major)) {
      if (major === 149) {
        return pickRandom(CHROME_VERSIONS_149);
      } else if (major === 150) {
        return pickRandom(CHROME_VERSIONS_150);
      } else if (major === 151) {
        return pickRandom(CHROME_VERSIONS_151);
      } else if (major === 152) {
        return randomize ? pickRandom(CHROME_VERSIONS_152) : CHROME_VERSIONS_152[CHROME_VERSIONS_152.length - 1];
      } else if (major === 155) {
        return randomize ? pickRandom(CHROME_VERSIONS_155) : CHROME_VERSIONS_155[CHROME_VERSIONS_155.length - 1];
      } else if (major === 156) {
        return randomize ? pickRandom(CHROME_VERSIONS_156) : CHROME_VERSIONS_156[CHROME_VERSIONS_156.length - 1];
      } else if (major === 157) {
        return randomize ? pickRandom(CHROME_VERSIONS_157) : CHROME_VERSIONS_157[CHROME_VERSIONS_157.length - 1];
      } else if (major === 158) {
        return randomize ? pickRandom(CHROME_VERSIONS_158) : CHROME_VERSIONS_158[CHROME_VERSIONS_158.length - 1];
      } else if (major === 159) {
        return randomize ? pickRandom(CHROME_VERSIONS_159) : CHROME_VERSIONS_159[CHROME_VERSIONS_159.length - 1];
      } else if (major === 160) {
        return randomize ? pickRandom(CHROME_VERSIONS_160) : CHROME_VERSIONS_160[CHROME_VERSIONS_160.length - 1];
      }

      // Algorithmically generate realistic Chromium branch and patch for ANY custom / future version:
      // Real Chromium branches advance ~44-45 per major release (v149: 7827, v150: 7871, v151: 7915, v152: 7960, v153: 8004...)
      const baseBranch = Math.round(7915 + (major - 151) * 44.3);
      const stablePatches = [24, 32, 45, 55, 68, 74, 82, 91, 105, 112, 120, 135];
      const patch = randomize ? pickRandom(stablePatches) : 55;
      return `${major}.0.${baseBranch}.${patch}`;
    }
  }

  if (!randomize) {
    return ALL_CHROME_VERSIONS[ALL_CHROME_VERSIONS.length - 1]; // return latest
  }
  return pickRandom(ALL_CHROME_VERSIONS);
}

/**
 * Generates an exact Firefox version from user-specified pool
 */
export function getFirefoxVersion(randomize: boolean, versionOverride?: string): string {
  if (versionOverride && versionOverride !== 'auto') {
    const major = parseInt(versionOverride, 10);
    const filtered = FIREFOX_VERSIONS.filter((v) => v.startsWith(`${major}.`));
    if (filtered.length > 0) {
      return pickRandom(filtered);
    }
  }

  if (!randomize) {
    return FIREFOX_VERSIONS[FIREFOX_VERSIONS.length - 1]; // return latest
  }
  return pickRandom(FIREFOX_VERSIONS);
}

/**
 * Generates a Safari WebKit version of 605.1.15
 */
export function getSafariWebKitVersion(randomize: boolean): { webKit: string; safVer: string } {
  return {
    webKit: '605.1.15',
    safVer: '18.1'
  };
}

export interface DeviceHardwareProfile {
  brand: string;
  model: string;
  readable_name: string;
  codename: string;
  chipset: string;
  dpi: number;
  width: number;
  height: number;
  density_scale: string;
  build_id: string;
}

export const getApiLevel = (ver: string): number => {
  const major = parseInt(ver, 10);
  if (major === 10) return 29;
  if (major === 11) return 30;
  if (major === 12) {
    if (ver === '12L') return 32;
    return 31;
  }
  if (major === 13) return 33;
  if (major === 14) return 34;
  if (major === 15) return 35;
  if (major === 16) return 36;
  return 34; // default
};

export function getDeviceHardwareProfile(model: string): DeviceHardwareProfile {
  const profile = getAndroidDeviceProfile(model);
  if (profile) {
    return {
      brand: profile.manufacturer,
      model: profile.modelCode,
      readable_name: profile.marketingName.replace(/\s*\(Alt\)/gi, '').trim(),
      codename: profile.codename,
      chipset: profile.chipset,
      dpi: profile.dpi,
      width: profile.width,
      height: profile.height,
      density_scale: profile.density_scale,
      build_id: profile.buildPatterns[0] || 'UP1A.231005.007'
    };
  }

  // Fallback
  return {
    brand: model.toLowerCase().includes('pixel') ? 'Google' : 'Samsung',
    model,
    readable_name: model.replace(/\s*\(Alt\)/gi, '').trim(),
    codename: 'unknown',
    chipset: 'qcom',
    dpi: 420,
    width: 1080,
    height: 2400,
    density_scale: '2.6',
    build_id: 'UP1A.231005.007'
  };
}

const getIphoneScale = (model: string): number => {
  const norm = model.toLowerCase();
  if (
    norm.includes('iphone10,1') || 
    norm.includes('iphone10,4') || 
    norm.includes('iphone12,1') || 
    norm.includes('iphone11,8')
  ) {
    return 2;
  }
  return 3; // Default scale is 3 for modern iPhones
};

const getIosHardwareIdAndScale = (iosVerStr: string, devName?: string): { hardwareId: string; scale: number } => {
  const iosVerNum = parseInt(iosVerStr.split('.')[0] || iosVerStr.split('_')[0], 10) || 18;

  if (devName && devName.startsWith('iPhone')) {
    const range = getIosDeviceOSRange(devName);
    if (iosVerNum >= range.launch && iosVerNum <= range.max) {
      const scale = getIphoneScale(devName);
      return { hardwareId: devName, scale };
    }
  }

  // Fallback to compatible model
  const compatibleModels = getCompatibleIphoneModels(iosVerNum);
  const selectedModel = pickRandom(compatibleModels) || 'iPhone15,2';
  const scale = getIphoneScale(selectedModel);
  return { hardwareId: selectedModel, scale };
};

export function generateAndroidBuildId(
  osVer: string,
  profileOrBrand: AndroidDeviceProfile | string,
  randomize: boolean = true
): string {
  const ver = parseInt(osVer.split('.')[0] || '14', 10);
  const brand = typeof profileOrBrand === 'string'
    ? profileOrBrand.toLowerCase()
    : profileOrBrand.manufacturer.toLowerCase();
  const profile = typeof profileOrBrand !== 'string' ? profileOrBrand : undefined;

  // Base prefixes per Android version
  const prefixes: Record<number, string[]> = {
    10: ['QP1A'],
    11: ['RP1A', 'RQ1A', 'RQ2A', 'RQ3A'],
    12: ['SP1A', 'SP2A', 'SKQ1', 'SD2A'],
    13: ['TP1A', 'TQ1A', 'TQ2A', 'TQ3A', 'TKQ1', 'TD1A'],
    14: ['UP1A', 'UQ1A', 'UKQ1'],
    15: ['AP1A', 'AP2A', 'AP3A', 'AP4A'],
    16: ['BP1A', 'BP2A']
  };

  const years: Record<number, number[]> = {
    10: [19, 20],
    11: [20, 21],
    12: [21, 22],
    13: [22, 23],
    14: [23, 24],
    15: [24, 25],
    16: [25, 26]
  };

  // If profile has specific buildPatterns matching this version, use them
  let prefixList = prefixes[ver] || ['UP1A'];
  if (profile && profile.buildPatterns.length > 0) {
    const matching = profile.buildPatterns.filter(p => prefixList.some(pl => pl.startsWith(p) || p.startsWith(pl)));
    if (matching.length > 0) {
      prefixList = matching;
    }
  }

  let prefix = randomize ? pickRandom(prefixList) : prefixList[0];

  if (brand.includes('xiaomi')) {
    if (ver === 14) prefix = 'UKQ1';
    else if (ver === 13) prefix = 'TKQ1';
    else if (ver === 12) prefix = 'SKQ1';
    else if (ver === 15) prefix = 'AP4A';
  } else if (brand.includes('sony')) {
    // Sony firmware build style or standard AOSP tag
    if (ver === 14) prefix = randomize && Math.random() > 0.5 ? '69.0.A' : 'UP1A';
    else if (ver === 13) prefix = randomize && Math.random() > 0.5 ? '67.0.A' : 'TP1A';
    else if (ver === 12) prefix = randomize && Math.random() > 0.5 ? '65.1.A' : 'SKQ1';
    else if (ver === 15) prefix = 'AP4A';
  }

  const yearOptions = years[ver] || [23, 24];
  const year = randomize ? pickRandom(yearOptions) : yearOptions[0];

  // Generate random month and day
  const month = randomize ? getRandomInt(1, 12).toString().padStart(2, '0') : '10';
  const day = randomize ? getRandomInt(1, 28).toString().padStart(2, '0') : '05';

  const dateStr = `${year}${month}${day}`;

  // Sequence number
  const seq = randomize ? getRandomInt(1, 99).toString().padStart(3, '0') : '001';

  // Suffix (security patch/variant)
  let suffix = '';
  if (brand.includes('google')) {
    const sfxNum = randomize ? getRandomInt(1, 25).toString().padStart(3, '0') : '015';
    suffix = `.${sfxNum}`;
  } else if (brand.includes('samsung')) {
    const sfxNum = randomize ? getRandomInt(1, 20).toString().padStart(3, '0') : '007';
    suffix = `.${sfxNum}`;
  } else if (randomize && Math.random() > 0.5) {
    const suffixChar = pickRandom(['A', 'B']);
    const suffixNum = getRandomInt(1, 9);
    suffix = `.${suffixChar}${suffixNum}`;
  }

  return `${prefix}.${dateStr}.${seq}${suffix}`;
}

export function getRealisticIosSubVersion(major: number, randomize: boolean): string {
  if (!randomize) {
    if (major === 26) return "5";
    if (major === 18) return "4";
    if (major === 17) return "6";
    if (major === 16) return "7";
    if (major === 15) return "8";
    return "0";
  }
  if (major === 26) {
    // 26.0, 26.2.1, 26.3, 26.3.1, 26.4, 26.4.2, 26.5, 26.5.1, 26.6 (beta)
    return pickRandom([
      "0",
      "2_1",
      "3",
      "3_1",
      "4",
      "4_2",
      "5",
      "5_1",
      "6"
    ]);
  }
  if (major === 18) {
    // 18.3.x, 18.7.2, 18.7.8, 18.7.x latest
    return pickRandom([
      "3",
      "3_1",
      "7_2",
      "7_8",
      "7_5",
      "7_6"
    ]);
  }
  if (major === 17) {
    // 17.1.x, 17.7.x
    return pickRandom([
      "1",
      "1_1",
      "1_2",
      "7",
      "7_1",
      "7_2"
    ]);
  }
  if (major === 16) {
    // 16.2, 16.6.x, 16.7.x
    return pickRandom([
      "2",
      "6",
      "6_1",
      "6_2",
      "7",
      "7_1",
      "7_2"
    ]);
  }
  if (major === 15) {
    // 15.8.x
    return pickRandom([
      "8",
      "8_1",
      "8_2",
      "8_3",
      "8_4",
      "8_5"
    ]);
  }
  return getRandomInt(0, 5).toString();
}

function isSequentialOrRepeating(numStr: string): boolean {
  if (/(\d)\1{3,}/.test(numStr)) return true;
  const seqs = ['0123', '1234', '2345', '3456', '4567', '5678', '6789', '9876', '8765', '7654', '6543', '5432', '4321', '3210'];
  for (const seq of seqs) {
    if (numStr.includes(seq)) return true;
  }
  return false;
}

export function generateIosFbbv(fbavMajor: number, randomize: boolean): string {
  if (!randomize) {
    return "615102937";
  }
  let attempts = 0;
  while (attempts < 100) {
    // Proportional to FBAV major version:
    // FBAV ~495 -> FBBV ~580,000,000
    // FBAV ~560 -> FBBV ~750,000,000
    const baseVal = Math.floor((fbavMajor - 450) * 2000000 + 520000000);
    const minVal = Math.max(100000000, baseVal - 40000000);
    const maxVal = Math.min(999999999, baseVal + 40000000);
    
    const fbbv = getRandomInt(minVal, maxVal).toString();
    if (fbbv.length === 9 && !isSequentialOrRepeating(fbbv)) {
      return fbbv;
    }
    attempts++;
  }
  return "615102937";
}

export function generateFbbv(min: number, max: number, randomize: boolean): string {
  if (!randomize) {
    return `${Math.floor((min + max) / 2)}`;
  }
  let attempts = 0;
  while (attempts < 100) {
    const num = getRandomInt(min, max);
    const numStr = num.toString();
    if (!isSequentialOrRepeating(numStr)) {
      return numStr;
    }
    attempts++;
  }
  return `${getRandomInt(min, max)}`;
}

export function generateFacebookVersions(iosMajor: number, iosMinor: number, randomize: boolean, iosVersionStr?: string): { fbav: string; fbbv: string } {
  let major = iosMajor;
  if (iosVersionStr) {
    const parts = iosVersionStr.split('.');
    major = parseInt(parts[0], 10) || iosMajor;
  }

  let fbMajorMin = 460;
  let fbMajorMax = 495;
  let fbbvMin = 540000000;
  let fbbvMax = 620000000;

  if (major <= 14) {
    fbMajorMin = 300; fbMajorMax = 350; fbbvMin = 260000000; fbbvMax = 350000000;
  } else if (major === 15) {
    fbMajorMin = 350; fbMajorMax = 395; fbbvMin = 350000000; fbbvMax = 440000000;
  } else if (major === 16) {
    fbMajorMin = 395; fbMajorMax = 440; fbbvMin = 440000000; fbbvMax = 530000000;
  } else if (major === 17) {
    fbMajorMin = 440; fbMajorMax = 480; fbbvMin = 530000000; fbbvMax = 630000000;
  } else if (major === 18) {
    fbMajorMin = 480; fbMajorMax = 520; fbbvMin = 630000000; fbbvMax = 720000000;
  } else if (major >= 26) {
    fbMajorMin = 520; fbMajorMax = 565; fbbvMin = 700000000; fbbvMax = 800000000;
  }

  // Pick FBAV major version from [fbMajorMin, fbMajorMax]
  const fbMajor = randomize ? getRandomInt(fbMajorMin, fbMajorMax) : Math.floor((fbMajorMin + fbMajorMax) / 2);
  const p1 = randomize ? getRandomInt(0, 1) : 0;
  const p2 = 0;
  const p3 = randomize ? getRandomInt(20, 50) : 38;
  const p4 = randomize ? getRandomInt(70, 125) : 110;

  const fbav = `${fbMajor}.${p1}.${p2}.${p3}.${p4}`;
  const fbbv = randomize ? getRandomInt(fbbvMin, fbbvMax).toString() : `${Math.floor((fbbvMin + fbbvMax) / 2)}`;

  return { fbav, fbbv };
}

export function generateAndroidFacebookVersions(androidVer: number, randomize: boolean): { fbav: string; fbbv: string } {
  let fbMajorMin = 410;
  let fbMajorMax = 440;
  let fbbvMin = 450000000;
  let fbbvMax = 520000000;

  if (androidVer === 10) {
    fbMajorMin = 250; fbMajorMax = 300; fbbvMin = 200000000; fbbvMax = 250000000;
  } else if (androidVer === 11) {
    fbMajorMin = 300; fbMajorMax = 350; fbbvMin = 250000000; fbbvMax = 320000000;
  } else if (androidVer === 12) {
    fbMajorMin = 350; fbMajorMax = 380; fbbvMin = 320000000; fbbvMax = 380000000;
  } else if (androidVer === 13) {
    fbMajorMin = 380; fbMajorMax = 410; fbbvMin = 380000000; fbbvMax = 450000000;
  } else if (androidVer === 14) {
    fbMajorMin = 410; fbMajorMax = 440; fbbvMin = 450000000; fbbvMax = 520000000;
  } else if (androidVer === 15) {
    fbMajorMin = 440; fbMajorMax = 470; fbbvMin = 520000000; fbbvMax = 600000000;
  } else if (androidVer >= 16) {
    fbMajorMin = 470; fbMajorMax = 510; fbbvMin = 600000000; fbbvMax = 680000000;
  }

  let fbMajor = fbMajorMin;
  let fbbvRangeMin = fbbvMin;
  let fbbvRangeMax = fbbvMax;

  if (randomize) {
    fbMajor = getRandomInt(fbMajorMin, fbMajorMax);
    fbbvRangeMin = fbbvMin;
    fbbvRangeMax = fbbvMax;
  } else {
    fbMajor = Math.floor((fbMajorMin + fbMajorMax) / 2);
    fbbvRangeMin = Math.floor((fbbvMin + fbbvMax) / 2) - 1000000;
    fbbvRangeMax = Math.floor((fbbvMin + fbbvMax) / 2) + 1000000;
  }

  const buildP1 = randomize ? getRandomInt(10, 99) : 45;
  const buildP2 = randomize ? getRandomInt(100, 999) : 111;
  const fbav = `${fbMajor}.0.0.${buildP1}.${buildP2}`;
  const fbbv = generateFbbv(fbbvRangeMin, fbbvRangeMax, randomize);

  return { fbav, fbbv };
}

export function generateSingleUserAgent(
  browser: BrowserType,
  os: OSType,
  deviceManufacturer: string = 'Pixel',
  randomize: boolean = true,
  settings: EngineSettings,
  browserVersionOverride?: string,
  osVersionOverride?: string,
  deviceModelOverride?: string,
  socialMedia?: string
): { userAgent: string; browserVer: string; osVer: string; devName?: string; clientHints?: ClientHintsData } {
  
  // 1. Browser version string
  let browserVer = '';
  let fullChromeVer = getChromeVersion(randomize, browserVersionOverride);
  let fullFirefoxVer = getFirefoxVersion(randomize, browserVersionOverride);
  const { webKit: safariWebKit, safVer: safariVer } = getSafariWebKitVersion(randomize);

  // 2. OS Version
  let osVer = '';
  let devName: string | undefined = undefined;
  let clientHints: ClientHintsData | undefined = undefined;
  let activeAndroidProfile: AndroidDeviceProfile | undefined = undefined;
  let activeBuildId = '';

  switch (os) {
    case 'windows':
      if (osVersionOverride && osVersionOverride !== 'auto') {
        osVer = osVersionOverride === '10' ? '10.0' : '11.0';
      } else {
        osVer = randomize ? (Math.random() > 0.5 ? '10.0' : '11.0') : '11.0';
      }
      break;
    case 'macos':
      const macMajor = randomize ? getRandomInt(13, 15) : 14;
      const macMinor = randomize ? getRandomInt(0, 5) : 5;
      osVer = `10_${15}_${macMinor}`; // Standard macOS user-agent fallback
      if (browser === 'safari') {
        osVer = `${macMajor}_${macMinor}`;
      }
      break;
    case 'linux':
      osVer = 'x86_64';
      break;
    case 'android': {
      const manufacturers = deviceManufacturer.split(',').map(m => m.trim()).filter(Boolean);
      let targetProfile: AndroidDeviceProfile | undefined;
      let targetOsVerNum = 14;

      // Check if a specific model override is requested
      if (deviceModelOverride && deviceModelOverride !== 'auto') {
        const candidate = getAndroidDeviceProfile(deviceModelOverride);
        if (!candidate) {
          throw new Error(`Compatible profile not available for this combination: Unknown device profile "${deviceModelOverride}".`);
        }

        // Manufacturer check
        if (deviceManufacturer && deviceManufacturer !== 'all') {
          const allowed = deviceManufacturer.split(',').map(m => m.trim().toLowerCase()).filter(Boolean);
          const candMfr = candidate.manufacturer.toLowerCase();
          const isMfrMatch = allowed.some(m =>
            candMfr === m ||
            (m === 'pixel' && candMfr === 'google') ||
            (m === 'google' && candMfr === 'google')
          );
          if (!isMfrMatch) {
            throw new Error(`Compatible profile not available for this combination: Selected model "${candidate.marketingName} (${candidate.modelCode})" belongs to ${candidate.manufacturer}, not ${deviceManufacturer}.`);
          }
        }

        // Android version check
        if (osVersionOverride && osVersionOverride !== 'auto') {
          const reqVer = parseInt(osVersionOverride, 10);
          if (isNaN(reqVer) || !candidate.androidVersions.includes(reqVer)) {
            // STRICT USER REQUIREMENT:
            // If combination is incompatible, DO NOT replace with another phone model. STOP and return validation error.
            throw new Error(`Compatible profile not available for this combination: Android ${osVersionOverride} is not supported by ${candidate.marketingName} (${candidate.modelCode}). Supported: Android ${candidate.androidVersions.join(', ')}.`);
          }
          targetOsVerNum = reqVer;
        } else {
          targetOsVerNum = randomize ? pickRandom(candidate.androidVersions) : Math.max(...candidate.androidVersions);
        }

        // Chrome version check
        if (browserVersionOverride && browserVersionOverride !== 'auto') {
          const reqChrome = parseInt(fullChromeVer.split('.')[0], 10);
          const minChrome = Math.min(...candidate.chromeVersions);
          if (!isNaN(reqChrome) && !candidate.chromeVersions.includes(reqChrome) && reqChrome < minChrome) {
            throw new Error(`Compatible profile not available for this combination: Chrome ${reqChrome} is not supported for ${candidate.marketingName} (${candidate.modelCode}). Supported: ${candidate.chromeVersions.join(', ')}.`);
          }
        }

        targetProfile = candidate;
      } else {
        // Random profile mode: select strictly from compatible profiles of the chosen manufacturers
        let reqVer: number | undefined = undefined;
        if (osVersionOverride && osVersionOverride !== 'auto') {
          reqVer = parseInt(osVersionOverride, 10);
        }
        let candidates = getCompatibleAndroidProfiles(manufacturers, reqVer);
        if (browserVersionOverride && browserVersionOverride !== 'auto') {
          const reqChrome = parseInt(fullChromeVer.split('.')[0], 10);
          if (!isNaN(reqChrome)) {
            candidates = candidates.filter(p => p.chromeVersions.includes(reqChrome) || reqChrome >= Math.min(...p.chromeVersions));
          }
        }

        if (candidates.length === 0) {
          throw new Error('Compatible profile not available for this combination: No device profile found for the requested OS/Chrome version in selected manufacturers.');
        }

        targetProfile = randomize ? pickRandom(candidates) : candidates[0];
        if (reqVer !== undefined && targetProfile.androidVersions.includes(reqVer)) {
          targetOsVerNum = reqVer;
        } else {
          targetOsVerNum = randomize
            ? pickRandom(targetProfile.androidVersions)
            : Math.max(...targetProfile.androidVersions);
        }
      }

      activeAndroidProfile = targetProfile;
      devName = targetProfile.modelCode;
      osVer = `${targetOsVerNum}`;
      break;
    }
    case 'ios': {
      let activeModel = deviceModelOverride;
      
      // 1. Determine device model first
      if (!activeModel || activeModel === 'auto') {
        if (osVersionOverride && osVersionOverride !== 'auto') {
          const targetVer = parseInt(osVersionOverride, 10);
          const compModels = getCompatibleIphoneModels(targetVer);
          activeModel = randomize ? pickRandom(compModels) : compModels[0];
        } else {
          const allIphones = Object.keys(IPHONE_OS_MAPPINGS);
          activeModel = randomize ? pickRandom(allIphones) : 'iPhone16,1';
        }
      }

      devName = activeModel;
      const range = getIosDeviceOSRange(devName);

      // 2. Now determine valid iOS version for this model
      let finalIosVer = 17; // default fallback
      if (osVersionOverride && osVersionOverride !== 'auto') {
        const requestedVer = parseInt(osVersionOverride, 10);
        if (requestedVer < range.launch) {
          finalIosVer = range.launch;
        } else if (requestedVer > range.max) {
          finalIosVer = range.max;
        } else {
          finalIosVer = requestedVer;
        }
      } else {
        if (!randomize) {
          finalIosVer = range.max;
        } else {
          finalIosVer = getRandomInt(range.launch, range.max);
          // Skip non-existent iOS 19-25 range
          if (finalIosVer >= 19 && finalIosVer <= 25) {
            finalIosVer = Math.random() > 0.5 ? 26 : 18;
          }
        }
      }

      const iosSubVer = getRealisticIosSubVersion(finalIosVer, randomize);
      osVer = `${finalIosVer}_${iosSubVer}`;
      break;
    }
  }

  // 3. User agent composition
  let ua = '';

  if (os === 'windows') {
    const arch = 'Win64; x64';
    const winVer = '10.0'; // Always use "10.0" for Windows 10 and 11 UA strings due to backwards compatibility
    if (browser === 'chrome') {
      ua = `Mozilla/5.0 (Windows NT ${winVer}; ${arch}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${fullChromeVer} Safari/537.36`;
      browserVer = fullChromeVer.split('.').slice(0, 2).join('.');
    } else if (browser === 'firefox') {
      const loc = settings.locale || 'en-US';
      ua = `Mozilla/5.0 (Windows NT ${winVer}; ${arch}; ${loc}; rv:${fullFirefoxVer}) Gecko/20100101 Firefox/${fullFirefoxVer}`;
      browserVer = fullFirefoxVer;
    } else if (browser === 'edge') {
      const edgeVer = getEdgeVersion(randomize, browserVersionOverride);
      const edgeMajor = parseInt(edgeVer.split('.')[0], 10);
      const matchedChromeVer = getChromeVersion(randomize, edgeMajor.toString());
      ua = `Mozilla/5.0 (Windows NT ${winVer}; ${arch}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${matchedChromeVer} Safari/537.36 Edg/${edgeVer}`;
      browserVer = edgeVer;
    } else if (browser === 'opera') {
      const operaVer = `${parseInt(fullChromeVer.split('.')[0]) - 10}.${getRandomInt(50, 180)}`;
      ua = `Mozilla/5.0 (Windows NT ${winVer}; ${arch}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${fullChromeVer} Safari/537.36 OPR/${operaVer}`;
      browserVer = `${parseInt(fullChromeVer.split('.')[0]) - 10}.0`;
    } else {
      ua = `Mozilla/5.0 (Windows NT ${winVer}; ${arch}) AppleWebKit/${safariWebKit} (KHTML, like Gecko) Version/${safariVer} Safari/604.1`;
      browserVer = safariVer;
    }
  } else if (os === 'macos') {
    if (browser === 'chrome') {
      ua = `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${fullChromeVer} Safari/537.36`;
      browserVer = fullChromeVer.split('.').slice(0, 2).join('.');
    } else if (browser === 'safari') {
      ua = `Mozilla/5.0 (Macintosh; Intel Mac OS X ${osVer}) AppleWebKit/${safariWebKit} (KHTML, like Gecko) Version/${safariVer} Safari/604.1`;
      browserVer = safariVer;
    } else if (browser === 'firefox') {
      const loc = settings.locale || 'en-US';
      ua = `Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:${fullFirefoxVer}; ${loc}) Gecko/20100101 Firefox/${fullFirefoxVer}`;
      browserVer = fullFirefoxVer;
    } else if (browser === 'edge') {
      const edgeVer = getEdgeVersion(randomize, browserVersionOverride);
      const edgeMajor = parseInt(edgeVer.split('.')[0], 10);
      const matchedChromeVer = getChromeVersion(randomize, edgeMajor.toString());
      ua = `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${matchedChromeVer} Safari/537.36 Edg/${edgeVer}`;
      browserVer = edgeVer;
    } else {
      const operaVer = `${parseInt(fullChromeVer.split('.')[0]) - 10}.${getRandomInt(50, 180)}`;
      ua = `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${fullChromeVer} Safari/537.36 OPR/${operaVer}`;
      browserVer = `${parseInt(fullChromeVer.split('.')[0]) - 10}.0`;
    }
  } else if (os === 'linux') {
    if (browser === 'chrome') {
      ua = `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${fullChromeVer} Safari/537.36`;
      browserVer = fullChromeVer.split('.').slice(0, 2).join('.');
    } else if (browser === 'firefox') {
      const loc = settings.locale || 'en-US';
      ua = `Mozilla/5.0 (X11; Linux x86_64; rv:${fullFirefoxVer}; ${loc}) Gecko/20100101 Firefox/${fullFirefoxVer}`;
      browserVer = fullFirefoxVer;
    } else if (browser === 'edge') {
      const edgeVer = getEdgeVersion(randomize, browserVersionOverride);
      const edgeMajor = parseInt(edgeVer.split('.')[0], 10);
      const matchedChromeVer = getChromeVersion(randomize, edgeMajor.toString());
      ua = `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${matchedChromeVer} Safari/537.36 Edg/${edgeVer}`;
      browserVer = edgeVer;
    } else if (browser === 'opera') {
      const operaVer = `${parseInt(fullChromeVer.split('.')[0]) - 10}.${getRandomInt(50, 180)}`;
      ua = `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${fullChromeVer} Safari/537.36 OPR/${operaVer}`;
      browserVer = `${parseInt(fullChromeVer.split('.')[0]) - 10}.0`;
    } else {
      ua = `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/${safariWebKit} (KHTML, like Gecko) Version/${safariVer} Safari/604.1`;
      browserVer = safariVer;
    }
  } else if (os === 'android') {
    let profile = activeAndroidProfile || getAndroidDeviceProfile(devName || 'Pixel 9') || ANDROID_DEVICE_PROFILES['Pixel 9'];
    let osVerNum = parseInt(osVer, 10) || 14;
    let chromeMajor = parseInt(fullChromeVer.split('.')[0], 10) || 151;
    let buildId = generateAndroidBuildId(osVer, profile, randomize);
    activeBuildId = buildId;
    let hints = generateClientHints(browser, 'android', fullChromeVer, osVer, profile);

    // Validate the combination against strict device specs
    let validation = validateDeviceProfileCombination(
      profile,
      osVerNum,
      chromeMajor,
      buildId,
      hints,
      deviceManufacturer,
      deviceModelOverride && deviceModelOverride !== 'auto' ? profile.modelCode : undefined
    );
    if (!validation.isValid) {
      // STRICT RULE: If validation fails, DO NOT replace with another phone model.
      // STOP and return the validation error result.
      throw new Error(validation.reason || 'Compatible profile not available for this combination');
    }

    clientHints = hints;
    const modelToken = profile.uaModel;

    if (browser === 'chrome') {
      ua = `Mozilla/5.0 (Linux; Android ${osVer}; ${modelToken} Build/${buildId}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${fullChromeVer} Mobile Safari/537.36`;
      browserVer = fullChromeVer.split('.').slice(0, 2).join('.');
    } else if (browser === 'firefox') {
      const loc = settings.locale || 'en-US';
      const firefoxMajorMinor = fullFirefoxVer.split('.').slice(0, 2).join('.') || '150.0';
      ua = `Mozilla/5.0 (Android ${osVer}; Mobile; rv:${firefoxMajorMinor}; ${loc}) Gecko/${firefoxMajorMinor} Firefox/${fullFirefoxVer}`;
      browserVer = fullFirefoxVer;
    } else if (browser === 'edge') {
      const edgeVer = getEdgeVersion(randomize, browserVersionOverride);
      const edgeMajor = parseInt(edgeVer.split('.')[0], 10);
      const matchedChromeVer = getChromeVersion(randomize, edgeMajor.toString());
      ua = `Mozilla/5.0 (Linux; Android ${osVer}; ${modelToken} Build/${buildId}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${matchedChromeVer} Mobile Safari/537.36 EdgA/${edgeVer}`;
      browserVer = edgeVer;
    } else if (browser === 'opera') {
      const operaVer = `${parseInt(fullChromeVer.split('.')[0]) - 10}.${getRandomInt(50, 180)}`;
      ua = `Mozilla/5.0 (Linux; Android ${osVer}; ${modelToken} Build/${buildId}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${fullChromeVer} Mobile Safari/537.36 OPR/${operaVer}`;
      browserVer = `${parseInt(fullChromeVer.split('.')[0]) - 10}.0`;
    } else {
      ua = `Mozilla/5.0 (Linux; Android ${osVer}; ${modelToken} Build/${buildId}) AppleWebKit/${safariWebKit} (KHTML, like Gecko) Version/4.0 Chrome/${fullChromeVer} Mobile Safari/604.1`;
      browserVer = '4.0';
    }
  } else if (os === 'ios') {
    const iosStr = osVer.replace(/_/g, '.');
    const iosUaStr = osVer;
    if (browser === 'safari') {
      ua = `Mozilla/5.0 (iPhone; CPU iPhone OS ${iosUaStr} like Mac OS X) AppleWebKit/${safariWebKit} (KHTML, like Gecko) Version/${iosStr} Mobile/15E148 Safari/604.1`;
      browserVer = iosStr;
    } else if (browser === 'chrome') {
      ua = `Mozilla/5.0 (iPhone; CPU iPhone OS ${iosUaStr} like Mac OS X) AppleWebKit/${safariWebKit} (KHTML, like Gecko) CriOS/${fullChromeVer} Mobile/15E148 Safari/604.1`;
      browserVer = fullChromeVer.split('.').slice(0, 2).join('.');
    } else if (browser === 'firefox') {
      ua = `Mozilla/5.0 (iPhone; CPU iPhone OS ${iosUaStr} like Mac OS X) AppleWebKit/${safariWebKit} (KHTML, like Gecko) FxiOS/${fullFirefoxVer} Mobile/15E148 Safari/604.1`;
      browserVer = fullFirefoxVer;
    } else if (browser === 'edge') {
      const edgeVer = getEdgeVersion(randomize, browserVersionOverride);
      ua = `Mozilla/5.0 (iPhone; CPU iPhone OS ${iosUaStr} like Mac OS X) AppleWebKit/${safariWebKit} (KHTML, like Gecko) EdgiOS/${edgeVer} Mobile/15E148 Safari/604.1`;
      browserVer = edgeVer;
    } else {
      ua = `Mozilla/5.0 (iPhone; CPU iPhone OS ${iosUaStr} like Mac OS X) AppleWebKit/${safariWebKit} (KHTML, like Gecko) OPT/${fullChromeVer} Mobile/15E148 Safari/604.1`;
      browserVer = fullChromeVer.split('.').slice(0, 2).join('.');
    }
  }

  if (socialMedia && socialMedia !== 'none') {
    const locale_underscore = settings.locale ? settings.locale.replace('-', '_') : 'en_US';
    const profile = activeAndroidProfile
      ? {
          brand: activeAndroidProfile.manufacturer,
          model: activeAndroidProfile.modelCode,
          readable_name: activeAndroidProfile.marketingName.replace(/\s*\(Alt\)/gi, '').trim(),
          codename: activeAndroidProfile.codename,
          chipset: activeAndroidProfile.chipset,
          dpi: activeAndroidProfile.dpi,
          width: activeAndroidProfile.width,
          height: activeAndroidProfile.height,
          density_scale: activeAndroidProfile.density_scale,
          build_id: activeAndroidProfile.buildPatterns[0] || 'UP1A.231005.007'
        }
      : getDeviceHardwareProfile(devName || 'Pixel 9');
    const apiLevel = getApiLevel(osVer);
    
    // Hash-based IG build ID generator to keep it realistic and consistent
    const getIgBuildId = (modelStr: string): string => {
      let hash = 0;
      for (let i = 0; i < modelStr.length; i++) {
        hash = (hash << 5) - hash + modelStr.charCodeAt(i);
        hash |= 0;
      }
      const positive = Math.abs(hash);
      return (positive % 900000000 + 100000000).toString();
    };
    const igBuildId = getIgBuildId(profile.model);

    switch (socialMedia) {
      case 'facebook':
        if (os === 'android') {
          // Format as Android System WebView for Facebook App:
          // Android WebView requires '; wv' in the platform section and 'Version/4.0' before 'Chrome/...'.
          // Without '; wv' and 'Version/4.0', device detection engines (51Degrees, DeviceAtlas, etc.)
          // classify the user agent as standalone Chrome Mobile instead of Facebook for Android.
          if (!ua.includes('AppleWebKit/537.36')) {
            const modelToken = profile.model;
            ua = `Mozilla/5.0 (Linux; Android ${osVer}; ${modelToken} Build/${activeBuildId || 'AP4A.240902.080'}; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/${fullChromeVer} Mobile Safari/537.36`;
          } else {
            if (!ua.includes('; wv')) {
              ua = ua.replace(/(Build\/[^;\)]+)/, '$1; wv');
            }
            if (!ua.includes('Version/4.0')) {
              ua = ua.replace(/(AppleWebKit\/[0-9.]+\s+\(KHTML,\s+like\s+Gecko\)\s+)(Chrome\/)/, '$1Version/4.0 $2');
            }
          }
          const androidVer = parseInt(osVer, 10) || 12;
          const { fbav, fbbv } = generateAndroidFacebookVersions(androidVer, randomize);
          const cleanMarketingName = (profile.readable_name || profile.model).replace(/\s*\(Alt\)/gi, '').trim();
          ua += ` [FB_IAB/FB4A;FBAV/${fbav};FBBV/${fbbv};FBAN/FB4A;FBDV/${profile.model};FBMD/${cleanMarketingName};FBSN/Android;FBSV/${osVer};FBSS/${profile.density_scale};FBID/phone;FBLC/${locale_underscore};FBOP/1]`;
        } else if (os === 'ios') {
          const iosVersion = osVer.replace(/_/g, '.');
          const iosUaVer = osVer.includes('_') ? osVer : osVer.replace(/\./g, '_');
          const hw = getIosHardwareIdAndScale(osVer, devName);
          const iosMajor = parseInt(osVer.split('_')[0].split('.')[0], 10) || 17;
          const iosMinor = parseInt(osVer.split('_')[1] || osVer.split('.')[1] || '0', 10);
          const { fbav, fbbv } = generateFacebookVersions(iosMajor, iosMinor, randomize, iosVersion);
          
          // Official iOS Facebook In-App Browser (WKWebView) format:
          // WKWebView omits standalone Safari/604.1 and Version/X.X tokens and uses Mobile/15E148 with FB tags and FBOP/5
          ua = `Mozilla/5.0 (iPhone; CPU iPhone OS ${iosUaVer} like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FB_IAB/FB4A;FBAV/${fbav};FBBV/${fbbv};FBAN/FBIOS;FBDV/${hw.hardwareId};FBMD/iPhone;FBSN/iOS;FBSV/${iosVersion};FBSS/${hw.scale};FBID/phone;FBLC/${locale_underscore};FBOP/5]`;
          browserVer = fbav;
        } else {
          const { fbav, fbbv } = generateFacebookVersions(17, 0, randomize, "17.0.0");
          ua += ` [FB_IAB/FB4A;FBAV/${fbav};FBBV/${fbbv};FBLC/${locale_underscore};]`;
        }
        break;
      case 'instagram':
        if (os === 'android') {
          ua += ` Instagram 320.0.0.30.112 Android (${apiLevel}/${osVer}; ${profile.dpi}dpi; ${profile.width}x${profile.height}; ${profile.brand.toLowerCase()}; ${profile.model}; ${profile.codename}; ${profile.chipset}; ${locale_underscore}; ${igBuildId})`;
        } else if (os === 'ios') {
          ua += ` Instagram 320.0.0.30.112 (iPhone; iOS ${osVer.replace(/_/g, '_')}; ${locale_underscore}; en-US; scale=3.00; ${profile.width}x${profile.height})`;
        } else {
          ua += ` Instagram 320.0.0.30.112`;
        }
        break;
      case 'twitter':
        if (os === 'android') {
          ua += ` TwitterAndroid`;
        } else if (os === 'ios') {
          ua += ` Twitter for iPhone/11.67`;
        } else {
          ua += ` Twitter/11.67`;
        }
        break;
      case 'snapchat':
        if (os === 'android') {
          ua += ` Snapchat/13.17.0.42 (${profile.model}; Android ${osVer}#5203b0-96602e#${apiLevel}; gzip; ${profile.codename};)`;
        } else if (os === 'ios') {
          ua += ` Snapchat/13.17.0.42 (like Safari/${safariWebKit}, iphonedock)`;
        } else {
          ua += ` Snapchat/13.17.0.42 (gzip)`;
        }
        break;
      case 'linkedin':
        if (os === 'ios') {
          ua += ` [LinkedInApp]/9.30.1317`;
        } else if (os === 'android') {
          ua += ` [LinkedInApp]/9.30.1317`;
        } else {
          ua += ` [LinkedInApp]/9.30.1317`;
        }
        break;
      default:
        // Fallback for custom/unsupported apps
        ua += ` [${socialMedia.toUpperCase()}/1.0]`;
        break;
    }
  }

  if (!clientHints) {
    clientHints = generateClientHints(browser, os, fullChromeVer, osVer);
  }

  return {
    userAgent: ua,
    browserVer,
    osVer,
    devName,
    clientHints
  };
}

export function generateUserAgentsBulk(
  browser: BrowserType | string,
  os: OSType | string,
  deviceManufacturer: string = 'Pixel',
  density: number = 125,
  randomize: boolean = true,
  settings: EngineSettings,
  browserVersionOverride?: string,
  osVersionOverride?: string,
  deviceModelOverride?: string,
  socialMedia?: string,
  iosModelOverride?: string
): UserAgentItem[] {
  const list: UserAgentItem[] = [];
  const now = Date.now();

  const browsers = typeof browser === 'string'
    ? browser.split(',').map(b => b.trim() as BrowserType).filter(Boolean)
    : [browser];

  const oss = typeof os === 'string'
    ? os.split(',').map(o => o.trim() as OSType).filter(Boolean)
    : [os];

  const socialMediaApps = socialMedia && socialMedia !== 'none'
    ? socialMedia.split(',').map(s => s.trim()).filter(Boolean)
    : [];

  // Build the combined pool of all available models for the selected brands
  const brands = deviceManufacturer.split(',').map(b => b.trim()).filter(Boolean);
  const modelPool: { brand: string; model: string }[] = [];
  for (const b of brands) {
    const models = DEVICE_MODELS[b];
    if (models) {
      for (const m of models) {
        modelPool.push({ brand: b, model: m });
      }
    }
  }

  // Fallback to Pixel if empty
  if (modelPool.length === 0) {
    const models = DEVICE_MODELS['Pixel'] || [];
    for (const m of models) {
      modelPool.push({ brand: 'Pixel', model: m });
    }
  }

  // If Android is in the target OS list:
  if (oss.includes('android')) {
    // 1. If a specific device model is selected, validate it strictly
    if (deviceModelOverride && deviceModelOverride !== 'auto') {
      const val = validateSpecificDeviceCombination(
        deviceModelOverride,
        deviceManufacturer,
        osVersionOverride,
        browserVersionOverride
      );
      if (!val.isValid) {
        throw new Error(val.reason || 'Compatible profile not available for this combination');
      }
    } else {
      // 2. Random mode: filter modelPool to strictly compatible models
      if (osVersionOverride && osVersionOverride !== 'auto') {
        const reqVer = parseInt(osVersionOverride, 10);
        const compatiblePool = modelPool.filter(item => {
          const p = getAndroidDeviceProfile(item.model);
          return p ? p.androidVersions.includes(reqVer) : false;
        });
        if (compatiblePool.length === 0) {
          throw new Error(`Compatible profile not available for this combination: No device model supports Android ${osVersionOverride} in the selected manufacturers.`);
        }
        modelPool.length = 0;
        modelPool.push(...compatiblePool);
      }

      const browserVersionPool = parseBrowserVersionList(browserVersionOverride);
      if (browserVersionPool.length > 0) {
        const reqChromes = browserVersionPool
          .map(v => parseInt(v.split('.')[0], 10))
          .filter(n => !isNaN(n));
        if (reqChromes.length > 0) {
          const compatiblePool = modelPool.filter(item => {
            const p = getAndroidDeviceProfile(item.model);
            if (!p) return false;
            const minChrome = Math.min(...p.chromeVersions);
            return reqChromes.some(reqChrome => p.chromeVersions.includes(reqChrome) || reqChrome >= minChrome);
          });
          if (compatiblePool.length === 0) {
            throw new Error(`Compatible profile not available for this combination: No device model supports Chrome ${reqChromes.join(', ')} in the selected manufacturers.`);
          }
          modelPool.length = 0;
          modelPool.push(...compatiblePool);
        }
      }
    }
  }

  // Shuffle the pool to ensure fully random selection with no duplicates
  let shuffledPool = [...modelPool];
  if (randomize) {
    for (let i = shuffledPool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffledPool[i], shuffledPool[j]] = [shuffledPool[j], shuffledPool[i]];
    }
  }

  const browserVersionPool = parseBrowserVersionList(browserVersionOverride);

  for (let i = 0; i < density; i++) {
    const activeBrowser = browsers[i % browsers.length] || 'chrome';
    const activeOS = oss[i % oss.length] || 'windows';
    const activeSocialMedia = socialMediaApps.length > 0
      ? socialMediaApps[i % socialMediaApps.length]
      : undefined;

    const activeBrowserVersionOverride = browserVersionPool.length > 0
      ? (randomize ? pickRandom(browserVersionPool) : browserVersionPool[i % browserVersionPool.length])
      : browserVersionOverride;

    let currentModelOverride = deviceModelOverride;
    if (activeOS === 'android') {
      if (!deviceModelOverride || deviceModelOverride === 'auto') {
        const poolIndex = i % shuffledPool.length;
        // Reshuffle on wrap-around for maximum entropy if randomized
        if (i > 0 && poolIndex === 0 && randomize) {
          for (let s = shuffledPool.length - 1; s > 0; s--) {
            const j = Math.floor(Math.random() * (s + 1));
            [shuffledPool[s], shuffledPool[j]] = [shuffledPool[j], shuffledPool[s]];
          }
        }
        currentModelOverride = shuffledPool[poolIndex].model;
      }
    } else if (activeOS === 'ios') {
      currentModelOverride = iosModelOverride || 'auto';
    }

    // Generate strictly with the chosen specifications
    const { userAgent, browserVer, osVer, devName, clientHints } = generateSingleUserAgent(
      activeBrowser,
      activeOS,
      deviceManufacturer,
      randomize,
      settings,
      activeBrowserVersionOverride,
      osVersionOverride,
      currentModelOverride,
      activeSocialMedia
    );

    const browserLabel = activeBrowser.charAt(0).toUpperCase() + activeBrowser.slice(1);
    const osLabel = activeOS === 'macos' ? 'macOS' : activeOS === 'ios' ? 'iOS' : activeOS.charAt(0).toUpperCase() + activeOS.slice(1);

    list.push({
      id: `${now}-${i}-${Math.random().toString(36).substr(2, 9)}`,
      userAgent,
      browser: activeBrowser,
      browserVersion: `${browserLabel} ${browserVer}`,
      os: activeOS,
      osVersion: activeOS === 'android' ? `${osLabel} ${osVer} (${devName || 'Device'})` : `${osLabel} ${osVer.replace(/_/g, '.')}`,
      device: devName,
      timestamp: now - i * 1000,
      starred: false,
      locale: settings.locale,
      socialMedia: activeSocialMedia && activeSocialMedia !== 'none' ? activeSocialMedia : undefined,
      clientHints
    });
  }

  return list;
}

export function getInitialSettings(): EngineSettings {
  return {
    chromeMinVersion: 155,
    chromeMaxVersion: 157,
    firefoxMinVersion: 149,
    firefoxMaxVersion: 152,
    safariMinVersion: 12,
    safariMaxVersion: 18,
    locale: 'en-US',
    includeLayoutEngine: true
  };
}

export function exportToCSV(items: UserAgentItem[]): string {
  const headers = ['ID', 'User-Agent String', 'Browser Profile', 'Operating System', 'Device Model', 'Generated At'];
  const rows = items.map(item => [
    item.id,
    `"${item.userAgent.replace(/"/g, '""')}"`,
    `"${item.browserVersion}"`,
    `"${item.osVersion}"`,
    item.device ? `"${item.device}"` : 'N/A',
    new Date(item.timestamp).toISOString()
  ]);

  return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
}
