import { describe, it, expect } from 'vitest';
import { findCurrentHourIndex } from '../src/lib/open-meteo';
import { analyzeForecastWindows } from '../src/lib/aqi';
import { HourlyAirPoint } from '../src/types';

describe('Current-Hour Index & Local Timezone Shifting', () => {
  const hourly72: string[] = [];
  for (let day = 27; day <= 29; day++) {
    for (let h = 0; h < 24; h++) {
      const hh = String(h).padStart(2, '0');
      hourly72.push(`2026-11-${day}T${hh}:00`);
    }
  }

  it('finds exact hour index when current.time is on the hour', () => {
    expect(findCurrentHourIndex(hourly72, '2026-11-27T18:00')).toBe(18);
  });

  it('finds matching local hour index when current.time has minutes (e.g., 18:37 IST)', () => {
    expect(findCurrentHourIndex(hourly72, '2026-11-27T18:37')).toBe(18);
    const sliced = hourly72.slice(18, 18 + 48);
    expect(sliced).toHaveLength(48);
    expect(sliced[0]).toBe('2026-11-27T18:00');
    expect(sliced[47]).toBe('2026-11-29T17:00');
  });

  it('falls back to index 0 for empty arrays or missing currentTime', () => {
    expect(findCurrentHourIndex([], '2026-11-27T18:37')).toBe(0);
    expect(findCurrentHourIndex(hourly72, undefined)).toBe(0);
  });

  it('computes cleanest hour from shifted local hourly data', () => {
    const shifted: HourlyAirPoint[] = [
      {
        time: '2026-11-27T18:00',
        pm2_5: 190,
        pm10: 250,
        nitrogen_dioxide: 40,
        ozone: 20,
        us_aqi: 240,
        cpcb_naqi: 350,
        cpcb_category: 'Very Poor',
      },
      {
        time: '2026-11-27T19:00',
        pm2_5: 210,
        pm10: 270,
        nitrogen_dioxide: 45,
        ozone: 15,
        us_aqi: 260,
        cpcb_naqi: 370,
        cpcb_category: 'Very Poor',
      },
      {
        time: '2026-11-28T14:00',
        pm2_5: 72,
        pm10: 110,
        nitrogen_dioxide: 22,
        ozone: 35,
        us_aqi: 159,
        cpcb_naqi: 140,
        cpcb_category: 'Moderate',
      },
    ];

    const { bestWindow } = analyzeForecastWindows(shifted);
    expect(bestWindow).not.toBeNull();
    expect(bestWindow?.rawTime).toBe('2026-11-28T14:00');
    expect(bestWindow?.time).toBe('14:00');
    expect(bestWindow?.dayLabel).toBe('tomorrow');
    expect(bestWindow?.index).toBe(2);
    expect(bestWindow?.pm2_5).toBe(72);
    expect(bestWindow?.label).toBe('Cleanest: tomorrow 14:00 · 72 µg/m³');
  });

  it('ignores points beyond 24 hours when finding cleanest hour', () => {
    const hours30: HourlyAirPoint[] = Array.from({ length: 30 }, (_, i) => {
      const day = i < 6 ? 27 : 28;
      const hr = (18 + i) % 24;
      const hh = String(hr).padStart(2, '0');
      return {
        time: `2026-11-${day}T${hh}:00`,
        pm2_5: i >= 24 ? 15 : i === 20 ? 89 : 180,
        pm10: 200,
        nitrogen_dioxide: 30,
        ozone: 20,
        us_aqi: 170,
        cpcb_naqi: 190,
        cpcb_category: 'Moderate',
      };
    });

    const { bestWindow } = analyzeForecastWindows(hours30);
    expect(bestWindow?.index).toBe(20);
    expect(bestWindow?.pm2_5).toBe(89);
    expect(bestWindow?.label).toBe('Cleanest: tomorrow 14:00 · 89 µg/m³');
  });
});
