/**
 * Step-by-step execution instructions for every movement in the Kinetix catalog.
 * Paired with each exercise's biomechanical form cues for both web and mobile APK.
 */
export const EXERCISE_INSTRUCTIONS: Record<string, string[]> = {
  // 1. HORIZONTAL PUSH LADDER
  push_wall: [
    'Stand facing a solid wall about an arm’s length away with feet hip-width apart.',
    'Place palms flat on the wall at chest height, slightly wider than shoulder-width, fingers pointing up.',
    'Brace your abs and glutes into a straight line from heels to head, then bend elbows at ~45° to lower your chest smoothly toward the wall.',
    'Pause briefly just before your nose or chest touches the wall without letting hips sag.',
    'Exhale and push firmly through your palms back to full arm extension, spreading your shoulder blades slightly at the top.',
  ],
  push_incline: [
    'Place hands slightly wider than shoulder-width on a sturdy bench, plyo box, or low bar.',
    'Step feet back until your body forms a rigid diagonal plank from ankles to crown of head.',
    'Inhale and lower your lower chest smoothly toward the edge of the surface with elbows tracking 35–45° behind your ribs.',
    'Lightly touch your chest to the surface while keeping your core tight and heels driven back.',
    'Exhale and press to full elbow lockout, finishing by pushing your upper back tall (scapular protraction).',
  ],
  push_standard: [
    'Start in a high plank on the floor with hands stacked under shoulders, fingers spread wide, and palms screwed gently outward.',
    'Squeeze glutes, quads, and abs to create a rigid hollow-body plank with ribs tucked down.',
    'Inhale and descend under control over 2 seconds, keeping elbows angled ~40° from your torso.',
    'Touch your chest gently to the floor while keeping your hips and chest moving as one unit.',
    'Exhale and drive powerfully through the floor to full elbow lockout and protracted shoulder blades.',
  ],
  push_diamond: [
    'Assume a high plank position and bring hands close beneath your sternum so thumbs and index fingers form a diamond or narrow triangle.',
    'Set your shoulders down away from your ears and lock your pelvis into a slight posterior tilt.',
    'Inhale and lower your chest straight down toward the center of your hands, keeping elbows grazing close to your ribs.',
    'Pause for a brief beat at the bottom without resting your torso on your hands.',
    'Exhale and squeeze triceps and inner chest to press back to full lockout.',
  ],
  push_archer: [
    'Set up in a wide push-up stance with hands placed 1.5× to 2× shoulder-width apart and fingers turned 45° outward.',
    'Brace your core and shift your weight over your right arm while keeping your left arm locked straight out to the side.',
    'Inhale and bend your right elbow smoothly, lowering your chest toward your right hand as the left palm slides or pivots onto the heel.',
    'Pause briefly at full depth over the working hand without letting your hips twist.',
    'Exhale and press straight up through the working arm to center, then repeat on the opposite side.',
  ],
  push_pseudo_planche: [
    'Start in a high plank with hands near lower rib/waist height and fingers turned 45–90° outward to protect your wrists.',
    'Push through the floor to protract your shoulder blades, then shift your shoulders forward well ahead of your wrists.',
    'Hold that forward shoulder lean as you inhale and bend your elbows close to your ribs, descending to chest-near-floor depth.',
    'Avoid letting your shoulders drift backward over your wrists at the bottom.',
    'Exhale and press back up along the same forward-leaning path, finishing with locked elbows and maximal protraction.',
  ],
  push_tuck_planche: [
    'Grip parallettes (or floor) shoulder-width apart, lock your elbows straight, and protract your shoulder blades hard.',
    'Lean shoulders forward until your feet float off the floor and tuck knees tightly toward your chest with hips level with shoulders.',
    'Control the descent by leaning slightly further forward as you bend elbows close to your sides, keeping knees suspended.',
    'Lower until your shoulders reach near hand height without letting your toes touch down.',
    'Drive smoothly back up into a straight-arm, protracted tuck planche lockout before starting the next rep.',
  ],

  // 2. VERTICAL PUSH / HANDSTAND LADDER
  vpush_pike_hold: [
    'Start on hands and knees, then plant palms shoulder-width apart and lift your hips high into an inverted V.',
    'Walk your feet forward toward your hands until your torso is as vertical as your hamstring mobility allows.',
    'Press the floor away aggressively to elevate your shoulders toward your ears and lock your elbows completely straight.',
    'Fix your gaze between your hands with a neutral neck and brace your ribs inward.',
    'Hold steadily for the prescribed duration while breathing calmly, then step back down under control.',
  ],
  vpush_pike_pushup: [
    'Enter an inverted-V pike position with hands shoulder-width apart, heels slightly lifted, and hips high.',
    'Shift your shoulders forward over your fingertips so your forearms stay vertical as you begin to descend.',
    'Inhale and lower the crown of your head forward in front of your hands (forming a triangle between head and palms).',
    'Touch the floor lightly with control—never bounce your head—keeping elbows tucked rather than flaring wide.',
    'Exhale and press upward and slightly back, pushing your head through your arms to full overhead lockout.',
  ],
  vpush_elevated_pike: [
    'Place your toes or shins on a sturdy bench or plyo box and walk your hands back until your torso stacks vertically over your wrists.',
    'Brace your core, lock elbows, and shift weight cleanly into your palms and fingertips.',
    'Inhale and lower your head smoothly toward a target spot just forward of your fingertips while keeping elbows stacked over wrists.',
    'Pause lightly at full depth (or dip deeper between parallettes if using them).',
    'Exhale and drive straight up to full overhead shoulder elevation and lockout.',
  ],
  vpush_wall_hspu: [
    'Walk your feet backward up a solid wall into a tight chest-to-wall handstand with hands 15–25 cm from the wall.',
    'Squeeze glutes, point toes, and brace your core so only your toes lightly contact the wall.',
    'Inhale and bend your elbows forward/inward, shifting shoulders slightly forward as your head lowers smoothly toward a mat between or slightly ahead of your hands.',
    'Touch lightly at full depth without collapsing your core or arching your lower back.',
    'Exhale and press aggressively through your palms until elbows lock and shoulders push tall overhead.',
  ],
  vpush_freestanding_hspu: [
    'Kick or press into a controlled freestanding handstand on the floor or parallettes and establish calm balance for 2 seconds.',
    'Engage your fingertips and begin bending your elbows slowly, letting your shoulders shift slightly forward to stay centered over your base.',
    'Descend smoothly to head-to-floor (or parallette depth) while keeping your legs together and core braced.',
    'Transition smoothly at the bottom without stalling or dropping weight into your neck.',
    'Press straight back up to full lockout, using subtle fingertip adjustments to finish in a motionless freestanding line.',
  ],

  // 3. DIPS LADDER
  dip_bench: [
    'Sit on the edge of a sturdy bench or chair and grip the front edge beside your hips with fingers pointing forward.',
    'Walk your feet forward with knees bent ~90° and slide your hips just clear of the bench.',
    'Roll shoulders down and back away from your ears, then inhale as you bend elbows straight behind you.',
    'Lower smoothly until your upper arms are parallel to the floor (stop before shoulders roll forward).',
    'Exhale and drive through your palms to lock your elbows cleanly at the top.',
  ],
  dip_support_hold: [
    'Grip parallel bars firmly at shoulder width and step or jump cleanly to straight-arm top support.',
    'Lock your elbows completely straight and press your shoulders down aggressively away from your ears.',
    'Bring legs together slightly forward of your hips in a subtle hollow body brace.',
    'Keep chest proud, gaze forward, and avoid letting your shoulders shrug upward as fatigue builds.',
    'Hold steady for the target time, then lower or step off the bars cleanly.',
  ],
  dip_negative: [
    'Step up from a box or jump smoothly into a locked top support on parallel bars with shoulders depressed.',
    'Lean your torso slightly forward (~15°) and keep your elbows pointed straight back.',
    'Inhale and lower yourself slowly over a strict 4–5 second count until your shoulders drop just below elbow level.',
    'Maintain tension through your chest and triceps at the bottom without collapsing into your shoulder joints.',
    'Place feet safely back on the box or floor, reset to the top, and begin the next eccentric rep.',
  ],
  dip_parallel: [
    'Mount parallel bars into a locked top support with scapulae depressed, core braced, and slight forward lean.',
    'Inhale and lower under control over 2 seconds, keeping elbows tracking back rather than flaring wide.',
    'Descend until your elbows reach at least a 90° angle and shoulders sit level with or slightly below elbows.',
    'Pause briefly without bouncing out of the bottom.',
    'Exhale and press strongly through your palms back to full elbow lockout and depressed shoulders.',
  ],
  dip_ring: [
    'Mount gymnastic rings into a stable support hold with rings turned out (RTO) 30–45° and straps not rubbing your arms.',
    'Turn rings to neutral as you inhale and lower smoothly, keeping rings pinned close to your ribs.',
    'Descend until your biceps touch the rings and shoulders drop slightly below elbows without letting rings drift wide.',
    'Drive powerfully upward while pulling the rings inward toward your torso.',
    'Lock elbows completely at the top and rotate palms outward (RTO) for 1 second before the next rep.',
  ],
  dip_weighted: [
    'Secure a dip belt tightly around your hips (or fasten a weight vest) so the load hangs centered without swinging.',
    'Step smoothly into top support, lock elbows, depress your shoulders, and stabilize the hanging weight.',
    'Inhale and lower with a controlled 2–3 second descent to full 90°+ elbow depth.',
    'Keep legs still and core tight at the bottom—avoid kipping or swinging the weight to start the ascent.',
    'Exhale and drive explosively back to a strong, locked-out support position.',
  ],

  // 4. VERTICAL PULL LADDER
  pull_dead_hang: [
    'Reach up and grip the pull-up bar slightly wider than shoulder-width with palms facing away and thumbs wrapped around the bar.',
    'Lift your feet off the ground so your full bodyweight hangs with completely straight arms.',
    'Alternate gently between a relaxed shoulder stretch and actively pulling your shoulder blades down away from your ears.',
    'Tuck your ribs down, squeeze your legs together, and eliminate any body swing.',
    'Breathe steadily through your nose for the target duration before stepping down safely.',
  ],
  pull_scapular: [
    'Hang from the pull-up bar with an overhand grip slightly wider than shoulder-width and elbows locked straight.',
    'Start from a relaxed dead hang with shoulders elevated near your ears.',
    'Without bending your elbows at all, exhale and pull your shoulder blades down and slightly together to lift your chest 5–8 cm.',
    'Hold the depressed top position for a crisp 1-second pause while keeping ribs tucked.',
    'Inhale and smoothly lower back into a controlled dead hang before the next rep.',
  ],
  pull_negative: [
    'Use a sturdy box or step to start at the top of a pull-up with your chin cleanly over the bar and chest close to the bar.',
    'Squeeze your shoulder blades down and back, brace your core, and lift your feet off the box.',
    'Inhale and lower yourself as slowly and evenly as possible over 4–5 full seconds.',
    'Stay especially controlled through the bottom third until your elbows reach full dead-hang extension.',
    'Step back onto the box to reset at the top without jumping wildly, and repeat.',
  ],
  pull_strict: [
    'Begin from a full dead hang with palms facing away slightly wider than shoulder-width and legs braced in a light hollow.',
    'Initiate the pull by depressing your shoulder blades down before bending your elbows.',
    'Exhale and drive your elbows down toward your hips, pulling your chest upward until your chin clears the bar.',
    'Pause briefly at the top without craning your neck or swinging your knees.',
    'Inhale and lower smoothly over 2 seconds all the way back to straight-arm dead hang.',
  ],
  pull_ctb: [
    'Hang from the bar in an active hollow position with shoulders slightly depressed and grip firm.',
    'Exhale and pull explosively, driving your elbows down and behind your ribs rather than straight out to the sides.',
    'Keep leaning slightly back at the top so your lower collarbone or upper sternum physically touches the bar.',
    'Squeeze your mid-back for a brief beat at contact without kipping your legs.',
    'Lower smoothly to full elbow extension before initiating the next explosive rep.',
  ],
  pull_muscle_up: [
    'Grip the bar at shoulder width (false grip for strict, or standard grip with a controlled hollow swing for explosive).',
    'Initiate a powerful high pull, driving the bar down toward your lower ribs/navel while keeping your torso close to the bar.',
    'As your chest rises past bar height, rapidly shoot your elbows behind you and lean your chest over the bar.',
    'Catch solidly at the bottom of a straight-bar dip with hands pressing firmly downward.',
    'Press to a clean straight-bar dip lockout, then lower back over the bar under control to full hang.',
  ],

  // 5. HORIZONTAL PULL LADDER
  row_incline: [
    'Grip rings, a low bar, or a sturdy waist-to-chest-height edge and walk feet forward until your body leans back at ~45°.',
    'Straighten your arms fully, squeeze glutes, and align ears, shoulders, hips, and ankles in one straight plank.',
    'Initiate by retracting your shoulder blades together, then exhale and pull your lower chest to your hands.',
    'Pause for 1 second with elbows behind your ribs and shoulders kept away from your ears.',
    'Inhale and lower smoothly back to full elbow extension without letting your hips drop.',
  ],
  row_australian: [
    'Set rings or a bar around hip height, slide underneath, and plant your heels with body nearly parallel to the floor.',
    'Brace your abs and glutes tightly so your torso stays rigid from heels to shoulders.',
    'Exhale and pull your sternum all the way up to the bar or rings, keeping elbows angled ~45° from your torso.',
    'Hold the top squeeze for 1 full second while retracting your shoulder blades.',
    'Inhale and lower cleanly over 2 seconds to dead-straight arms before the next rep.',
  ],
  row_archer: [
    'Start at the bottom of a horizontal ring row with a straight, braced body line.',
    'Exhale and pull your chest toward your right hand while extending your left arm straight out to the side along the ring strap.',
    'Keep your shoulders and hips square to the ceiling without twisting your torso toward the working arm.',
    'Pause briefly with your right hand next to your ribs, then lower smoothly back to center.',
    'Repeat on the left side, alternating evenly or completing all reps on one side before switching.',
  ],
  row_tuck_fl: [
    'Hang from a pull-up bar or rings with straight arms, then tuck knees tightly to your chest and lean back until your back is horizontal to the floor.',
    'Depress and retract your shoulder blades to lock in a flat, parallel tuck front lever.',
    'Exhale and bend your elbows to pull your hips and tucked torso straight upward toward the bar.',
    'Keep your torso horizontal throughout the pull—avoid dropping your hips or piking up vertically.',
    'Inhale and lower slowly back to straight-arm horizontal tuck without swinging.',
  ],
  row_adv_tuck_fl: [
    'Establish a straight-arm inverted hang, then lower into an advanced tuck front lever with back flat and thighs perpendicular (90°) to your torso.',
    'Brace your lats and core tightly so your hips stay level with your shoulders.',
    'Exhale and row smoothly upward, driving elbows past your ribs while maintaining the horizontal body angle.',
    'Pause briefly near the top when your hips approach bar/ring height.',
    'Inhale and extend elbows slowly back to a locked straight-arm advanced tuck.',
  ],

  // 6. LEGS LADDER
  leg_squat: [
    'Stand with feet shoulder-width apart and toes angled outward 10–15° with weight balanced over mid-foot.',
    'Brace your core, keep your chest proud, and reach arms forward slightly for counterbalance.',
    'Inhale and sit your hips back and down, tracking your knees smoothly over your middle toes.',
    'Descend below parallel (as deep as your heels stay planted flat on the floor) and pause 1 second at the bottom.',
    'Exhale and drive forcefully through your full foot to stand tall and lock your hips at the top.',
  ],
  leg_split_squat: [
    'Take a long staggered stance with one foot forward, the rear heel lifted, and torso upright.',
    'Square your hips forward and brace your core before starting the descent.',
    'Inhale and lower straight down, allowing your front knee to track smoothly over your toes until your rear knee lightly kisses the floor or pad.',
    'Pause briefly at the bottom without bouncing off your back knee.',
    'Exhale and press firmly through your front heel and mid-foot to stand back up, completing all reps per leg.',
  ],
  leg_bulgarian: [
    'Stand about two feet in front of a bench or box and rest the top (laces) of your rear foot comfortably behind you.',
    'Hinge your torso slightly forward (~10°) and brace your core to load the front leg.',
    'Inhale and descend under control until your front thigh is at least parallel to the floor and rear knee nears the ground.',
    'Keep your front knee tracking straight over your toes without caving inward.',
    'Exhale and drive strongly through your front foot back to standing, keeping tension on the working leg.',
  ],
  leg_shrimp: [
    'Stand tall on your working leg, bend your rear knee, and grab your rear ankle/foot behind your glute with one hand (opposite arm forward for balance).',
    'Engage your core and hinge slightly forward at the hips while keeping your working heel glued to the floor.',
    'Inhale and lower slowly under control until your rear knee gently touches a soft pad on the floor before your rear toes do.',
    'Pause briefly without collapsing weight onto the back knee.',
    'Exhale and drive smoothly through your standing mid-foot to return to full hip extension.',
  ],
  leg_pistol: [
    'Stand on your working leg and lift your opposite leg straight out in front of you with toes pointed and arms extended forward.',
    'Brace your core and keep your working foot flat with weight distributed across heel and ball of foot.',
    'Inhale and sit your hips down smoothly all the way onto your calf while keeping the extended heel clear of the floor.',
    'Maintain control at the bottom without bouncing or collapsing your knee inward.',
    'Exhale and drive upward steadily through your entire standing foot back to a tall single-leg stance.',
  ],

  // 7. CORE & L-SIT LADDER
  core_hollow: [
    'Lie flat on your back on a mat with legs together and arms resting by your sides (or extended overhead for extra difficulty).',
    'Exhale sharply to pull your ribs down and press your entire lower back flat into the floor—zero gap under your lumbar spine.',
    'Lift your head and shoulder blades cleanly off the mat while raising straight legs 15–30 cm off the floor with toes pointed.',
    'If your lower back starts to arch off the floor, raise your legs higher or tuck one knee immediately.',
    'Hold this curved banana tension while taking short, controlled breaths for the target duration.',
  ],
  core_tuck_lsit: [
    'Sit on the floor or between parallettes with hands planted beside your mid-thighs and fingers pointing forward or slightly outward.',
    'Lock your elbows completely straight and push your shoulders down hard away from your ears (scapular depression).',
    'Exhale, brace your abs, and press downward to lift your hips clear off the floor.',
    'Pull both bent knees tightly up toward your chest so your feet hover cleanly above the ground.',
    'Hold steady with locked arms and tall posture, then lower smoothly with control.',
  ],
  core_one_leg_lsit: [
    'Press up into a solid Tuck L-Sit on parallettes or floor with elbows locked and shoulders strongly depressed.',
    'Shift your hips slightly forward between your hands to counterbalance the upcoming leg extension.',
    'Slowly straighten one leg directly forward parallel to the floor with quad squeezed and toes pointed, keeping the other knee tucked tightly.',
    'Hold without letting your shoulders shrug upward or your extended heel drop below hip height.',
    'Lower cleanly and alternate which leg is extended on the next set.',
  ],
  core_full_lsit: [
    'Sit with legs straight together in front of you and place hands flat on the floor or parallettes slightly forward of your hips.',
    'Lock elbows rigid and depress your shoulder blades forcefully to maximize lift height.',
    'Exhale, fire your quads and hip flexors, and lift your hips and both locked straight legs simultaneously off the floor.',
    'Hold a crisp 90° L-shape with legs horizontal, knees locked, and toes pointed while breathing shallowly behind a braced core.',
    'Lower slowly back to seated without dropping abruptly.',
  ],
  core_dragon_flag: [
    'Lie on a sturdy bench or beside a vertical pole and grip firmly behind your head with bent elbows.',
    'Press through your hands and lift your entire body up until you rest solely on your upper back and shoulder blades—never on your neck.',
    'Squeeze your glutes, abs, and lats to lock your body into a completely straight line from shoulders to pointed toes.',
    'Inhale and lower your rigid body slowly toward the bench without letting your hips pike or lower back arch.',
    'Stop just above the bench, exhale, and pull your straight body smoothly back to the vertical starting angle.',
  ],

  // 8. SKILL / ISOMETRICS: PLANCHE STATICS
  skill_frog_stand: [
    'Squat down and place palms flat on the floor shoulder-width apart with fingers spread wide like claws.',
    'Bend your elbows slightly and rest the insides of your knees high on the backs of your upper arms/triceps.',
    'Look slightly ahead of your hands and slowly shift your shoulders forward until your weight transfers fully into your palms.',
    'Gently lift one foot and then the other off the floor, using fingertip pressure to prevent pitching forward.',
    'Hold steadily with rounded upper back and braced core, then set feet down softly.',
  ],
  skill_planche_lean: [
    'Set up in a straight-arm plank with hands shoulder-width apart and fingers turned 45–90° outward.',
    'Lock elbows 100% straight, tuck your pelvis (posterior pelvic tilt), and push your upper back tall into full scapular protraction.',
    'Shift your entire body forward on your toes so your shoulders travel well past your wrists while arms remain vertical-to-angled.',
    'Stop at a challenging lean angle where elbows stay completely locked and lower back stays flat.',
    'Hold statically for the target time, then shift back smoothly onto your knees to unload wrists.',
  ],
  skill_tuck_planche: [
    'Grip parallettes or floor shoulder-width apart with elbows completely locked and shoulder blades pushed into full protraction.',
    'Tuck knees beneath your chest and lean your shoulders steadily forward ahead of your hands.',
    'Continue leaning until your center of mass stacks over your wrists and your feet float naturally off the floor without jumping.',
    'Keep hips level with your shoulders, elbows dead straight, and eyes looking slightly ahead of your hands.',
    'Hold cleanly for the prescribed seconds and step feet down smoothly before form breaks.',
  ],
  skill_straddle_planche: [
    'Enter a protracted tuck planche on parallettes or floor with elbows locked and shoulders depressed and protracted.',
    'Lean slightly further forward to keep your center of gravity directly above your wrists.',
    'Smoothly extend both legs out into a wide, straight-knee straddle with glutes clenched and toes pointed.',
    'Hold a horizontal line from heels through hips to shoulders without allowing elbows to bend or hips to drop.',
    'Tuck legs back in under control before stepping down to protect wrists and shoulders.',
  ],

  // 9. SKILL / ISOMETRICS: HANDSTAND & LEVERS
  skill_wall_handstand: [
    'Start in a plank facing away from a wall with toes touching the baseboard and hands planted shoulder-width apart.',
    'Walk your feet up the wall while stepping your hands closer to the wall until only your toes and nose sit 10–15 cm from the wall.',
    'Push tall through your shoulders, lock elbows straight, knit your ribs down, and squeeze your glutes and legs together.',
    'Press your fingertips gently into the floor to feel balanced weight across the whole palm.',
    'Hold with calm breathing, then walk hands forward and step down cleanly—or cartwheel out safely—before hitting failure.',
  ],
  skill_freestanding_hs: [
    'Plant hands shoulder-width apart on a flat surface with fingers spread and elbows locked straight before kicking up.',
    'Kick or press smoothly up with one leg leading and join legs together overhead into a stacked vertical line.',
    'Push tall through your shoulders, brace ribs down, squeeze glutes, and fix your gaze steadily between your thumbs.',
    'Make micro-adjustments with your hands: press fingertips firmly if falling over your back; shift weight slightly toward palm heels if falling back toward feet.',
    'Hold cleanly for the target time and step down or pirouette bail safely with control.',
  ],
  skill_skin_the_cat: [
    'Hang from a bar or rings with straight arms and a firm, controlled grip.',
    'Tuck your knees toward your chest, pull hips upward, and rotate backward smoothly between your arms.',
    'Continue lowering your tucked legs behind you into a controlled German Hang stretch until you feel a mild, safe stretch across shoulders and chest.',
    'Hold the bottom extension calmly for 3–5 seconds with straight arms.',
    'Reverse the motion by pulling knees back up and over between your arms to return smoothly to a front hang.',
  ],
  skill_tuck_front_lever: [
    'Hang from a bar or rings, lock your elbows completely straight, and pull into an inverted tucked hang.',
    'Depress and retract your shoulder blades actively while pushing the bar downward with straight arms.',
    'Slowly lower your hips until your back is completely flat and horizontal to the floor with knees tucked tightly to your chest.',
    'Keep elbows locked 180° and gaze straight up toward the ceiling to maintain a flat torso line.',
    'Hold statically for the target time, then lower smoothly to a dead hang.',
  ],
  skill_tuck_back_lever: [
    'Mount rings or a bar with a pronated or neutral grip (use supinated only once elbow tendons are well conditioned) and tuck up into an inverted hang.',
    'Rotate backward smoothly with arms locked straight, passing through the top of a Skin the Cat.',
    'Stop your descent when your flat back and hips sit horizontal and level with your shoulders, keeping knees tucked tightly.',
    'Slightly protract your shoulders and brace your core and glutes so your lower back does not hyperextend.',
    'Hold cleanly for the target seconds, then tuck and pull back through or drop feet safely to the floor.',
  ],
  skill_full_front_lever: [
    'Grip the bar or rings firmly, lock elbows completely straight, and pull up into an inverted hang with straight legs.',
    'Engage your lats aggressively as if pushing the bar straight down toward your thighs, locking shoulders depressed.',
    'Slowly lower your fully extended, tightly squeezed body down until ankles, hips, and shoulders form one horizontal line parallel to the floor.',
    'Point toes, clench glutes and abs, and hold motionless with zero elbow bend or hip pike.',
    'Maintain the horizontal line for the target seconds, then lower down smoothly under control.',
  ],

  // 10. MOBILITY & WARM-UP LADDER
  mob_wrist_prep: [
    'Kneel on all fours with palms flat under shoulders and gently rock your shoulders forward and back over your wrists for 10 slow pulses.',
    'Rotate your fingers outward to the sides and rock side-to-side smoothly to open wrist flexion.',
    'Turn fingers back toward your knees (as far as comfortable) and lean hips back slightly to stretch the forearm flexors.',
    'Place the backs of your hands lightly on the mat with straight elbows and perform gentle finger-closing squeezes.',
    'Finish with 8–10 slow first-knuckle raises (lifting palms while pressing fingertips down) to activate wrist stabilizers.',
  ],
  mob_scapular_prep: [
    'Start in a high plank with straight elbows and perform 10 slow scapular push-ups—sinking chest between shoulder blades, then pushing upper back tall.',
    'Stand tall holding a resistance band, towel, or broomstick with a wide overhand grip and ribs tucked down.',
    'Keep elbows locked straight and raise your arms slowly overhead and smoothly behind your back without arching your lower spine.',
    'Reverse the arc slowly back to the front of your hips for 10–15 controlled reps.',
    'Widen your grip immediately if you feel any pinching or need to bend your elbows.',
  ],
  mob_thoracic_bridge: [
    'Sit on the floor with knees bent, feet planted hip-width apart, and hands placed behind your hips with fingers pointing backward or slightly outward.',
    'Exhale, squeeze your glutes, and drive through your heels to lift your hips into a flat Tabletop position.',
    'Press your chest upward and open through your upper back while pulling shoulder blades back and down.',
    'If progressing to a full Thoracic Bridge, lie supine, plant hands beside ears, and press chest toward the wall behind you rather than crunching your lower back.',
    'Hold for the target duration with steady nasal breaths, then lower your hips gently to the mat.',
  ],
};
