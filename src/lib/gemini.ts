import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import {
  UserProfile,
  HourlyAirPoint,
  PlanResponse,
  ChatMessage,
  CurrentAirData,
} from '@/types';
import {
  CHAT_MODEL_BUDGETS_MS,
  GEMINI_CANDIDATE_MODELS,
  GEMINI_PRIMARY_MODEL,
  PLAN_MODEL_BUDGETS_MS,
} from '@/lib/constants';
import { logger } from '@/lib/logger';
import { generateOfflineChatReply } from '@/lib/offline-chat';

/** Primary Gemini Flash model identifier. */
export const GEMINI_FLASH_MODEL = GEMINI_PRIMARY_MODEL;

let geminiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY environment variable is missing.');
  }
  if (!geminiClient) {
    geminiClient = new GoogleGenAI({ apiKey, apiVersion: 'v1beta' });
  }
  return geminiClient;
}

const planItemProperties = {
  why: { type: Type.STRING, description: '1 concise line explaining the rationale' },
  impact: { type: Type.STRING, description: 'Specific quantitative estimate' },
  protects: { type: Type.STRING, description: 'Who in the household benefits most' },
  effort: { type: Type.STRING, description: 'Low / Moderate / High' },
  cost: { type: Type.STRING, description: 'Free / Approx ₹X' },
};

const planResponseSchema = {
  type: Type.OBJECT,
  properties: {
    householdHealthSummary: {
      type: Type.STRING,
      description: 'A 2-line plain language assessment of the specific health risk for this household today.',
    },
    routine: {
      type: Type.ARRAY,
      description: 'Time-blocked day plan based on hourly forecast and household members',
      items: {
        type: Type.OBJECT,
        properties: {
          timeRange: { type: Type.STRING, description: 'e.g. 06:00 - 09:00' },
          action: { type: Type.STRING, description: 'Clear actionable instruction' },
          ...planItemProperties,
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
          ...planItemProperties,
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
          ...planItemProperties,
        },
        required: ['title', 'why', 'impact', 'protects', 'effort', 'cost'],
      },
    },
  },
  required: ['householdHealthSummary', 'routine', 'indoorHacks', 'swaps'],
};

function buildSeverityGuidance(cpcbCat: string): string {
  if (cpcbCat === 'Good' || cpcbCat === 'Satisfactory') {
    return `SEVERITY TIER: CLEAN AIR (${cpcbCat}).
- Encourage natural cross-ventilation, open windows, and normal outdoor exercise/play.
- Do NOT instruct the user to seal windows or wear N95 masks right now; only mention light precautions if specific upcoming forecast hours spike into Poor/Very Poor.`;
  }
  if (cpcbCat === 'Moderate') {
    return `SEVERITY TIER: MODERATE AIR (${cpcbCat}).
- Recommend normal ventilation during the cleanest forecast hours and light precautions for sensitive household members (children, elderly, asthma) near heavy traffic.`;
  }
  return `SEVERITY TIER: POLLUTED / HAZARDOUS SMOG (${cpcbCat}).
- Recommend full smog protection: keep windows sealed during peak inversion hours, use fit-tested N95/N99 masks outdoors, run HEPA or DIY box fan filtration, and stick to wet-mopping.`;
}

/** Generate a structured, severity-scaled daily plan using Gemini Flash with model fallback. */
export async function generateGeminiPlan(
  profile: UserProfile,
  hourly: HourlyAirPoint[],
  current?: CurrentAirData
): Promise<PlanResponse> {
  const client = getGeminiClient();
  const compressedHourly = hourly.slice(0, 24).map((h) => ({
    time: h.time,
    pm2_5: Math.round(h.pm2_5),
    cpcb_category: h.cpcb_category,
  }));

  const cpcbCat = current?.cpcb_category || 'Moderate';
  const prompt = `
You are SVAS, an air quality health assistant for Indian cities.
Generate a concise smog management plan for this household from their next 24h local IST forecast.

USER PROFILE:
- City: ${profile.city} | Members: ${profile.household.count} (Kids:${profile.household.hasKids}, Elderly:${profile.household.hasElderly}, Asthma/Heart:${profile.household.hasAsthmaOrHeart}, Pregnant:${profile.household.isPregnant})
- Commute: ${profile.commute.mode} (${profile.commute.distanceKm} km) | Fuel: ${profile.cookingFuel} | Heating: ${profile.heatingMethod}
- Home: ${profile.homeType} | Purifier: ${profile.ownsAirPurifier ? 'YES' : 'NO'} | Budget: ₹${profile.monthlyBudgetInr} | Lang: ${profile.preferredLanguage}

CURRENT (IST ${current?.time ?? 'N/A'}): PM2.5 ${current?.pm2_5 ?? 'N/A'} µg/m³, US AQI ${current?.us_aqi ?? 'N/A'}, CPCB ${current?.cpcb_naqi ?? 'N/A'} (${cpcbCat})

${buildSeverityGuidance(cpcbCat)}

NEXT 24H FORECAST (local IST):
${JSON.stringify(compressedHourly)}

RULES:
- Output EXACTLY 4 routine items (time-blocked IST), 4 indoorHacks, and 3 swaps. Keep every field crisp (1 short sentence).
- Never claim houseplants clean indoor air. No agarbatti/mosquito coils/dry sweeping.
- Every item needs: why (1 short line), impact (quantitative estimate), protects, effort (Low/Moderate/High), cost.
`;

  let lastError: unknown = null;
  for (const model of GEMINI_CANDIDATE_MODELS) {
    const budgetMs = PLAN_MODEL_BUDGETS_MS[model] ?? 10_000;
    const t0 = Date.now();
    try {
      logger.info('Gemini', `Requesting plan with ${model} (budget ${budgetMs}ms)`);
      const response = await Promise.race([
        client.models.generateContent({
          model,
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: planResponseSchema,
            temperature: 0.2,
            thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          },
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error(`Model ${model} timed out after ${budgetMs}ms`)), budgetMs)
        ),
      ]);

      const text = response.text;
      if (!text) throw new Error(`Empty response from Gemini model ${model}`);
      const parsed = JSON.parse(text) as Partial<PlanResponse>;

      logger.info('Gemini', `Generated plan with ${model} in ${Date.now() - t0}ms`);
      return {
        routine: (parsed.routine || []).slice(0, 4),
        indoorHacks: (parsed.indoorHacks || []).slice(0, 4),
        swaps: (parsed.swaps || []).slice(0, 3),
        householdHealthSummary:
          parsed.householdHealthSummary || 'Stay vigilant during peak winter smog hours.',
        generatedBy: 'gemini',
      };
    } catch (err: unknown) {
      lastError = err;
      logger.error('Gemini', `Plan model ${model} failed in ${Date.now() - t0}ms`, err);
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('All candidate Gemini models failed to generate plan');
}

/** Generate a contextual conversational chat reply using Gemini Flash with offline fallback. */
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
2. Conciseness: Keep responses crisp (2 to 4 short paragraphs or bullet points).
3. Language: Reply in ${languageName}.
4. Scientific Grounding: Never claim houseplants clean air. Recommend N95/N99 masks when pollution is high. Advise against dry sweeping, agarbatti, mosquito coils, and biomass burning.
5. Medical Safety: Never prescribe pharmaceutical doses; advise consulting a doctor if severe symptoms occur.
`;

  const contents = [
    { role: 'user', parts: [{ text: systemInstruction }] },
    {
      role: 'model',
      parts: [{ text: `Understood. I will provide direct, evidence-based smog guidance in ${languageName}.` }],
    },
    ...history.slice(-8).map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    })),
    { role: 'user', parts: [{ text: userMessage }] },
  ];

  let lastError: unknown = null;
  for (const model of GEMINI_CANDIDATE_MODELS) {
    const budgetMs = CHAT_MODEL_BUDGETS_MS[model] ?? 9_000;
    const t0 = Date.now();
    try {
      logger.info('Gemini', `Requesting chat reply with ${model} (budget ${budgetMs}ms)`);
      const response = await Promise.race([
        client.models.generateContent({
          model,
          contents,
          config: {
            temperature: 0.3,
            maxOutputTokens: 600,
            thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          },
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error(`Chat model ${model} timed out after ${budgetMs}ms`)), budgetMs)
        ),
      ]);

      if (response.text) {
        logger.info('Gemini', `Received chat reply with ${model} in ${Date.now() - t0}ms`);
        return response.text;
      }
      throw new Error(`Empty chat response from Gemini model ${model}`);
    } catch (err: unknown) {
      lastError = err;
      logger.error('Gemini', `Chat model ${model} failed in ${Date.now() - t0}ms`, err);
    }
  }

  logger.warn('Gemini', 'Falling back to offline rule-based chat reply', lastError);
  return generateOfflineChatReply(userMessage, profile, current);
}
