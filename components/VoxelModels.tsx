import React from 'react';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { Group, Mesh } from 'three';
import { CharacterClass } from '../types';

interface VoxelPlayerProps {
    characterClass: CharacterClass;
}

export const VoxelPlayer = React.forwardRef<Group, VoxelPlayerProps>(({ characterClass, ...props }, ref) => {
  const isSoldier = characterClass === CharacterClass.SOLDIER;
  const isMage = characterClass === CharacterClass.MAGE;
  const isBrawler = characterClass === CharacterClass.BRAWLER;

  // Colors
  const bodyColor = isMage ? '#3b82f6' : isBrawler ? '#ef4444' : '#4ade80';

  return (
    <group ref={ref} {...props}>
      {/* Body */}
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[0.8, 0.8, 0.8]} />
        <meshStandardMaterial color={bodyColor} />
      </mesh>
      
      {/* Eyes */}
      <mesh position={[-0.2, 0.7, 0.46]}>
        <boxGeometry args={[0.1, 0.1, 0.05]} />
        <meshStandardMaterial color="black" />
      </mesh>
      <mesh position={[0.2, 0.7, 0.46]}>
        <boxGeometry args={[0.1, 0.1, 0.05]} />
        <meshStandardMaterial color="black" />
      </mesh>

      {/* Soldier Headband */}
      {isSoldier && (
        <mesh position={[0, 0.7, 0.3]}>
            <boxGeometry args={[0.6, 0.2, 0.3]} />
            <meshStandardMaterial color="white" />
        </mesh>
      )}

      {/* Mage Wizard Hat */}
      {isMage && (
        <group position={[0, 0.9, 0]}>
            <mesh position={[0, 0.2, 0]}>
                <coneGeometry args={[0.4, 0.8, 8]} />
                <meshStandardMaterial color="#1e3a8a" />
            </mesh>
            <mesh position={[0, -0.2, 0]}>
                <cylinderGeometry args={[0.6, 0.6, 0.05, 8]} />
                <meshStandardMaterial color="#1e3a8a" />
            </mesh>
        </group>
      )}

      {/* Brawler Shoulder Pads/Muscles */}
      {isBrawler && (
         <>
            <mesh position={[-0.5, 0.6, 0]}>
                <boxGeometry args={[0.3, 0.4, 0.4]} />
                <meshStandardMaterial color="#991b1b" />
            </mesh>
            <mesh position={[0.5, 0.6, 0]}>
                <boxGeometry args={[0.3, 0.4, 0.4]} />
                <meshStandardMaterial color="#991b1b" />
            </mesh>
             {/* Headband for Brawler too but red */}
            <mesh position={[0, 0.7, 0.3]}>
                <boxGeometry args={[0.6, 0.2, 0.3]} />
                <meshStandardMaterial color="#991b1b" />
            </mesh>
         </>
      )}
    </group>
  );
});

export const VoxelEnemy = ({ type }: { type: string }) => {
    // Determine Color
    let color = '#f87171'; // Normal
    if (type === 'FAST') color = '#ef4444';
    if (type === 'TANK') color = '#7f1d1d';
    if (type === 'ELITE') color = '#9333ea';
    if (type === 'RANGED') color = '#3b82f6';
    if (type === 'KAMIKAZE') color = '#fb923c';
    if (type === 'BOSS') color = '#991b1b';

    // Determine Scale
    let scale = 1;
    if (type === 'TANK') scale = 1.5;
    if (type === 'ELITE') scale = 2.0;
    if (type === 'BOSS') scale = 5.0;
    if (type === 'FAST') scale = 0.8;
    
    // Determine Geometry style
    const isKamikaze = type === 'KAMIKAZE';
    const isRanged = type === 'RANGED';

    return (
        <group scale={[scale, scale, scale]}>
             <mesh position={[0, 0.5, 0]}>
                {isKamikaze ? <dodecahedronGeometry args={[0.5]} /> : <boxGeometry args={[0.7, 0.7, 0.7]} />}
                <meshStandardMaterial color={color} />
             </mesh>
             
             {/* Angry Eyes */}
             <mesh position={[-0.15, 0.6, 0.3]}>
                 <boxGeometry args={[0.15, 0.15, 0.1]} />
                 <meshStandardMaterial color="yellow" emissive="orange" />
             </mesh>
             <mesh position={[0.15, 0.6, 0.3]}>
                 <boxGeometry args={[0.15, 0.15, 0.1]} />
                 <meshStandardMaterial color="yellow" emissive="orange" />
             </mesh>

             {/* Ranged Accessory */}
             {isRanged && (
                <mesh position={[0.4, 0.5, 0.2]} rotation={[Math.PI/2, 0, 0]}>
                    <cylinderGeometry args={[0.05, 0.05, 0.6]} />
                    <meshStandardMaterial color="#1e3a8a" />
                </mesh>
             )}

             {/* Boss Crown */}
             {type === 'BOSS' && (
                <mesh position={[0, 0.9, 0]}>
                    <cylinderGeometry args={[0.4, 0.4, 0.2, 5]} />
                    <meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={0.5} />
                </mesh>
             )}
        </group>
    );
}

export const MaterialDrop = () => {
    const ref = useRef<Mesh>(null);
    useFrame((state) => {
        if(ref.current) {
            ref.current.rotation.y += 0.05;
            ref.current.position.y = 0.2 + Math.sin(state.clock.elapsedTime * 4) * 0.1;
        }
    })
    return (
        <mesh ref={ref} position={[0, 0.2, 0]}>
            <boxGeometry args={[0.3, 0.3, 0.3]} />
            <meshStandardMaterial color="#4ade80" emissive="#22c55e" emissiveIntensity={0.5} />
        </mesh>
    )
}

export const CrateDrop = () => {
    return (
        <mesh position={[0, 0.3, 0]}>
            <boxGeometry args={[0.5, 0.5, 0.5]} />
            <meshStandardMaterial color="#854d0e" />
            <mesh position={[0,0,0.26]}>
                 <planeGeometry args={[0.3, 0.3]} />
                 <meshBasicMaterial color="red" />
            </mesh>
        </mesh>
    )
}
