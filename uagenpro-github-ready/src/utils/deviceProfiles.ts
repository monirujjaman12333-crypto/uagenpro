/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ClientHintsData, BrowserType, OSType } from '../types';

export interface AndroidDeviceProfile {
  manufacturer: 'Google' | 'Samsung' | 'OnePlus' | 'Nothing' | 'Xiaomi' | 'Sony';
  modelCode: string;
  marketingName: string;
  androidVersions: number[];
  chromeVersions: number[];
  deviceType: 'mobile' | 'tablet';
  uaModel: string;
  uaChModel: string;
  buildPatterns: string[];
  codename: string;
  chipset: string;
  dpi: number;
  width: number;
  height: number;
  density_scale: string;
}

export const COMMON_CHROMIUM_VERSIONS = [149, 150, 151];

export const ANDROID_DEVICE_PROFILES: Record<string, AndroidDeviceProfile> = {
  // ==========================================
  // GOOGLE PIXEL
  // ==========================================
  'Pixel 10 Pro XL': {
    manufacturer: 'Google',
    modelCode: 'Pixel 10 Pro XL',
    marketingName: 'Pixel 10 Pro XL',
    androidVersions: [16],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'Pixel 10 Pro XL',
    uaChModel: 'Pixel 10 Pro XL',
    buildPatterns: ['BP2A', 'BP1A'],
    codename: 'beast',
    chipset: 'google_tensor_g5',
    dpi: 530,
    width: 1280,
    height: 2856,
    density_scale: '3.3'
  },
  'Pixel 10 Pro': {
    manufacturer: 'Google',
    modelCode: 'Pixel 10 Pro',
    marketingName: 'Pixel 10 Pro',
    androidVersions: [16],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'Pixel 10 Pro',
    uaChModel: 'Pixel 10 Pro',
    buildPatterns: ['BP2A', 'BP1A'],
    codename: 'pro',
    chipset: 'google_tensor_g5',
    dpi: 490,
    width: 1344,
    height: 2992,
    density_scale: '3.1'
  },
  'Pixel 10': {
    manufacturer: 'Google',
    modelCode: 'Pixel 10',
    marketingName: 'Pixel 10',
    androidVersions: [16],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'Pixel 10',
    uaChModel: 'Pixel 10',
    buildPatterns: ['BP2A', 'BP1A'],
    codename: 'base',
    chipset: 'google_tensor_g5',
    dpi: 420,
    width: 1080,
    height: 2424,
    density_scale: '2.6'
  },
  'Pixel 9 Pro Fold': {
    manufacturer: 'Google',
    modelCode: 'Pixel 9 Pro Fold',
    marketingName: 'Pixel 9 Pro Fold',
    androidVersions: [14, 15, 16],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'Pixel 9 Pro Fold',
    uaChModel: 'Pixel 9 Pro Fold',
    buildPatterns: ['AP4A', 'AP3A', 'AP2A', 'AP1A', 'UQ1A', 'UP1A'],
    codename: 'comet',
    chipset: 'google_tensor_g4',
    dpi: 380,
    width: 1840,
    height: 2208,
    density_scale: '2.4'
  },
  'Pixel 9 Pro XL': {
    manufacturer: 'Google',
    modelCode: 'Pixel 9 Pro XL',
    marketingName: 'Pixel 9 Pro XL',
    androidVersions: [14, 15, 16],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'Pixel 9 Pro XL',
    uaChModel: 'Pixel 9 Pro XL',
    buildPatterns: ['AP4A', 'AP3A', 'AP2A', 'AP1A', 'UQ1A', 'UP1A'],
    codename: 'komodo',
    chipset: 'google_tensor_g4',
    dpi: 530,
    width: 1280,
    height: 2856,
    density_scale: '3.3'
  },
  'Pixel 9 Pro': {
    manufacturer: 'Google',
    modelCode: 'Pixel 9 Pro',
    marketingName: 'Pixel 9 Pro',
    androidVersions: [14, 15, 16],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'Pixel 9 Pro',
    uaChModel: 'Pixel 9 Pro',
    buildPatterns: ['AP4A', 'AP3A', 'AP2A', 'AP1A', 'UQ1A', 'UP1A'],
    codename: 'caiman',
    chipset: 'google_tensor_g4',
    dpi: 490,
    width: 1344,
    height: 2992,
    density_scale: '3.1'
  },
  'Pixel 9': {
    manufacturer: 'Google',
    modelCode: 'Pixel 9',
    marketingName: 'Pixel 9',
    androidVersions: [14, 15, 16],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'Pixel 9',
    uaChModel: 'Pixel 9',
    buildPatterns: ['AP4A', 'AP3A', 'AP2A', 'AP1A', 'UQ1A', 'UP1A'],
    codename: 'tokay',
    chipset: 'google_tensor_g4',
    dpi: 420,
    width: 1080,
    height: 2424,
    density_scale: '2.6'
  },
  'Pixel 8a': {
    manufacturer: 'Google',
    modelCode: 'Pixel 8a',
    marketingName: 'Pixel 8a',
    androidVersions: [14, 15, 16],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'Pixel 8a',
    uaChModel: 'Pixel 8a',
    buildPatterns: ['AP4A', 'AP3A', 'AP2A', 'AP1A', 'UQ1A', 'UP1A'],
    codename: 'akita',
    chipset: 'google_tensor_g3',
    dpi: 420,
    width: 1080,
    height: 2400,
    density_scale: '2.6'
  },
  'Pixel 8 Pro': {
    manufacturer: 'Google',
    modelCode: 'Pixel 8 Pro',
    marketingName: 'Pixel 8 Pro',
    androidVersions: [14, 15, 16],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'Pixel 8 Pro',
    uaChModel: 'Pixel 8 Pro',
    buildPatterns: ['AP4A', 'AP3A', 'AP2A', 'AP1A', 'UQ1A', 'UP1A'],
    codename: 'husky',
    chipset: 'google_tensor_g3',
    dpi: 490,
    width: 1344,
    height: 2992,
    density_scale: '3.1'
  },
  'Pixel 7 Pro': {
    manufacturer: 'Google',
    modelCode: 'Pixel 7 Pro',
    marketingName: 'Pixel 7 Pro',
    androidVersions: [13, 14, 15, 16],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'Pixel 7 Pro',
    uaChModel: 'Pixel 7 Pro',
    buildPatterns: ['AP4A', 'UP1A', 'TQ3A', 'TQ2A', 'TD1A'],
    codename: 'cheetah',
    chipset: 'google_tensor_g2',
    dpi: 512,
    width: 1440,
    height: 3120,
    density_scale: '3.2'
  },
  'Pixel 7': {
    manufacturer: 'Google',
    modelCode: 'Pixel 7',
    marketingName: 'Pixel 7',
    androidVersions: [13, 14, 15, 16],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'Pixel 7',
    uaChModel: 'Pixel 7',
    buildPatterns: ['AP4A', 'UP1A', 'TQ3A', 'TD1A'],
    codename: 'panther',
    chipset: 'google_tensor_g2',
    dpi: 420,
    width: 1080,
    height: 2400,
    density_scale: '2.6'
  },
  'Pixel Fold': {
    manufacturer: 'Google',
    modelCode: 'Pixel Fold',
    marketingName: 'Pixel Fold',
    androidVersions: [13, 14, 15, 16],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'Pixel Fold',
    uaChModel: 'Pixel Fold',
    buildPatterns: ['AP4A', 'UP1A', 'TQ3A'],
    codename: 'felix',
    chipset: 'google_tensor_g2',
    dpi: 380,
    width: 1840,
    height: 2208,
    density_scale: '2.4'
  },
  'Pixel 6a': {
    manufacturer: 'Google',
    modelCode: 'Pixel 6a',
    marketingName: 'Pixel 6a',
    androidVersions: [12, 13, 14, 15],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'Pixel 6a',
    uaChModel: 'Pixel 6a',
    buildPatterns: ['AP4A', 'UP1A', 'TQ3A', 'SD2A'],
    codename: 'bluejay',
    chipset: 'google_tensor',
    dpi: 420,
    width: 1080,
    height: 2400,
    density_scale: '2.6'
  },
  'Pixel 6 Pro': {
    manufacturer: 'Google',
    modelCode: 'Pixel 6 Pro',
    marketingName: 'Pixel 6 Pro',
    androidVersions: [12, 13, 14, 15],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'Pixel 6 Pro',
    uaChModel: 'Pixel 6 Pro',
    buildPatterns: ['AP4A', 'UP1A', 'TQ3A', 'SD2A'],
    codename: 'raven',
    chipset: 'google_tensor',
    dpi: 512,
    width: 1440,
    height: 3120,
    density_scale: '3.2'
  },

  // ==========================================
  // SAMSUNG GALAXY
  // ==========================================
  'SM-S938B': {
    manufacturer: 'Samsung',
    modelCode: 'SM-S938B',
    marketingName: 'Galaxy S25 Ultra',
    androidVersions: [15, 16],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'SM-S938B',
    uaChModel: 'SM-S938B',
    buildPatterns: ['AP4A', 'BP1A'],
    codename: 'e3q',
    chipset: 'qcom',
    dpi: 500,
    width: 1440,
    height: 3120,
    density_scale: '3.1'
  },
  'SM-S936B': {
    manufacturer: 'Samsung',
    modelCode: 'SM-S936B',
    marketingName: 'Galaxy S25+',
    androidVersions: [15, 16],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'SM-S936B',
    uaChModel: 'SM-S936B',
    buildPatterns: ['AP4A', 'BP1A'],
    codename: 'e2q',
    chipset: 'qcom',
    dpi: 500,
    width: 1440,
    height: 3120,
    density_scale: '3.1'
  },
  'SM-S931B': {
    manufacturer: 'Samsung',
    modelCode: 'SM-S931B',
    marketingName: 'Galaxy S25',
    androidVersions: [15, 16],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'SM-S931B',
    uaChModel: 'SM-S931B',
    buildPatterns: ['AP4A', 'BP1A'],
    codename: 'e1q',
    chipset: 'exynos2500',
    dpi: 420,
    width: 1080,
    height: 2340,
    density_scale: '2.6'
  },
  'SM-S928B': {
    manufacturer: 'Samsung',
    modelCode: 'SM-S928B',
    marketingName: 'Galaxy S24 Ultra',
    androidVersions: [14, 15, 16],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'SM-S928B',
    uaChModel: 'SM-S928B',
    buildPatterns: ['UP1A', 'AP4A', 'BP1A'],
    codename: 'eureka',
    chipset: 'qcom',
    dpi: 500,
    width: 1440,
    height: 3120,
    density_scale: '3.1'
  },
  'SM-S921B': {
    manufacturer: 'Samsung',
    modelCode: 'SM-S921B',
    marketingName: 'Galaxy S24',
    androidVersions: [14, 15, 16],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'SM-S921B',
    uaChModel: 'SM-S921B',
    buildPatterns: ['UP1A', 'AP4A', 'BP1A'],
    codename: 'e1q',
    chipset: 'exynos2400',
    dpi: 420,
    width: 1080,
    height: 2340,
    density_scale: '2.6'
  },
  'SM-F956B': {
    manufacturer: 'Samsung',
    modelCode: 'SM-F956B',
    marketingName: 'Galaxy Z Fold 6',
    androidVersions: [14, 15, 16],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'SM-F956B',
    uaChModel: 'SM-F956B',
    buildPatterns: ['UP1A', 'AP4A'],
    codename: 'q6',
    chipset: 'qcom',
    dpi: 374,
    width: 1856,
    height: 2160,
    density_scale: '2.3'
  },
  'SM-F741B': {
    manufacturer: 'Samsung',
    modelCode: 'SM-F741B',
    marketingName: 'Galaxy Z Flip 6',
    androidVersions: [14, 15, 16],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'SM-F741B',
    uaChModel: 'SM-F741B',
    buildPatterns: ['UP1A', 'AP4A'],
    codename: 'b6',
    chipset: 'qcom',
    dpi: 425,
    width: 1080,
    height: 2640,
    density_scale: '2.6'
  },
  'SM-S918B': {
    manufacturer: 'Samsung',
    modelCode: 'SM-S918B',
    marketingName: 'Galaxy S23 Ultra',
    androidVersions: [13, 14, 15, 16],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'SM-S918B',
    uaChModel: 'SM-S918B',
    buildPatterns: ['TP1A', 'UP1A', 'AP4A'],
    codename: 'dm3q',
    chipset: 'qcom',
    dpi: 500,
    width: 1440,
    height: 3088,
    density_scale: '3.1'
  },
  'SM-S908B': {
    manufacturer: 'Samsung',
    modelCode: 'SM-S908B',
    marketingName: 'Galaxy S22 Ultra',
    androidVersions: [12, 13, 14, 15, 16],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'SM-S908B',
    uaChModel: 'SM-S908B',
    buildPatterns: ['SP1A', 'TP1A', 'UP1A', 'AP4A'],
    codename: 'rainbow',
    chipset: 'qcom',
    dpi: 500,
    width: 1440,
    height: 3088,
    density_scale: '3.1'
  },
  'SM-A556B': {
    manufacturer: 'Samsung',
    modelCode: 'SM-A556B',
    marketingName: 'Galaxy A55',
    androidVersions: [14, 15, 16],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'SM-A556B',
    uaChModel: 'SM-A556B',
    buildPatterns: ['UP1A', 'AP4A'],
    codename: 'a55x',
    chipset: 'exynos1480',
    dpi: 390,
    width: 1080,
    height: 2340,
    density_scale: '2.4'
  },
  'SM-A546B': {
    manufacturer: 'Samsung',
    modelCode: 'SM-A546B',
    marketingName: 'Galaxy A54 5G',
    androidVersions: [13, 14, 15, 16],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'SM-A546B',
    uaChModel: 'SM-A546B',
    buildPatterns: ['TP1A', 'UP1A', 'AP4A'],
    codename: 'a54x',
    chipset: 'exynos1380',
    dpi: 405,
    width: 1080,
    height: 2340,
    density_scale: '2.5'
  },
  'SM-A356B': {
    manufacturer: 'Samsung',
    modelCode: 'SM-A356B',
    marketingName: 'Galaxy A35',
    androidVersions: [14, 15, 16],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'SM-A356B',
    uaChModel: 'SM-A356B',
    buildPatterns: ['UP1A', 'AP4A'],
    codename: 'a35x',
    chipset: 'exynos1380',
    dpi: 390,
    width: 1080,
    height: 2340,
    density_scale: '2.4'
  },
  'SM-A346B': {
    manufacturer: 'Samsung',
    modelCode: 'SM-A346B',
    marketingName: 'Galaxy A34 5G',
    androidVersions: [13, 14, 15, 16],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'SM-A346B',
    uaChModel: 'SM-A346B',
    buildPatterns: ['TP1A', 'UP1A', 'AP4A'],
    codename: 'a34x',
    chipset: 'mtk6877',
    dpi: 390,
    width: 1080,
    height: 2340,
    density_scale: '2.4'
  },
  'SM-G998B': {
    manufacturer: 'Samsung',
    modelCode: 'SM-G998B',
    marketingName: 'Galaxy S21 Ultra',
    androidVersions: [11, 12, 13, 14, 15],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'SM-G998B',
    uaChModel: 'SM-G998B',
    buildPatterns: ['RP1A', 'SP1A', 'TP1A', 'UP1A'],
    codename: 'o1s',
    chipset: 'exynos2100',
    dpi: 515,
    width: 1440,
    height: 3200,
    density_scale: '3.2'
  },
  'SM-N986B': {
    manufacturer: 'Samsung',
    modelCode: 'SM-N986B',
    marketingName: 'Galaxy Note 20 Ultra',
    androidVersions: [10, 11, 12, 13],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'SM-N986B',
    uaChModel: 'SM-N986B',
    buildPatterns: ['QP1A', 'RP1A', 'SP1A', 'TP1A'],
    codename: 'canvas',
    chipset: 'exynos990',
    dpi: 496,
    width: 1440,
    height: 3088,
    density_scale: '3.1'
  },

  // ==========================================
  // ONEPLUS
  // ==========================================
  'CPH2573': {
    manufacturer: 'OnePlus',
    modelCode: 'CPH2573',
    marketingName: 'OnePlus 12',
    androidVersions: [14, 15, 16],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'CPH2573',
    uaChModel: 'CPH2573',
    buildPatterns: ['UP1A', 'UKQ1', 'AP4A'],
    codename: 'oneplus12',
    chipset: 'qcom',
    dpi: 510,
    width: 1440,
    height: 3168,
    density_scale: '3.2'
  },
  'CPH2581': {
    manufacturer: 'OnePlus',
    modelCode: 'CPH2581',
    marketingName: 'OnePlus 12R',
    androidVersions: [14, 15, 16],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'CPH2581',
    uaChModel: 'CPH2581',
    buildPatterns: ['UP1A', 'UKQ1', 'AP4A'],
    codename: 'oneplus12r',
    chipset: 'qcom',
    dpi: 450,
    width: 1264,
    height: 2780,
    density_scale: '2.8'
  },
  'CPH2447': {
    manufacturer: 'OnePlus',
    modelCode: 'CPH2447',
    marketingName: 'OnePlus 11',
    androidVersions: [13, 14, 15, 16],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'CPH2447',
    uaChModel: 'CPH2447',
    buildPatterns: ['TP1A', 'UP1A', 'AP4A'],
    codename: 'oneplus11',
    chipset: 'qcom',
    dpi: 525,
    width: 1440,
    height: 3216,
    density_scale: '3.3'
  },
  'CPH2449': {
    manufacturer: 'OnePlus',
    modelCode: 'CPH2449',
    marketingName: 'OnePlus 11',
    androidVersions: [13, 14, 15, 16],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'CPH2449',
    uaChModel: 'CPH2449',
    buildPatterns: ['TP1A', 'UP1A', 'AP4A'],
    codename: 'oneplus11',
    chipset: 'qcom',
    dpi: 525,
    width: 1440,
    height: 3216,
    density_scale: '3.3'
  },
  'NE2213': {
    manufacturer: 'OnePlus',
    modelCode: 'NE2213',
    marketingName: 'OnePlus 10 Pro',
    androidVersions: [12, 13, 14, 15],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'NE2213',
    uaChModel: 'NE2213',
    buildPatterns: ['SKQ1', 'TP1A', 'UP1A'],
    codename: 'oneplus10pro',
    chipset: 'qcom',
    dpi: 525,
    width: 1440,
    height: 3216,
    density_scale: '3.3'
  },
  'CPH2309': {
    manufacturer: 'OnePlus',
    modelCode: 'CPH2309',
    marketingName: 'OnePlus 10 Pro',
    androidVersions: [12, 13, 14, 15],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'CPH2309',
    uaChModel: 'CPH2309',
    buildPatterns: ['SKQ1', 'TP1A', 'UP1A'],
    codename: 'oneplus10pro',
    chipset: 'qcom',
    dpi: 525,
    width: 1440,
    height: 3216,
    density_scale: '3.3'
  },
  'CPH2493': {
    manufacturer: 'OnePlus',
    modelCode: 'CPH2493',
    marketingName: 'OnePlus Nord 3',
    androidVersions: [13, 14, 15, 16],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'CPH2493',
    uaChModel: 'CPH2493',
    buildPatterns: ['TP1A', 'UP1A', 'AP4A'],
    codename: 'opnord3',
    chipset: 'mtk9000',
    dpi: 450,
    width: 1240,
    height: 2772,
    density_scale: '2.8'
  },
  'CPH2201': {
    manufacturer: 'OnePlus',
    modelCode: 'CPH2201',
    marketingName: 'OnePlus Nord 2',
    androidVersions: [11, 12, 13],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'CPH2201',
    uaChModel: 'CPH2201',
    buildPatterns: ['RP1A', 'SP1A', 'TP1A'],
    codename: 'opnord2',
    chipset: 'mtk1200',
    dpi: 410,
    width: 1080,
    height: 2400,
    density_scale: '2.6'
  },
  'KB2001': {
    manufacturer: 'OnePlus',
    modelCode: 'KB2001',
    marketingName: 'OnePlus 8T',
    androidVersions: [11, 12, 13, 14],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'KB2001',
    uaChModel: 'KB2001',
    buildPatterns: ['RP1A', 'RKQ1', 'SKQ1', 'TP1A', 'UP1A'],
    codename: 'kebab',
    chipset: 'qcom',
    dpi: 402,
    width: 1080,
    height: 2400,
    density_scale: '2.6'
  },

  // ==========================================
  // NOTHING PHONE
  // ==========================================
  'Nothing Phone (2)': {
    manufacturer: 'Nothing',
    modelCode: 'Nothing Phone (2)',
    marketingName: 'Nothing Phone (2)',
    androidVersions: [13, 14, 15, 16],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'Nothing Phone (2)',
    uaChModel: 'Nothing Phone (2)',
    buildPatterns: ['TP1A', 'UP1A', 'AP4A'],
    codename: 'Pong',
    chipset: 'qcom',
    dpi: 394,
    width: 1080,
    height: 2412,
    density_scale: '2.5'
  },

  // ==========================================
  // XIAOMI / REDMI / POCO
  // ==========================================
  '24069PC21G': {
    manufacturer: 'Xiaomi',
    modelCode: '24069PC21G',
    marketingName: 'POCO F6',
    androidVersions: [14, 15, 16],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: '24069PC21G',
    uaChModel: '24069PC21G',
    buildPatterns: ['UKQ1', 'UP1A', 'AP4A'],
    codename: 'peridot',
    chipset: 'qcom',
    dpi: 446,
    width: 1220,
    height: 2712,
    density_scale: '2.8'
  },
  '23127PN0CG': {
    manufacturer: 'Xiaomi',
    modelCode: '23127PN0CG',
    marketingName: 'Xiaomi 14',
    androidVersions: [14, 15, 16],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: '23127PN0CG',
    uaChModel: '23127PN0CG',
    buildPatterns: ['UKQ1', 'UP1A', 'AP4A'],
    codename: 'houji',
    chipset: 'qcom',
    dpi: 460,
    width: 1200,
    height: 2670,
    density_scale: '2.9'
  },
  '23127PN0CC': {
    manufacturer: 'Xiaomi',
    modelCode: '23127PN0CC',
    marketingName: 'Xiaomi 14 Pro',
    androidVersions: [14, 15, 16],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: '23127PN0CC',
    uaChModel: '23127PN0CC',
    buildPatterns: ['UKQ1', 'UP1A', 'AP4A'],
    codename: 'houji',
    chipset: 'qcom',
    dpi: 460,
    width: 1200,
    height: 2670,
    density_scale: '2.9'
  },
  '2312CRAD3C': {
    manufacturer: 'Xiaomi',
    modelCode: '2312CRAD3C',
    marketingName: 'Redmi Note 13 Pro',
    androidVersions: [13, 14, 15, 16],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: '2312CRAD3C',
    uaChModel: '2312CRAD3C',
    buildPatterns: ['TKQ1', 'UKQ1', 'UP1A'],
    codename: 'garnet',
    chipset: 'qcom',
    dpi: 446,
    width: 1220,
    height: 2712,
    density_scale: '2.8'
  },
  '2210132G': {
    manufacturer: 'Xiaomi',
    modelCode: '2210132G',
    marketingName: 'Xiaomi 13 Pro',
    androidVersions: [12, 13, 14, 15],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: '2210132G',
    uaChModel: '2210132G',
    buildPatterns: ['SKQ1', 'TKQ1', 'UKQ1', 'UP1A'],
    codename: 'diting',
    chipset: 'qcom',
    dpi: 446,
    width: 1220,
    height: 2712,
    density_scale: '2.8'
  },
  '23076RA4RG': {
    manufacturer: 'Xiaomi',
    modelCode: '23076RA4RG',
    marketingName: 'Redmi Note 12S',
    androidVersions: [13, 14, 15, 16],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: '23076RA4RG',
    uaChModel: '23076RA4RG',
    buildPatterns: ['TKQ1', 'UKQ1', 'UP1A'],
    codename: 'diting',
    chipset: 'qcom',
    dpi: 446,
    width: 1220,
    height: 2712,
    density_scale: '2.8'
  },
  '23129RN51X': {
    manufacturer: 'Xiaomi',
    modelCode: '23129RN51X',
    marketingName: 'Redmi A3',
    androidVersions: [14, 15],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: '23129RN51X',
    uaChModel: '23129RN51X',
    buildPatterns: ['UP1A', 'AP4A', 'UKQ1'],
    codename: 'blue',
    chipset: 'mtk6765',
    dpi: 268,
    width: 720,
    height: 1650,
    density_scale: '2.0'
  },

  // ==========================================
  // SONY XPERIA
  // ==========================================
  'XQ-EC72': {
    manufacturer: 'Sony',
    modelCode: 'XQ-EC72',
    marketingName: 'Xperia 1 VI',
    androidVersions: [14, 15, 16],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'XQ-EC72',
    uaChModel: 'XQ-EC72',
    buildPatterns: ['UP1A', 'AP4A', '69.0.A'],
    codename: 'pdx245',
    chipset: 'qcom',
    dpi: 396,
    width: 1080,
    height: 2340,
    density_scale: '2.5'
  },
  'XQ-DE72': {
    manufacturer: 'Sony',
    modelCode: 'XQ-DE72',
    marketingName: 'Xperia 5 V',
    androidVersions: [13, 14, 15],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'XQ-DE72',
    uaChModel: 'XQ-DE72',
    buildPatterns: ['TP1A', 'UP1A', '67.0.A'],
    codename: 'pdx235',
    chipset: 'qcom',
    dpi: 449,
    width: 1080,
    height: 2520,
    density_scale: '2.8'
  },
  'XQ-DC72': {
    manufacturer: 'Sony',
    modelCode: 'XQ-DC72',
    marketingName: 'Xperia 10 V',
    androidVersions: [13, 14, 15],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'XQ-DC72',
    uaChModel: 'XQ-DC72',
    buildPatterns: ['TP1A', 'UP1A', '68.0.A'],
    codename: 'pdx238',
    chipset: 'qcom',
    dpi: 449,
    width: 1080,
    height: 2520,
    density_scale: '2.8'
  },
  'XQ-DQ72': {
    manufacturer: 'Sony',
    modelCode: 'XQ-DQ72',
    marketingName: 'Xperia 1 V',
    androidVersions: [13, 14, 15],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'XQ-DQ72',
    uaChModel: 'XQ-DQ72',
    buildPatterns: ['TP1A', 'UP1A', '67.0.A'],
    codename: 'pdx235',
    chipset: 'qcom',
    dpi: 449,
    width: 1080,
    height: 2520,
    density_scale: '2.8'
  },
  'XQ-CC72': {
    manufacturer: 'Sony',
    modelCode: 'XQ-CC72',
    marketingName: 'Xperia 10 IV',
    androidVersions: [12, 13, 14],
    chromeVersions: COMMON_CHROMIUM_VERSIONS,
    deviceType: 'mobile',
    uaModel: 'XQ-CC72',
    uaChModel: 'XQ-CC72',
    buildPatterns: ['SKQ1', 'TP1A', 'UP1A', '65.1.A'],
    codename: 'pdx225',
    chipset: 'qcom',
    dpi: 449,
    width: 1080,
    height: 2520,
    density_scale: '2.8'
  }
};

/**
 * Retrieve Android device profile by exact modelCode or marketing name
 */
export function getAndroidDeviceProfile(modelCodeOrName: string): AndroidDeviceProfile | undefined {
  if (!modelCodeOrName) return undefined;
  if (ANDROID_DEVICE_PROFILES[modelCodeOrName]) {
    return ANDROID_DEVICE_PROFILES[modelCodeOrName];
  }
  const norm = modelCodeOrName.trim().toLowerCase();
  const clean = norm.replace(/pluse/g, 'plus').replace(/[\s\-_()]/g, '');

  for (const key of Object.keys(ANDROID_DEVICE_PROFILES)) {
    const p = ANDROID_DEVICE_PROFILES[key];
    if (p.modelCode.toLowerCase() === norm || p.marketingName.toLowerCase() === norm) {
      return p;
    }
    const pCleanModel = p.modelCode.toLowerCase().replace(/[\s\-_()]/g, '');
    const pCleanMarketing = p.marketingName.toLowerCase().replace(/[\s\-_()]/g, '');
    if (clean === pCleanModel || clean === pCleanMarketing) {
      return p;
    }
  }
  return undefined;
}

/**
 * Get all valid Android profiles for a given manufacturer key (e.g. 'Pixel', 'Samsung', etc.)
 */
export function getValidAndroidProfilesForManufacturer(manufacturerKey: string): AndroidDeviceProfile[] {
  const norm = manufacturerKey.toLowerCase();
  return Object.values(ANDROID_DEVICE_PROFILES).filter((p) => {
    if (norm === 'pixel' || norm === 'google') return p.manufacturer === 'Google';
    if (norm === 'samsung') return p.manufacturer === 'Samsung';
    if (norm === 'oneplus') return p.manufacturer === 'OnePlus';
    if (norm === 'nothing') return p.manufacturer === 'Nothing';
    if (norm === 'xiaomi') return p.manufacturer === 'Xiaomi';
    if (norm === 'sony') return p.manufacturer === 'Sony';
    return false;
  });
}

/**
 * Get compatible profiles for a set of manufacturers and optional required Android version
 */
export function getCompatibleAndroidProfiles(
  manufacturers: string[],
  requiredAndroidVer?: number
): AndroidDeviceProfile[] {
  const allProfiles: AndroidDeviceProfile[] = [];
  for (const m of manufacturers) {
    if (m === 'all') {
      allProfiles.push(...Object.values(ANDROID_DEVICE_PROFILES));
    } else {
      allProfiles.push(...getValidAndroidProfilesForManufacturer(m));
    }
  }
  const uniqueProfiles = Array.from(new Map(allProfiles.map(p => [p.modelCode, p])).values());
  if (requiredAndroidVer !== undefined && !isNaN(requiredAndroidVer)) {
    const matched = uniqueProfiles.filter(p => p.androidVersions.includes(requiredAndroidVer));
    if (matched.length > 0) return matched;
  }
  return uniqueProfiles.length > 0 ? uniqueProfiles : Object.values(ANDROID_DEVICE_PROFILES);
}

/**
 * Generate fully consistent User-Agent Client Hints (UA-CH) for Chromium browsers
 */
export function generateClientHints(
  browser: BrowserType,
  os: OSType,
  fullBrowserVer: string,
  osVer: string,
  profile?: AndroidDeviceProfile
): ClientHintsData {
  const majorVer = fullBrowserVer.split('.')[0] || '151';
  let secChUa = `"Chromium";v="${majorVer}", "Google Chrome";v="${majorVer}", "Not=A?Brand";v="99"`;
  let secChUaFullVersionList = `"Chromium";v="${fullBrowserVer}", "Google Chrome";v="${fullBrowserVer}", "Not=A?Brand";v="99.0.0.0"`;

  if (browser === 'edge') {
    secChUa = `"Chromium";v="${majorVer}", "Microsoft Edge";v="${majorVer}", "Not=A?Brand";v="99"`;
    secChUaFullVersionList = `"Chromium";v="${fullBrowserVer}", "Microsoft Edge";v="${fullBrowserVer}", "Not=A?Brand";v="99.0.0.0"`;
  } else if (browser === 'opera') {
    secChUa = `"Chromium";v="${majorVer}", "Opera";v="${majorVer}", "Not=A?Brand";v="99"`;
    secChUaFullVersionList = `"Chromium";v="${fullBrowserVer}", "Opera";v="${fullBrowserVer}", "Not=A?Brand";v="99.0.0.0"`;
  }

  if (os === 'android') {
    const modelVal = profile ? profile.uaChModel : 'Pixel 9';
    return {
      secChUa,
      secChUaMobile: '?1',
      secChUaPlatform: '"Android"',
      secChUaPlatformVersion: `"${osVer}.0.0"`,
      secChUaModel: `"${modelVal}"`,
      secChUaFullVersionList
    };
  }

  const platformMap: Record<OSType, string> = {
    windows: '"Windows"',
    macos: '"macOS"',
    linux: '"Linux"',
    android: '"Android"',
    ios: '"iOS"'
  };

  const platformVersionMap: Record<OSType, string> = {
    windows: '"15.0.0"',
    macos: '"14.0.0"',
    linux: '""',
    android: `"${osVer}.0.0"`,
    ios: `"${osVer.replace(/_/g, '.')}"`
  };

  return {
    secChUa,
    secChUaMobile: '?0',
    secChUaPlatform: platformMap[os] || '""',
    secChUaPlatformVersion: platformVersionMap[os] || '""',
    secChUaModel: '""',
    secChUaFullVersionList
  };
}

export interface ValidationResult {
  isValid: boolean;
  reason?: string;
}

/**
 * Strict pre-generation validation check ensuring zero contradiction across
 * Manufacturer, Model Code, Device Name, Android Version, Chrome Version, Build ID, and UA-CH.
 */
export function validateDeviceProfileCombination(
  profile: AndroidDeviceProfile,
  androidVersion: number,
  chromeVersion: number,
  buildId: string,
  clientHints?: ClientHintsData,
  selectedManufacturer?: string,
  selectedModelCode?: string
): ValidationResult {
  // 1. Verify profile existence
  if (!profile || !profile.modelCode || !profile.manufacturer) {
    return { isValid: false, reason: 'Compatible profile not available for this combination: Missing or empty device profile' };
  }

  // 2. Validate manufacturer authenticity
  const allowedManufacturers = ['Google', 'Samsung', 'OnePlus', 'Nothing', 'Xiaomi', 'Sony'];
  if (!allowedManufacturers.includes(profile.manufacturer)) {
    return { isValid: false, reason: `Compatible profile not available for this combination: Disallowed manufacturer ${profile.manufacturer}` };
  }

  // 2b. Check if specified manufacturer matches
  if (selectedManufacturer && selectedManufacturer !== 'all') {
    const allowed = selectedManufacturer.split(',').map(m => m.trim().toLowerCase());
    const profM = profile.manufacturer.toLowerCase();
    const isMfrMatch = allowed.some(m => 
      profM === m || 
      (m === 'pixel' && profM === 'google') || 
      (m === 'google' && profM === 'google')
    );
    if (!isMfrMatch) {
      return {
        isValid: false,
        reason: `Compatible profile not available for this combination: Model ${profile.modelCode} belongs to ${profile.manufacturer}, not ${selectedManufacturer}`
      };
    }
  }

  // 2c. Check if specific model code matches exactly
  if (selectedModelCode && selectedModelCode !== 'auto') {
    if (profile.modelCode.toLowerCase() !== selectedModelCode.trim().toLowerCase()) {
      return {
        isValid: false,
        reason: `Compatible profile not available for this combination: Model mismatch (expected ${selectedModelCode}, got ${profile.modelCode})`
      };
    }
  }

  // 3. Strict model code mapping guard (prevent cross-contamination)
  if (profile.manufacturer === 'Samsung' && !profile.modelCode.startsWith('SM-')) {
    return { isValid: false, reason: `Compatible profile not available for this combination: Samsung model mismatch (${profile.modelCode})` };
  }
  if (profile.manufacturer === 'Sony' && !profile.modelCode.startsWith('XQ-')) {
    return { isValid: false, reason: `Compatible profile not available for this combination: Sony model mismatch (${profile.modelCode})` };
  }
  if (profile.manufacturer === 'OnePlus' && !profile.modelCode.startsWith('CPH') && !profile.modelCode.startsWith('NE') && !profile.modelCode.startsWith('KB')) {
    return { isValid: false, reason: `Compatible profile not available for this combination: OnePlus model mismatch (${profile.modelCode})` };
  }
  if (profile.manufacturer === 'Google' && !profile.modelCode.startsWith('Pixel')) {
    return { isValid: false, reason: `Compatible profile not available for this combination: Google Pixel model mismatch (${profile.modelCode})` };
  }
  if (profile.manufacturer === 'Nothing' && !profile.modelCode.startsWith('Nothing Phone')) {
    return { isValid: false, reason: `Compatible profile not available for this combination: Nothing model mismatch (${profile.modelCode})` };
  }

  // 4. Android version compatibility check
  if (!profile.androidVersions.includes(androidVersion)) {
    return {
      isValid: false,
      reason: `Compatible profile not available for this combination: Android ${androidVersion} is not supported by ${profile.marketingName} (${profile.modelCode}). Supported: Android ${profile.androidVersions.join(', ')}`
    };
  }

  // 5. Chrome/Chromium version compatibility check
  // Standard versions are validated directly; custom and future versions (>= min supported version)
  // are fully compatible through Google Play Store updates on modern Android devices
  const minSupportedChrome = Math.min(...profile.chromeVersions);
  if (!profile.chromeVersions.includes(chromeVersion) && chromeVersion < minSupportedChrome) {
    return {
      isValid: false,
      reason: `Compatible profile not available for this combination: Chrome ${chromeVersion} is not supported for ${profile.marketingName} (${profile.modelCode}). Minimum supported: Chrome ${minSupportedChrome}.`
    };
  }

  // 6. Build ID compatibility check
  if (!buildId || buildId.length < 5) {
    return { isValid: false, reason: 'Compatible profile not available for this combination: Invalid or missing build ID' };
  }

  const expectedPrefixes: Record<number, string[]> = {
    10: ['QP1A'],
    11: ['RP1A', 'RQ1A', 'RQ2A', 'RQ3A'],
    12: ['SP1A', 'SP2A', 'SKQ1', 'SD2A'],
    13: ['TP1A', 'TQ1A', 'TQ2A', 'TQ3A', 'TKQ1', 'TD1A'],
    14: ['UP1A', 'UQ1A', 'UKQ1'],
    15: ['AP1A', 'AP2A', 'AP3A', 'AP4A'],
    16: ['BP1A', 'BP2A']
  };

  const buildPrefix = buildId.split('.')[0];
  const validPrefixes = expectedPrefixes[androidVersion] || [];
  if (validPrefixes.length > 0 && !validPrefixes.includes(buildPrefix)) {
    // Sony devices may use firmware numbers like 69.0.A...
    if (!(profile.manufacturer === 'Sony' && /^\d{2}\.\d/.test(buildId))) {
      return {
        isValid: false,
        reason: `Compatible profile not available for this combination: Build prefix ${buildPrefix} incompatible with Android ${androidVersion}`
      };
    }
  }

  // 7. Client Hints consistency check
  if (clientHints) {
    if (clientHints.secChUaPlatform !== '"Android"') {
      return { isValid: false, reason: 'Compatible profile not available for this combination: UA-CH Platform mismatch with Android' };
    }
    if (clientHints.secChUaModel !== `"${profile.uaChModel}"`) {
      return {
        isValid: false,
        reason: `Compatible profile not available for this combination: UA-CH Model mismatch: expected "${profile.uaChModel}", got ${clientHints.secChUaModel}`
      };
    }
    if (!clientHints.secChUa.includes(`${chromeVersion}`)) {
      return { isValid: false, reason: `Compatible profile not available for this combination: UA-CH major version mismatch with Chrome ${chromeVersion}` };
    }
  }

  return { isValid: true };
}

/**
 * Pre-validation for a specific device model and requested versions
 */
export function validateSpecificDeviceCombination(
  modelCodeOrName: string,
  manufacturer?: string,
  androidVersion?: string,
  chromeVersion?: string
): ValidationResult {
  if (!modelCodeOrName || modelCodeOrName === 'auto') {
    return { isValid: true };
  }

  const profile = getAndroidDeviceProfile(modelCodeOrName);
  if (!profile) {
    return {
      isValid: false,
      reason: `Compatible profile not available for this combination: Unrecognized device profile "${modelCodeOrName}".`
    };
  }

  // Manufacturer check
  if (manufacturer && manufacturer !== 'all') {
    const allowed = manufacturer.split(',').map(m => m.trim().toLowerCase()).filter(Boolean);
    const profMfr = profile.manufacturer.toLowerCase();
    const matches = allowed.some(m =>
      profMfr === m ||
      (m === 'pixel' && profMfr === 'google') ||
      (m === 'google' && profMfr === 'google')
    );
    if (!matches) {
      return {
        isValid: false,
        reason: `Compatible profile not available for this combination: Selected model "${profile.marketingName} (${profile.modelCode})" belongs to ${profile.manufacturer}, not ${manufacturer}.`
      };
    }
  }

  // Android version check
  if (androidVersion && androidVersion !== 'auto') {
    const v = parseInt(androidVersion, 10);
    if (isNaN(v) || !profile.androidVersions.includes(v)) {
      return {
        isValid: false,
        reason: `Compatible profile not available for this combination: Android ${androidVersion} is not supported by ${profile.marketingName} (${profile.modelCode}). Supported: Android ${profile.androidVersions.join(', ')}.`
      };
    }
  }

  // Chrome version check (supports single or comma-separated multi-select versions)
  if (chromeVersion && chromeVersion !== 'auto') {
    const minSupportedChrome = Math.min(...profile.chromeVersions);
    const versions = chromeVersion.split(',').map(v => v.trim()).filter(Boolean);
    for (const ver of versions) {
      const c = parseInt(ver.split('.')[0], 10);
      if (!isNaN(c) && !profile.chromeVersions.includes(c) && c < minSupportedChrome) {
        return {
          isValid: false,
          reason: `Compatible profile not available for this combination: Chrome ${c} is not supported for ${profile.marketingName} (${profile.modelCode}). Supported: Chrome ${minSupportedChrome}+.`
        };
      }
    }
  }

  return { isValid: true };
}
