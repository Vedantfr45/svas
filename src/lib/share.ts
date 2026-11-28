import { CurrentAirData, UserProfile, Language } from '@/types';
import { logger } from '@/lib/logger';

/**
 * Generate a short, WhatsApp-ready advisory message in the user's language
 */
export function generateShareAdvisoryText(
  city: string,
  current: CurrentAirData,
  profile: UserProfile | null,
  lang: Language = 'en'
): string {
  const pm25 = Math.round(current.pm2_5);
  const cpcb = current.cpcb_category;
  const usAqi = current.us_aqi;

  if (lang === 'hi') {
    return `*🌫️ श्वास (SVAS) वायु गुणवत्ता चेतावनी: ${city}*
वायु स्तर: *${cpcb}* (PM2.5: *${pm25} µg/m³*, US AQI: ${usAqi})

*आज के 3 ज़रूरी उपाय:*
1. 🛡️ *N95 मास्क:* बाहर निकलते समय बिना वाल्व वाला N95 मास्क ज़रूर पहनें।
2. 🪟 *खिड़कियां बंद रखें:* दोपहर 1:00 बजे से पहले कमरे न खोलें (ज़मीनी स्मॉग सबसे घना है)।
3. 🧹 *गीला पोछा:* सूखे झाड़ू की जगह गीले कपड़े से पोछा लगाएं; अगरबत्ती या मच्छर कॉइल न जलाएं।

${profile?.household.hasKids || profile?.household.hasElderly ? '⚠️ बच्चों और बुजुर्गों को आज घर के अंदर ही रखें।' : '⚠️ फेफड़ों की सुरक्षा के लिए बाहरी व्यायाम टालें।'}

लाइव विंटर स्मॉग अपडेट देखें SVAS पर:
https://svas.run`;
  }

  if (lang === 'mr') {
    return `*🌫️ श्वास (SVAS) हवा गुणवत्ता इशारा: ${city}*
हवेचा दर्जा: *${cpcb}* (PM2.5: *${pm25} µg/m³*, US AQI: ${usAqi})

*आजचे ३ अत्यंत महत्त्वाचे उपाय:*
1. 🛡️ *N95 मास्क:* प्रवासात किंवा बाहेर पडताना N95 मास्क वापरा.
2. 🪟 *खिडक्या बंद:* दुपारी १ वाजेपर्यंत खिडक्या घट्ट बंद ठेवा (धुरके जमिनीवर साचले आहे).
3. 🧹 *ओला बोळा:* कोरड्या झाडूऐवजी ओला बोळा वापरा; अगरबत्ती किंवा डास कॉइल जाळू नका।

${profile?.household.hasKids || profile?.household.hasElderly ? '⚠️ लहान मुले व ज्येष्ठ नागरिकांना घरातच ठेवा.' : '⚠️ आरोग्यासाठी आज बाहेरील धावणे/व्यायाम टाळा.'}

थेट अपडेटसाठी SVAS पहा:
https://svas.run`;
  }

  // Default English
  return `*🌫️ SVAS Air Advisory: ${city}*
Air Quality: *${cpcb}* (PM2.5: *${pm25} µg/m³*, US AQI: ${usAqi})

*Top 3 Actions Today:*
1. 🛡️ *N95 on Commute:* Filter fine road exhaust (PM2.5 drops by 95%).
2. 🪟 *Seal Windows:* Keep closed until 1:00 PM (winter inversion traps ground smoke).
3. 🧹 *Wet-Mop Only:* Avoid dry sweeping; burn zero incense or mosquito coils indoors.

${profile?.household.hasKids || profile?.household.hasElderly ? '⚠️ Keep children and elderly members strictly indoors.' : '⚠️ Avoid morning outdoor runs or heavy exertion.'}

Check live hourly smog guidance on SVAS:
https://svas.run`;
}

/**
 * Trigger Web Share API with clipboard copy fallback
 */
export async function shareAdvisory(payload: {
  title: string;
  text: string;
  url?: string;
}): Promise<{ shared: boolean; copied: boolean }> {
  if (typeof navigator !== 'undefined' && navigator.share) {
    try {
      await navigator.share(payload);
      return { shared: true, copied: false };
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        return { shared: false, copied: false };
      }
    }
  }

  // Fallback to Clipboard API
  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(payload.text);
      return { shared: false, copied: true };
    } catch (clipErr: unknown) {
      logger.warn('Share', 'Clipboard write failed', clipErr);
    }
  }

  return { shared: false, copied: false };
}
