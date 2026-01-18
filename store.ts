
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { GameState, PlayerStats, Weapon, WeaponType, Drop, CharacterClass, PassiveItem, PassiveType } from './types';
import { WEAPON_DEFINITIONS, CLASS_DEFINITIONS, PASSIVE_DEFINITIONS } from './constants';
import { v4 as uuidv4 } from 'uuid';
import { soundManager } from './utils/audio';

interface PermanentUpgrades {
  bankedMaterials: number;
  maxHpLevel: number;
  damageLevel: number;
}

interface GameStore {
  gameState: GameState;
  setGameState: (state: GameState) => void;

  // Persistent State
  permanentUpgrades: PermanentUpgrades;
  buyPermanentUpgrade: (type: 'maxHpLevel' | 'damageLevel', cost: number) => void;

  // Player State
  selectedClass: CharacterClass;
  stats: PlayerStats;
  inventory: Weapon[];
  passives: PassiveItem[];
  materials: number;
  level: number;
  xp: number;
  xpToNextLevel: number;
  
  // Gameplay State
  wave: number;
  waveTimer: number;
  dashCooldownTimer: number;
  
  // Actions
  selectClass: (cls: CharacterClass) => void;
  addMaterial: (amount: number) => void;
  addXp: (amount: number) => void;
  heal: (amount: number) => void;
  takeDamage: (amount: number) => void;
  addWeapon: (type: WeaponType) => void;
  addPassive: (type: PassiveType) => void;
  upgradeStat: (stat: keyof PlayerStats, value: number) => void;
  nextWave: () => void;
  resetGame: () => void;
  decrementTimer: (dt: number) => void;
  setDashCooldown: (time: number) => void;
}

const INITIAL_STATS: PlayerStats = {
  maxHp: 20,
  hp: 20,
  speed: 6,
  damageMod: 0,
  attackSpeedMod: 0,
  rangeMod: 0,
  critChance: 0.05,
  luck: 0,
  lifeSteal: 0,
  dashCooldown: 3,
  pickupRange: 2.0,
  hpRegen: 0
};

const INITIAL_PERMANENT: PermanentUpgrades = {
  bankedMaterials: 0,
  maxHpLevel: 0,
  damageLevel: 0
};

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => ({
      gameState: GameState.MENU,
      setGameState: (gameState) => set({ gameState }),
      
      permanentUpgrades: INITIAL_PERMANENT,
      buyPermanentUpgrade: (type, cost) => set(state => {
        if (state.permanentUpgrades.bankedMaterials >= cost) {
          return {
            permanentUpgrades: {
              ...state.permanentUpgrades,
              bankedMaterials: state.permanentUpgrades.bankedMaterials - cost,
              [type]: state.permanentUpgrades[type] + 1
            }
          }
        }
        return {};
      }),

      selectedClass: CharacterClass.SOLDIER,
      stats: { ...INITIAL_STATS },
      inventory: [],
      passives: [],
      materials: 0,
      level: 1,
      xp: 0,
      xpToNextLevel: 10,
      
      wave: 1,
      waveTimer: 30,
      dashCooldownTimer: 0,

      selectClass: (cls) => set({ selectedClass: cls }),

      addMaterial: (amount) => set((state) => ({ materials: state.materials + amount })),
      
      addXp: (amount) => set((state) => {
        let newXp = state.xp + amount;
        let newLevel = state.level;
        let newXpToNext = state.xpToNextLevel;
        let levelUp = false;

        while (newXp >= newXpToNext) {
          newXp -= newXpToNext;
          newLevel++;
          newXpToNext = Math.floor(newXpToNext * 1.5);
          levelUp = true;
        }

        if (levelUp && state.gameState === GameState.PLAYING) {
            soundManager.playLevelUp();
            return { 
                xp: newXp, 
                level: newLevel, 
                xpToNextLevel: newXpToNext,
                gameState: GameState.LEVEL_UP 
            };
        }

        return { xp: newXp, level: newLevel, xpToNextLevel: newXpToNext };
      }),

      heal: (amount) => set((state) => ({
        stats: { ...state.stats, hp: Math.min(state.stats.hp + amount, state.stats.maxHp) }
      })),

      takeDamage: (amount) => set((state) => {
        const newHp = state.stats.hp - amount;
        if (newHp <= 0) {
          soundManager.playGameOver();
          // Bank materials on death
          const banked = state.permanentUpgrades.bankedMaterials + Math.floor(state.materials * 0.5);
          return { 
              stats: { ...state.stats, hp: 0 }, 
              gameState: GameState.GAME_OVER,
              permanentUpgrades: {
                ...state.permanentUpgrades,
                bankedMaterials: banked
              }
          };
        }
        return { stats: { ...state.stats, hp: newHp } };
      }),

      addWeapon: (type) => set((state) => {
        soundManager.playCollect();
        return {
          inventory: [...state.inventory, { ...WEAPON_DEFINITIONS[type], id: uuidv4() }]
        };
      }),

      addPassive: (type) => set((state) => {
        soundManager.playCollect();
        const def = PASSIVE_DEFINITIONS[type];
        
        // Apply immediate effects
        const newStats = { ...state.stats };
        if (type === PassiveType.BOOTS) newStats.speed *= 1.1;
        if (type === PassiveType.VAMPIRE) newStats.lifeSteal += 0.03;
        if (type === PassiveType.ARMOR) {
           newStats.maxHp += 5;
           newStats.hp += 5;
        }
        if (type === PassiveType.MAGNET) newStats.pickupRange += 1.5;
        if (type === PassiveType.REGEN) newStats.hpRegen += 1;
        if (type === PassiveType.SCOPE) {
            newStats.rangeMod += 0.2;
            newStats.critChance += 0.05;
        }

        return {
          passives: [...state.passives, { id: uuidv4(), type, level: 1 }],
          stats: newStats
        }
      }),

      upgradeStat: (stat, value) => set((state) => {
        soundManager.playCollect();
        const newStats = { ...state.stats };
        // @ts-ignore
        newStats[stat] = newStats[stat] + value;
        if (stat === 'maxHp') {
            newStats.hp += value; 
        }
        return { stats: newStats };
      }),

      nextWave: () => set((state) => ({
        wave: state.wave + 1,
        waveTimer: 30 + (state.wave * 5),
        gameState: GameState.PLAYING
      })),

      resetGame: () => {
        const state = get();
        const clsDef = CLASS_DEFINITIONS[state.selectedClass];
        const perm = state.permanentUpgrades;

        // Apply base stats + class stats + permanent upgrades
        const startingStats = { 
          ...INITIAL_STATS, 
          ...clsDef.stats,
          maxHp: (INITIAL_STATS.maxHp + (clsDef.stats.maxHp || 0) + (perm.maxHpLevel * 5)),
          hp: (INITIAL_STATS.maxHp + (clsDef.stats.maxHp || 0) + (perm.maxHpLevel * 5)),
          damageMod: (INITIAL_STATS.damageMod + (clsDef.stats.damageMod || 0) + (perm.damageLevel * 0.1))
        };

        soundManager.playCollect();
        set({
          gameState: GameState.PLAYING,
          stats: startingStats,
          inventory: [{ ...WEAPON_DEFINITIONS[clsDef.weapon], id: uuidv4() }],
          passives: [],
          materials: 0,
          level: 1,
          xp: 0,
          xpToNextLevel: 10,
          wave: 1,
          waveTimer: 30,
          dashCooldownTimer: 0
        });
      },
      
      decrementTimer: (dt) => set((state) => {
          if (state.gameState !== GameState.PLAYING) return {};
          
          let shopTrigger = false;
          let newTime = state.waveTimer - dt;
          if (newTime <= 0) {
              newTime = 0;
              shopTrigger = true;
          }

          let newDash = state.dashCooldownTimer - dt;
          if (newDash < 0) newDash = 0;

          // Regen Logic
          let newHp = state.stats.hp;
          if (state.stats.hpRegen > 0 && newHp < state.stats.maxHp) {
              newHp = Math.min(state.stats.maxHp, newHp + (state.stats.hpRegen * dt));
          }

          return { 
            waveTimer: newTime, 
            dashCooldownTimer: newDash,
            gameState: shopTrigger ? GameState.SHOP : state.gameState,
            stats: { ...state.stats, hp: newHp }
          };
      }),

      setDashCooldown: (time) => set({ dashCooldownTimer: time })
    }),
    {
      name: 'voxel-survivor-storage',
      partialize: (state) => ({ permanentUpgrades: state.permanentUpgrades }),
    }
  )
);
