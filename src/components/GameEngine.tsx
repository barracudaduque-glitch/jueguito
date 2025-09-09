import React, { useEffect, useRef, useState } from 'react';
import { useGameState } from '../hooks/useGameState';
import { useInput } from '../hooks/useInput';
import { useRenderer } from '../hooks/useRenderer';
import { useAudio } from '../hooks/useAudio';
import HUD from './HUD';
import GameCanvas from './GameCanvas';

const GameEngine: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameState = useGameState();
  const input = useInput();
  const renderer = useRenderer(canvasRef, gameState);
  const audio = useAudio(gameState);

  // Game loop
  useEffect(() => {
    let animationFrame: number;
    let lastTime = 0;

    // Handle Enter key to start game
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.code === 'Enter' && !gameState.gameStarted) {
        gameState.startGame();
      }
    };

    document.addEventListener('keydown', handleKeyPress);

    const gameLoop = (currentTime: number) => {
      // Always update lastTime to prevent deltaTime from growing indefinitely
      const rawDeltaTime = currentTime - lastTime;
      lastTime = currentTime;

      // Cap deltaTime to prevent extreme jumps (max 250ms)
      const deltaTime = Math.min(rawDeltaTime, 250);

      if (deltaTime < 16) {
        animationFrame = requestAnimationFrame(gameLoop);
        return;
      }

      // Update game state
      gameState.update(input, deltaTime);
      
      // Update audio
      audio.update();
      
      // Render frame
      renderer.render();

      animationFrame = requestAnimationFrame(gameLoop);
    };

    animationFrame = requestAnimationFrame(gameLoop);

    return () => {
      document.removeEventListener('keydown', handleKeyPress);
      if (animationFrame) {
        cancelAnimationFrame(animationFrame);
      }
    };
  }, [gameState, input, renderer, audio]);

  return (
    <div className="relative w-full h-full bg-black">
      {/* Start Menu */}
      {!gameState.gameStarted && (
        <div className="absolute inset-0 bg-black flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-red-500 text-6xl mb-8 font-mono">
              OMMETAFOBIA & ELECTROFOBIA
            </h1>
            <p className="text-white text-xl mb-8 font-mono">
              Horror FPS - Face Your Fears
            </p>
            <div className="text-gray-400 text-sm mb-8 font-mono space-y-2">
              <p>WASD - Move</p>
              <p>Mouse - Look</p>
              <p>F - Flashlight</p>
              <p>M - Minimap (20s duration, 30s cooldown)</p>
              <p>Enter - Start Game</p>
            </div>
            <button
              onClick={() => gameState.startGame()}
              className="px-8 py-4 bg-red-800 text-white text-xl font-mono hover:bg-red-700 transition-colors"
            >
              START GAME (Enter)
            </button>
          </div>
        </div>
      )}

      <GameCanvas ref={canvasRef} />
      <HUD gameState={gameState} />
      
      {/* Game over screen */}
      {gameState.gameOver && (
        <div className="absolute inset-0 bg-black bg-opacity-80 flex items-center justify-center">
          <div className="text-center">
            <h2 className="text-red-500 text-4xl mb-4 font-mono">
              {gameState.gameOverReason}
            </h2>
            <button
              onClick={() => gameState.restart()}
              className="px-6 py-3 bg-red-800 text-white font-mono hover:bg-red-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      )}
      
      {/* Victory screen */}
      {gameState.victory && (
        <div className="absolute inset-0 bg-white flex items-center justify-center">
          <div className="text-center">
            <div className="mb-8">
              <div className="w-32 h-32 mx-auto mb-6 bg-yellow-300 rounded-full flex items-center justify-center">
                <div className="w-24 h-24 bg-white rounded-full"></div>
              </div>
            </div>
            <h2 className="text-black text-4xl mb-6 font-mono">
              LOGRASTE SUPERAR TUS MIEDOS
            </h2>
            <p className="text-gray-700 text-lg mb-8 font-mono">
              Has conquistado la Ommetafobia y la Electrofobia
            </p>
            <button
              onClick={() => gameState.restart()}
              className="px-6 py-3 bg-black text-white font-mono hover:bg-gray-800 transition-colors"
            >
              Jugar de Nuevo
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default GameEngine;