export type TimeOfDay = 'morning' | 'afternoon' | 'evening';

export interface LightingPreset {
  id: TimeOfDay;
  labelVi: string;
  shortVi: string;
  skyColor: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  ambientColor: string;
  ambientIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  sunPosition: [number, number, number];
  sunColor: string;
  sunIntensity: number;
  windowGlowColor: string;
  windowGlowIntensity: number;
  lampsOn: boolean;
  lampColor: string;
  lampIntensity: number;
  candlesOn: boolean;
}

export const LIGHTING_PRESETS: Record<TimeOfDay, LightingPreset> = {
  morning: {
    id: 'morning',
    labelVi: 'Sáng sớm',
    shortVi: 'Sáng',
    skyColor: '#DDEEF8',
    fogColor: '#F3ECE4',
    fogNear: 12,
    fogFar: 28,
    ambientColor: '#FFF7EC',
    ambientIntensity: 0.72,
    hemiSky: '#E6F2FF',
    hemiGround: '#D6B697',
    hemiIntensity: 0.65,
    sunPosition: [6.5, 7.5, 8.5],
    sunColor: '#FFF1D0',
    sunIntensity: 1.55,
    windowGlowColor: '#FFF7E2',
    windowGlowIntensity: 0.75,
    lampsOn: false,
    lampColor: '#FFD599',
    lampIntensity: 0.15,
    candlesOn: false,
  },
  afternoon: {
    id: 'afternoon',
    labelVi: 'Chiều tà',
    shortVi: 'Chiều',
    skyColor: '#F3C89E',
    fogColor: '#EBD3BC',
    fogNear: 11,
    fogFar: 26,
    ambientColor: '#FFE0BD',
    ambientIntensity: 0.56,
    hemiSky: '#FFD4A3',
    hemiGround: '#9E7254',
    hemiIntensity: 0.52,
    sunPosition: [-7.5, 4.2, 6.5],
    sunColor: '#FFB36B',
    sunIntensity: 1.75,
    windowGlowColor: '#FFCB94',
    windowGlowIntensity: 0.65,
    lampsOn: true,
    lampColor: '#FFC982',
    lampIntensity: 0.9,
    candlesOn: false,
  },
  evening: {
    id: 'evening',
    labelVi: 'Buổi tối',
    shortVi: 'Tối',
    skyColor: '#161B2E',
    fogColor: '#1E1A26',
    fogNear: 11,
    fogFar: 25,
    ambientColor: '#4E3B4A',
    ambientIntensity: 0.34,
    hemiSky: '#3A4366',
    hemiGround: '#5C3C2A',
    hemiIntensity: 0.32,
    sunPosition: [2.0, 8.0, 5.0],
    sunColor: '#6D85B8',
    sunIntensity: 0.28,
    windowGlowColor: '#253152',
    windowGlowIntensity: 0.2,
    lampsOn: true,
    lampColor: '#FFBA66',
    lampIntensity: 2.1,
    candlesOn: true,
  },
};
