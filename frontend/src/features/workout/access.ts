const WORKOUT_ACCESS_KEY = 'fitzone.workout-access';

export function grantWorkoutAccess() {
  if (typeof window !== 'undefined') {
    window.sessionStorage.setItem(WORKOUT_ACCESS_KEY, '1');
  }
}

export function hasWorkoutAccess() {
  return typeof window !== 'undefined' && window.sessionStorage.getItem(WORKOUT_ACCESS_KEY) === '1';
}

export function clearWorkoutAccess() {
  if (typeof window !== 'undefined') {
    window.sessionStorage.removeItem(WORKOUT_ACCESS_KEY);
  }
}
