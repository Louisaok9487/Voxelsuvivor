import React from 'react';
import { Canvas } from '@react-three/fiber';
import { GameScene } from './components/GameScene';
import { HUD, MainMenu, Shop, LevelUp, GameOver } from './components/UI';
import { useGameStore } from './store';
import { GameState } from './types';

const App = () => {
  const gameState = useGameStore((state) => state.gameState);

  return (
    <div className="w-full h-screen bg-gray-900 text-white overflow-hidden select-none">
      
      {/* 3D Scene Layer */}
      <div className="absolute inset-0 z-0">
        <Canvas shadows camera={{ position: [0, 15, 10], fov: 45 }}>
          <GameScene />
        </Canvas>
      </div>

      {/* UI Overlay Layer */}
      <div className="absolute inset-0 z-10 pointer-events-none">
        {gameState === GameState.PLAYING && <HUD />}
      </div>

      {/* Menus (Interactivity Enabled) */}
      <div className="absolute inset-0 z-20 pointer-events-auto">
        {gameState === GameState.MENU && <MainMenu />}
        {gameState === GameState.SHOP && <Shop />}
        {gameState === GameState.LEVEL_UP && <LevelUp />}
        {gameState === GameState.GAME_OVER && <GameOver />}
      </div>

    </div>
  );
};

export default App;
