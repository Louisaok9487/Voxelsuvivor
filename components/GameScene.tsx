
import React, { useRef, useEffect, useState, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Vector3, MathUtils, Group, Mesh, DirectionalLight, Object3D } from 'three';
import { Text } from '@react-three/drei';
import { useGameStore } from '../store';
import { GameState, Enemy, Projectile, Drop, FloatingText, WeaponType, Particle, PassiveType } from '../types';
import { WORLD_SIZE, SPAWN_MARGIN, PLAYER_RADIUS } from '../constants';
import { VoxelPlayer, VoxelEnemy, MaterialDrop, CrateDrop } from './VoxelModels';
import { v4 as uuidv4 } from 'uuid';
import { soundManager } from '../utils/audio';

// Logic Helpers
const getDistance = (x1: number, z1: number, x2: number, z2: number) => Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(z2 - z1, 2));

const useKeyboard = () => {
  const keyMap = useRef<Record<string, boolean>>({});
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => { keyMap.current[e.code] = true; };
    const onKeyUp = (e: KeyboardEvent) => { keyMap.current[e.code] = false; };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);
  return keyMap;
};

// --- Wrapper Components for Smooth Rendering ---

const EnemyRenderer = ({ enemy }: { enemy: Enemy }) => {
    const ref = useRef<Group>(null);
    useFrame(() => {
        if (ref.current) {
            ref.current.position.set(enemy.x, 0, enemy.z);
        }
    });
    return (
        <group ref={ref}>
            <VoxelEnemy type={enemy.type} />
        </group>
    );
};

const ProjectileRenderer = ({ projectile }: { projectile: Projectile }) => {
    const ref = useRef<Mesh>(null);
    useFrame(() => {
        if (ref.current) {
            ref.current.position.set(projectile.x, 0.5, projectile.z);
        }
    });
    return (
        <mesh ref={ref}>
            <sphereGeometry args={[projectile.radius]} />
            <meshBasicMaterial color={projectile.color} />
        </mesh>
    );
};

const DropRenderer = ({ drop }: { drop: Drop }) => {
    const ref = useRef<Group>(null);
    useFrame(() => {
        if (ref.current) {
            ref.current.position.set(drop.x, 0, drop.z);
        }
    });
    return (
        <group ref={ref}>
            {drop.type === 'MATERIAL' ? <MaterialDrop /> : <CrateDrop />}
        </group>
    );
};

const ParticleRenderer = ({ particle }: { particle: Particle }) => {
    const ref = useRef<Mesh>(null);
    useFrame(() => {
        if (ref.current) {
            ref.current.position.set(particle.x, particle.y, particle.z);
            const scale = particle.size * (particle.life / particle.maxLife);
            ref.current.scale.set(scale, scale, scale);
            if (!Array.isArray(ref.current.material)) {
               (ref.current.material as any).opacity = particle.life / particle.maxLife;
            }
        }
    });
    return (
        <mesh ref={ref}>
            <boxGeometry args={[1,1,1]} />
            <meshBasicMaterial color={particle.color} transparent opacity={1} />
        </mesh>
    );
};

const FloatingTextRenderer = ({ textObj }: { textObj: FloatingText }) => {
    const ref = useRef<Group>(null);
    useFrame(() => {
        if (ref.current) {
            ref.current.position.set(textObj.x, textObj.y, textObj.z);
        }
    });
    return (
        <group ref={ref}>
             <Text
                fontSize={0.5 * textObj.scale}
                color={textObj.color}
                outlineWidth={0.05}
                outlineColor="#000000"
              >
                {textObj.text}
              </Text>
        </group>
    );
};

// Component to handle infinite floor illusion
const InfiniteFloor = ({ playerRef }: { playerRef: React.RefObject<Group> }) => {
    const gridRef = useRef<Object3D>(null);
    const planeRef = useRef<Mesh>(null);

    useFrame(() => {
        if (playerRef.current && gridRef.current && planeRef.current) {
            const px = playerRef.current.position.x;
            const pz = playerRef.current.position.z;

            // Snap grid to nearest 4 units (1000 size / 250 divisions = 4)
            // This makes the grid lines static in world space while the grid object follows the player
            const snap = 4;
            const gx = Math.floor(px / snap) * snap;
            const gz = Math.floor(pz / snap) * snap;

            gridRef.current.position.set(gx, 0.01, gz);
            
            // Plane can just follow exactly
            planeRef.current.position.set(px, -0.1, pz);
        }
    });

    return (
        <>
            <mesh ref={planeRef} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[1000, 1000]} />
                <meshStandardMaterial color="#2a2a30" />
            </mesh>
            <group ref={gridRef}>
                <gridHelper args={[1000, 250, '#555', '#333']} />
            </group>
        </>
    );
};

const LightFollower = ({ playerRef }: { playerRef: React.RefObject<Group> }) => {
    const lightRef = useRef<DirectionalLight>(null);
    const targetRef = useRef<Object3D>(new Object3D());
    const { scene } = useThree();

    useEffect(() => {
        if (lightRef.current) {
            lightRef.current.target = targetRef.current;
            scene.add(targetRef.current);
        }
        return () => {
            scene.remove(targetRef.current);
        }
    }, [scene]);

    useFrame(() => {
        if (playerRef.current && lightRef.current) {
            targetRef.current.position.copy(playerRef.current.position);
            lightRef.current.position.set(
                playerRef.current.position.x + 10,
                playerRef.current.position.y + 20,
                playerRef.current.position.z + 10
            );
        }
    });

    return (
        <directionalLight 
            ref={lightRef}
            intensity={1} 
            castShadow 
            shadow-mapSize={[1024, 1024]}
            shadow-camera-left={-20}
            shadow-camera-right={20}
            shadow-camera-top={20}
            shadow-camera-bottom={-20}
        />
    )
}

export const GameScene = () => {
  const { 
    gameState, stats, inventory, passives, selectedClass,
    takeDamage, addMaterial, addXp, heal, decrementTimer, setDashCooldown,
    wave, dashCooldownTimer
  } = useGameStore();

  const keyMap = useKeyboard();
  const playerRef = useRef<Group>(null);
  const { camera } = useThree();

  // Mutable Game State
  const enemiesRef = useRef<Enemy[]>([]);
  const projectilesRef = useRef<Projectile[]>([]);
  const dropsRef = useRef<Drop[]>([]);
  const textsRef = useRef<FloatingText[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const lastShotTimeRef = useRef<Record<string, number>>({});
  
  // We use this to force React to update the list of components when items are added/removed
  const [renderTrigger, setRenderTrigger] = useState(0);

  // Spawning
  const spawnTimerRef = useRef(0);
  const spawnRate = Math.max(0.2, 2.0 - (wave * 0.1)); 
  const bossSpawnedRef = useRef(false);

  // Dash State
  const dashVectorRef = useRef(new Vector3());
  const isDashingRef = useRef(false);
  const dashDurationRef = useRef(0);

  // Passive Logic Timers
  const turretTimerRef = useRef(0);

  useFrame((state, delta) => {
    if (gameState !== GameState.PLAYING) return;
    
    try {
        // 1. Timer
        decrementTimer(delta);
        
        // Boss Reset Logic on wave change
        if (spawnTimerRef.current === 0 && wave % 5 !== 0) {
            bossSpawnedRef.current = false;
        }

        const player = playerRef.current;
        if (!player) return;

        const keys = keyMap.current;

        // 2. Player Movement & Dash
        // Dash Trigger
        if (keys['Space'] && dashCooldownTimer <= 0 && !isDashingRef.current) {
            setDashCooldown(stats.dashCooldown);
            isDashingRef.current = true;
            dashDurationRef.current = 0.2; // 200ms dash
            soundManager.playDash();
            
            // Determine dash direction from keys or facing
            let dx = 0; let dz = 0;
            if (keys['KeyW'] || keys['ArrowUp']) dz -= 1;
            if (keys['KeyS'] || keys['ArrowDown']) dz += 1;
            if (keys['KeyA'] || keys['ArrowLeft']) dx -= 1;
            if (keys['KeyD'] || keys['ArrowRight']) dx += 1;
            
            // If no keys pressed, dash forward based on rotation
            if (dx === 0 && dz === 0) {
                dx = Math.sin(player.rotation.y);
                dz = Math.cos(player.rotation.y);
            }
            
            const dashSpeed = 25; // High speed
            const v = new Vector3(dx, 0, dz).normalize().multiplyScalar(dashSpeed);
            dashVectorRef.current.copy(v);
            
            // Add visual flair
            for(let i=0; i<10; i++) {
                 particlesRef.current.push({
                    id: uuidv4(), x: player.position.x, y: 0.5, z: player.position.z,
                    vx: (Math.random()-0.5)*5, vy: Math.random()*2, vz: (Math.random()-0.5)*5,
                    color: '#ffffff', life: 0.5, maxLife: 0.5, size: 0.2
                 });
            }
        }

        if (isDashingRef.current) {
            dashDurationRef.current -= delta;
            player.position.add(dashVectorRef.current.clone().multiplyScalar(delta));
            if (dashDurationRef.current <= 0) isDashingRef.current = false;
        } else {
            const moveSpeed = stats.speed * delta;
            const inputVector = new Vector3(0, 0, 0);
            
            if (keys['KeyW'] || keys['ArrowUp']) inputVector.z -= 1;
            if (keys['KeyS'] || keys['ArrowDown']) inputVector.z += 1;
            if (keys['KeyA'] || keys['ArrowLeft']) inputVector.x -= 1;
            if (keys['KeyD'] || keys['ArrowRight']) inputVector.x += 1;

            if (inputVector.length() > 0) {
              inputVector.normalize().multiplyScalar(moveSpeed);
              player.position.add(inputVector);
              player.rotation.y = Math.atan2(inputVector.x, inputVector.z);
            }
        }

        // Camera Update
        camera.position.x = MathUtils.lerp(camera.position.x, player.position.x, 0.1);
        camera.position.z = MathUtils.lerp(camera.position.z, player.position.z + 15, 0.1);
        camera.lookAt(player.position.x, player.position.y, player.position.z);
        
        // 3. Spawning
        spawnTimerRef.current += delta;
        
        // Boss Spawning
        if (wave % 5 === 0 && !bossSpawnedRef.current && spawnTimerRef.current > 2) {
            bossSpawnedRef.current = true;
            soundManager.playExplosion();
            
            enemiesRef.current.push({
                id: uuidv4(), type: 'BOSS',
                x: player.position.x + 10, z: player.position.z + 10,
                hp: 500 + (wave * 50), maxHp: 500 + (wave * 50),
                speed: 3, damage: 20, radius: 2.0, lastAttack: 0
            });
            
            textsRef.current.push({
                 id: uuidv4(), x: player.position.x, y: 5, z: player.position.z,
                 text: `BOSS INCOMING!`, color: 'red', life: 3.0, scale: 2
            });
            setRenderTrigger(prev => prev + 1);
        }

        if (spawnTimerRef.current > spawnRate) {
          spawnTimerRef.current = 0;
          const angle = Math.random() * Math.PI * 2;
          const r = 20;
          const ex = player.position.x + Math.sin(angle) * r;
          const ez = player.position.z + Math.cos(angle) * r;
          
          let type: Enemy['type'] = 'NORMAL';
          const rand = Math.random();
          if (wave > 2 && rand < 0.2) type = 'FAST';
          if (wave > 3 && rand < 0.1) type = 'RANGED';
          if (wave > 4 && rand < 0.1) type = 'TANK';
          if (wave > 6 && rand < 0.05) type = 'KAMIKAZE';
          if (wave > 8 && rand < 0.05) type = 'ELITE';

          const baseHp = 10 + (wave * 5);
          
          enemiesRef.current.push({
            id: uuidv4(), type,
            x: ex, z: ez,
            hp: type === 'TANK' ? baseHp * 3 : type === 'ELITE' ? baseHp * 10 : type === 'KAMIKAZE' ? baseHp * 0.5 : baseHp,
            maxHp: baseHp,
            speed: type === 'FAST' || type === 'KAMIKAZE' ? 5 : type === 'TANK' ? 1.5 : 2.5,
            damage: 5 + wave,
            radius: type === 'ELITE' ? 1.0 : 0.4,
            lastAttack: 0
          });
          setRenderTrigger(prev => prev + 1);
        }

        // 4. Enemy AI
        const now = state.clock.elapsedTime;
        enemiesRef.current.forEach(enemy => {
          const dx = player.position.x - enemy.x;
          const dz = player.position.z - enemy.z;
          const dist = Math.sqrt(dx*dx + dz*dz);
          
          let shouldMove = true;

          // Ranged Logic
          if (enemy.type === 'RANGED') {
              if (dist < 8) shouldMove = false;
              if (now - (enemy.lastAttack || 0) > 2.0 && dist < 12) {
                 enemy.lastAttack = now;
                 soundManager.playShoot('PISTOL');
                 const angle = Math.atan2(dx, dz);
                 projectilesRef.current.push({
                     id: uuidv4(), x: enemy.x, z: enemy.z,
                     vx: Math.sin(angle) * 8, vz: Math.cos(angle) * 8,
                     damage: 5 + (wave), knockback: 0, ttl: 2, color: 'orange', radius: 0.2, isEnemy: true,
                     pierce: 0, hitIds: [], explosiveRadius: 0
                 });
                 setRenderTrigger(prev => prev + 1);
              }
          }

          if (enemy.type === 'BOSS') {
               if (now - (enemy.lastAttack || 0) > 1.5 && dist < 15) {
                   enemy.lastAttack = now;
                   soundManager.playShoot('SHOTGUN');
                   for(let i=0; i<8; i++) {
                       const angle = (Math.PI * 2 / 8) * i + now; 
                       projectilesRef.current.push({
                            id: uuidv4(), x: enemy.x, z: enemy.z,
                            vx: Math.sin(angle) * 6, vz: Math.cos(angle) * 6,
                            damage: 15, knockback: 10, ttl: 3, color: 'red', radius: 0.4, isEnemy: true,
                            pierce: 0, hitIds: [], explosiveRadius: 0
                       });
                   }
                   setRenderTrigger(prev => prev + 1);
               }
          }

          if (enemy.type === 'KAMIKAZE') {
              if (dist < 1.5) {
                  enemy.hp = 0; 
                  soundManager.playExplosion();
                  if (getDistance(enemy.x, enemy.z, player.position.x, player.position.z) < 3) {
                      if (!isDashingRef.current) takeDamage(20);
                  }
                  for(let i=0; i<20; i++) {
                     particlesRef.current.push({
                        id: uuidv4(), x: enemy.x, y: 0.5, z: enemy.z,
                        vx: (Math.random()-0.5)*10, vy: Math.random()*5, vz: (Math.random()-0.5)*10,
                        color: '#fb923c', life: 1.0, maxLife: 1.0, size: 0.4
                     });
                  }
                  setRenderTrigger(prev => prev + 1);
              }
          }

          if (shouldMove && dist > 0.1) {
            enemy.x += (dx / dist) * enemy.speed * delta;
            enemy.z += (dz / dist) * enemy.speed * delta;
          }

          if (dist < PLAYER_RADIUS + enemy.radius && !isDashingRef.current && enemy.type !== 'KAMIKAZE') {
            const push = 2.0;
            enemy.x -= (dx / dist) * push;
            enemy.z -= (dz / dist) * push;
            takeDamage(enemy.damage);
            soundManager.playHit();
            textsRef.current.push({
                 id: uuidv4(), x: player.position.x, y: 2, z: player.position.z,
                 text: `-${enemy.damage}`, color: 'red', life: 1.0, scale: 1
            });
            setRenderTrigger(prev => prev + 1);
          }
        });

        // 5. Weapon Auto-Fire & Turrets
        const weaponsToFire = [...inventory];
        
        passives.filter(p => p.type === PassiveType.TURRET).forEach((p, i) => {
            turretTimerRef.current += delta;
            if (turretTimerRef.current > 0.5) {
                 weaponsToFire.push({
                     id: `turret-${i}`, type: WeaponType.PISTOL, damage: 5, cooldown: 1.0, 
                     range: 8, projectileSpeed: 15, projectileCount: 1, spread: 0, knockback: 1, color: '#60a5fa',
                     pierce: 0, explosiveRadius: 0
                 });
            }
        });
        if (turretTimerRef.current > 0.5) turretTimerRef.current = 0;

        weaponsToFire.forEach(weapon => {
            const lastShot = lastShotTimeRef.current[weapon.id] || 0;
            const cooldown = weapon.cooldown / (1 + stats.attackSpeedMod);
            
            if (now - lastShot > cooldown) {
                let target: Enemy | null = null;
                let minDist = weapon.range * (1 + stats.rangeMod);
                
                for (const enemy of enemiesRef.current) {
                    const dist = getDistance(player.position.x, player.position.z, enemy.x, enemy.z);
                    if (dist < minDist) {
                        minDist = dist;
                        target = enemy;
                    }
                }

                if (target) {
                    lastShotTimeRef.current[weapon.id] = now;
                    if (!weapon.id.startsWith('turret')) soundManager.playShoot(weapon.type);
                    
                    const spread = weapon.spread;
                    const dx = target.x - player.position.x;
                    const dz = target.z - player.position.z;
                    const baseAngle = Math.atan2(dx, dz);

                    for (let i = 0; i < weapon.projectileCount; i++) {
                        const angle = baseAngle + (Math.random() - 0.5) * spread;
                        const vx = Math.sin(angle) * weapon.projectileSpeed;
                        const vz = Math.cos(angle) * weapon.projectileSpeed;
                        
                        projectilesRef.current.push({
                            id: uuidv4(),
                            x: player.position.x, z: player.position.z,
                            vx, vz,
                            damage: weapon.damage * (1 + stats.damageMod),
                            knockback: weapon.knockback,
                            ttl: weapon.range / weapon.projectileSpeed,
                            color: weapon.color,
                            radius: weapon.projectileRadius || 0.2,
                            isEnemy: false,
                            pierce: weapon.pierce || 0,
                            hitIds: [],
                            explosiveRadius: weapon.explosiveRadius || 0
                        });
                    }
                    setRenderTrigger(prev => prev + 1);
                }
            }
        });

        // 6. Projectile Logic
        for (let i = projectilesRef.current.length - 1; i >= 0; i--) {
            const p = projectilesRef.current[i];
            p.x += p.vx * delta;
            p.z += p.vz * delta;
            p.ttl -= delta;

            let shouldRemove = false;
            
            if (p.isEnemy) {
                 const dist = getDistance(p.x, p.z, player.position.x, player.position.z);
                 if (dist < PLAYER_RADIUS + p.radius && !isDashingRef.current) {
                     takeDamage(p.damage);
                     shouldRemove = true;
                     soundManager.playHit();
                 }
            } else {
                for (const enemy of enemiesRef.current) {
                    if (p.hitIds.includes(enemy.id)) continue;

                    if (getDistance(p.x, p.z, enemy.x, enemy.z) < enemy.radius + p.radius) {
                        const isCrit = Math.random() < stats.critChance;
                        const dmg = isCrit ? p.damage * 2 : p.damage;
                        
                        enemy.hp -= dmg;
                        p.hitIds.push(enemy.id); 
                        
                        if (stats.lifeSteal > 0 && Math.random() < stats.lifeSteal) {
                            heal(1);
                        }

                        const kx = p.vx > 0 ? 1 : -1; 
                        const kz = p.vz > 0 ? 1 : -1;
                        enemy.x += kx * p.knockback * 0.1;
                        enemy.z += kz * p.knockback * 0.1;

                        soundManager.playHit();
                        
                        textsRef.current.push({
                            id: uuidv4(), x: enemy.x, y: 1.5, z: enemy.z,
                            text: `${Math.round(dmg)}${isCrit?'!':''}`, 
                            color: isCrit ? '#fbbf24' : 'white', 
                            life: 0.8,
                            scale: isCrit ? 1.5 : 1.0
                        });
                        setRenderTrigger(prev => prev + 1);

                        if (p.explosiveRadius > 0) {
                            soundManager.playExplosion();
                             for(let k=0; k<10; k++) {
                                particlesRef.current.push({
                                    id: uuidv4(), x: p.x, y: 0.5, z: p.z,
                                    vx: (Math.random()-0.5)*10, vy: Math.random()*10, vz: (Math.random()-0.5)*10,
                                    color: '#f97316', life: 0.5, maxLife: 0.5, size: 0.5
                                });
                            }
                            
                            for (const otherEnemy of enemiesRef.current) {
                                if (otherEnemy.id === enemy.id) continue;
                                if (getDistance(p.x, p.z, otherEnemy.x, otherEnemy.z) < p.explosiveRadius) {
                                    otherEnemy.hp -= dmg * 0.5; 
                                    const ex = (otherEnemy.x - p.x);
                                    const ez = (otherEnemy.z - p.z);
                                    otherEnemy.x += ex * 2; 
                                    otherEnemy.z += ez * 2;
                                    
                                    textsRef.current.push({
                                        id: uuidv4(), x: otherEnemy.x, y: 1.5, z: otherEnemy.z,
                                        text: `${Math.round(dmg*0.5)}`, color: '#f97316', life: 0.5, scale: 0.8
                                    });
                                }
                            }
                            setRenderTrigger(prev => prev + 1);
                        }

                        for(let k=0; k<3; k++) {
                            particlesRef.current.push({
                                id: uuidv4(), x: enemy.x, y: 0.5, z: enemy.z,
                                vx: (Math.random()-0.5)*3, vy: Math.random()*3, vz: (Math.random()-0.5)*3,
                                color: enemy.type === 'BOSS' ? '#ef4444' : '#ef4444',
                                life: 0.4, maxLife: 0.4, size: 0.15
                            });
                        }

                        if (p.pierce > 0) {
                            p.pierce -= 1;
                        } else {
                            shouldRemove = true;
                        }
                        break; 
                    }
                }
            }

            if (shouldRemove || p.ttl <= 0) {
                projectilesRef.current.splice(i, 1);
                setRenderTrigger(prev => prev + 1); // Trigger render to remove mesh
            }
        }

        // 7. Enemy Death
        for (let i = enemiesRef.current.length - 1; i >= 0; i--) {
            const e = enemiesRef.current[i];
            if (e.hp <= 0) {
                dropsRef.current.push({
                    id: uuidv4(),
                    type: Math.random() > 0.95 ? 'HEALTH_CRATE' : 'MATERIAL',
                    x: e.x, z: e.z, value: 1
                });
                
                for(let k=0; k<8; k++) {
                    particlesRef.current.push({
                        id: uuidv4(), x: e.x, y: 0.5, z: e.z,
                        vx: (Math.random()-0.5)*5, vy: Math.random()*4, vz: (Math.random()-0.5)*5,
                        color: '#7f1d1d', life: 0.6, maxLife: 0.6, size: 0.3
                    });
                }

                enemiesRef.current.splice(i, 1);
                addXp(e.type === 'BOSS' ? 500 : e.type === 'ELITE' ? 50 : e.type === 'TANK' ? 10 : 2);
                setRenderTrigger(prev => prev + 1);
            }
        }

        // 8. Drops
        const magnetRadius = stats.pickupRange;
        for (let i = dropsRef.current.length - 1; i >= 0; i--) {
            const d = dropsRef.current[i];
            const dist = getDistance(player.position.x, player.position.z, d.x, d.z);
            if (dist < magnetRadius) {
                d.x += (player.position.x - d.x) * 5 * delta;
                d.z += (player.position.z - d.z) * 5 * delta;
            }
            if (dist < PLAYER_RADIUS) {
                soundManager.playCollect();
                if (d.type === 'MATERIAL') addMaterial(d.value);
                if (d.type === 'HEALTH_CRATE') heal(5);
                dropsRef.current.splice(i, 1);
                setRenderTrigger(prev => prev + 1);
            }
        }

        // 9. Floating Text & Particles Update
        for (let i = textsRef.current.length - 1; i >= 0; i--) {
            const t = textsRef.current[i];
            t.y += delta;
            t.life -= delta;
            t.scale = MathUtils.lerp(t.scale, 1.2, delta * 2);
            if (t.life <= 0) {
                textsRef.current.splice(i, 1);
                setRenderTrigger(prev => prev + 1);
            }
        }

        for (let i = particlesRef.current.length - 1; i >= 0; i--) {
            const p = particlesRef.current[i];
            p.x += p.vx * delta;
            p.y += p.vy * delta;
            p.z += p.vz * delta;
            p.vy -= 9.8 * delta; // gravity
            if (p.y < 0) p.y = 0;
            p.life -= delta;
            if (p.life <= 0) {
                particlesRef.current.splice(i, 1);
                setRenderTrigger(prev => prev + 1);
            }
        }
    } catch (e) {
        console.error("Game Loop Error:", e);
    }
  });

  return (
    <>
      <ambientLight intensity={0.5} />
      <LightFollower playerRef={playerRef} />
      
      <InfiniteFloor playerRef={playerRef} />

      <VoxelPlayer ref={playerRef} characterClass={selectedClass} />

      {enemiesRef.current.map(e => (
          <EnemyRenderer key={e.id} enemy={e} />
      ))}

      {projectilesRef.current.map(p => (
          <ProjectileRenderer key={p.id} projectile={p} />
      ))}
      
      {particlesRef.current.map(p => (
          <ParticleRenderer key={p.id} particle={p} />
      ))}

      {dropsRef.current.map(d => (
          <DropRenderer key={d.id} drop={d} />
      ))}

      {textsRef.current.map(t => (
          <FloatingTextRenderer key={t.id} textObj={t} />
      ))}
    </>
  );
};
