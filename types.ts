
export enum GameState {
  MENU,
  PLAYING,
  PAUSED,
  SHOP,
  LEVEL_UP,
  GAME_OVER
}

export enum WeaponType {
  PISTOL = 'Pistol',
  SHOTGUN = 'Shotgun',
  SMG = 'SMG',
  WAND = 'Magic Wand',
  ROCKET = 'Rocket Launcher',
  SNIPER = 'Sniper Rifle',
  GRENADE = 'Grenade Launcher',
  KATANA = 'Cyber Katana'
}

export enum PassiveType {
  TURRET = 'Turret',
  BOOTS = 'Speed Boots',
  VAMPIRE = 'Vampire Teeth',
  ARMOR = 'Iron Plating',
  MAGNET = 'Magnet',
  REGEN = 'Regen Ring',
  SCOPE = 'Sniper Scope'
}

export enum CharacterClass {
  SOLDIER = 'Soldier',
  MAGE = 'Mage',
  BRAWLER = 'Brawler'
}

export interface Weapon {
  id: string;
  type: WeaponType;
  damage: number;
  cooldown: number;
  range: number;
  projectileSpeed: number;
  projectileCount: number;
  spread: number;
  knockback: number;
  color: string;
  pierce?: number;
  explosiveRadius?: number;
  projectileRadius?: number;
}

export interface PassiveItem {
  id: string;
  type: PassiveType;
  level: number;
}

export interface PlayerStats {
  maxHp: number;
  hp: number;
  speed: number;
  damageMod: number; // percentage
  attackSpeedMod: number; // percentage
  rangeMod: number;
  critChance: number;
  luck: number;
  lifeSteal: number;
  dashCooldown: number;
  pickupRange: number;
  hpRegen: number; // HP per second
}

export interface Enemy {
  id: string;
  type: 'NORMAL' | 'FAST' | 'TANK' | 'ELITE' | 'RANGED' | 'KAMIKAZE' | 'BOSS';
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  radius: number;
  lastAttack?: number; // For ranged/boss
}

export interface Projectile {
  id: string;
  x: number;
  z: number;
  vx: number;
  vz: number;
  damage: number;
  knockback: number;
  ttl: number; // time to live
  color: string;
  radius: number;
  isEnemy: boolean;
  pierce: number;
  hitIds: string[];
  explosiveRadius: number;
}

export interface Drop {
  id: string;
  type: 'MATERIAL' | 'HEALTH_CRATE';
  x: number;
  z: number;
  value: number;
}

export interface FloatingText {
  id: string;
  x: number;
  z: number;
  y: number;
  text: string;
  color: string;
  life: number;
  scale: number;
}

export interface Particle {
  id: string;
  x: number;
  z: number;
  y: number;
  vx: number;
  vy: number;
  vz: number;
  color: string;
  life: number;
  maxLife: number;
  size: number;
}
