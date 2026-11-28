import { ActiveTab } from '../Navigation';

/** Descriptor for a single spotlight step in the interactive demo guide. */
export interface TourStep {
  title: string;
  tab: ActiveTab;
  targetId: string;
  sentence: string;
}

/** Ordered steps displayed by the DemoTourModal spotlight walkthrough. */
export const TOUR_STEPS: TourStep[] = [
  {
    title: 'Today Smog Sky',
    tab: 'today',
    targetId: 'demo-today-hero',
    sentence:
      'Live procedural smog sky and 48-hour forecast wave adapting dynamically to real-time PM2.5.',
  },
  {
    title: 'Household Health Alert',
    tab: 'today',
    targetId: 'demo-household-alert',
    sentence:
      'AI-tailored vulnerability warnings computed specifically for children, elderly, and respiratory patients in your home.',
  },
  {
    title: 'What-If Smog Simulator',
    tab: 'simulator',
    targetId: 'demo-what-if',
    sentence:
      'Interactive dose simulator showing how N95 masks, metro commutes, and Corsi-Rosenthal box fans cut inhaled PM2.5.',
  },
  {
    title: 'Ask SVAS AI Assistant',
    tab: 'ask',
    targetId: 'demo-ask-chat',
    sentence:
      'Gemini-powered bilingual advisor grounded in your family profile and live 48-hour atmospheric forecasts.',
  },
  {
    title: 'Share Community Advisory',
    tab: 'today',
    targetId: 'demo-share-btn',
    sentence:
      'One-tap WhatsApp-ready community advisory in your language with localized smog warnings and precautions.',
  },
];
