// Waddles' Great Escape — tuning constants.
// One file, one job: every number the game balances on lives here so the
// rest of the code reads as intent, not magic numbers.
export const VIEW = {
  W: 1280,
  H: 720,
  TOP: 64, // top HUD bar height
  BOTTOM: 56, // bottom control bar height
  ARENA_W: 960, // playfield width (the rest is the side panel)
  ARENA_H: 600, // playfield height
  PANEL_X: 960, // side panel starts here
  PANEL_W: 320,
};

export const TURKEY = {
  R: 20, // collision radius
  WALK_SPEED: 168, // px per second
  SNEAK_SPEED: 96, // shift: slower, quieter, harder to spot
  // Noise settles toward a target while moving (walk 45, sneak 10) and
  // fades to 0 while standing still. A gobble spikes it by 46. Rex hears
  // noise over 55; detection fills faster over 60 — so walking is safe,
  // gobbling is loud, and sneaking is silent.
  NOISE_TARGET_WALK: 45,
  NOISE_TARGET_SNEAK: 10,
  NOISE_APPROACH: 25, // points per second toward the moving target
  NOISE_DECAY: 34, // noise points per second while standing still
  NOISE_GOBBLE: 46, // one gobble adds this much noise at once
  GOBBLE_COOLDOWN: 1.6, // seconds between gobbles
  GOBBLE_LURE_RADIUS: 330, // farmers inside this radius investigate the gobble
  DISGUISE_SECONDS: 6, // straw-hat disguise lasts this long
  DISGUISE_COOLDOWN: 8, // seconds before it can be used again
  DISGUISE_SPOT_RANGE: 52, // closer than this, a farmer sees through it
  INVULN_SECONDS: 2.0, // brief grace after losing a life
};

export const FARMER = {
  DETECT_SUSPICIOUS: 35, // detection meter: farmer gets curious
  DETECT_CHASE: 100, // detection meter: farmer gives chase
  DETECT_FILL_CLOSE: 58, // meter per second, turkey close in the cone
  DETECT_FILL_MID: 32, // meter per second, turkey mid-range in the cone
  DETECT_FILL_FAR: 16, // meter per second, turkey at cone edge
  DETECT_DECAY: 42, // meter per second while the turkey is unseen
  LOSE_SIGHT_SECONDS: 2.5, // chase ends after this long without seeing the turkey
  SEARCH_SECONDS: 3.0, // farmer searches the last-seen spot this long
  CATCH_RANGE: 30, // closer than this while chasing, the turkey is caught
  CONE_HALF_ANGLE: 0.62, // radians either side of facing (~35 degrees)
};

export const DOG = {
  HEAR_NOISE: 55, // noise above this draws Rex to investigate
  BARK_RANGE: 150, // closer than this, Rex barks and alerts the farmers
  CHASE_SPEED: 188,
  PATROL_SPEED: 92,
  CATCH_RANGE: 28,
};

export const SCORING = {
  CORN: 150, // golden corn
  FEATHER: 25, // one feather, before the combo multiplier
  COMBO_WINDOW: 4, // seconds between pickups to keep the combo alive
  COMBO_MAX: 3, // combo multiplier caps at x3
  FEAT: 100, // each named feat earned
  LEVEL_BASE: 500, // finishing a level
  LEVEL_TIME_BONUS: 300, // minus 4 per second spent on the level, floor 50
  LEVEL_TIME_FLOOR: 50,
  START_LIVES: 3,
};

export const FEATS = [
  { id: 'ghost', name: 'GHOST GOBBLER', desc: 'Finish a level unseen' },
  { id: 'close', name: 'CLOSE CALL', desc: 'Break off a chase within 120 px' },
  { id: 'feather', name: 'FEATHER FRENZY', desc: 'All 8 feathers in one level' },
  { id: 'corn', name: 'CORN KING', desc: 'All 12 golden corn' },
  { id: 'silent', name: 'SILENT STEPS', desc: 'Finish a level, noise never over 40' },
  { id: 'dog', name: 'DOG DODGER', desc: 'Escape a chase by Rex' },
  { id: 'hat', name: 'HAT TRICK', desc: 'Use the straw disguise 3 times' },
  { id: 'hot', name: 'HOT FOOT', desc: 'Cross a hot oven tile unhurt' },
  { id: 'knife', name: 'KNIFE DANCER', desc: 'Pass within 60 px of a swinging knife' },
  { id: 'lucky', name: 'LUCKY WADDLES', desc: 'Escape with 1 life left' },
  { id: 'speedy', name: 'SPEEDY GOBBLE', desc: 'Finish a level in under 60 s' },
  { id: 'perfect', name: 'PERFECT ESCAPE', desc: 'Finish all 4 rooms, never caught' },
];

export const LEVEL_NAMES = [
  'THE FARMYARD',
  'THE BARN',
  'THE KITCHEN',
  'THE THANKSGIVING TABLE',
];

export const GAME_TITLE = "WADDLES' GREAT ESCAPE";
export const GAME_SUBTITLE = '4 ROOMS · 2 FARMERS · 1 DOG · 12 FEATS';
