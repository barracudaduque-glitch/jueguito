import React from 'react';
import { Battery, Heart, Zap } from 'lucide-react';
import { GameState } from '../types/game';

interface HUDProps {
  gameState: GameState;
}

const HUD: React.FC<HUDProps> = ({ gameState }) => {
  const batteryColor = gameState.battery > 50 ? 'text-green-400' : 
                      gameState.battery > 20 ? 'text-yellow-400' : 'text-red-400';
  
  const stressColor = gameState.stress < 30 ? 'text-green-400' : 
                     gameState.stress < 70 ? 'text-yellow-400' : 'text-red-400';

  return (
    <div className="absolute top-0 left-0 w-full h-full pointer-events-none z-10">
      {/* Top HUD */}
      <div className="absolute top-4 left-4 flex space-x-6">
        {/* Battery */}
        <div className="flex items-center space-x-2 bg-black bg-opacity-60 px-3 py-2 rounded font-mono">
          <Battery className={`w-5 h-5 ${batteryColor}`} />
          <span className={batteryColor}>{Math.ceil(gameState.battery)}%</span>
        </div>
        
        {/* Stress */}
        <div className="flex items-center space-x-2 bg-black bg-opacity-60 px-3 py-2 rounded font-mono">
          <Heart className={`w-5 h-5 ${stressColor}`} />
          <span className={stressColor}>{Math.ceil(gameState.stress)}%</span>
        </div>
      </div>

      {/* Level indicator */}
      <div className="absolute top-4 right-4 bg-black bg-opacity-60 px-3 py-2 rounded font-mono text-white">
        {gameState.level === 0 ? 'OMMETAFOBIA' : 'ELECTROFOBIA'}
      </div>

      {/* Center crosshair */}
      <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
        <div className="w-1 h-1 bg-white rounded-full opacity-60"></div>
      </div>

      {/* Flashlight indicator */}
      {gameState.flashlightOn && (
        <div className="absolute bottom-4 right-4 bg-black bg-opacity-60 px-3 py-2 rounded font-mono text-yellow-400">
          <Zap className="w-5 h-5" />
        </div>
      )}

      {/* Instructions (first few seconds) */}
      {gameState.gameTime < 10000 && gameState.gameStarted && (
        <div className="absolute bottom-4 left-4 bg-black bg-opacity-80 p-4 rounded font-mono text-sm text-white">
          <div className="space-y-1">
            <div>Haz click para capturar el mouse</div>
            <div>WASD - Move</div>
            <div>Mouse - Look</div>
            <div>F - Flashlight</div>
            <div>M - Minimap (20s)</div>
            <div>Encuentra la salida... ¡La batería se recarga sola!</div>
          </div>
        </div>
      )}

      {/* Minimap cooldown indicator */}
      {gameState.minimapCooldown > 0 && (
        <div className="absolute top-20 right-4 bg-black bg-opacity-60 px-3 py-2 rounded font-mono text-red-400">
          Map: {Math.ceil(gameState.minimapCooldown / 1000)}s
        </div>
      )}

      {/* Minimap active time indicator */}
      {gameState.showMinimap && (
        <div className="absolute top-20 right-4 bg-black bg-opacity-60 px-3 py-2 rounded font-mono text-green-400">
          Map: {Math.ceil(gameState.minimapActiveTime / 1000)}s
        </div>
      )}

      {/* Film grain effect */}
      <div 
        className="absolute inset-0 opacity-10 mix-blend-overlay"
        style={{
          backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox="0 0 256 256" xmlns="http://www.w3.org/2000/svg"%3E%3Cfilter id="noiseFilter"%3E%3CfeTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="4" stitchTiles="stitch"/%3E%3C/filter%3E%3Crect width="100%" height="100%" filter="url(%23noiseFilter)" opacity="0.4"/%3E%3C/svg%3E")',
          animation: 'grain 0.2s steps(8, end) infinite'
        }}
      />
    </div>
  );
};

export default HUD;