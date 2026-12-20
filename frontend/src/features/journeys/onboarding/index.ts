import type { JourneyType } from '../types';
import type { JourneyStepDef } from './step-types';
import { GYM_STEPS } from './gym-steps';
import { HOME_STEPS } from './home-steps';
import { WEIGHT_GAIN_STEPS } from './weight-gain-steps';
import { WEIGHT_LOSS_STEPS } from './weight-loss-steps';

export function getJourneySteps(type: JourneyType): JourneyStepDef[] {
  switch (type) {
    case 'weight-loss':
      return WEIGHT_LOSS_STEPS;
    case 'weight-gain':
      return WEIGHT_GAIN_STEPS;
    case 'gym':
      return GYM_STEPS;
    case 'home':
      return HOME_STEPS;
  }
}
