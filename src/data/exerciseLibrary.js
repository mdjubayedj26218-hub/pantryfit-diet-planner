/**
 * Curated Evidence-Based Exercise Library
 * ---------------------------------------------------------------------------
 * Each exercise maps cleanly to equipment filters, movement patterns,
 * compound vs isolation roles, and 2 practical form/injury-prevention cues.
 */

export const EQUIPMENT_OPTIONS = [
  { id: 'dumbbells', label: 'Dumbbells', description: 'Adjustable or fixed dumbbell pairs' },
  { id: 'barbells', label: 'Barbells & Rack', description: 'Olympic barbell, bench, squat rack' },
  { id: 'cables', label: 'Cables / Pulleys', description: 'Cable crossover, lat pulldown stack' },
  { id: 'machines', label: 'Gym Machines', description: 'Leg press, chest press, pec deck, smith' },
  { id: 'bodyweight', label: 'Bodyweight / Pull-up Bar', description: 'Pull-up/dip bar, floor, benches' },
];

export const PHYSIQUE_GOALS = [
  {
    id: 'lean_athletic',
    label: 'Lean & Athletic',
    tagline: 'Fat loss + muscle definition',
    calorieDelta: -350,
    summary: 'Preserves lean muscle in a -350 kcal deficit with crisp conditioning & moderate volume.',
  },
  {
    id: 'aesthetic_vtaper',
    label: 'Aesthetic V-Taper',
    tagline: 'Broad shoulders, back width, defined arms',
    calorieDelta: 300,
    summary: 'Prioritizes lateral delts, upper chest, and lat width on a +300 kcal lean surplus.',
  },
  {
    id: 'mass_size',
    label: 'Mass & Size',
    tagline: 'Maximum hypertrophy / bulking',
    calorieDelta: 300,
    summary: 'High-stimulus hypertrophy volume across major muscle groups with a +300 kcal surplus.',
  },
  {
    id: 'strength_foundation',
    label: 'Strength & Foundation',
    tagline: 'Compound strength focus',
    calorieDelta: 200,
    summary: 'Heavy 4–6 rep compound progression (squat, hinge, press, row) with +200 kcal fuel.',
  },
];

export const EXPERIENCE_LEVELS = [
  {
    id: 'beginner',
    label: 'Beginner (0–6 months)',
    detail: 'Mastering movement mechanics · 3 working sets per lift',
  },
  {
    id: 'intermediate',
    label: 'Intermediate (6–24 months)',
    detail: 'Consistent progression · balanced compound & isolation volume',
  },
  {
    id: 'advanced',
    label: 'Advanced (2+ years)',
    detail: 'Higher weekly set density · targeted weak-point specialization',
  },
];

export const WORKOUT_TIMINGS = [
  { id: 'morning', label: 'Morning (6:30 – 9:00 AM)', note: 'Pre-lunch training; mess eggs open at 12 PM' },
  { id: 'afternoon', label: 'Afternoon (3:00 – 5:00 PM)', note: 'Fueled by Lunch; Snacks + Dinner recovery' },
  { id: 'evening', label: 'Evening (5:30 – 8:00 PM)', note: 'Fueled by Snacks; Dinner + Eggs recovery' },
  { id: 'night', label: 'Night (8:30 – 10:30 PM)', note: 'Fueled by Dinner; late-night Eggs/Milk recovery (till 12 AM)' },
];

export const EXERCISE_LIBRARY = [
  // =========================================================================
  // HORIZONTAL PUSH (Chest / Front Delts / Triceps)
  // =========================================================================
  {
    id: 'bb_bench_press',
    name: 'Barbell Flat Bench Press',
    muscleGroup: 'Chest',
    pattern: 'horizontal_push',
    equipment: 'barbells',
    isCompound: true,
    cues: [
      'Pin shoulder blades back and down into the bench; keep forearms vertical under the bar.',
      'Lower to mid-chest with elbows tucked ~45° (never flared 90°) to protect shoulders.',
    ],
  },
  {
    id: 'bb_incline_press',
    name: 'Incline Barbell Press (30°)',
    muscleGroup: 'Upper Chest',
    pattern: 'horizontal_push',
    equipment: 'barbells',
    isCompound: true,
    cues: [
      'Set bench to a moderate 30° incline so upper chest works without over-recruiting front delts.',
      'Touch the upper chest cleanly under control; drive feet firmly into the floor.',
    ],
  },
  {
    id: 'db_incline_press',
    name: 'Incline Dumbbell Press',
    muscleGroup: 'Upper Chest',
    pattern: 'horizontal_push',
    equipment: 'dumbbells',
    isCompound: true,
    cues: [
      'Keep wrists stacked over elbows and lower dumbbells deep until a gentle upper-chest stretch.',
      'Press up in a slight arc without clanking dumbbells together at lockout.',
    ],
  },
  {
    id: 'db_flat_press',
    name: 'Flat Dumbbell Bench Press',
    muscleGroup: 'Chest',
    pattern: 'horizontal_push',
    equipment: 'dumbbells',
    isCompound: true,
    cues: [
      'Maintain a natural slight arch with glutes and upper back glued to the pad.',
      'Control a 2-second eccentric down to chest level before driving smoothly back up.',
    ],
  },
  {
    id: 'machine_chest_press',
    name: 'Seated Machine Chest Press',
    muscleGroup: 'Chest',
    pattern: 'horizontal_push',
    equipment: 'machines',
    isCompound: true,
    cues: [
      'Adjust seat height so handles line up with mid-chest, not neck or shoulders.',
      'Keep shoulders depressed away from ears and avoid locking elbows harshly.',
    ],
  },
  {
    id: 'pushups_weighted',
    name: 'Controlled Deficit / Tempo Push-Ups',
    muscleGroup: 'Chest',
    pattern: 'horizontal_push',
    equipment: 'bodyweight',
    isCompound: true,
    cues: [
      'Brace abs and glutes into a rigid plank so hips never sag toward the floor.',
      'Track elbows at a 45° angle relative to your torso and lower chest near the floor.',
    ],
  },
  {
    id: 'dips_chest',
    name: 'Parallel Bar Chest Dips',
    muscleGroup: 'Lower Chest & Triceps',
    pattern: 'horizontal_push',
    equipment: 'bodyweight',
    isCompound: true,
    cues: [
      'Lean torso slightly forward (~20°) and stop descent once upper arms are parallel to the floor.',
      'Keep shoulders packed down rather than shrugging up at the bottom.',
    ],
  },

  // =========================================================================
  // CHEST ISOLATION
  // =========================================================================
  {
    id: 'cable_chest_fly',
    name: 'High-to-Low / Mid Cable Fly',
    muscleGroup: 'Chest',
    pattern: 'chest_isolation',
    equipment: 'cables',
    isCompound: false,
    cues: [
      'Keep a soft fixed bend in your elbows and hug forward using chest contraction.',
      'Pause 1 second at full chest stretch without letting shoulders roll forward.',
    ],
  },
  {
    id: 'pec_deck_fly',
    name: 'Pec Deck / Machine Fly',
    muscleGroup: 'Chest',
    pattern: 'chest_isolation',
    equipment: 'machines',
    isCompound: false,
    cues: [
      'Set seat so elbows stay slightly below shoulder height and back stays flat against the pad.',
      'Squeeze palms/forearms together smoothly without jerking momentum.',
    ],
  },
  {
    id: 'db_incline_fly',
    name: 'Incline Dumbbell Fly',
    muscleGroup: 'Upper Chest',
    pattern: 'chest_isolation',
    equipment: 'dumbbells',
    isCompound: false,
    cues: [
      'Stop descent when upper arms reach torso level to avoid straining the anterior shoulder capsule.',
      'Think of sweeping elbows inward rather than pressing hands together.',
    ],
  },

  // =========================================================================
  // VERTICAL PUSH (Shoulders / Overhead)
  // =========================================================================
  {
    id: 'bb_ohp',
    name: 'Standing Barbell Overhead Press',
    muscleGroup: 'Shoulders',
    pattern: 'vertical_push',
    equipment: 'barbells',
    isCompound: true,
    cues: [
      'Squeeze glutes and brace ribs down so your lower back does not hyperextend.',
      'Move chin slightly back as bar passes your face, then push head "through the window" overhead.',
    ],
  },
  {
    id: 'db_shoulder_press',
    name: 'Seated Dumbbell Shoulder Press',
    muscleGroup: 'Shoulders',
    pattern: 'vertical_push',
    equipment: 'dumbbells',
    isCompound: true,
    cues: [
      'Angle elbows ~30° forward in the scapular plane instead of straight out to the sides.',
      'Lower dumbbells smoothly to ear height before pressing overhead.',
    ],
  },
  {
    id: 'machine_shoulder_press',
    name: 'Machine Overhead Shoulder Press',
    muscleGroup: 'Shoulders',
    pattern: 'vertical_push',
    equipment: 'machines',
    isCompound: true,
    cues: [
      'Align grip handles at chin level and keep lower back pressed firmly into the backrest.',
      'Press vertically without shrugging upper traps into your neck.',
    ],
  },
  {
    id: 'pike_pushup',
    name: 'Elevated Pike Push-Ups',
    muscleGroup: 'Shoulders',
    pattern: 'vertical_push',
    equipment: 'bodyweight',
    isCompound: true,
    cues: [
      'Hinge hips high into an inverted-V and lower your head forward ahead of your hands.',
      'Keep elbows tucked inward rather than flaring straight out.',
    ],
  },

  // =========================================================================
  // SIDE DELT (V-Taper Width Priority)
  // =========================================================================
  {
    id: 'db_lateral_raise',
    name: 'Dumbbell Lateral Raises',
    muscleGroup: 'Side Delts',
    pattern: 'side_delt',
    equipment: 'dumbbells',
    isCompound: false,
    cues: [
      'Raise arms slightly forward (~20° scapular plane) leading with elbows, stopping at shoulder height.',
      'Use a controlled weight with zero body swing to keep tension strictly on lateral delts.',
    ],
  },
  {
    id: 'cable_lateral_raise',
    name: 'Single-Arm Cable Lateral Raise',
    muscleGroup: 'Side Delts',
    pattern: 'side_delt',
    equipment: 'cables',
    isCompound: false,
    cues: [
      'Set pulley to wrist/thigh height for constant tension even at the bottom stretch.',
      'Sweep hand outward like reaching toward the opposite wall rather than shrugging up.',
    ],
  },
  {
    id: 'machine_lateral_raise',
    name: 'Machine Lateral Raise',
    muscleGroup: 'Side Delts',
    pattern: 'side_delt',
    equipment: 'machines',
    isCompound: false,
    cues: [
      'Drive through the elbow pads rather than gripping handles tightly with your forearms.',
      'Pause briefly at parallel and lower slowly for 2–3 seconds.',
    ],
  },
  {
    id: 'bb_wide_upright_row',
    name: 'Wide-Grip Barbell Upright Row',
    muscleGroup: 'Side Delts & Upper Traps',
    pattern: 'side_delt',
    equipment: 'barbells',
    isCompound: true,
    cues: [
      'Use a shoulder-width-plus grip and pull elbows out/up only to chest height (never jam shoulders).',
      'Lead with elbows rather than letting wrists curl higher than elbows.',
    ],
  },

  // =========================================================================
  // VERTICAL PULL (Lat Width / V-Taper)
  // =========================================================================
  {
    id: 'pullups',
    name: 'Wide / Neutral-Grip Pull-Ups',
    muscleGroup: 'Lats & Upper Back',
    pattern: 'vertical_pull',
    equipment: 'bodyweight',
    isCompound: true,
    cues: [
      'Initiate every rep by pulling shoulder blades down, then drive elbows toward your pockets.',
      'Avoid kipping or craning your neck over the bar; aim chest toward the bar.',
    ],
  },
  {
    id: 'lat_pulldown',
    name: 'Wide / Medium-Grip Lat Pulldown',
    muscleGroup: 'Lats',
    pattern: 'vertical_pull',
    equipment: 'cables',
    isCompound: true,
    cues: [
      'Lock thighs tightly under pads, lean back just ~10–15°, and pull bar to upper collarbone.',
      'Let lats stretch fully at the top before initiating the next pull.',
    ],
  },
  {
    id: 'machine_pulldown',
    name: 'Assisted Pull-Up / Diverging Pulldown Machine',
    muscleGroup: 'Lats',
    pattern: 'vertical_pull',
    equipment: 'machines',
    isCompound: true,
    cues: [
      'Keep chest proud and pull elbows down beside your ribcage instead of behind your torso.',
      'Control the return up smoothly without letting the stack slam.',
    ],
  },
  {
    id: 'db_pullover',
    name: 'Dumbbell Lat Pullover',
    muscleGroup: 'Lats & Serratus',
    pattern: 'vertical_pull',
    equipment: 'dumbbells',
    isCompound: false,
    cues: [
      'Keep ribs braced down so extension comes from the lats, not arching your lower back.',
      'Maintain a fixed soft bend in elbows as you sweep weight back and pull to eye level.',
    ],
  },

  // =========================================================================
  // HORIZONTAL PULL (Back Thickness & Posture)
  // =========================================================================
  {
    id: 'bb_bent_row',
    name: 'Barbell Bent-Over Row',
    muscleGroup: 'Mid-Back & Lats',
    pattern: 'horizontal_pull',
    equipment: 'barbells',
    isCompound: true,
    cues: [
      'Hinge hips back to a ~45° torso angle with a flat neutral spine; brace core tight.',
      'Row bar toward your lower ribs/navel rather than shrugging vertically.',
    ],
  },
  {
    id: 'db_one_arm_row',
    name: 'Single-Arm Dumbbell Row',
    muscleGroup: 'Lats & Mid-Back',
    pattern: 'horizontal_pull',
    equipment: 'dumbbells',
    isCompound: true,
    cues: [
      'Square your hips and shoulders parallel to the floor; avoid twisting torso to heave weight.',
      'Pull dumbbell in an arc back toward your hip pocket.',
    ],
  },
  {
    id: 'seated_cable_row',
    name: 'Seated Cable Row (Neutral Grip)',
    muscleGroup: 'Mid-Back & Rhomboids',
    pattern: 'horizontal_pull',
    equipment: 'cables',
    isCompound: true,
    cues: [
      'Keep torso tall and stationary instead of rocking back and forth with your lower back.',
      'Squeeze shoulder blades together for 1 second as handle meets your lower sternum.',
    ],
  },
  {
    id: 'chest_supported_row',
    name: 'Chest-Supported Machine Row',
    muscleGroup: 'Upper & Mid-Back',
    pattern: 'horizontal_pull',
    equipment: 'machines',
    isCompound: true,
    cues: [
      'Keep chest glued to the pad so lower back fatigue never limits your back stimulus.',
      'Allow shoulder blades to protract forward slightly for a full stretch each rep.',
    ],
  },
  {
    id: 'inverted_row',
    name: 'Bodyweight Inverted Row',
    muscleGroup: 'Upper Back & Lats',
    pattern: 'horizontal_pull',
    equipment: 'bodyweight',
    isCompound: true,
    cues: [
      'Hold a straight plank line from ankles to shoulders and pull sternum to the bar.',
      'Pause briefly at the top squeeze before lowering smoothly.',
    ],
  },

  // =========================================================================
  // REAR DELTS (Shoulder Health & 3D Aesthetics)
  // =========================================================================
  {
    id: 'cable_face_pull',
    name: 'Rope Cable Face Pulls',
    muscleGroup: 'Rear Delts & Rotator Cuff',
    pattern: 'rear_delt',
    equipment: 'cables',
    isCompound: false,
    cues: [
      'Pull rope ends toward your forehead/ears while externally rotating thumbs backward.',
      'Avoid flaring lower ribs or leaning back heavily to move the stack.',
    ],
  },
  {
    id: 'db_rear_delt_fly',
    name: 'Chest-Supported Dumbbell Rear Delt Fly',
    muscleGroup: 'Rear Delts',
    pattern: 'rear_delt',
    equipment: 'dumbbells',
    isCompound: false,
    cues: [
      'Sweep weights outward wide (like forming a T) rather than pinching traps together.',
      'Keep neck relaxed and pause briefly at peak contraction.',
    ],
  },
  {
    id: 'reverse_pec_deck',
    name: 'Reverse Pec Deck Machine Fly',
    muscleGroup: 'Rear Delts',
    pattern: 'rear_delt',
    equipment: 'machines',
    isCompound: false,
    cues: [
      'Use a neutral/palms-inward grip at shoulder height and push arms back in a wide arc.',
      'Do not let upper traps shrug up toward your ears.',
    ],
  },
  {
    id: 'bb_high_row_rear_delt',
    name: 'Wide-Grip Barbell High Row',
    muscleGroup: 'Rear Delts & Upper Back',
    pattern: 'rear_delt',
    equipment: 'barbells',
    isCompound: true,
    cues: [
      'Hinge forward ~45° and flare elbows wide (~75°) pulling bar toward upper chest.',
      'Pause 1 second at peak contraction with shoulders kept away from ears.',
    ],
  },

  // =========================================================================
  // QUAD COMPOUNDS (Legs)
  // =========================================================================
  {
    id: 'bb_back_squat',
    name: 'Barbell Back Squat',
    muscleGroup: 'Quads & Glutes',
    pattern: 'quad_compound',
    equipment: 'barbells',
    isCompound: true,
    cues: [
      'Take a big diaphragmatic breath before descending and push knees out aligned with toes.',
      'Maintain midfoot balance and torso angle throughout—avoid knees caving inward.',
    ],
  },
  {
    id: 'leg_press',
    name: '45° Machine Leg Press',
    muscleGroup: 'Quads & Glutes',
    pattern: 'quad_compound',
    equipment: 'machines',
    isCompound: true,
    cues: [
      'Keep lower back and tailbone flat against the seat pad—stop lowering before hips tuck under.',
      'Never snap knees into full hyperextension at the top.',
    ],
  },
  {
    id: 'db_goblet_squat',
    name: 'Heels-Elevated Dumbbell Goblet Squat',
    muscleGroup: 'Quads',
    pattern: 'quad_compound',
    equipment: 'dumbbells',
    isCompound: true,
    cues: [
      'Hold dumbbell tight against upper chest, elbows tucked in, and sink straight between knees.',
      'Drive through full foot evenly with upright chest.',
    ],
  },
  {
    id: 'db_bulgarian_split',
    name: 'Dumbbell Bulgarian Split Squat',
    muscleGroup: 'Quads & Glutes',
    pattern: 'quad_compound',
    equipment: 'dumbbells',
    isCompound: true,
    cues: [
      'Keep ~85% of weight on the front leg and track front knee gently over toes.',
      'Control descent for 2 seconds so rear knee softly grazes near the floor.',
    ],
  },
  {
    id: 'bw_bulgarian_split',
    name: 'Tempo Bodyweight Bulgarian Split Squat',
    muscleGroup: 'Quads & Glutes',
    pattern: 'quad_compound',
    equipment: 'bodyweight',
    isCompound: true,
    cues: [
      'Use a 3-second lowering phase and 1-second pause at bottom for high muscle tension.',
      'Keep torso tall and hips squared forward.',
    ],
  },

  // =========================================================================
  // HINGE COMPOUNDS (Hamstrings / Glutes / Posterior Chain)
  // =========================================================================
  {
    id: 'bb_rdl',
    name: 'Barbell Romanian Deadlift (RDL)',
    muscleGroup: 'Hamstrings & Glutes',
    pattern: 'hinge_compound',
    equipment: 'barbells',
    isCompound: true,
    cues: [
      'Push hips straight back like closing a car door while keeping bar shaving close to thighs/shins.',
      'Stop once hips stop moving backward (usually mid-shin) to keep spine neutral.',
    ],
  },
  {
    id: 'db_rdl',
    name: 'Dumbbell Romanian Deadlift',
    muscleGroup: 'Hamstrings & Glutes',
    pattern: 'hinge_compound',
    equipment: 'dumbbells',
    isCompound: true,
    cues: [
      'Keep a soft 15° knee bend fixed and hinge strictly at the hip joint with flat back.',
      'Drive hips forward via glutes rather than leaning backward at lockout.',
    ],
  },
  {
    id: 'cable_pull_through',
    name: 'Cable Rope Pull-Through',
    muscleGroup: 'Glutes & Hamstrings',
    pattern: 'hinge_compound',
    equipment: 'cables',
    isCompound: true,
    cues: [
      'Keep arms relaxed like ropes while hinging hips deeply backward between your legs.',
      'Lock out tall with strong glute squeeze without hyperextending lower spine.',
    ],
  },
  {
    id: 'machine_hamstring_curl',
    name: 'Seated / Lying Leg Curl Machine',
    muscleGroup: 'Hamstrings',
    pattern: 'hinge_compound',
    equipment: 'machines',
    isCompound: false,
    cues: [
      'Keep hips pinned into the seat/bench pad rather than lifting pelvis as knees flex.',
      'Control the straightening phase over 2–3 seconds for maximum hamstring growth.',
    ],
  },
  {
    id: 'bw_single_leg_bridge',
    name: 'Elevated Single-Leg Hip Thrust',
    muscleGroup: 'Glutes & Hamstrings',
    pattern: 'hinge_compound',
    equipment: 'bodyweight',
    isCompound: true,
    cues: [
      'Tuck chin slightly forward and keep ribs stacked down at top lockout.',
      'Pause 2 seconds at full glute squeeze every rep.',
    ],
  },

  // =========================================================================
  // LEG ISOLATION (Quads / Calves)
  // =========================================================================
  {
    id: 'leg_extension',
    name: 'Seated Leg Extension Machine',
    muscleGroup: 'Quads',
    pattern: 'leg_isolation',
    equipment: 'machines',
    isCompound: false,
    cues: [
      'Align knee joint directly with the machine pivot axis and pull yourself firmly into the seat.',
      'Pause 1 second at top knee extension and lower smoothly.',
    ],
  },
  {
    id: 'db_walking_lunge',
    name: 'Dumbbell Reverse / Walking Lunges',
    muscleGroup: 'Quads & Glutes',
    pattern: 'leg_isolation',
    equipment: 'dumbbells',
    isCompound: true,
    cues: [
      'Step smoothly into a 90°/90° lunge without slamming your back knee into the floor.',
      'Push firmly through the front heel and midfoot to stand.',
    ],
  },
  {
    id: 'sissy_bw_lunge',
    name: 'Bodyweight Step-Back Lunges',
    muscleGroup: 'Quads & Glutes',
    pattern: 'leg_isolation',
    equipment: 'bodyweight',
    isCompound: true,
    cues: [
      'Keep chest proud and front shin relatively vertical for balanced knee comfort.',
      'Maintain steady hip width rather than walking on a tightrope.',
    ],
  },

  // =========================================================================
  // BICEPS
  // =========================================================================
  {
    id: 'db_incline_curl',
    name: 'Incline / Alternating Dumbbell Curls',
    muscleGroup: 'Biceps',
    pattern: 'biceps',
    equipment: 'dumbbells',
    isCompound: false,
    cues: [
      'Pin elbows slightly behind or alongside torso; do not swing shoulders forward.',
      'Lower all the way to full elbow extension for the long-head bicep stretch.',
    ],
  },
  {
    id: 'bb_ez_curl',
    name: 'Barbell / EZ-Bar Bicep Curls',
    muscleGroup: 'Biceps',
    pattern: 'biceps',
    equipment: 'barbells',
    isCompound: false,
    cues: [
      'Keep glutes and abs tight so your torso stays still throughout the set.',
      'Curl smoothly up to shoulder height and take 2 full seconds on the way down.',
    ],
  },
  {
    id: 'cable_rope_curl',
    name: 'Cable Bicep Curl (Straight Bar / Rope)',
    muscleGroup: 'Biceps',
    pattern: 'biceps',
    equipment: 'cables',
    isCompound: false,
    cues: [
      'Step 1 foot back slightly for stability and keep elbows pinned to your sides.',
      'Squeeze hard at peak flexion without letting wrists curl inward excessively.',
    ],
  },
  {
    id: 'machine_preacher_curl',
    name: 'Preacher Curl Machine',
    muscleGroup: 'Biceps',
    pattern: 'biceps',
    equipment: 'machines',
    isCompound: false,
    cues: [
      'Tuck upper triceps firmly onto the pad; avoid lifting shoulders off the support.',
      'Stop just short of violent hyperextension at the bottom while keeping control.',
    ],
  },
  {
    id: 'chinup_bw',
    name: 'Underhand Chin-Ups / Supinated Inverted Curl',
    muscleGroup: 'Biceps & Lats',
    pattern: 'biceps',
    equipment: 'bodyweight',
    isCompound: true,
    cues: [
      'Use a shoulder-width underhand grip and pull strictly smoothly without swinging legs.',
      'Lower under a controlled 3-second negative.',
    ],
  },

  // =========================================================================
  // TRICEPS
  // =========================================================================
  {
    id: 'cable_tricep_pushdown',
    name: 'Rope / Bar Cable Tricep Pushdown',
    muscleGroup: 'Triceps',
    pattern: 'triceps',
    equipment: 'cables',
    isCompound: false,
    cues: [
      'Lock upper arms vertically against your ribcage; only the elbow hinge moves.',
      'Spread rope ends slightly at bottom lockout and control the return up past 90°.',
    ],
  },
  {
    id: 'db_overhead_tricep',
    name: 'Overhead Dumbbell Tricep Extension',
    muscleGroup: 'Triceps (Long Head)',
    pattern: 'triceps',
    equipment: 'dumbbells',
    isCompound: false,
    cues: [
      'Keep elbows pointed gently upward/forward and brace abs so lower back stays neutral.',
      'Sink behind your head for a deep triceps stretch before extending cleanly.',
    ],
  },
  {
    id: 'bb_skullcrusher',
    name: 'Barbell / EZ-Bar Skullcrushers',
    muscleGroup: 'Triceps',
    pattern: 'triceps',
    equipment: 'barbells',
    isCompound: false,
    cues: [
      'Angle upper arms slightly back (~15° past vertical) for continuous tension at lockout.',
      'Lower bar smoothly behind hairline rather than onto your forehead.',
    ],
  },
  {
    id: 'machine_tricep_dip',
    name: 'Seated Dip / Tricep Press Machine',
    muscleGroup: 'Triceps',
    pattern: 'triceps',
    equipment: 'machines',
    isCompound: true,
    cues: [
      'Keep shoulders pressed downward and torso upright to bias triceps over chest.',
      'Control eccentric smoothly up until elbows pass 90°.',
    ],
  },
  {
    id: 'bw_diamond_pushup',
    name: 'Close-Grip / Bench Tricep Dips & Push-Ups',
    muscleGroup: 'Triceps',
    pattern: 'triceps',
    equipment: 'bodyweight',
    isCompound: true,
    cues: [
      'Keep elbows tucked tightly alongside your ribs through the entire rep.',
      'Maintain a rigid core so hips do not dip.',
    ],
  },

  // =========================================================================
  // CALVES & CORE
  // =========================================================================
  {
    id: 'standing_calf_raise',
    name: 'Standing Calf Raises (Machine / Dumbbell)',
    muscleGroup: 'Calves',
    pattern: 'calves_abs',
    equipment: 'machines',
    isCompound: false,
    cues: [
      'Pause 2 full seconds in the deep bottom stretch so Achilles bounce does not steal work.',
      'Push squarely through the big-toe ball of your foot without rolling onto outer ankles.',
    ],
  },
  {
    id: 'db_calf_raise',
    name: 'Single-Leg Dumbbell Calf Raise',
    muscleGroup: 'Calves',
    pattern: 'calves_abs',
    equipment: 'dumbbells',
    isCompound: false,
    cues: [
      'Stand on a step edge with 1 hand lightly on a rail for balance and pause 2s at bottom.',
      'Drive straight up onto forefoot and squeeze top position for 1 second.',
    ],
  },
  {
    id: 'cable_crunch',
    name: 'Kneeling Rope Cable Crunch',
    muscleGroup: 'Core / Abs',
    pattern: 'calves_abs',
    equipment: 'cables',
    isCompound: false,
    cues: [
      'Hold hips fixed over knees and curl ribs down toward pelvis—do not just bow at the hips.',
      'Exhale fully at peak ab contraction for deeper core engagement.',
    ],
  },
  {
    id: 'hanging_leg_raise',
    name: 'Hanging / Captain-Chair Leg Raises',
    muscleGroup: 'Core / Lower Abs',
    pattern: 'calves_abs',
    equipment: 'bodyweight',
    isCompound: false,
    cues: [
      'Curl pelvis upward toward ribs rather than just swinging straight legs up with hip flexors.',
      'Lower slowly to stop body momentum between reps.',
    ],
  },
  {
    id: 'weighted_decline_crunch',
    name: 'Barbell / Plate-Loaded Ab Crunch or Plank',
    muscleGroup: 'Core / Abs',
    pattern: 'calves_abs',
    equipment: 'barbells',
    isCompound: false,
    cues: [
      'Curl spine cleanly off the pad under control instead of snapping up with momentum.',
      'Keep chin slightly tucked with a gap between chin and chest.',
    ],
  },
];

export const EXERCISE_BY_ID = Object.fromEntries(EXERCISE_LIBRARY.map((e) => [e.id, e]));
