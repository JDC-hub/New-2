import {
  ComputedStats,
  EquipSlot,
  FamiliarDef,
  GameState,
  GearClassVariant,
  GearItem,
  GearSubstat,
  GearSubstatId,
  GearUpgradeCost,
  HeroClassId,
  OutfitAppearance,
  QuestDef,
  Rarity,
  SkillDef,
  SkillElement,
  StageDef,
} from '../types/game';

export const RANK_TIERS = [
  { name: 'Novice', cap: 20, bonusMult: 1.0, badgeColor: '#64748B' },
  { name: 'Adept', cap: 40, bonusMult: 1.15, badgeColor: '#3B82F6' },
  { name: 'Vanguard', cap: 60, bonusMult: 1.32, badgeColor: '#8B5CF6' },
  { name: 'Expert I', cap: 80, bonusMult: 1.55, badgeColor: '#7C3AED' },
  { name: 'Master', cap: 100, bonusMult: 1.85, badgeColor: '#D97706' },
  { name: 'Celestial', cap: 120, bonusMult: 2.25, badgeColor: '#E11D48' },
];

export const HERO_CLASSES: Record<
  HeroClassId,
  {
    id: HeroClassId;
    name: string;
    weaponType: 'Sword' | 'Staff';
    accentColor: string;
    traitPcts: { atk: number; def: number; hp: number; spd: number };
    statWeights: { atk: number; def: number; hp: number; spd: number; crit: number };
  }
> = {
  swordsman: {
    id: 'swordsman',
    name: 'Swordsman',
    weaponType: 'Sword',
    accentColor: '#EF4444',
    traitPcts: { atk: 11, def: 12, hp: 12, spd: 5 },
    statWeights: { atk: 1.11, def: 1.22, hp: 1.2, spd: 0.96, crit: 12 },
  },
  mage: {
    id: 'mage',
    name: 'Mage',
    weaponType: 'Staff',
    accentColor: '#38BDF8',
    traitPcts: { atk: 14, def: 5, hp: 5, spd: 6 },
    statWeights: { atk: 1.2, def: 0.92, hp: 0.96, spd: 1.08, crit: 14 },
  },
};

export const RARITY_ORDER: Rarity[] = [
  'common',
  'uncommon',
  'rare',
  'epic',
  'legendary',
  'mythic',
  'ancient',
  'divine',
  'unknown',
];

export const PROLOGUE_LOOT_TABLE: Rarity[] = ['common', 'uncommon', 'rare'];

export const LEGENDARY_PLUS_RARITIES: Rarity[] = [
  'legendary',
  'mythic',
  'ancient',
  'divine',
  'unknown',
];

export const RARITY_CONFIG: Record<
  Rarity,
  {
    label: string;
    ring: string;
    bg: string;
    text: string;
    hex: string;
    mult: number;
    sellGold: number;
    salvageOre: number;
    salvageRefinedOre: number;
    salvageShards: number;
  }
> = {
  common: {
    label: 'Common',
    ring: 'border-slate-400',
    bg: 'bg-slate-800/80',
    text: 'text-slate-300',
    hex: '#9CA3AF',
    mult: 1.0,
    sellGold: 35,
    salvageOre: 2,
    salvageRefinedOre: 0,
    salvageShards: 2,
  },
  uncommon: {
    label: 'Uncommon',
    ring: 'border-emerald-500',
    bg: 'bg-emerald-950/70',
    text: 'text-emerald-400',
    hex: '#22C55E',
    mult: 1.22,
    sellGold: 80,
    salvageOre: 4,
    salvageRefinedOre: 0,
    salvageShards: 4,
  },
  rare: {
    label: 'Rare',
    ring: 'border-blue-500',
    bg: 'bg-blue-950/70',
    text: 'text-blue-400',
    hex: '#3B82F6',
    mult: 1.48,
    sellGold: 175,
    salvageOre: 6,
    salvageRefinedOre: 1,
    salvageShards: 8,
  },
  epic: {
    label: 'Epic',
    ring: 'border-purple-500',
    bg: 'bg-purple-950/70',
    text: 'text-purple-400',
    hex: '#A855F7',
    mult: 1.8,
    sellGold: 380,
    salvageOre: 10,
    salvageRefinedOre: 2,
    salvageShards: 14,
  },
  legendary: {
    label: 'Legendary',
    ring: 'border-orange-500',
    bg: 'bg-orange-950/70',
    text: 'text-orange-400',
    hex: '#F97316',
    mult: 2.2,
    sellGold: 760,
    salvageOre: 16,
    salvageRefinedOre: 3,
    salvageShards: 24,
  },
  mythic: {
    label: 'Mythic',
    ring: 'border-yellow-400',
    bg: 'bg-yellow-950/70',
    text: 'text-yellow-300',
    hex: '#EAB308',
    mult: 2.68,
    sellGold: 1500,
    salvageOre: 24,
    salvageRefinedOre: 5,
    salvageShards: 38,
  },
  ancient: {
    label: 'Ancient',
    ring: 'border-red-500',
    bg: 'bg-red-950/70',
    text: 'text-red-400',
    hex: '#EF4444',
    mult: 3.25,
    sellGold: 3000,
    salvageOre: 36,
    salvageRefinedOre: 8,
    salvageShards: 60,
  },
  divine: {
    label: 'Divine',
    ring: 'border-white shadow-[0_0_12px_rgba(255,255,255,0.45)]',
    bg: 'bg-slate-100/15',
    text: 'text-white',
    hex: '#F8FAFC',
    mult: 3.95,
    sellGold: 6000,
    salvageOre: 54,
    salvageRefinedOre: 12,
    salvageShards: 95,
  },
  unknown: {
    label: '???',
    ring: 'rarity-rainbow-ring',
    bg: 'bg-slate-900',
    text: 'rarity-rainbow-text font-black',
    hex: '#F472B6',
    mult: 4.9,
    sellGold: 12000,
    salvageOre: 80,
    salvageRefinedOre: 18,
    salvageShards: 160,
  },
};

export const SKILLS: SkillDef[] = [
  // --- SWORDSMAN: LIGHT (PROLOGUE ENABLED) ---
  {
    id: 'sw_earth_cleave',
    name: 'Bastion Cleave',
    classType: 'swordsman',
    origin: 'Light',
    element: 'Earth',
    cooldownSec: 5,
    powerMultiplier: 2.0,
    hits: 1,
    color: '#D97706',
    unlockCostShards: 5,
  },
  {
    id: 'sw_fire_edge',
    name: 'Cinder Edge',
    classType: 'swordsman',
    origin: 'Light',
    element: 'Fire',
    cooldownSec: 4,
    powerMultiplier: 1.85,
    hits: 2,
    color: '#F97316',
    unlockCostShards: 0,
  },
  {
    id: 'sw_water_surge',
    name: 'Tidecutter',
    classType: 'swordsman',
    origin: 'Light',
    element: 'Water',
    cooldownSec: 6,
    powerMultiplier: 1.7,
    healPercent: 16,
    hits: 1,
    color: '#0EA5E9',
    unlockCostShards: 5,
  },
  {
    id: 'sw_air_flurry',
    name: 'Gale Flurry',
    classType: 'swordsman',
    origin: 'Light',
    element: 'Air',
    cooldownSec: 5,
    powerMultiplier: 2.15,
    hits: 4,
    color: '#10B981',
    unlockCostShards: 5,
  },
  // --- SWORDSMAN: PURE LIGHT ULTIMATE ---
  {
    id: 'sw_light_ult',
    name: 'Dawnbreaker',
    classType: 'swordsman',
    origin: 'Light',
    element: 'Light',
    isUltimate: true,
    cooldownSec: 12,
    powerMultiplier: 3.4,
    hits: 3,
    color: '#FACC15',
    unlockCostShards: 0,
  },

  // --- SWORDSMAN: DARK (PROLOGUE LOCKED) ---
  {
    id: 'sw_blight_rend',
    name: 'Venom Rend',
    classType: 'swordsman',
    origin: 'Dark',
    element: 'Blight',
    cooldownSec: 5,
    powerMultiplier: 2.2,
    hits: 2,
    color: '#84CC16',
    unlockCostShards: 12,
  },
  {
    id: 'sw_shadow_strike',
    name: 'Phantom Cut',
    classType: 'swordsman',
    origin: 'Dark',
    element: 'Shadow',
    cooldownSec: 4,
    powerMultiplier: 2.4,
    hits: 2,
    color: '#6366F1',
    unlockCostShards: 12,
  },
  {
    id: 'sw_ash_exec',
    name: 'Cinderbrand',
    classType: 'swordsman',
    origin: 'Dark',
    element: 'Ash',
    cooldownSec: 6,
    powerMultiplier: 2.65,
    hits: 1,
    color: '#DC2626',
    unlockCostShards: 12,
  },
  {
    id: 'sw_void_sever',
    name: 'Rift Sever',
    classType: 'swordsman',
    origin: 'Dark',
    element: 'Void',
    cooldownSec: 7,
    powerMultiplier: 2.9,
    hits: 3,
    color: '#A855F7',
    unlockCostShards: 12,
  },

  // --- MAGE: LIGHT (PROLOGUE ENABLED) ---
  {
    id: 'mg_earth_spire',
    name: 'Monolith Spire',
    classType: 'mage',
    origin: 'Light',
    element: 'Earth',
    cooldownSec: 5,
    powerMultiplier: 2.0,
    hits: 2,
    color: '#D97706',
    unlockCostShards: 5,
  },
  {
    id: 'mg_fire_orb',
    name: 'Solar Pyre',
    classType: 'mage',
    origin: 'Light',
    element: 'Fire',
    cooldownSec: 4,
    powerMultiplier: 1.95,
    hits: 1,
    color: '#F97316',
    unlockCostShards: 0,
  },
  {
    id: 'mg_water_lance',
    name: 'Glacial Lance',
    classType: 'mage',
    origin: 'Light',
    element: 'Water',
    cooldownSec: 6,
    powerMultiplier: 1.68,
    healPercent: 20,
    hits: 2,
    color: '#0EA5E9',
    unlockCostShards: 5,
  },
  {
    id: 'mg_air_vortex',
    name: 'Tempest Vortex',
    classType: 'mage',
    origin: 'Light',
    element: 'Air',
    cooldownSec: 5,
    powerMultiplier: 2.1,
    hits: 3,
    color: '#10B981',
    unlockCostShards: 5,
  },
  // --- MAGE: PURE LIGHT ULTIMATE ---
  {
    id: 'mg_light_ult',
    name: 'Astral Nova',
    classType: 'mage',
    origin: 'Light',
    element: 'Light',
    isUltimate: true,
    cooldownSec: 12,
    powerMultiplier: 3.55,
    healPercent: 12,
    hits: 4,
    color: '#FACC15',
    unlockCostShards: 0,
  },

  // --- MAGE: DARK (PROLOGUE LOCKED) ---
  {
    id: 'mg_blight_bloom',
    name: 'Miasma Bloom',
    classType: 'mage',
    origin: 'Dark',
    element: 'Blight',
    cooldownSec: 5,
    powerMultiplier: 2.25,
    hits: 3,
    color: '#84CC16',
    unlockCostShards: 12,
  },
  {
    id: 'mg_shadow_grasp',
    name: 'Eclipse Grasp',
    classType: 'mage',
    origin: 'Dark',
    element: 'Shadow',
    cooldownSec: 5,
    powerMultiplier: 2.45,
    hits: 2,
    color: '#6366F1',
    unlockCostShards: 12,
  },
  {
    id: 'mg_ash_rain',
    name: 'Ashen Rain',
    classType: 'mage',
    origin: 'Dark',
    element: 'Ash',
    cooldownSec: 6,
    powerMultiplier: 2.65,
    hits: 4,
    color: '#DC2626',
    unlockCostShards: 12,
  },
  {
    id: 'mg_void_collapse',
    name: 'Singularity',
    classType: 'mage',
    origin: 'Dark',
    element: 'Void',
    cooldownSec: 7,
    powerMultiplier: 3.0,
    hits: 3,
    color: '#A855F7',
    unlockCostShards: 12,
  },
];

export function getSkillUpgradeEssenceCost(currentLevel: number): number {
  return 10 + (currentLevel - 1) * 8;
}

export function getDefaultSkillsForClass(heroClass: HeroClassId): {
  equippedSkills: string[];
  equippedUltimate: string;
} {
  if (heroClass === 'swordsman') {
    return {
      equippedSkills: ['sw_fire_edge'],
      equippedUltimate: 'sw_light_ult',
    };
  }
  return {
    equippedSkills: ['mg_fire_orb'],
    equippedUltimate: 'mg_light_ult',
  };
}

export function getElementMultiplier(
  skillElement: SkillElement,
  targetElement?: SkillElement
): number {
  if (!targetElement) return 1;
  if (skillElement === 'Light') {
    return targetElement === 'Blight' ||
      targetElement === 'Shadow' ||
      targetElement === 'Ash' ||
      targetElement === 'Void'
      ? 1.25
      : 1.1;
  }
  if (skillElement === 'Earth' && targetElement === 'Water') return 1.25;
  if (skillElement === 'Water' && targetElement === 'Fire') return 1.25;
  if (skillElement === 'Fire' && targetElement === 'Air') return 1.25;
  if (skillElement === 'Air' && targetElement === 'Earth') return 1.25;
  if (skillElement === 'Fire' && targetElement === 'Water') return 0.9;
  return 1;
}

export const FAMILIARS: FamiliarDef[] = [
  {
    id: 'lumihorn',
    name: 'Lumihorn',
    title: 'Twilight Spirit',
    element: 'Astral',
    atkBonusPct: 12,
    defBonusPct: 6,
    hpBonusPct: 8,
    spdBonusPct: 14,
    critBonusPct: 4,
    bubbleText: 'Ready!',
    primaryColor: '#A78BFA',
    accentColor: '#DDD6FE',
  },
  {
    id: 'emberkit',
    name: 'Emberkit',
    title: 'Sunflare Lynx',
    element: 'Ember',
    atkBonusPct: 18,
    defBonusPct: 4,
    hpBonusPct: 6,
    spdBonusPct: 8,
    critBonusPct: 8,
    bubbleText: 'Fierce!',
    primaryColor: '#F97316',
    accentColor: '#FED7AA',
  },
  {
    id: 'mossbear',
    name: 'Bramblecub',
    title: 'Meadow Guardian',
    element: 'Verdant',
    atkBonusPct: 6,
    defBonusPct: 20,
    hpBonusPct: 22,
    spdBonusPct: 4,
    critBonusPct: 2,
    bubbleText: 'Guard!',
    primaryColor: '#22C55E',
    accentColor: '#BBF7D0',
  },
  {
    id: 'zephyrowl',
    name: 'Aeroowl',
    title: 'Skycrest Sage',
    element: 'Gale',
    atkBonusPct: 10,
    defBonusPct: 10,
    hpBonusPct: 10,
    spdBonusPct: 22,
    critBonusPct: 6,
    bubbleText: 'Swift!',
    primaryColor: '#38BDF8',
    accentColor: '#BAE6FD',
  },
];

export const OUTFITS: OutfitAppearance[] = [
  {
    id: 'blossom_noble',
    name: 'Venetian Noble',
    hairColor: '#F3F4F6',
    cloakColor: '#B91C1C',
    tunicColor: '#1E293B',
    accessory: 'blossom',
    earStyle: 'fox',
  },
  {
    id: 'azure_scholar',
    name: 'Azure Scholar',
    hairColor: '#E0F2FE',
    cloakColor: '#2563EB',
    tunicColor: '#1E293B',
    accessory: 'ribbon',
    earStyle: 'human',
  },
  {
    id: 'suncrest_royal',
    name: 'Doge Royal',
    hairColor: '#FEF3C7',
    cloakColor: '#D97706',
    tunicColor: '#312E81',
    accessory: 'crown',
    earStyle: 'fox',
  },
  {
    id: 'verdant_ranger',
    name: 'Sea Strider',
    hairColor: '#D1FAE5',
    cloakColor: '#15803D',
    tunicColor: '#292524',
    accessory: 'feather',
    earStyle: 'human',
  },
];

export const STAGES: StageDef[] = [
  {
    id: 1,
    code: '1-1',
    name: 'Valenport Quay',
    biome: 'meadow',
    element: 'Water',
    recommendedCp: 320,
    enemyName: 'Lagoon Slime',
    bossName: 'Harbor Shellback',
    enemyHp: 115,
    enemyAtk: 14,
    goldReward: 45,
    expReward: 55,
    shardReward: 4,
  },
  {
    id: 2,
    code: '1-2',
    name: 'Aqueduct Steps',
    biome: 'meadow',
    element: 'Earth',
    recommendedCp: 650,
    enemyName: 'Corsair Scout',
    bossName: 'Siegebreaker Vorn',
    enemyHp: 240,
    enemyAtk: 26,
    goldReward: 85,
    expReward: 95,
    shardReward: 6,
  },
  {
    id: 3,
    code: '1-3',
    name: 'Mistwatch Cape',
    biome: 'woods',
    element: 'Air',
    recommendedCp: 1150,
    enemyName: 'Gloom Stalker',
    bossName: 'Mistwatch Captain',
    enemyHp: 440,
    enemyAtk: 42,
    goldReward: 145,
    expReward: 160,
    shardReward: 8,
  },
  {
    id: 4,
    code: '2-1',
    name: 'Reef Lagoon',
    biome: 'ruins',
    element: 'Water',
    recommendedCp: 2100,
    enemyName: 'Abyssal Diver',
    bossName: 'Vaelor, Reef Occupier',
    enemyHp: 820,
    enemyAtk: 70,
    goldReward: 260,
    expReward: 275,
    shardReward: 12,
  },
  {
    id: 5,
    code: '2-2',
    name: 'Solstice Arsenal',
    biome: 'shrine',
    element: 'Fire',
    recommendedCp: 3800,
    enemyName: 'Pyre Corsair',
    bossName: 'Pyra, Harbor Warlord',
    enemyHp: 1480,
    enemyAtk: 115,
    goldReward: 440,
    expReward: 460,
    shardReward: 16,
  },
  {
    id: 6,
    code: '3-1',
    name: 'Frostcrown Spire',
    biome: 'spire',
    element: 'Water',
    recommendedCp: 6800,
    enemyName: 'Glacial Yeti',
    bossName: 'Valkor, Frostcrown',
    enemyHp: 2600,
    enemyAtk: 185,
    goldReward: 760,
    expReward: 780,
    shardReward: 22,
  },
];

export const QUESTS: QuestDef[] = [
  {
    id: 'q_slime_10',
    title: 'Clear 10 Enemies',
    target: 10,
    metric: 'kills',
    rewardGold: 180,
    rewardShards: 12,
    rewardEssence: 18,
    rewardOre: 6,
    rewardSeals: 1,
    rewardExp: 140,
  },
  {
    id: 'q_enhance_5',
    title: 'Upgrade Gear ×5',
    target: 5,
    metric: 'enhances',
    rewardGold: 260,
    rewardShards: 16,
    rewardEssence: 22,
    rewardOre: 10,
    rewardSeals: 1,
    rewardExp: 210,
  },
  {
    id: 'q_stage_2',
    title: 'Clear Stage 1-2',
    target: 3,
    metric: 'stage',
    rewardGold: 420,
    rewardShards: 22,
    rewardEssence: 30,
    rewardOre: 12,
    rewardSeals: 2,
    rewardExp: 320,
  },
  {
    id: 'q_prayer_3',
    title: 'Pray at Altar ×3',
    target: 3,
    metric: 'prayers',
    rewardGold: 220,
    rewardShards: 18,
    rewardEssence: 25,
    rewardOre: 8,
    rewardSeals: 2,
    rewardExp: 160,
  },
  {
    id: 'q_boss_5',
    title: 'Defeat 5 Bosses',
    target: 5,
    metric: 'bosses',
    rewardGold: 680,
    rewardShards: 32,
    rewardEssence: 45,
    rewardOre: 16,
    rewardSeals: 3,
    rewardExp: 480,
  },
];

interface GearTemplate {
  neutralName: string;
  swordName: string;
  mageName: string;
  baseAtk: number;
  baseDef: number;
  baseHp: number;
  baseSpd: number;
}

const GEAR_TEMPLATES: Record<EquipSlot, GearTemplate> = {
  weapon: {
    neutralName: 'Traveler Armament',
    swordName: 'Venetian Broadsword',
    mageName: 'Sun-Ruby Staff',
    baseAtk: 24,
    baseDef: 0,
    baseHp: 0,
    baseSpd: 10,
  },
  offhand: {
    neutralName: 'Harbor Buckler',
    swordName: 'Aegis Kite Shield',
    mageName: 'Sapphire Grimoire',
    baseAtk: 10,
    baseDef: 14,
    baseHp: 0,
    baseSpd: 0,
  },
  helm: {
    neutralName: 'Sailor Hood',
    swordName: 'Vanguard Visor',
    mageName: 'Skywing Circlet',
    baseAtk: 0,
    baseDef: 12,
    baseHp: 85,
    baseSpd: 0,
  },
  armor: {
    neutralName: 'Linen Doublet',
    swordName: 'Noble Brigandine',
    mageName: 'Cloudweaver Robe',
    baseAtk: 0,
    baseDef: 22,
    baseHp: 140,
    baseSpd: 0,
  },
  boots: {
    neutralName: 'Dock Boots',
    swordName: 'Meadow Greaves',
    mageName: 'Cobalt Striders',
    baseAtk: 0,
    baseDef: 0,
    baseHp: 65,
    baseSpd: 22,
  },
};

const SUBSTAT_POOL: { id: GearSubstatId; label: string; min: number; max: number }[] = [
  { id: 'critRate', label: 'Crit Rate', min: 3, max: 6 },
  { id: 'critDmg', label: 'Crit DMG', min: 8, max: 18 },
  { id: 'lightGain', label: 'Light Gain', min: 6, max: 14 },
];

function rollSubstats(rarity: Rarity): GearSubstat[] | undefined {
  if (!LEGENDARY_PLUS_RARITIES.includes(rarity)) return undefined;
  const count =
    rarity === 'legendary'
      ? 1
      : rarity === 'mythic' || rarity === 'ancient'
      ? 2
      : 3;
  const rarScale =
    rarity === 'unknown'
      ? 1.8
      : rarity === 'divine'
      ? 1.5
      : rarity === 'ancient'
      ? 1.3
      : rarity === 'mythic'
      ? 1.15
      : 1;
  const shuffled = [...SUBSTAT_POOL].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count).map((entry) => {
    const val = Math.round(
      (entry.min + Math.random() * (entry.max - entry.min)) * rarScale
    );
    return { id: entry.id, label: entry.label, value: val };
  });
}

export function createGearItem(
  slot: EquipSlot,
  rarity: Rarity,
  enhanceLevel = 1,
  classVariant: GearClassVariant = 'neutral'
): GearItem {
  const tpl = GEAR_TEMPLATES[slot];
  const mult = RARITY_CONFIG[rarity].mult;
  const name =
    classVariant === 'swordsman'
      ? tpl.swordName
      : classVariant === 'mage'
      ? tpl.mageName
      : tpl.neutralName;

  const atkBias = classVariant === 'mage' ? 1.12 : classVariant === 'swordsman' ? 1.04 : 1;
  const defBias = classVariant === 'swordsman' ? 1.14 : 1;
  const spdBias = classVariant === 'mage' ? 1.12 : 1;

  return {
    uid: `${slot}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    templateId: `${slot}_${classVariant}`,
    name,
    slot,
    rarity,
    classVariant,
    enhanceLevel,
    baseAtk: tpl.baseAtk > 0 ? Math.max(1, Math.round(tpl.baseAtk * mult * atkBias)) : 0,
    baseDef: tpl.baseDef > 0 ? Math.max(1, Math.round(tpl.baseDef * mult * defBias)) : 0,
    baseHp: tpl.baseHp > 0 ? Math.max(1, Math.round(tpl.baseHp * mult * defBias)) : 0,
    baseSpd: tpl.baseSpd > 0 ? Math.max(1, Math.round(tpl.baseSpd * mult * spdBias)) : 0,
    substats: rollSubstats(rarity),
    styleVariant: classVariant === 'swordsman' ? 1 : classVariant === 'mage' ? 0 : 2,
  };
}

/**
 * Only the top two rarities in any given loot table roll Swordsman or Mage variants;
 * lower rarities drop as Neutral gear so inventory stays uncluttered.
 */
export function rollLootFromTable(
  lootTable: Rarity[],
  slot: EquipSlot,
  enhanceLevel: number,
  preferredClass?: HeroClassId
): GearItem {
  const idxRoll = Math.random();
  let rarity = lootTable[0];
  if (lootTable.length === 3) {
    rarity = idxRoll > 0.78 ? lootTable[2] : idxRoll > 0.36 ? lootTable[1] : lootTable[0];
  } else if (lootTable.length >= 4) {
    const t = Math.floor(Math.pow(idxRoll, 1.45) * lootTable.length);
    rarity = lootTable[Math.min(lootTable.length - 1, t)];
  } else if (lootTable.length === 2) {
    rarity = idxRoll > 0.65 ? lootTable[1] : lootTable[0];
  }

  const topTwo = lootTable.slice(-2);
  let classVariant: GearClassVariant = 'neutral';
  if (topTwo.includes(rarity)) {
    if (preferredClass && Math.random() < 0.6) {
      classVariant = preferredClass;
    } else {
      classVariant = Math.random() < 0.5 ? 'swordsman' : 'mage';
    }
  }

  return createGearItem(slot, rarity, enhanceLevel, classVariant);
}

export function canEquipGear(item: GearItem, heroClass: HeroClassId): boolean {
  return item.classVariant === 'neutral' || item.classVariant === heroClass;
}

export function getGearStats(item: GearItem) {
  const scale = 1 + item.enhanceLevel * 0.14;
  return {
    atk: item.baseAtk > 0 ? Math.round(item.baseAtk * scale) : 0,
    def: item.baseDef > 0 ? Math.round(item.baseDef * scale) : 0,
    hp: item.baseHp > 0 ? Math.round(item.baseHp * scale) : 0,
    spd: item.baseSpd > 0 ? Math.round(item.baseSpd * scale) : 0,
  };
}

export function getGearPower(item: GearItem, activeClass: HeroClassId): number {
  if (!canEquipGear(item, activeClass)) return -1;
  const s = getGearStats(item);
  const subBonus = (item.substats?.length ?? 0) * 18;
  const raw = s.atk * 3.1 + s.def * 2.4 + s.hp * 0.48 + s.spd * 1.8 + subBonus;
  return item.classVariant === activeClass ? raw * 1.12 : raw;
}

export function autoEquipBestGear(state: GameState): {
  nextState: GameState;
  changedCount: number;
} {
  const slots: EquipSlot[] = ['weapon', 'offhand', 'helm', 'armor', 'boots'];
  const nextEquipped = { ...state.equipped };
  let pool = [...state.inventory];
  let changedCount = 0;

  slots.forEach((slot) => {
    const current = nextEquipped[slot];
    const candidates = pool.filter(
      (g) => g.slot === slot && canEquipGear(g, state.heroClass)
    );
    if (candidates.length === 0) return;

    let best: GearItem | null = current && canEquipGear(current, state.heroClass) ? current : null;
    let bestScore = best ? getGearPower(best, state.heroClass) : 0;

    candidates.forEach((cand) => {
      const score = getGearPower(cand, state.heroClass);
      if (score > bestScore + 0.5) {
        best = cand;
        bestScore = score;
      }
    });

    if (best && (!current || best.uid !== current.uid)) {
      changedCount += 1;
      pool = pool.filter((g) => g.uid !== best!.uid);
      if (current) {
        pool.unshift(current);
      }
      nextEquipped[slot] = best;
    }
  });

  if (changedCount === 0) {
    return { nextState: state, changedCount: 0 };
  }

  return {
    changedCount,
    nextState: {
      ...state,
      equipped: nextEquipped,
      inventory: pool.slice(0, 40),
    },
  };
}

/**
 * Gear upgrades strictly consume:
 * - Ore for regular levels
 * - Refined Ore (plus Ore) on every 5th level (+5, +10, +15, ...)
 * - Astral Ore requirements will be determined in a later update
 */
export function getGearUpgradeCost(item: GearItem): GearUpgradeCost {
  const nextLv = item.enhanceLevel + 1;
  const rarMult = RARITY_CONFIG[item.rarity].mult;
  const isMilestone5 = nextLv % 5 === 0;

  const ore = Math.max(1, Math.round((1 + item.enhanceLevel * 0.75) * rarMult));
  const refinedOre = isMilestone5 ? Math.max(1, Math.floor(nextLv / 5)) : 0;

  return {
    ore,
    refinedOre,
    astralOre: 0,
    isMilestone5,
  };
}

export function canAffordGearUpgrade(
  cost: GearUpgradeCost,
  materials: GameState['materials']
): boolean {
  return (
    materials.ore >= cost.ore &&
    materials.refinedOre >= cost.refinedOre &&
    materials.astralOre >= cost.astralOre
  );
}

export function getExpForNextLevel(level: number): number {
  return Math.round(80 * Math.pow(1.18, level - 1));
}

export function computeHeroStats(state: GameState): ComputedStats {
  const cls = HERO_CLASSES[state.heroClass] ?? HERO_CLASSES.mage;
  const rank = RANK_TIERS[Math.min(state.rankIndex, RANK_TIERS.length - 1)];

  const activeFam =
    state.familiarUnlocked && state.activeFamiliarId
      ? FAMILIARS.find((f) => f.id === state.activeFamiliarId) ?? null
      : null;
  const famLv = activeFam ? state.ownedFamiliars[activeFam.id] ?? 1 : 0;
  const famScale = activeFam ? 1 + (famLv - 1) * 0.12 : 0;

  let rawAtk = 32 + (state.level - 1) * 12;
  let rawDef = 16 + (state.level - 1) * 6;
  let rawHp = 220 + (state.level - 1) * 48;
  let rawSpd = 60 + (state.level - 1) * 8;
  let subCritRate = 0;
  let subCritDmg = 0;
  let subLightGain = 0;

  (Object.keys(state.equipped) as EquipSlot[]).forEach((slot) => {
    const item = state.equipped[slot];
    if (!item) return;
    const g = getGearStats(item);
    const matchBonus = item.classVariant === state.heroClass ? 1.08 : 1;
    rawAtk += g.atk * matchBonus;
    rawDef += g.def * matchBonus;
    rawHp += g.hp * matchBonus;
    rawSpd += g.spd * matchBonus;
    item.substats?.forEach((sub) => {
      if (sub.id === 'critRate') subCritRate += sub.value;
      else if (sub.id === 'critDmg') subCritDmg += sub.value;
      else if (sub.id === 'lightGain') subLightGain += sub.value;
    });
  });

  const famAtkMult = activeFam ? 1 + (activeFam.atkBonusPct * famScale) / 100 : 1;
  const famDefMult = activeFam ? 1 + (activeFam.defBonusPct * famScale) / 100 : 1;
  const famHpMult = activeFam ? 1 + (activeFam.hpBonusPct * famScale) / 100 : 1;
  const famSpdMult = activeFam ? 1 + (activeFam.spdBonusPct * famScale) / 100 : 1;
  const famCrit = activeFam ? activeFam.critBonusPct * famScale * 0.5 : 0;

  const atk = Math.round(rawAtk * cls.statWeights.atk * rank.bonusMult * famAtkMult);
  const def = Math.round(rawDef * cls.statWeights.def * rank.bonusMult * famDefMult);
  const maxHp = Math.round(rawHp * cls.statWeights.hp * rank.bonusMult * famHpMult);
  const spd = Math.round(rawSpd * cls.statWeights.spd * rank.bonusMult * famSpdMult);
  const critRate = Math.min(65, Math.round(cls.statWeights.crit + subCritRate + famCrit));
  const critDmg = 150 + state.rankIndex * 12 + subCritDmg;

  const combatPower = Math.round(atk * 3.1 + def * 2.4 + maxHp * 0.48 + spd * 1.8);

  return {
    atk,
    def,
    maxHp,
    spd,
    critRate,
    critDmg,
    lightGainBonus: subLightGain,
    combatPower,
  };
}

export function createInitialState(): GameState {
  const initialClass: HeroClassId = 'mage';
  const defaults = getDefaultSkillsForClass(initialClass);

  return {
    heroName: 'Aiden',
    heroClass: initialClass,
    level: 1,
    exp: 0,
    rankIndex: 0,
    gold: 150,
    starShards: 40,
    prayerSeals: 3,
    skillEssence: 15,
    prayersToday: 0,
    prayerPity: 0,
    prayerFocusClass: initialClass,
    energy: 300,
    classBadges: {
      swordsman: 0,
      mage: 0,
    },
    materials: {
      ore: 4,
      refinedOre: 0,
      astralOre: 0,
    },
    equipped: {
      weapon: null,
      offhand: null,
      helm: null,
      armor: null,
      boots: null,
    },
    inventory: [],
    equippedSkills: defaults.equippedSkills,
    equippedUltimate: defaults.equippedUltimate,
    skillLevels: {
      mg_fire_orb: 1,
      mg_light_ult: 1,
      sw_fire_edge: 1,
      sw_light_ult: 1,
    },
    skillShards: {},
    unlockedSkills: [
      'mg_fire_orb',
      'mg_light_ult',
      'sw_fire_edge',
      'sw_light_ult',
    ],
    familiarUnlocked: false,
    activeFamiliarId: null,
    ownedFamiliars: {},
    outfitId: 'blossom_noble',
    currentStage: 1,
    highestStage: 1,
    currentContinentId: 'water',
    reclaimedContinents: [],
    activatedShrines: [],
    salvagedNodes: {},
    completedContracts: [],
    clearedOutposts: [],
    liberatedNodes: [],
    discoveredLore: [],
    localeExplored: {},
    smugglerUnlocked: false,
    combatMode: 'turn_based',
    autoBattle: false,
    soundEnabled: true,
    lastIdleCollectAt: Date.now(),
    claimedQuests: [],
    statsTracker: {
      kills: 0,
      enhances: 0,
      prayers: 0,
      bosses: 0,
    },
  };
}
