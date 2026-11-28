import { UserProfile, CurrentAirData } from '@/types';

/**
 * Generates deterministic, severity-scaled offline chat replies when Gemini
 * models are unavailable or timed out.
 */
export function generateOfflineChatReply(
  message: string,
  profile?: UserProfile,
  current?: CurrentAirData
): string {
  const q = message.toLowerCase();
  const cpcb = current?.cpcb_category || 'Moderate';
  const pm25 = Math.round(current?.pm2_5 ?? 80);
  const isClean = cpcb === 'Good' || cpcb === 'Satisfactory';
  const isModerate = cpcb === 'Moderate';
  const city = profile?.city || 'your area';

  if (q.includes('jog') || q.includes('exercise') || q.includes('walk') || q.includes('run')) {
    if (isClean) {
      return `Air quality in ${city} is **${cpcb}** (PM2.5: ${pm25} µg/m³). Outdoor walking, jogging, and play are safe today—enjoy the fresh air!`;
    }
    if (isModerate) {
      return `Air quality is **Moderate** (PM2.5: ${pm25} µg/m³). Light outdoor activity is fine for most people, though sensitive members should avoid strenuous runs near busy roads.`;
    }
    return `With current air quality at **${cpcb}** (PM2.5: ${pm25} µg/m³), **avoid outdoor cardio or jogging**, especially during morning and evening inversion peaks. Exercise indoors with air filtration running.`;
  }

  if (q.includes('window') || q.includes('ventilate') || q.includes('air out')) {
    if (isClean) {
      return `Air quality is **${cpcb}** (PM2.5: ${pm25} µg/m³). Keep windows open for natural cross-ventilation to keep indoor CO₂ low and air fresh.`;
    }
    if (isModerate) {
      return `Air quality is **Moderate** (PM2.5: ${pm25} µg/m³). Ventilate rooms during the cleanest midday/afternoon hours and close roadside-facing windows during rush hour.`;
    }
    return `Keep windows **tightly closed** during morning and evening peaks. Brief cross-ventilation (15–20 minutes) is safest during the afternoon cleanest-hour window when solar warmth lifts the inversion.`;
  }

  if (q.includes('plant') || q.includes('snake plant') || q.includes('houseplant')) {
    return `**Scientific fact:** Houseplants do **not** clean indoor air of PM2.5 or hazardous smog particles. The famous NASA clean air study was conducted in small, hermetically sealed chambers. In a real home with normal air exchange, you would need hundreds of plants per room to make any measurable impact. Focus instead on physical filtration (HEPA or MERV-13) and wet-mopping.`;
  }

  if (q.includes('diy') || q.includes('box fan') || q.includes('cheap purifier')) {
    return `To build a high-performance DIY air purifier:
1. Buy a standard 12-inch or 20-inch box fan (approx. ₹1,200).
2. Buy a MERV-13 or HEPA HVAC furnace filter of matching size (approx. ₹600 - ₹900).
3. Tape the filter firmly to the **intake (back)** side of the fan with duct tape, ensuring no gap around the edges.
This simple setup delivers a Clean Air Delivery Rate (CADR) comparable to commercial ₹15,000 purifiers at a fraction of the cost.`;
  }

  if (isClean) {
    return `In ${city}, air quality is **${cpcb}** with PM2.5 at **${pm25} µg/m³**.
- Enjoy natural ventilation and normal outdoor activities.
- Keep indoor air clean by using kitchen exhaust and avoiding incense or mosquito coils.`;
  }

  if (isModerate) {
    return `In ${city}, air quality is **Moderate** with PM2.5 at **${pm25} µg/m³**.
- Ventilate during the cleanest forecast hours and avoid heavy exertion near traffic.
- Use wet-mopping instead of dry sweeping and avoid indoor smoke (agarbatti/coils).`;
  }

  return `Currently in ${city}, air quality is **${cpcb}** with PM2.5 at **${pm25} µg/m³**.
- Keep doors and windows sealed during peak hours with damp cloth draft stoppers.
- Strictly avoid incense (agarbatti), mosquito coils, or unvented cooking.
- Use fit-tested N95 respirators for outdoor travel and run indoor filtration for vulnerable family members.`;
}
