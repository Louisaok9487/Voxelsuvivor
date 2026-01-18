
import React, { useState } from 'react';
import { useGameStore } from '../store';
import { GameState, WeaponType, CharacterClass, PassiveType } from '../types';
import { WEAPON_DEFINITIONS, LEVEL_UP_OPTIONS, CLASS_DEFINITIONS, PASSIVE_DEFINITIONS } from '../constants';
import { soundManager } from '../utils/audio';

const Button = ({ onClick, children, className = '', disabled = false }: any) => (
  <button
    onClick={(e) => {
        soundManager.playClick();
        onClick(e);
    }}
    disabled={disabled}
    className={`px-6 py-3 bg-gray-700 hover:bg-gray-600 border-b-4 border-gray-900 active:border-b-0 active:translate-y-1 text-white font-bold rounded shadow-lg transition-all ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}
  >
    {children}
  </button>
);

export const MainMenu = () => {
    const { resetGame, selectClass, selectedClass, permanentUpgrades, buyPermanentUpgrade } = useGameStore();
    const [view, setView] = useState<'MAIN' | 'UPGRADES'>('MAIN');

    if (view === 'UPGRADES') {
        return (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900 z-50 text-white p-8">
                <h2 className="text-4xl font-bold mb-8 text-yellow-400">PERMANENT UPGRADES</h2>
                <div className="text-xl mb-8">Banked Materials: <span className="text-green-400">${permanentUpgrades.bankedMaterials}</span></div>
                
                <div className="grid grid-cols-2 gap-8 mb-8">
                    <div className="bg-gray-800 p-6 rounded-lg border border-gray-700">
                        <h3 className="text-2xl font-bold mb-2">Max HP +5</h3>
                        <p className="text-gray-400 mb-4">Level: {permanentUpgrades.maxHpLevel}</p>
                        <Button 
                            onClick={() => buyPermanentUpgrade('maxHpLevel', 100)}
                            disabled={permanentUpgrades.bankedMaterials < 100}
                            className="w-full bg-blue-600"
                        >
                            Upgrade ($100)
                        </Button>
                    </div>
                    <div className="bg-gray-800 p-6 rounded-lg border border-gray-700">
                        <h3 className="text-2xl font-bold mb-2">Damage +10%</h3>
                        <p className="text-gray-400 mb-4">Level: {permanentUpgrades.damageLevel}</p>
                        <Button 
                            onClick={() => buyPermanentUpgrade('damageLevel', 150)}
                            disabled={permanentUpgrades.bankedMaterials < 150}
                            className="w-full bg-red-600"
                        >
                            Upgrade ($150)
                        </Button>
                    </div>
                </div>
                <Button onClick={() => setView('MAIN')} className="bg-gray-600">Back</Button>
            </div>
        )
    }

    return (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-50 text-white">
            <h1 className="text-6xl font-black mb-4 text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-blue-500">
                VOXEL SURVIVOR
            </h1>
            
            <div className="mb-8 flex gap-4">
                {Object.values(CharacterClass).map(cls => (
                    <div 
                        key={cls}
                        onClick={() => { soundManager.playClick(); selectClass(cls); }}
                        className={`p-4 border-2 rounded cursor-pointer transition-all hover:scale-105 ${selectedClass === cls ? 'border-green-400 bg-gray-800' : 'border-gray-600 bg-gray-900 opacity-70'}`}
                    >
                        <div className="font-bold text-xl mb-1">{cls}</div>
                        <div className="text-xs text-gray-400 w-32">{CLASS_DEFINITIONS[cls].desc}</div>
                    </div>
                ))}
            </div>

            <div className="flex gap-4">
                <Button onClick={resetGame} className="bg-green-600 hover:bg-green-500 border-green-800 text-xl px-12">
                    START RUN
                </Button>
                <Button onClick={() => setView('UPGRADES')} className="bg-yellow-600 hover:bg-yellow-500 border-yellow-800">
                    UPGRADES
                </Button>
            </div>
        </div>
    )
}

export const GameOver = () => {
    const { wave, resetGame, permanentUpgrades } = useGameStore();
    return (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-red-900/80 z-50 text-white">
            <h1 className="text-6xl font-black mb-4">YOU DIED</h1>
            <p className="text-2xl mb-4">Survived until Wave {wave}</p>
            <p className="text-gray-300 mb-8">Materials banked for permanent upgrades.</p>
            <Button onClick={resetGame} className="bg-white text-red-900 hover:bg-gray-200 border-gray-400">
                TRY AGAIN
            </Button>
        </div>
    )
}

export const HUD = () => {
    const { stats, level, xp, xpToNextLevel, wave, waveTimer, materials, inventory, dashCooldownTimer, setGameState, resetGame } = useGameStore();
    
    return (
        <div className="absolute inset-0 pointer-events-none p-4 flex flex-col justify-between">
            {/* Top Bar */}
            <div className="flex justify-between items-start">
                <div className="bg-black/50 p-2 rounded text-white font-bold pointer-events-auto">
                    <div className="text-sm text-gray-400">XP Lv.{level}</div>
                    <div className="w-48 h-4 bg-gray-700 rounded-full mt-1 overflow-hidden">
                        <div 
                            className="h-full bg-yellow-400 transition-all duration-300" 
                            style={{ width: `${(xp / xpToNextLevel) * 100}%` }} 
                        />
                    </div>
                </div>
                
                <div className="flex flex-col items-center">
                    <div className="text-4xl font-black text-white drop-shadow-lg">
                        {Math.ceil(waveTimer)}
                    </div>
                    <div className="text-sm font-bold text-gray-300 uppercase tracking-widest">
                        Wave {wave}
                    </div>
                </div>

                <div className="flex flex-col items-end gap-2 pointer-events-auto">
                    <div className="bg-black/50 p-2 rounded text-white font-bold text-right">
                        <div className="text-green-400 text-xl flex items-center justify-end gap-2">
                            <span>$</span>
                            {materials}
                        </div>
                    </div>
                    <div className="flex gap-2">
                         <button onClick={() => setGameState(GameState.MENU)} className="bg-gray-700 hover:bg-gray-600 text-white px-3 py-1 rounded border border-gray-500 text-sm font-bold shadow-md">
                            MENU
                         </button>
                         <button onClick={resetGame} className="bg-red-700 hover:bg-red-600 text-white px-3 py-1 rounded border border-red-500 text-sm font-bold shadow-md">
                            RESTART
                         </button>
                    </div>
                </div>
            </div>

            {/* Bottom Bar */}
            <div className="flex justify-between items-end">
                 <div className="bg-black/50 p-4 rounded text-white w-64">
                    <div className="flex justify-between mb-1">
                        <span>HP</span>
                        <span>{Math.round(stats.hp)} / {Math.round(stats.maxHp)}</span>
                    </div>
                    <div className="w-full h-6 bg-gray-800 rounded-full overflow-hidden border border-gray-600 mb-2">
                        <div 
                            className="h-full bg-red-500 transition-all duration-300" 
                            style={{ width: `${(stats.hp / stats.maxHp) * 100}%` }} 
                        />
                    </div>
                    
                    {/* Dash Indicator */}
                    <div className="flex items-center gap-2 mb-2">
                        <span className="text-xs text-gray-400">DASH (SPACE)</span>
                        <div className="flex-1 h-2 bg-gray-700 rounded-full overflow-hidden">
                            <div 
                                className={`h-full ${dashCooldownTimer <= 0 ? 'bg-blue-400' : 'bg-gray-500'}`}
                                style={{ width: dashCooldownTimer <= 0 ? '100%' : `${100 - (dashCooldownTimer / stats.dashCooldown) * 100}%` }}
                            />
                        </div>
                    </div>

                    <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-gray-400">
                        <div>Dmg: +{Math.round(stats.damageMod * 100)}%</div>
                        <div>Spd: {Math.round(stats.speed)}</div>
                    </div>
                 </div>

                 <div className="flex gap-2">
                     {inventory.map((w, i) => (
                         <div key={i} className="w-12 h-12 bg-gray-800 border-2 border-gray-600 rounded flex items-center justify-center shadow-lg" title={w.type}>
                             <div className="w-8 h-8 rounded" style={{ backgroundColor: w.color }} />
                         </div>
                     ))}
                 </div>
            </div>
        </div>
    )
}

export const LevelUp = () => {
    const { upgradeStat, setGameState } = useGameStore();
    const options = LEVEL_UP_OPTIONS.sort(() => 0.5 - Math.random()).slice(0, 3);

    const handleSelect = (stat: any, value: any) => {
        upgradeStat(stat, value);
        setGameState(GameState.PLAYING);
    }

    return (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 z-50 text-white">
            <h2 className="text-4xl font-bold mb-8 text-yellow-400">LEVEL UP!</h2>
            <div className="grid grid-cols-1 gap-4 w-full max-w-md">
                {options.map((opt, idx) => (
                    <button 
                        key={idx}
                        onClick={() => handleSelect(opt.stat, opt.value)}
                        className="p-6 bg-gray-800 hover:bg-gray-700 border border-gray-600 rounded-lg flex justify-between items-center transition-all hover:scale-105"
                    >
                        <span className="font-bold text-xl">{opt.label}</span>
                        <span className={`text-sm px-2 py-1 rounded ${opt.rarity === 'common' ? 'bg-gray-600' : opt.rarity === 'uncommon' ? 'bg-blue-600' : 'bg-purple-600'}`}>
                            {opt.rarity}
                        </span>
                    </button>
                ))}
            </div>
        </div>
    )
}

export const Shop = () => {
    const { materials, addWeapon, addPassive, nextWave, addMaterial } = useGameStore();
    const shopWeapons = [
        WeaponType.SMG, WeaponType.SHOTGUN, WeaponType.ROCKET, 
        WeaponType.WAND, WeaponType.SNIPER, WeaponType.GRENADE, WeaponType.KATANA
    ].sort(() => 0.5 - Math.random()).slice(0, 3); // Increased choice to 3
    const shopPassives = Object.values(PassiveType).sort(() => 0.5 - Math.random()).slice(0, 4);
    const WEAPON_COST = 50;

    const buyWeapon = (type: WeaponType) => {
        if (materials >= WEAPON_COST) {
            addMaterial(-WEAPON_COST);
            addWeapon(type);
        }
    }

    const buyPassive = (type: PassiveType) => {
        const cost = PASSIVE_DEFINITIONS[type].cost;
        if (materials >= cost) {
            addMaterial(-cost);
            addPassive(type);
        }
    }

    return (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900 z-50 text-white p-8 overflow-y-auto">
             <div className="w-full max-w-5xl">
                <h2 className="text-4xl font-bold mb-2 text-orange-400 text-center">SHOP</h2>
                <div className="flex justify-center items-center mb-8 border-b border-gray-700 pb-4 gap-8">
                    <p className="text-gray-400">Restocking...</p>
                    <div className="text-2xl text-green-400 font-bold">Funds: ${materials}</div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
                    {/* Weapons */}
                    <div>
                        <h3 className="text-2xl font-bold mb-4 text-gray-300">Weapons</h3>
                        <div className="grid grid-cols-2 gap-4">
                            {shopWeapons.map((type, i) => {
                                const def = WEAPON_DEFINITIONS[type];
                                const canAfford = materials >= WEAPON_COST;
                                return (
                                    <div key={i} className="bg-gray-800 p-4 rounded-lg flex flex-col items-center gap-2 border border-gray-700">
                                        <div className="w-10 h-10 rounded-full shadow-lg" style={{ backgroundColor: def.color }} />
                                        <div className="text-center">
                                            <div className="font-bold">{type}</div>
                                            <div className="text-xs text-gray-400">Dmg: {def.damage}</div>
                                        </div>
                                        <Button 
                                            onClick={() => buyWeapon(type)} 
                                            disabled={!canAfford}
                                            className={`w-full text-xs py-2 ${canAfford ? 'bg-green-600' : 'bg-gray-600'}`}
                                        >
                                            ${WEAPON_COST}
                                        </Button>
                                    </div>
                                )
                            })}
                        </div>
                    </div>

                    {/* Passives */}
                    <div>
                        <h3 className="text-2xl font-bold mb-4 text-gray-300">Passives</h3>
                        <div className="grid grid-cols-2 gap-4">
                            {shopPassives.map((type, i) => {
                                const def = PASSIVE_DEFINITIONS[type];
                                const canAfford = materials >= def.cost;
                                return (
                                    <div key={i} className="bg-gray-800 p-4 rounded-lg flex flex-col items-center gap-2 border border-gray-700">
                                        <div className="w-10 h-10 rounded border-2 border-white/20" style={{ backgroundColor: def.color }} />
                                        <div className="text-center">
                                            <div className="font-bold text-sm">{def.name}</div>
                                            <div className="text-xs text-gray-400">{def.desc}</div>
                                        </div>
                                        <Button 
                                            onClick={() => buyPassive(type)} 
                                            disabled={!canAfford}
                                            className={`w-full text-xs py-2 ${canAfford ? 'bg-blue-600' : 'bg-gray-600'}`}
                                        >
                                            ${def.cost}
                                        </Button>
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                </div>

                <div className="flex justify-center">
                    <Button onClick={nextWave} className="bg-red-600 hover:bg-red-500 border-red-800 text-xl px-12 py-4">
                        START NEXT WAVE
                    </Button>
                </div>
             </div>
        </div>
    )
}
