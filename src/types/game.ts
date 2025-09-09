export interface Player {
  x: number;
  y: number;
  angle: number;
  velocityX: number;
  velocityY: number;
}

export interface Enemy {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  speed: number;
  isActive: boolean;
  lastSoundTime: number;
  fleeTime: number;
  isFleeing: boolean;
}

export interface Eye {
  x: number;
  y: number;
  size: number;
  blinkTime: number;
  blinkInterval: number;
  isBlinking: boolean;
}

export interface ElectricEffect {
  x: number;
  y: number;
  intensity: number;
  duration: number;
}

export interface GameState {
  level: number;
  gameTime: number;
  battery: number;
  stress: number;
  flashlightOn: boolean;
  gameOver: boolean;
  victory: boolean;
  gameStarted: boolean;
  showMinimap: boolean;
  minimapCooldown: number;
  minimapActiveTime: number;
  gameOverReason: string;
  player: Player;
  enemy: Enemy;
  maze: number[][];
  eyes: Eye[];
  electricEffects: ElectricEffect[];
  staticEyes: { x: number; y: number; size: number }[];
  skeletons: { x: number; y: number }[];
}