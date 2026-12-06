import { Exercise } from '../models/Exercise.js';
import { defaultSets } from '../models/subSchemas.js';

// Real exercise names with short, factual descriptions. Library links stay empty.
const lib = (name, targetMuscle, description) => ({ name, targetMuscle, description });

const CORE_EXERCISES = [
  lib('Barbell Bench Press', 'chest', 'Press a barbell from the chest while lying on a flat bench.'),
  lib('Incline Dumbbell Press', 'chest', 'Press dumbbells on an incline bench to target the upper chest.'),
  lib('Push-Up', 'chest', 'Bodyweight press from the floor with a straight body line.'),
  lib('Cable Fly', 'chest', 'Bring cable handles together in front of the chest with a soft elbow bend.'),
  lib('Machine Chest Press', 'chest', 'Guided pressing movement for the chest.'),
  lib('Chest Dip', 'chest', 'Dip with a forward lean to emphasise the chest.'),

  lib('Deadlift', 'back', 'Lift a loaded barbell from the floor to standing.'),
  lib('Pull-Up', 'back', 'Pull your body up until the chin clears the bar.'),
  lib('Bent-Over Barbell Row', 'back', 'Row a barbell toward the lower ribs with a hinged torso.'),
  lib('Lat Pulldown', 'back', 'Pull a bar down toward the upper chest while seated.'),
  lib('Seated Cable Row', 'back', 'Row a cable handle to the torso with an upright chest.'),
  lib('Single-Arm Dumbbell Row', 'back', 'Row one dumbbell with support from a bench.'),

  lib('Overhead Press', 'shoulders', 'Press a barbell overhead from shoulder height.'),
  lib('Seated Dumbbell Press', 'shoulders', 'Press dumbbells overhead while seated with back support.'),
  lib('Lateral Raise', 'shoulders', 'Raise dumbbells out to the sides to shoulder height.'),
  lib('Front Raise', 'shoulders', 'Raise a weight forward to shoulder height with a straight arm.'),
  lib('Reverse Pec Deck', 'shoulders', 'Open the arms against resistance to work the rear shoulders.'),
  lib('Arnold Press', 'shoulders', 'Rotating dumbbell press from palms-in to palms-out.'),

  lib('Barbell Curl', 'biceps', 'Curl a barbell from the thighs to chest height.'),
  lib('Dumbbell Hammer Curl', 'biceps', 'Curl dumbbells with palms facing each other.'),
  lib('Preacher Curl', 'biceps', 'Curl with the upper arm supported on a preacher pad.'),
  lib('Cable Curl', 'biceps', 'Curl a low cable handle with a steady torso.'),
  lib('Incline Dumbbell Curl', 'biceps', 'Curl dumbbells while seated on an incline bench.'),

  lib('Close-Grip Bench Press', 'triceps', 'Bench press with a narrow grip to stress the triceps.'),
  lib('Triceps Pushdown', 'triceps', 'Push a cable attachment down while keeping elbows still.'),
  lib('Overhead Triceps Extension', 'triceps', 'Extend the elbows overhead with a weight behind the head.'),
  lib('Skull Crusher', 'triceps', 'Lower a bar toward the forehead while lying on a bench.'),
  lib('Bench Dip', 'triceps', 'Lower the body between benches using the arms.'),

  lib('Wrist Curl', 'forearms', 'Curl the wrists upward with forearms supported.'),
  lib('Reverse Wrist Curl', 'forearms', 'Extend the wrists upward with forearms supported.'),
  lib('Reverse Curl', 'forearms', 'Curl a bar with an overhand grip.'),
  lib("Farmer's Carry", 'forearms', 'Walk while holding heavy weights at your sides.'),

  lib('Plank', 'abs', 'Hold a straight body line on forearms and toes.'),
  lib('Hanging Leg Raise', 'abs', 'Raise straight or bent legs while hanging from a bar.'),
  lib('Cable Crunch', 'abs', 'Kneel and crunch down against a high cable.'),
  lib('Bicycle Crunch', 'abs', 'Alternate elbow-to-opposite-knee crunches while lying down.'),
  lib('Ab Wheel Rollout', 'abs', 'Roll a wheel forward from the knees and return.'),
  lib('Russian Twist', 'abs', 'Rotate the torso side to side while seated with feet lifted.'),

  lib('Barbell Shrug', 'traps', 'Lift the shoulders straight up while holding a barbell.'),
  lib('Dumbbell Shrug', 'traps', 'Shrug dumbbells upward with a brief hold.'),
  lib('Face Pull', 'traps', 'Pull a rope toward the face with high elbows.'),
  lib('Upright Row', 'traps', 'Raise a bar along the body toward the chin.'),

  lib('Back Squat', 'quads', 'Squat with a barbell across the upper back.'),
  lib('Front Squat', 'quads', 'Squat with a barbell held on the front shoulders.'),
  lib('Leg Press', 'quads', 'Push a loaded sled away with the feet.'),
  lib('Walking Lunge', 'quads', 'Step forward into alternating lunges.'),
  lib('Leg Extension', 'quads', 'Straighten the knees against a padded lever.'),
  lib('Goblet Squat', 'quads', 'Squat while holding one weight at the chest.'),
  lib('Bulgarian Split Squat', 'quads', 'Single-leg squat with the rear foot elevated.'),

  lib('Romanian Deadlift', 'hamstrings', 'Hinge at the hips with a barbell and lower to mid-shin.'),
  lib('Leg Curl', 'hamstrings', 'Bend the knees against resistance while lying or seated.'),
  lib('Good Morning', 'hamstrings', 'Hinge forward with a bar across the shoulders.'),
  lib('Nordic Curl', 'hamstrings', 'Lower the torso forward with anchored ankles.'),
  lib('Stiff-Leg Deadlift', 'hamstrings', 'Deadlift with nearly straight legs and a hip hinge.'),

  lib('Hip Thrust', 'glutes', 'Drive the hips up with shoulders supported on a bench.'),
  lib('Glute Bridge', 'glutes', 'Lift the hips from the floor while lying on your back.'),
  lib('Cable Kickback', 'glutes', 'Extend one leg back against a low cable.'),
  lib('Sumo Deadlift', 'glutes', 'Deadlift with a wide stance and toes turned out.'),
  lib('Step-Up', 'glutes', 'Step onto a platform one leg at a time.'),

  lib('Standing Calf Raise', 'calves', 'Rise onto the toes while standing under load.'),
  lib('Seated Calf Raise', 'calves', 'Rise onto the toes from a seated position.'),
  lib('Donkey Calf Raise', 'calves', 'Calf raise with the torso hinged forward.'),
  lib('Single-Leg Calf Raise', 'calves', 'Calf raise on one leg for extra balance work.'),

  lib('Treadmill Run', 'cardio', 'Steady or interval running on a treadmill.'),
  lib('Incline Walk', 'cardio', 'Walk uphill on a treadmill at a steady pace.'),
  lib('Stationary Cycling', 'cardio', 'Ride a stationary bike at a chosen resistance.'),
  lib('Rowing Machine', 'cardio', 'Row for distance or intervals on an ergometer.'),
  lib('Jump Rope', 'cardio', 'Skip with a rope at a steady or interval rhythm.'),
  lib('Stair Climber', 'cardio', 'Climb continuously on a stair machine.'),
  lib('Elliptical Trainer', 'cardio', 'Low-impact striding on an elliptical machine.')
];

// Expanded library: every muscle group gets a broad selection of free-weight,
// machine, cable, bodyweight and unilateral variations.
const extra = (targetMuscle, entries) =>
  entries.map(([name, description]) => lib(name, targetMuscle, description));

const EXTRA_EXERCISES = [
  ...extra('chest', [
    ['Incline Barbell Bench Press', 'Press a barbell on a 30-degree incline to load the upper chest.'],
    ['Decline Barbell Bench Press', 'Press a barbell on a decline bench to bias the lower chest.'],
    ['Dumbbell Bench Press', 'Press dumbbells from chest level to lockout with stable shoulders.'],
    ['Pec Deck Fly', 'Squeeze the arms together on a pec deck and control the return.'],
    ['Low-to-High Cable Fly', 'Pull low cable handles upward and inward to target the upper chest.'],
    ['High-to-Low Cable Fly', 'Bring high cable handles down and inward to target the lower chest.'],
    ['Dumbbell Fly', 'Lower dumbbells with soft elbows, then hug them together over the chest.'],
    ['Floor Press', 'Press a barbell or dumbbells from the floor to limit shoulder depth.'],
    ['Svend Press', 'Press a plate between the palms and squeeze the chest throughout.'],
    ['Deficit Push-Up', 'Push-up with hands elevated on blocks for a deeper chest stretch.'],
    ['Weighted Push-Up', 'Push-up with added load on the upper back while keeping a rigid torso.'],
    ['Landmine Chest Press', 'Press a landmine-loaded bar forward and up while keeping ribs down.']
  ]),

  ...extra('back', [
    ['Pendlay Row', 'Explosive barbell row from the floor to the lower ribs with a flat back.'],
    ['Chest-Supported Row', 'Row on an incline bench to reduce lower-back involvement.'],
    ['Inverted Row', 'Pull your chest to a fixed bar while keeping a straight body line.'],
    ['T-Bar Row', 'Row a loaded T-bar toward the torso with a stable hinge.'],
    ['Meadows Row', 'Single-arm landmine row with a staggered stance and controlled pull.'],
    ['Seal Row', 'Row a barbell while lying face down on a raised bench.']
  ]),

  ...extra('lats', [
    ['Wide-Grip Lat Pulldown', 'Pull a wide bar to the upper chest while keeping the torso tall.'],
    ['Neutral-Grip Lat Pulldown', 'Pull a neutral-grip handle to the chest with elbows driving down.'],
    ['Underhand Lat Pulldown', 'Pull a shoulder-width underhand bar to the chest with a tall torso.'],
    ['Straight-Arm Pulldown', 'Keep the arms almost straight and pull a cable down to the thighs.'],
    ['Wide-Grip Pull-Up', 'Pull up with a wide overhand grip and drive the elbows down.'],
    ['Chin-Up', 'Pull up with an underhand grip until the chin clears the bar.'],
    ['Single-Arm Lat Pulldown', 'Pull one cable handle down while keeping the torso stable.'],
    ['Dumbbell Pullover', 'Lower one dumbbell behind the head and pull it back over the chest.'],
    ['Machine Pullover', 'Drive the machine handles down through a controlled lat arc.'],
    ['Scapular Pull-Up', 'Hang from a bar and pull the shoulder blades down without bending elbows.']
  ]),

  ...extra('traps', [
    ['Trap Bar Shrug', 'Stand inside a trap bar and shrug the shoulders straight up.'],
    ['Cable Shrug', 'Shrug a low cable handle upward while keeping the arms straight.'],
    ['Prone Y-Raise', 'Lie face down and raise the arms into a Y to target the upper back.'],
    ['Prone T-Raise', 'Lie face down and raise the arms into a T with thumbs up.'],
    ['Bent-Over Cable Row', 'Hinge forward and row a low cable toward the lower ribs.'],
    ['Incline Bench Row', 'Lie chest-down on an incline and row dumbbells toward the ribs.'],
    ['Wide-Grip Seated Cable Row', 'Row a wide bar to the upper abdomen with elbows flared.'],
    ['Barbell High Pull', 'Pull a barbell explosively to chest height with high elbows.']
  ]),

  ...extra('lower_back', [
    ['Back Extension', 'Hinge over a back-extension bench and lift the torso with the glutes.'],
    ['45-Degree Back Extension', 'Hinge on a 45-degree bench and extend the hips under control.'],
    ['Seated Good Morning', 'Sit with a bar across the shoulders and hinge forward with a flat back.'],
    ['Superman', 'Lie face down and lift the arms and legs while keeping the neck neutral.'],
    ['Bird Dog', 'From all fours, extend the opposite arm and leg while bracing the core.'],
    ['Reverse Hyperextension', 'Swing the legs up on a reverse hyperextension bench with control.'],
    ['Rack Pull', 'Pull a barbell from knee height to standing with a braced spine.']
  ]),

  ...extra('shoulders', [
    ['Barbell Push Press', 'Dip and drive a barbell overhead using leg momentum and a strong lockout.'],
    ['Dumbbell Push Press', 'Dip and drive dumbbells overhead with a quick leg drive and control.'],
    ['Machine Shoulder Press', 'Press handles overhead on a guided machine with a full range.'],
    ['Z Press', 'Seated on the floor, press a barbell overhead with legs straight.'],
    ['Landmine Press', 'Press a landmine-loaded bar forward and overhead while bracing the core.']
  ]),

  ...extra('front_delts', [
    ['Barbell Front Raise', 'Raise a barbell forward to shoulder height with a controlled tempo.'],
    ['Cable Front Raise', 'Raise a low cable handle forward to shoulder height with a straight arm.'],
    ['Plate Front Raise', 'Raise a weight plate forward to eye level while keeping ribs down.'],
    ['Incline Front Raise', 'Lie on an incline bench and raise dumbbells forward against gravity.'],
    ['Dumbbell Front Raise', 'Raise dumbbells forward to shoulder height with soft elbows.'],
    ['Single-Arm Cable Front Raise', 'Face away from a low cable and raise one handle forward.']
  ]),

  ...extra('side_delts', [
    ['Dumbbell Lateral Raise', 'Raise dumbbells out to the sides with soft elbows and a controlled lower.'],
    ['Cable Lateral Raise', 'Raise a low cable handle out to the side with a straight arm.'],
    ['Machine Lateral Raise', 'Press the pads out to the sides on a lateral-raise machine.'],
    ['Lean-Away Lateral Raise', 'Hold a support and lean away while raising one dumbbell out to the side.'],
    ['Lu Raise', 'Raise dumbbells forward and out in a smooth arc to shoulder height.'],
    ['Egyptian Lateral Raise', 'Lean slightly and raise dumbbells out with the pinkies leading.']
  ]),

  ...extra('rear_delts', [
    ['Dumbbell Reverse Fly', 'Hinge forward and raise dumbbells out to the sides with soft elbows.'],
    ['Cable Reverse Fly', 'Pull cable handles apart at shoulder height with a slight forward lean.'],
    ['Bent-Over Reverse Fly', 'Hinge over and raise dumbbells outward to target the rear shoulders.'],
    ['Prone Reverse Fly', 'Lie face down on an incline and raise dumbbells out to the sides.'],
    ['Rear Delt Row', 'Row with high elbows to pull toward the rear shoulders and upper back.'],
    ['Band Pull-Apart', 'Hold a band at shoulder height and pull it apart while squeezing the rear delts.'],
    ['Reverse Cable Crossover', 'Pull high cables apart and back with straight arms to hit the rear delts.']
  ]),

  ...extra('biceps', [
    ['EZ-Bar Curl', 'Curl an EZ-bar from the thighs to chest height with a controlled tempo.'],
    ['Concentration Curl', 'Brace the elbow on the thigh and curl one dumbbell slowly.'],
    ['Spider Curl', 'Lie chest-down and curl dumbbells toward the shoulders with a squeeze.'],
    ['Bayesian Cable Curl', 'Face away from a low cable and curl the handle behind the body.'],
    ['Zottman Curl', 'Curl up with palms up, rotate, and lower with palms down.'],
    ['Drag Curl', 'Drag a barbell up the torso with elbows moving back and shoulders down.'],
    ['Machine Curl', 'Curl the handles on a machine while keeping the upper arms fixed.'],
    ['Incline Hammer Curl', 'Curl dumbbells on an incline bench with palms facing each other.']
  ]),

  ...extra('triceps', [
    ['Rope Triceps Pushdown', 'Push a rope down and spread the ends while keeping elbows fixed.'],
    ['Single-Arm Triceps Pushdown', 'Push one cable handle down with a fixed elbow and controlled return.'],
    ['Cable Overhead Extension', 'Face away from a cable and extend the elbows overhead.'],
    ['Dumbbell Overhead Extension', 'Hold one dumbbell overhead and extend the elbows with control.'],
    ['Diamond Push-Up', 'Push-up with hands close together to load the triceps.'],
    ['JM Press', 'Lower a bar toward the upper chest with elbows tucked, then press.'],
    ['Tate Press', 'Press dumbbells over the chest with elbows flared and extending.'],
    ['Triceps Kickback', 'Hinge forward and extend one elbow back with a brief squeeze.'],
    ['French Press', 'Lower a dumbbell behind the head and extend the elbows overhead.']
  ]),

  ...extra('forearms', [
    ['Behind-the-Back Wrist Curl', 'Curl a barbell behind the back with palms facing away.'],
    ['Wrist Extension', 'Lower and lift the wrists over a bench with a light weight.'],
    ['Hammer Hold', 'Hold heavy dumbbells at your sides for time with a firm grip.'],
    ['Plate Pinch', 'Pinch weight plates between the fingers and thumb for time.'],
    ['Dead Hang', 'Hang from a pull-up bar with straight arms for grip endurance.'],
    ['Reverse Cable Curl', 'Curl a low cable with an overhand grip and controlled tempo.'],
    ['Towel Grip Curl', 'Curl a bar wrapped in a towel to challenge the grip.'],
    ['Barbell Finger Roll', 'Roll a barbell up the fingers and back into the palm.']
  ]),

  ...extra('neck', [
    ['Neck Flexion', 'Lie on your back and lift the chin toward the chest with a small range.'],
    ['Neck Extension', 'Lie face down and lift the back of the head with a small controlled range.'],
    ['Lateral Neck Flexion', 'Tilt the head toward one shoulder against light resistance and return.'],
    ['Neck Harness Flexion', 'Attach a neck harness and curl the chin toward the chest under load.'],
    ['Neck Harness Extension', 'Attach a neck harness and extend the head back against resistance.'],
    ['Isometric Neck Hold', 'Hold the head still against gentle hand resistance in four directions.'],
    ['Plate Neck Curl', 'Lie on a bench with a light plate on a towel and curl the chin.']
  ]),

  ...extra('abs', [
    ['Crunch', 'Curl the shoulder blades off the floor with a controlled exhale.'],
    ['Reverse Crunch', 'Curl the hips off the floor and bring the knees toward the chest.'],
    ['Lying Leg Raise', 'Lift straight legs from the floor while pressing the lower back down.'],
    ['V-Up', 'Lift the arms and legs together into a V and lower with control.'],
    ['Hollow Body Hold', 'Hold a curved-body position with arms overhead and legs lifted.'],
    ['Dead Bug', 'Lower opposite arm and leg from a tabletop position while bracing.'],
    ['Dragon Flag', 'Lower and raise the body from the shoulders while keeping a rigid line.'],
    ['Toes-to-Bar', 'Hang and raise the toes to the bar with a controlled lower.'],
    ['Weighted Plank', 'Hold a plank with a plate on the upper back while bracing.'],
    ['Mountain Climber', 'Drive the knees toward the chest from a plank at a steady pace.'],
    ['Hanging Knee Raise', 'Hang and raise the knees toward the chest with a controlled lower.']
  ]),

  ...extra('obliques', [
    ['Side Plank', 'Hold a straight body line on one forearm and the side of the foot.'],
    ['Side Plank Hip Dip', 'From a side plank, lower the hip and lift it back with control.'],
    ['Cable Woodchopper', 'Rotate a high cable down across the body with a braced core.'],
    ['Pallof Press', 'Press a cable handle straight out from the chest while resisting rotation.'],
    ['Hanging Oblique Knee Raise', 'Hang and drive the knees toward one side with control.'],
    ['Dumbbell Side Bend', 'Hold one dumbbell and bend the torso sideways, then return.'],
    ['Suitcase Carry', 'Walk while holding one heavy weight on one side without leaning.'],
    ['Cross-Body Crunch', 'Bring one elbow toward the opposite knee while lying down.'],
    ['Windshield Wiper', 'Hang and rotate the legs side to side with a braced core.']
  ]),

  ...extra('quads', [
    ['Hack Squat', 'Squat on a machine with the back supported and feet on the platform.'],
    ['Smith Machine Squat', 'Squat with a fixed bar path and feet slightly forward.'],
    ['Sissy Squat', 'Lean back and bend the knees while keeping hips and torso aligned.'],
    ['Reverse Lunge', 'Step backward into a lunge and drive through the front heel.'],
    ['Split Squat', 'Hold a long stance and lower the back knee toward the floor.'],
    ['Pistol Squat', 'Squat on one leg with the free leg extended and controlled depth.'],
    ['Wall Sit', 'Hold a seated position against a wall with thighs near parallel.'],
    ['Box Squat', 'Sit back onto a box and drive up while keeping the torso braced.'],
    ['Cyclist Squat', 'Squat with heels elevated to bias the quads and stay upright.'],
    ['Terminal Knee Extension', 'Straighten the knee against a band from a slight bend.']
  ]),

  ...extra('hamstrings', [
    ['Seated Leg Curl', 'Curl the pad under the seat with a controlled return.'],
    ['Lying Leg Curl', 'Curl the pad toward the glutes while lying face down.'],
    ['Single-Leg Romanian Deadlift', 'Hinge on one leg with a dumbbell and keep the hips square.'],
    ['Dumbbell Romanian Deadlift', 'Hinge with dumbbells and lower until the hamstrings stretch.'],
    ['Glute-Ham Raise', 'Lower the torso from the knees and pull back with the hamstrings.'],
    ['Sliding Leg Curl', 'Bridge the hips and slide the heels out, then curl back in.'],
    ['Kettlebell Swing', 'Hinge and snap the hips to swing a kettlebell to chest height.'],
    ['Cable Pull-Through', 'Hinge and pull a low cable through the legs, then stand tall.']
  ]),

  ...extra('glutes', [
    ['Barbell Hip Thrust', 'Drive a loaded barbell up with the upper back on a bench.'],
    ['Single-Leg Hip Thrust', 'Drive one hip up with the other foot planted and ribs down.'],
    ['Frog Pump', 'Lie on your back with soles together and pump the hips up.'],
    ['Donkey Kick', 'From all fours, drive one heel up toward the ceiling.'],
    ['Sumo Squat', 'Wide-stance squat with toes out to load the glutes and adductors.'],
    ['B-Stance Hip Thrust', 'Hip thrust with one foot slightly forward to bias one glute.'],
    ['Deficit Reverse Lunge', 'Reverse lunge from a small step to increase the range.'],
    ['Hip Airplane', 'Balance on one leg and rotate the hips while keeping the spine long.'],
    ['Bodyweight Glute Kickback', 'From all fours, drive one heel back and up with a squeeze.'],
    ['Lateral Step-Up', 'Step up sideways onto a box and control the descent.']
  ]),

  ...extra('calves', [
    ['Smith Machine Calf Raise', 'Rise onto the toes under a fixed bar with a full stretch.'],
    ['Leg Press Calf Raise', 'Press the platform away with the toes and lower the heels fully.'],
    ['Tibialis Raise', 'Raise the toes toward the shins while keeping the heels down.'],
    ['Eccentric Calf Raise', 'Rise onto both toes and lower slowly on one leg.'],
    ['Weighted Calf Raise', 'Hold dumbbells and rise onto the toes with a controlled tempo.'],
    ['Calf Press', 'Press a sled with the balls of the feet and hold the top.']
  ]),

  ...extra('adductors', [
    ['Adductor Machine', 'Squeeze the knees together against the machine pads and return slowly.'],
    ['Copenhagen Plank', 'Hold a side plank with the top leg on a bench and squeeze inward.'],
    ['Cable Hip Adduction', 'Pull one leg inward against a low cable with a stable torso.'],
    ['Side-Lying Hip Adduction', 'Lie on your side and lift the bottom leg toward the top leg.'],
    ['Cossack Squat', 'Shift into a deep side squat while keeping the other leg straight.'],
    ['Wide-Stance Leg Press', 'Press a sled with a wide stance and knees tracking over toes.'],
    ['Sliding Adductor', 'Slide one leg inward on a smooth surface while standing tall.'],
    ['Sumo Squat Hold', 'Hold a wide squat with toes out and knees tracking over toes.']
  ]),

  ...extra('abductors', [
    ['Hip Abduction Machine', 'Push the knees apart against the machine pads and return slowly.'],
    ['Cable Hip Abduction', 'Pull one leg outward against a low cable with a stable torso.'],
    ['Side-Lying Hip Abduction', 'Lie on your side and lift the top leg with control.'],
    ['Clamshell', 'Lie on your side with knees bent and open the top knee.'],
    ['Lateral Band Walk', 'Walk sideways against a band while keeping the knees apart.'],
    ['Monster Walk', 'Step forward and diagonally against a band with a wide stance.'],
    ['Standing Hip Abduction', 'Stand tall and lift one leg out to the side against resistance.'],
    ['Fire Hydrant', 'From all fours, lift one bent leg out to the side with control.']
  ]),

  ...extra('full_body', [
    ['Burpee', 'Squat, kick back to a plank, push up, and jump back to standing.'],
    ['Kettlebell Clean', 'Drive a kettlebell to the shoulder with a hip snap and soft catch.'],
    ['Turkish Get-Up', 'Stand up from lying with a weight held overhead in controlled steps.'],
    ['Thruster', 'Front squat into an overhead press in one continuous movement.'],
    ['Clean and Press', 'Lift a bar to the shoulders and press it overhead in two phases.'],
    ['Kettlebell Snatch', 'Drive a kettlebell overhead in one continuous hip-driven movement.'],
    ['Man Maker', 'Push-up, row, clean and press dumbbells in one flowing sequence.'],
    ['Bear Crawl', 'Crawl on hands and feet with knees low and a braced core.'],
    ['Battle Ropes', 'Create fast alternating waves with heavy ropes from a braced stance.'],
    ['Sled Push', 'Drive a loaded sled forward with short, powerful steps.'],
    ['Sandbag Carry', 'Walk while carrying a sandbag on one shoulder or across the chest.'],
    ['Burpee Pull-Up', 'Burpee into a pull-up with a controlled landing and strict pull.']
  ]),

  ...extra('cardio', [
    ['Outdoor Run', 'Run outdoors at a steady or interval pace on varied terrain.'],
    ['Incline Sprint', 'Sprint uphill on a treadmill or hill for short intervals.'],
    ['Assault Bike', 'Pedal and push against air resistance for intervals or steady work.'],
    ['SkiErg', 'Pull the handles down with a strong hinge in a smooth rhythm.'],
    ['Stair Running', 'Run up stairs or stadium steps at a controlled pace.'],
    ['Jumping Jacks', 'Jump while raising the arms and spreading the feet in rhythm.'],
    ['High Knees', 'Run in place while driving the knees toward hip height.'],
    ['Box Jump', 'Jump onto a box and step down with soft landings.'],
    ['Shadow Boxing', 'Throw controlled punches and move on the feet for rounds.'],
    ['Swimming', 'Swim continuous laps at an easy or interval pace.'],
    ['Hiking', 'Walk on hilly trails at a steady effort.'],
    ['Sled Drag', 'Drag a loaded sled backward or forward with steady steps.'],
    ['Rowing Intervals', 'Alternate hard and easy rowing efforts on an ergometer.']
  ])
];

export const LIBRARY_EXERCISES = [...CORE_EXERCISES, ...EXTRA_EXERCISES];

function equipmentFor(name, targetMuscle) {
  const text = name.toLowerCase();
  const equipment = new Set();

  if (/barbell|bench press|deadlift|back squat|front squat|overhead press|clean and press|snatch|bent-over/.test(text)) {
    equipment.add('barbell');
  }
  if (/dumbbell|goblet|arnold press|hammer curl/.test(text)) equipment.add('dumbbells');
  if (/machine|cable|pec deck|leg press|smith|pulldown|pushdown|pec fly|hack squat/.test(text)) {
    equipment.add('machines');
  }
  if (/band/.test(text)) equipment.add('resistance_bands');
  if (/run|sprint|bike|row(ing)?|swim|jump rope|ski|stair|treadmill|elliptical/.test(text)) {
    equipment.add('cardio_machine');
  }
  if (
    /push-up|pull-up|chin-up|dip|plank|burpee|lunge|bodyweight|hollow|crunch|leg raise|mountain climber|bear crawl/.test(
      text
    ) ||
    targetMuscle === 'cardio'
  ) {
    equipment.add('bodyweight');
  }

  return equipment.size ? [...equipment] : ['bodyweight'];
}

function contraindicationsFor(name) {
  const text = name.toLowerCase();
  const list = [];
  if (/deadlift|barbell row|back squat|front squat|good morning|hip hinge|bent-over/.test(text)) {
    list.push('lower_back');
  }
  if (/squat|lunge|leg press|leg extension|step-up|pistol/.test(text)) list.push('knee');
  if (/overhead press|shoulder press|upright row|lateral raise|front raise|arnold press/.test(text)) {
    list.push('shoulder');
  }
  if (/wrist curl|wrist extension|farmer/.test(text)) list.push('wrist');
  if (/neck|shrug/.test(text)) list.push('neck');
  if (/hip thrust|glute bridge|hip abduction|hip adduction/.test(text)) list.push('hip');
  if (/calf raise|jump rope|box jump/.test(text)) list.push('ankle');
  return [...new Set(list)];
}

export async function seedExerciseLibrary() {
  const operations = LIBRARY_EXERCISES.map((exercise) => {
    const equipment = equipmentFor(exercise.name, exercise.targetMuscle);
    const contraindications = contraindicationsFor(exercise.name);
    return {
      updateOne: {
        filter: { owner: null, nameLower: exercise.name.toLowerCase() },
        update: {
          $setOnInsert: {
            name: exercise.name,
            nameLower: exercise.name.toLowerCase(),
            targetMuscle: exercise.targetMuscle,
            description: exercise.description,
            sets: defaultSets(),
            links: [],
            owner: null,
            isCustom: false
          },
          $set: { equipment, contraindications }
        },
        upsert: true
      }
    };
  });

  await Exercise.bulkWrite(operations);
  return Exercise.countDocuments({ owner: null, nameLower: { $exists: true } });
}
