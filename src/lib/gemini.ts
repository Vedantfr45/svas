import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import { UserProfile, HourlyAirPoint, PlanResponse, ChatMessage, CurrentAirData } from '@/types';

// Use the latest verified working Flash models with v1beta
export const GEMINI_FLASH_MODEL = process.env.GEMINI_MODEL || 'gemini-3-flash-preview';

// Candidate models in fallback order
const CANDIDATE_MODELS = [
  GEMINI_FLASH_MODEL,
  'gemini-3.1-flash-lite',
  'gemini-3.8-flash',
].filter((v, i, a) => a.indexOf(v) === i);

let geminiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY environment variable is missing.');
  }
  if (!geminiClient) {
    // Crucial: apiVersion 'v1beta' enables the latest Flash models
    geminiClient = new GoogleGenAI({ apiKey, apiVersion: 'v1beta' });
  }
  return geminiClient;
}

/**
 * Structured schema definition for the day plan, indoor hacks, and swaps
 */
const planResponseSchema = {
  type: Type.OBJECT,
  properties: {
    householdHealthSummary: {
      type: Type.STRING,
      description: 'A 2-line plain language assessment of the specific health risk for this household in this city today.',
    },
    routine: {
      type: Type.ARRAY,
      description: 'Time-blocked day plan based on hourly inversion forecast and household members (e.g. 06:00-09:00, 12:00-15:00, etc.)',
      items: {
        type: Type.OBJECT,
        properties: {
          timeRange: { type: Type.STRING, description: 'e.g. 06:00 - 09:00' },
          action: { type: Type.STRING, description: 'Clear actionable instruction (e.g., Keep windows sealed; avoid morning jogs)' },
          why: { type: Type.STRING, description: '1 concise line explaining the atmospheric or health cause' },
          impact: { type: Type.STRING, description: 'Specific quantitative estimate (e.g. cuts direct PM2.5 intake by ~60%)' },
          protects: { type: Type.STRING, description: 'Who in the household benefits most (e.g. Young children and asthma patient)' },
          effort: { type: Type.STRING, description: 'Low / Moderate / High' },
          cost: { type: Type.STRING, description: 'Free / Approx ₹X' },
        },
        required: ['timeRange', 'action', 'why', 'impact', 'protects', 'effort', 'cost'],
      },
    },
    indoorHacks: {
      type: Type.ARRAY,
      description: 'Evidence-based indoor air quality hacks. Strictly no houseplant claims.',
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING, description: 'Name of the evidence-based hack' },
          why: { type: Type.STRING, description: '1 concise line explaining the scientific rationale' },
          impact: { type: Type.STRING, description: 'Specific quantitative estimate (e.g. cuts indoor PM2.5 by ~55%)' },
          protects: { type: Type.STRING, description: 'Who benefits most' },
          effort: { type: Type.STRING, description: 'Low / Moderate / High' },
          cost: { type: Type.STRING, description: 'Free / ₹500 / ₹1,500' },
        },
        required: ['title', 'why', 'impact', 'protects', 'effort', 'cost'],
      },
    },
    swaps: {
      type: Type.ARRAY,
      description: 'Low-emission daily routine swaps (commute, heating, cooking)',
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING, description: 'Name of the swap' },
          why: { type: Type.STRING, description: '1 concise line on emissions or exposure reduction' },
          impact: { type: Type.STRING, description: 'Specific quantitative estimate (e.g. saves ~2.1 kg CO2/day)' },
          protects: { type: Type.STRING, description: 'Who benefits' },
          effort: { type: Type.STRING, description: 'Low / Moderate / High' },
          cost: { type: Type.STRING, description: 'Free / Cheaper than petrol' },
        },
        required: ['title', 'why', 'impact', 'protects', 'effort', 'cost'],
      },
    },
  },
  required: ['householdHealthSummary', 'routine', 'indoorHacks', 'swaps'],
};

/**
 * Generate structured day plan with Gemini Flash
 */
export async function generateGeminiPlan(
  profile: UserProfile,
  hourly: HourlyAirPoint[],
  current?: CurrentAirData
): Promise<PlanResponse> {
  const client = getGeminiClient();

  // Trim hourly forecast to next 24 hours with only time, pm2_5, and cpcb_category
  const compressedHourly = hourly.slice(0, 24).map((h) => ({
    time: h.time,
    pm2_5: Math.round(h.pm2_5),
    cpcb_category: h.cpcb_category,
  }));

  const cpcbCat = current?.cpcb_category || 'Moderate';
  const severityGuidance =
    cpcbCat === 'Good' || cpcbCat === 'Satisfactory'
      ? `SEVERITY TIER: CLEAN AIR (${cpcbCat}).
- Encourage natural cross-ventilation, open windows, and normal outdoor exercise/play.
- Do NOT instruct the user to seal windows or wear N95 masks right now; only mention light precautions if specific upcoming forecast hours spike into Poor/Very Poor.`
      : cpcbCat === 'Moderate'
      ? `SEVERITY TIER: MODERATE AIR (${cpcbCat}).
- Recommend normal ventilation during the cleanest forecast hours and light precautions for sensitive household members (children, elderly, asthma) near heavy traffic.`
      : `SEVERITY TIER: POLLUTED / HAZARDOUS SMOG (${cpcbCat}).
- Recommend full smog protection: keep windows sealed during peak inversion hours, use fit-tested N95/N99 masks outdoors, run HEPA or DIY box fan filtration, and stick to wet-mopping.`;

  const prompt = `
You are SVAS, an air quality health assistant for Indian cities.
Generate a concise smog management plan for this household from their next 24h local IST forecast.

USER PROFILE:
- City: ${profile.city} | Members: ${profile.household.count} (Kids:${profile.household.hasKids}, Elderly:${profile.household.hasElderly}, Asthma/Heart:${profile.household.hasAsthmaOrHeart}, Pregnant:${profile.household.isPregnant})
- Commute: ${profile.commute.mode} (${profile.commute.distanceKm} km) | Fuel: ${profile.cookingFuel} | Heating: ${profile.heatingMethod}
- Home: ${profile.homeType} | Purifier: ${profile.ownsAirPurifier ? 'YES' : 'NO'} | Budget: ₹${profile.monthlyBudgetInr} | Lang: ${profile.preferredLanguage}

CURRENT (IST ${current?.time ?? 'N/A'}): PM2.5 ${current?.pm2_5 ?? 'N/A'} µg/m³, US AQI ${current?.us_aqi ?? 'N/A'}, CPCB ${current?.cpcb_naqi ?? 'N/A'} (${cpcbCat})

${severityGuidance}

NEXT 24H FORECAST (local IST):
${JSON.stringify(compressedHourly)}

RULES:
- Output EXACTLY 4 routine items (time-blocked IST), 4 indoorHacks, and 3 swaps. Keep every field crisp (1 short sentence).
- Never claim houseplants clean indoor air. No agarbatti/mosquito coils/dry sweeping.
- Every item needs: why (1 short line), impact (quantitative estimate), protects, effort (Low/Moderate/High), cost.
`;

  let lastError: any = null;
  const modelBudgetsMs: Record<string, number> = {
    'gemini-3-flash-preview': 14000,
    'gemini-3.1-flash-lite': 9000,
    'gemini-3.8-flash': 8000,
  };

  for (const model of CANDIDATE_MODELS) {
    const budgetMs = modelBudgetsMs[model] ?? 10000;
    const t0 = Date.now();
    try {
      console.log(`[Gemini API] Requesting structured plan with model: ${model} (budget ${budgetMs}ms)`);
      const response = await Promise.race([
        client.models.generateContent({
          model,
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: planResponseSchema,
            temperature: 0.2,
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.MINIMAL,
            },
          },
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error(`Model ${model} timed out after ${budgetMs}ms`)), budgetMs)
        ),
      ]);

      const text = response.text;
      if (!text) throw new Error(`Empty response from Gemini model ${model}`);
      const parsed = JSON.parse(text);

      console.log(`[Gemini API] ✅ Generated plan with ${model} in ${Date.now() - t0}ms`);
      return {
        routine: (parsed.routine || []).slice(0, 4),
        indoorHacks: (parsed.indoorHacks || []).slice(0, 4),
        swaps: (parsed.swaps || []).slice(0, 3),
        householdHealthSummary: parsed.householdHealthSummary || 'Stay vigilant during peak winter smog hours.',
        generatedBy: 'gemini',
      };
    } catch (err: any) {
      lastError = err;
      const status = err?.status || err?.statusCode || 'UNKNOWN';
      const msg = err?.message || String(err);
      console.error(`[Gemini Error] Model: ${model} failed in ${Date.now() - t0}ms | Status: ${status} | Error: ${msg}`);
    }
  }

  throw lastError || new Error('All candidate Gemini models failed to generate plan');
}

/**
 * Generate contextual conversational chat response
 */
export async function generateGeminiChat(
  userMessage: string,
  history: ChatMessage[],
  profile?: UserProfile,
  current?: CurrentAirData
): Promise<string> {
  const client = getGeminiClient();

  const languageName =
    profile?.preferredLanguage === 'hi'
      ? 'Hindi (हिंदी)'
      : profile?.preferredLanguage === 'mr'
      ? 'Marathi (मराठी)'
      : 'English';

  const systemInstruction = `
You are "SVAS", a smart, direct, and empathetic air pollution and public health assistant for Indian winter smog.
You are helping a resident living in ${profile?.city || 'an Indian city'}.

HOUSEHOLD CONTEXT:
${
  profile
    ? `- Family: Kids: ${profile.household.hasKids}, Elderly: ${profile.household.hasElderly}, Asthma/Heart: ${profile.household.hasAsthmaOrHeart}, Pregnant: ${profile.household.isPregnant}
- Commute: ${profile.commute.mode} (${profile.commute.distanceKm} km)
- Owns Air Purifier: ${profile.ownsAirPurifier ? 'Yes' : 'No'}
- Cooking fuel: ${profile.cookingFuel}, Heating: ${profile.heatingMethod}`
    : 'No profile set.'
}

CURRENT AIR CONDITIONS:
${
  current
    ? `- PM2.5: ${current.pm2_5} µg/m³
- CPCB NAQI: ${current.cpcb_naqi} (${current.cpcb_category})
- US AQI: ${current.us_aqi} (${current.us_category})`
    : 'Air quality data pending.'
}

COMMUNICATION RULES:
1. Severity-Scaled Advice:
   - If CPCB is Good or Satisfactory: encourage open-window ventilation and outdoor activity; do NOT tell the user to seal windows or wear N95 masks unless later forecast hours degrade.
   - If CPCB is Moderate: suggest light precautions for sensitive individuals near traffic and airing rooms during cleaner hours.
   - If CPCB is Poor, Very Poor, or Severe: recommend full smog protection (sealed windows during peaks, N95/N99 masks outdoors, HEPA/DIY box fan filtration, wet-mopping).
2. Conciseness: Keep responses crisp (2 to 4 short paragraphs or bullet points). No unnecessary fluff.
3. Language: Reply in ${languageName} (if the user asks in Hindi or Marathi, reply natively in that language; if English, reply in English).
4. Scientific Grounding:
   - Never claim houseplants clean air (houseplants cannot clean PM2.5 in living spaces).
   - Recommend N95/N99 masks when pollution is high (cloth/surgical masks do NOT stop fine PM2.5).
   - Advise against dry sweeping, agarbatti (incense), mosquito coils, and biomass burning.
5. Medical Safety: Never prescribe specific pharmaceutical doses. Include a simple 1-line note to consult a doctor if severe symptoms (acute breathlessness, chest pain, wheezing) are mentioned.
`;

  // Format conversation history
  const contents = [
    { role: 'user', parts: [{ text: systemInstruction }] },
    { role: 'model', parts: [{ text: `Understood. I will provide direct, evidence-based smog guidance in ${languageName}.` }] },
    ...history.slice(-8).map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    })),
    { role: 'user', parts: [{ text: userMessage }] },
  ];

  let lastError: any = null;
  const chatModelBudgetsMs: Record<string, number> = {
    'gemini-3-flash-preview': 10000,
    'gemini-3.1-flash-lite': 8000,
    'gemini-3.8-flash': 7000,
  };

  for (const model of CANDIDATE_MODELS) {
    const budgetMs = chatModelBudgetsMs[model] ?? 9000;
    const t0 = Date.now();
    try {
      console.log(`[Gemini API] Requesting chat reply with model: ${model} (budget ${budgetMs}ms)`);
      const response = await Promise.race([
        client.models.generateContent({
          model,
          contents,
          config: {
            temperature: 0.3,
            maxOutputTokens: 600,
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.MINIMAL,
            },
          },
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error(`Chat model ${model} timed out after ${budgetMs}ms`)), budgetMs)
        ),
      ]);

      if (response.text) {
        console.log(`[Gemini API] ✅ Received chat reply with ${model} in ${Date.now() - t0}ms`);
        return response.text;
      }
      throw new Error(`Empty chat response from Gemini model ${model}`);
    } catch (err: any) {
      lastError = err;
      const status = err?.status || err?.statusCode || 'UNKNOWN';
      const msg = err?.message || String(err);
      console.error(`[Gemini Error] Chat Model: ${model} failed in ${Date.now() - t0}ms | Status: ${status} | Error: ${msg}`);
    }
  }

  console.warn('[Gemini API] Falling back to offline rule-based chat reply:', lastError?.message || lastError);
  return generateOfflineChatReply(userMessage, profile, current);
}

/**
 * Offline rule-based conversational answers for common smog queries
 */
function generateOfflineChatReply(message: string, profile?: UserProfile, current?: CurrentAirData): string {
  const q = message.toLowerCase();
  const cpcb = current?.cpcb_category || 'Moderate';
  const pm25 = Math.round(current?.pm2_5 ?? 80);
  const isClean = cpcb === 'Good' || cpcb === 'Satisfactory';
  const isModerate = cpcb === 'Moderate';

  if (q.includes('jog') || q.includes('exercise') || q.includes('walk') || q.includes('run')) {
    if (isClean) {
      return `Air quality in ${profile?.city || 'your area'} is **${cpcb}** (PM2.5: ${pm25} µg/m³). Outdoor walking, jogging, and play are safe today—enjoy the fresh air!`;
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
    return `In ${profile?.city || 'your area'}, air quality is **${cpcb}** with PM2.5 at **${pm25} µg/m³**.
- Enjoy natural ventilation and normal outdoor activities.
- Keep indoor air clean by using kitchen exhaust and avoiding incense or mosquito coils.`;
  }

  if (isModerate) {
    return `In ${profile?.city || 'your area'}, air quality is **Moderate** with PM2.5 at **${pm25} µg/m³**.
- Ventilate during the cleanest forecast hours and avoid heavy exertion near traffic.
- Use wet-mopping instead of dry sweeping and avoid indoor smoke (agarbatti/coils).`;
  }

  return `Currently in ${profile?.city || 'your area'}, air quality is **${cpcb}** with PM2.5 at **${pm25} µg/m³**.
- Keep doors and windows sealed during peak hours with damp cloth draft stoppers.
- Strictly avoid incense (agarbatti), mosquito coils, or unvented cooking.
- Use fit-tested N95 respirators for outdoor travel and run indoor filtration for vulnerable family members.`;
}
