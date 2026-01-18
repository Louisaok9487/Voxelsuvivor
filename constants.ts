
import { Weapon, WeaponType, CharacterClass, PassiveType, PlayerStats } from './types';

export const WORLD_SIZE = 40;
export const PLAYER_RADIUS = 0.5;
export const SPAWN_MARGIN = 5;

export const WEAPON_DEFINITIONS: Record<WeaponType, Omit<Weapon, 'id'>> = {
  [WeaponType.PISTOL]: {
    type: WeaponType.PISTOL,
    damage: 10,
    cooldown: 0.6,
    range: 10,
    projectileSpeed: 15,
    projectileCount: 1,
    spread: 0,
    knockback: 2,
    color: '#FFFF00',
    pierce: 0,
    explosiveRadius: 0
  },
  [WeaponType.SHOTGUN]: {
    type: WeaponType.SHOTGUN,
    damage: 6,
    cooldown: 0.9,
    range: 8,
    projectileSpeed: 12,
    projectileCount: 6,
    spread: 0.5,
    knockback: 4,
    color: '#FFA500',
    pierce: 0,
    explosiveRadius: 0
  },
  [WeaponType.SMG]: {
    type: WeaponType.SMG,
    damage: 4,
    cooldown: 0.1,
    range: 9,
    projectileSpeed: 18,
    projectileCount: 1,
    spread: 0.2,
    knockback: 1,
    color: '#00FFFF',
    pierce: 0,
    explosiveRadius: 0
  },
  [WeaponType.WAND]: {
    type: WeaponType.WAND,
    damage: 15,
    cooldown: 0.8,
    range: 12,
    projectileSpeed: 8,
    projectileCount: 1,
    spread: 0,
    knockback: 1,
    color: '#FF00FF',
    pierce: 1, // Wands pierce one enemy naturally
    explosiveRadius: 0
  },
  [WeaponType.ROCKET]: {
    type: WeaponType.ROCKET,
    damage: 30,
    cooldown: 1.5,
    range: 15,
    projectileSpeed: 10,
    projectileCount: 1,
    spread: 0,
    knockback: 8,
    color: '#FF0000',
    pierce: 0,
    explosiveRadius: 2.5
  },
  [WeaponType.SNIPER]: {
    type: WeaponType.SNIPER,
    damage: 45,
    cooldown: 1.8,
    range: 25,
    projectileSpeed: 40,
    projectileCount: 1,
    spread: 0.01,
    knockback: 6,
    color: '#10b981',
    pierce: 4,
    explosiveRadius: 0
  },
  [WeaponType.GRENADE]: {
    type: WeaponType.GRENADE,
    damage: 20,
    cooldown: 1.0,
    range: 12,
    projectileSpeed: 14,
    projectileCount: 1,
    spread: 0.2,
    knockback: 5,
    color: '#f97316',
    pierce: 0,
    explosiveRadius: 3.5,
    projectileRadius: 0.4
  },
  [WeaponType.KATANA]: {
    type: WeaponType.KATANA,
    damage: 35,
    cooldown: 0.7,
    range: 5,
    projectileSpeed: 12,
    projectileCount: 1,
    spread: 0.3,
    knockback: 4,
    color: '#ec4899',
    pierce: 99,
    explosiveRadius: 0,
    projectileRadius: 1.2 // Large wave
  }
};

export const CLASS_DEFINITIONS: Record<CharacterClass, { stats: Partial<PlayerStats>, weapon: WeaponType, desc: string }> = {
  [CharacterClass.SOLDIER]: {
    stats: { maxHp: 20, damageMod: 0.1, speed: 6 },
    weapon: WeaponType.PISTOL,
    desc: "Balanced fighter with extra damage."
  },
  [CharacterClass.MAGE]: {
    stats: { maxHp: 12, damageMod: 0.0, speed: 6.5, rangeMod: 0.2, cooldownReduction: 0.1 } as any,
    weapon: WeaponType.WAND,
    desc: "Glass cannon with long range."
  },
  [CharacterClass.BRAWLER]: {
    stats: { maxHp: 30, damageMod: -0.1, speed: 5.5, lifeSteal: 0.02 },
    weapon: WeaponType.SHOTGUN,
    desc: "Tanky brawler with life steal."
  }
};

export const PASSIVE_DEFINITIONS: Record<PassiveType, { name: string, desc: string, cost: number, color: string }> = {
  [PassiveType.TURRET]: { name: 'Sentry Turret', desc: 'Auto-fires at enemies', cost: 60, color: '#60a5fa' },
  [PassiveType.BOOTS]: { name: 'Hermes Boots', desc: '+10% Speed', cost: 40, color: '#facc15' },
  [PassiveType.VAMPIRE]: { name: 'Vampire Fangs', desc: '+3% Life Steal', cost: 80, color: '#f43f5e' },
  [PassiveType.ARMOR]: { name: 'Plating', desc: '+5 Max HP', cost: 40, color: '#9ca3af' },
  [PassiveType.MAGNET]: { name: 'Magnet', desc: '+50% Pickup Range', cost: 35, color: '#a78bfa' },
  [PassiveType.REGEN]: { name: 'Regen Ring', desc: '+1 HP/sec', cost: 70, color: '#34d399' },
  [PassiveType.SCOPE]: { name: 'Sniper Scope', desc: '+20% Range, +5% Crit', cost: 50, color: '#fb7185' }
};

export const LEVEL_UP_OPTIONS = [
  { label: 'Max HP +10', stat: 'maxHp', value: 10, rarity: 'common' },
  { label: 'Speed +5%', stat: 'speed', value: 0.05, rarity: 'common' },
  { label: 'Damage +10%', stat: 'damageMod', value: 0.1, rarity: 'common' },
  { label: 'Attack Speed +10%', stat: 'attackSpeedMod', value: 0.1, rarity: 'rare' },
  { label: 'Range +10%', stat: 'rangeMod', value: 0.1, rarity: 'common' },
  { label: 'Crit Chance +5%', stat: 'critChance', value: 0.05, rarity: 'rare' },
  { label: 'Luck +10', stat: 'luck', value: 10, rarity: 'uncommon' },
  { label: 'Life Steal +2%', stat: 'lifeSteal', value: 0.02, rarity: 'rare' },
  { label: 'Pickup Range +20%', stat: 'pickupRange', value: 0.5, rarity: 'common' },
  { label: 'HP Regen +0.5', stat: 'hpRegen', value: 0.5, rarity: 'uncommon' }
];

export const COLORS = {
  bg: '#202025',
  ground: '#2a2a30',
  grid: '#33333a',
  uiBg: 'rgba(0,0,0,0.8)',
  text: '#ffffff',
  primary: '#4ade80',
  danger: '#ef4444',
  gold: '#fbbf24',
  boss: '#7f1d1d'
};
