import type { GuidedJourneyType, JourneyType } from './types';

export interface JourneyMeta {
  type: JourneyType;
  label: string;
  eyebrow: string;
  tagline: string;
  bullets: string[];
  duration: string;
  onboardingPath: string;
  dashboardPath: string;
  startLabel: string;
}

export const JOURNEY_META: Record<JourneyType, JourneyMeta> = {
  gym: {
    type: 'gym',
    label: 'Gym Journey',
    eyebrow: 'GYM JOURNEY',
    tagline: 'Strength. Progress. Gym.',
    bullets: ['Weekly workout plan', 'Set-by-set logging', 'Progress charts'],
    duration: 'Ongoing',
    onboardingPath: '/journeys/onboarding/gym',
    dashboardPath: '/dashboard',
    startLabel: 'Start'
  },
  'weight-loss': {
    type: 'weight-loss',
    label: 'Weight Loss',
    eyebrow: 'WEIGHT LOSS',
    tagline: 'Safely. With daily AI guidance.',
    bullets: ['3-week plan', 'Daily meal log', 'Next-day suggestions'],
    duration: '3 weeks',
    onboardingPath: '/journeys/onboarding/weight-loss',
    dashboardPath: '/journeys/weight-loss',
    startLabel: 'Start'
  },
  'weight-gain': {
    type: 'weight-gain',
    label: 'Weight Gain',
    eyebrow: 'WEIGHT GAIN',
    tagline: 'Healthy gain. Not junk.',
    bullets: ['Cause-first check', 'Calorie surplus plan', 'Strength training'],
    duration: '3 weeks',
    onboardingPath: '/journeys/onboarding/weight-gain',
    dashboardPath: '/journeys/weight-gain',
    startLabel: 'Start'
  },
  home: {
    type: 'home',
    label: 'Home Workout / Fitness',
    eyebrow: 'HOME WORKOUT',
    tagline: 'Fit ghar par, bina gym ke.',
    bullets: ['Bodyweight/bands plan', 'Session tracking', 'Fitness progress'],
    duration: 'Ongoing / 4-week cycles',
    onboardingPath: '/journeys/onboarding/home',
    dashboardPath: '/journeys/home',
    startLabel: 'Start'
  }
};

export const JOURNEY_ORDER: JourneyType[] = ['gym', 'weight-loss', 'weight-gain', 'home'];

export type DietJourneyType = 'weight-loss' | 'weight-gain';

export const GUIDED_TYPES: GuidedJourneyType[] = ['weight-loss', 'weight-gain', 'home'];

export function isJourneyType(value: string | undefined | null): value is JourneyType {
  return value === 'weight-loss' || value === 'weight-gain' || value === 'gym' || value === 'home';
}

export function isGuidedType(value: string | undefined | null): value is GuidedJourneyType {
  return value === 'weight-loss' || value === 'weight-gain' || value === 'home';
}

export function isDietJourney(type: string | undefined | null): type is DietJourneyType {
  return type === 'weight-loss' || type === 'weight-gain';
}
