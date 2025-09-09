import { GameState } from '../types/game';

const SCREEN_WIDTH = 800;
const SCREEN_HEIGHT = 600;
const FOV = Math.PI / 3;
const MAX_DEPTH = 20;

export const renderFrame = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, gameState: GameState) => {
  // Clear screen with black
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);

  // Raycast for pseudo-3D effect
  for (let x = 0; x < SCREEN_WIDTH; x++) {
    const rayAngle = gameState.player.angle - FOV / 2 + (x / SCREEN_WIDTH) * FOV;
    const { distance, wallType } = castRay(gameState, rayAngle);
    
    if (distance < MAX_DEPTH) {
      drawWallSlice(ctx, x, distance, wallType, gameState);
    }
  }

  // Draw effects based on level
  if (gameState.level === 0) {
    drawOmmetafobiaEffects(ctx, gameState);
    drawGiantEye(ctx, gameState);
  } else {
    drawElectrofobiaEffects(ctx, gameState);
  }

  // Draw pickups

  // Apply flashlight effect
  if (gameState.flashlightOn && gameState.battery > 0) {
    drawFlashlightEffect(ctx, gameState);
  }
  
  // Always apply some darkness when flashlight is off
  if (!gameState.flashlightOn) {
    drawFlashlightEffect(ctx, gameState);
  }

  // Draw minimap if enabled
  if (gameState.showMinimap) {
    drawMinimap(ctx, gameState);
  }

  // Film grain and CRT effects
  drawRetroEffects(ctx, gameState);
};

const castRay = (gameState: GameState, angle: number) => {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  let x = gameState.player.x;
  let y = gameState.player.y;
  
  for (let i = 0; i < MAX_DEPTH * 20; i++) {
    x += dx * 0.05;
    y += dy * 0.05;
    
    const mapX = Math.floor(x);
    const mapY = Math.floor(y);
    
    if (mapY < 0 || mapY >= gameState.maze.length || 
        mapX < 0 || mapX >= gameState.maze[0].length ||
        gameState.maze[mapY][mapX] === 1) {
      
      const distance = Math.sqrt(
        Math.pow(x - gameState.player.x, 2) + 
        Math.pow(y - gameState.player.y, 2)
      );
      
      return { 
        distance: distance * Math.cos(angle - gameState.player.angle),
        wallType: gameState.maze[mapY] && gameState.maze[mapY][mapX] || 1
      };
    }
  }
  
  return { distance: MAX_DEPTH, wallType: 1 };
};

const drawWallSlice = (ctx: CanvasRenderingContext2D, x: number, distance: number, wallType: number, gameState: GameState) => {
  const wallHeight = Math.min(SCREEN_HEIGHT, SCREEN_HEIGHT / distance);
  const wallTop = (SCREEN_HEIGHT - wallHeight) / 2;
  
  // Enhanced wall textures with patterns
  let baseR: number, baseG: number, baseB: number;
  if (gameState.level === 0) {
    // Ommetafobia - flesh tones with red
    baseR = 80 + Math.sin(x * 0.1) * 30;
    baseG = 40 + Math.cos(x * 0.15) * 20;
    baseB = 40 + Math.sin(x * 0.2) * 20;
  } else {
    // Electrofobia - metallic/industrial
    baseR = 60 + Math.sin(x * 0.08) * 25;
    baseG = 60 + Math.cos(x * 0.12) * 25;
    baseB = 80 + Math.sin(x * 0.1) * 30;
  }
  
  // Distance fog
  const fogFactor = Math.min(1, distance / MAX_DEPTH);
  const r = baseR * (1 - fogFactor);
  const g = baseG * (1 - fogFactor);
  const b = baseB * (1 - fogFactor);
  
  ctx.fillStyle = `rgb(${Math.floor(r)}, ${Math.floor(g)}, ${Math.floor(b)})`;
  ctx.fillRect(x, wallTop, 1, wallHeight);
  
  // Make walls more opaque to block distant objects
  if (distance > 3) {
    const opacity = Math.min(0.8, (distance - 3) / 5);
    ctx.fillStyle = `rgba(0, 0, 0, ${opacity})`;
    ctx.fillRect(x, wallTop, 1, wallHeight);
  }
  
  // Add brick/tile texture pattern
  const textureY = Math.floor((wallTop + wallHeight * 0.3) / 20) * 20;
  const texturePattern = (x + Math.floor(textureY / 20)) % 2;
  
  if (texturePattern === 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${0.05 * (1 - fogFactor)})`;
    ctx.fillRect(x, textureY, 1, 3);
  }
  
  // Vertical texture lines
  if (x % 8 === 0) {
    ctx.fillStyle = `rgba(0, 0, 0, ${0.1 * (1 - fogFactor)})`;
    ctx.fillRect(x, wallTop, 1, wallHeight);
  }
};

const drawOmmetafobiaEffects = (ctx: CanvasRenderingContext2D, gameState: GameState) => {
  // Draw static eyes positioned in the maze
  gameState.staticEyes.forEach((eye, index) => {
    // Project eye position to screen
    const dx = eye.x - gameState.player.x;
    const dy = eye.y - gameState.player.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance < 10) { // Only render nearby eyes
      const angle = Math.atan2(dy, dx) - gameState.player.angle;
      const screenX = SCREEN_WIDTH / 2 + Math.tan(angle) * (SCREEN_WIDTH / 2);
      const screenY = SCREEN_HEIGHT / 2 - (eye.size / distance) * 100;
      const screenSize = Math.max(15, eye.size / distance * 80);
      
      if (screenX > -screenSize && screenX < SCREEN_WIDTH + screenSize) {
        // Eye white
        const opacity = Math.max(0.4, 1 - distance / 10);
        ctx.fillStyle = `rgba(255, 255, 255, ${opacity})`;
        ctx.beginPath();
        ctx.ellipse(screenX, screenY, screenSize, screenSize * 0.6, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // Iris - always looking at player
        const irisSize = screenSize * 0.7;
        ctx.fillStyle = `rgba(200, 50, 50, ${opacity})`;
        ctx.beginPath();
        ctx.ellipse(screenX, screenY, irisSize, irisSize, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // Pupil - tracks player
        const pupilSize = screenSize * 0.3;
        ctx.fillStyle = `rgba(0, 0, 0, ${opacity})`;
        ctx.beginPath();
        ctx.ellipse(screenX, screenY, pupilSize, pupilSize, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // Blinking effect
        if (Math.sin(gameState.gameTime * 0.003 + index) > 0.95) {
          ctx.fillStyle = `rgba(120, 60, 60, ${opacity})`;
          ctx.fillRect(screenX - screenSize, screenY - 2, screenSize * 2, 4);
        }
        
        // Glow effect when very close
        if (distance < 3) {
          ctx.fillStyle = `rgba(255, 0, 0, ${0.1 * (3 - distance)})`;
          ctx.beginPath();
          ctx.ellipse(screenX, screenY, screenSize * 1.5, screenSize * 1.2, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  });
  
  // Draw dynamic eyes from game state
  gameState.eyes.forEach((eye, index) => {
    // Project eye position to screen
    const dx = eye.x - gameState.player.x;
    const dy = eye.y - gameState.player.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance < 8) { // Only render nearby eyes
      const angle = Math.atan2(dy, dx) - gameState.player.angle;
      const screenX = SCREEN_WIDTH / 2 + Math.tan(angle) * (SCREEN_WIDTH / 2);
      const screenY = SCREEN_HEIGHT / 2 - (eye.size / distance) * 100;
      const screenSize = Math.max(10, eye.size / distance * 50);
      
      if (screenX > -screenSize && screenX < SCREEN_WIDTH + screenSize) {
        // Eye white
        ctx.fillStyle = `rgba(255, 255, 255, ${Math.max(0.3, 1 - distance / 8)})`;
        ctx.beginPath();
        ctx.ellipse(screenX, screenY, screenSize, screenSize * 0.6, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // Iris
        const irisSize = screenSize * 0.7;
        ctx.fillStyle = `rgb(${Math.floor(Math.random() * 100 + 100)}, 50, 50)`;
        ctx.beginPath();
        ctx.ellipse(screenX, screenY, irisSize, irisSize, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // Pupil
        const pupilSize = screenSize * 0.3;
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.ellipse(screenX, screenY, pupilSize, pupilSize, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // Blinking effect
        if (eye.isBlinking) {
          ctx.fillStyle = `rgba(120, 60, 60, 0.8)`;
          ctx.fillRect(screenX - screenSize, screenY - 2, screenSize * 2, 4);
        }
      }
    }
  });
  
  // Blood-like drips
  ctx.fillStyle = `rgba(150, 0, 0, 0.3)`;
  for (let i = 0; i < 10; i++) {
    const x = Math.random() * SCREEN_WIDTH;
    const length = Math.random() * 100 + 50;
    ctx.fillRect(x, 0, 2, length);
  }
};

const drawGiantEye = (ctx: CanvasRenderingContext2D, gameState: GameState) => {
  if (!gameState.enemy.isActive) return;
  
  const enemy = gameState.enemy;
  const player = gameState.player;
  
  // Calculate enemy position relative to player
  const dx = enemy.x - player.x;
  const dy = enemy.y - player.y;
  const distance = Math.sqrt(dx * dx + dy * dy);
  
  // Only render if enemy is close enough and visible (not blocked by walls)
  if (distance > 8) return;
  
  // Check if there's a clear line of sight
  const steps = Math.floor(distance * 10);
  for (let i = 1; i < steps; i++) {
    const checkX = player.x + (dx / steps) * i;
    const checkY = player.y + (dy / steps) * i;
    const mapX = Math.floor(checkX);
    const mapY = Math.floor(checkY);
    
    if (mapY >= 0 && mapY < gameState.maze.length && 
        mapX >= 0 && mapX < gameState.maze[0].length &&
        gameState.maze[mapY][mapX] === 1) {
      return; // Blocked by wall
    }
  }
  
  // Calculate screen position
  const angle = Math.atan2(dy, dx) - player.angle;
  const screenX = SCREEN_WIDTH / 2 + Math.tan(angle) * (SCREEN_WIDTH / 2);
  const screenY = SCREEN_HEIGHT / 2;
  
  // Calculate size based on distance
  const baseSize = Math.max(20, 200 / distance);
  const eyeSize = baseSize * (enemy.isFleeing ? 0.7 : 1.0); // Smaller when fleeing
  
  // Only draw if on screen
  if (screenX < -eyeSize || screenX > SCREEN_WIDTH + eyeSize) return;
  
  // Eye opacity based on distance and fleeing state  
  const opacity = Math.max(0.4, 1 - distance / 8);
  const fleeOpacity = enemy.isFleeing ? 0.5 : 1.0;
  
  // Draw eye white
  ctx.fillStyle = `rgba(255, 255, 255, ${opacity * fleeOpacity})`;
  ctx.beginPath();
  ctx.ellipse(screenX, screenY, eyeSize, eyeSize * 0.6, 0, 0, Math.PI * 2);
  ctx.fill();
  
  // Draw iris - red and menacing
  const irisSize = eyeSize * 0.8;
  const irisColor = enemy.isFleeing ? 'rgba(255, 100, 100' : 'rgba(200, 0, 0';
  ctx.fillStyle = `${irisColor}, ${opacity * fleeOpacity})`;
  ctx.beginPath();
  ctx.ellipse(screenX, screenY, irisSize, irisSize, 0, 0, Math.PI * 2);
  ctx.fill();
  
  // Draw pupil
  const pupilSize = eyeSize * 0.4;
  ctx.fillStyle = `rgba(0, 0, 0, ${opacity * fleeOpacity})`;
  ctx.beginPath();
  ctx.ellipse(screenX, screenY, pupilSize, pupilSize, 0, 0, Math.PI * 2);
  ctx.fill();
  
  // Add veins/details when close
  if (distance < 6) {
    ctx.strokeStyle = `rgba(150, 0, 0, ${opacity * fleeOpacity * 0.5})`;
    ctx.lineWidth = 2;
    
    // Draw veins
    for (let i = 0; i < 4; i++) {
      const veinAngle = (i / 4) * Math.PI * 2;
      const startX = screenX + Math.cos(veinAngle) * pupilSize;
      const startY = screenY + Math.sin(veinAngle) * pupilSize;
      const endX = screenX + Math.cos(veinAngle) * eyeSize;
      const endY = screenY + Math.sin(veinAngle) * eyeSize * 0.6;
      
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(endX, endY);
      ctx.stroke();
    }
  }
  
  // Blinking effect occasionally
  if (Math.sin(gameState.gameTime * 0.002) > 0.98 && !enemy.isFleeing) {
    ctx.fillStyle = `rgba(120, 60, 60, ${opacity})`;
    ctx.fillRect(screenX - eyeSize, screenY - 3, eyeSize * 2, 6);
  }
};

const drawElectrofobiaEffects = (ctx: CanvasRenderingContext2D, gameState: GameState) => {
  // Draw skeletons positioned in the maze
  gameState.skeletons.forEach((skeleton, index) => {
    // Project skeleton position to screen
    const dx = skeleton.x - gameState.player.x;
    const dy = skeleton.y - gameState.player.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance < 8) { // Only render nearby skeletons
      const angle = Math.atan2(dy, dx) - gameState.player.angle;
      const screenX = SCREEN_WIDTH / 2 + Math.tan(angle) * (SCREEN_WIDTH / 2);
      const screenY = SCREEN_HEIGHT / 2;
      const screenSize = Math.max(20, 150 / distance);
      
      if (screenX > -screenSize && screenX < SCREEN_WIDTH + screenSize) {
        const opacity = Math.max(0.3, 1 - distance / 8);
        
        // Skull
        ctx.fillStyle = `rgba(200, 200, 180, ${opacity})`;
        ctx.beginPath();
        ctx.ellipse(screenX, screenY - screenSize * 0.3, screenSize * 0.4, screenSize * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // Eye sockets
        ctx.fillStyle = `rgba(0, 0, 0, ${opacity})`;
        ctx.beginPath();
        ctx.ellipse(screenX - screenSize * 0.15, screenY - screenSize * 0.4, screenSize * 0.08, screenSize * 0.1, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(screenX + screenSize * 0.15, screenY - screenSize * 0.4, screenSize * 0.08, screenSize * 0.1, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // Ribcage
        ctx.strokeStyle = `rgba(180, 180, 160, ${opacity})`;
        ctx.lineWidth = 2;
        for (let i = 0; i < 4; i++) {
          const ribY = screenY + i * screenSize * 0.15;
          ctx.beginPath();
          ctx.arc(screenX, ribY, screenSize * 0.3, 0, Math.PI);
          ctx.stroke();
        }
        
        // Glow effect when very close
        if (distance < 2) {
          ctx.fillStyle = `rgba(100, 100, 255, ${0.1 * (2 - distance)})`;
          ctx.beginPath();
          ctx.ellipse(screenX, screenY, screenSize * 0.8, screenSize * 1.2, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  });

  // Electric sparks
  if (Math.random() < 0.3) {
    for (let i = 0; i < 5; i++) {
      const x = Math.random() * SCREEN_WIDTH;
      const y = Math.random() * SCREEN_HEIGHT;
      
      ctx.strokeStyle = `rgba(100, 200, 255, ${Math.random()})`;
      ctx.lineWidth = Math.random() * 3 + 1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      
      for (let j = 0; j < 5; j++) {
        const nextX = x + (Math.random() - 0.5) * 50;
        const nextY = y + (Math.random() - 0.5) * 50;
        ctx.lineTo(nextX, nextY);
      }
      
      ctx.stroke();
    }
  }
  
  // Water puddle reflections
  ctx.fillStyle = 'rgba(0, 100, 200, 0.2)';
  ctx.fillRect(0, SCREEN_HEIGHT * 0.8, SCREEN_WIDTH, SCREEN_HEIGHT * 0.2);
  
  // Electric cables hanging
  ctx.strokeStyle = 'rgba(80, 80, 80, 0.6)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) {
    const x = (i / 5) * SCREEN_WIDTH + Math.sin(gameState.gameTime * 0.005 + i) * 20;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.quadraticCurveTo(x + 20, SCREEN_HEIGHT / 3, x, SCREEN_HEIGHT / 2);
    ctx.stroke();
  }
};


const drawFlashlightEffect = (ctx: CanvasRenderingContext2D, gameState: GameState) => {
  if (!gameState.flashlightOn || gameState.battery <= 0) {
    // Complete darkness overlay when flashlight is off
    ctx.fillStyle = 'rgba(0, 0, 0, 0.9)';
    ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
    return;
  }

  // Create flashlight cone effect
  const intensity = gameState.battery / 100;
  const centerX = SCREEN_WIDTH / 2;
  const centerY = SCREEN_HEIGHT / 2;
  
  // Main flashlight beam
  const mainGradient = ctx.createRadialGradient(
    centerX, centerY, 0,
    centerX, centerY, SCREEN_WIDTH * 0.4
  );
  
  mainGradient.addColorStop(0, `rgba(255, 255, 200, ${0.3 * intensity})`);
  mainGradient.addColorStop(0.2, `rgba(255, 255, 150, ${0.2 * intensity})`);
  mainGradient.addColorStop(0.5, `rgba(255, 255, 100, ${0.1 * intensity})`);
  mainGradient.addColorStop(1, 'rgba(0, 0, 0, 0.8)');
  
  ctx.fillStyle = mainGradient;
  ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
  
  // Outer darkness
  const outerGradient = ctx.createRadialGradient(
    centerX, centerY, SCREEN_WIDTH * 0.3,
    centerX, centerY, SCREEN_WIDTH * 0.8
  );
  
  outerGradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
  outerGradient.addColorStop(1, `rgba(0, 0, 0, ${0.95 * (1 - intensity * 0.3)})`);
  
  ctx.fillStyle = outerGradient;
  ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
};

const drawMinimap = (ctx: CanvasRenderingContext2D, gameState: GameState) => {
  const mapSize = 150;
  const mapX = SCREEN_WIDTH - mapSize - 20;
  const mapY = 20;
  const cellSize = mapSize / gameState.maze.length;
  
  // Semi-transparent background
  ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
  ctx.fillRect(mapX - 5, mapY - 5, mapSize + 10, mapSize + 10);
  
  // Draw maze
  for (let y = 0; y < gameState.maze.length; y++) {
    for (let x = 0; x < gameState.maze[y].length; x++) {
      const cellX = mapX + x * cellSize;
      const cellY = mapY + y * cellSize;
      
      if (gameState.maze[y][x] === 1) {
        // Wall
        ctx.fillStyle = '#666';
        ctx.fillRect(cellX, cellY, cellSize, cellSize);
      } else if (gameState.maze[y][x] === 2) {
        // Exit
        ctx.fillStyle = '#0f0';
        ctx.fillRect(cellX, cellY, cellSize, cellSize);
      } else {
        // Empty space
        ctx.fillStyle = '#222';
        ctx.fillRect(cellX, cellY, cellSize, cellSize);
      }
    }
  }
  
  // Draw player
  const playerX = mapX + gameState.player.x * cellSize;
  const playerY = mapY + gameState.player.y * cellSize;
  
  ctx.fillStyle = '#00f';
  ctx.beginPath();
  ctx.arc(playerX, playerY, cellSize * 0.3, 0, Math.PI * 2);
  ctx.fill();
  
  // Draw player direction
  const dirX = playerX + Math.cos(gameState.player.angle) * cellSize * 0.5;
  const dirY = playerY + Math.sin(gameState.player.angle) * cellSize * 0.5;
  
  ctx.strokeStyle = '#00f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(playerX, playerY);
  ctx.lineTo(dirX, dirY);
  ctx.stroke();
  
  // Draw enemy if active
  if (gameState.enemy.isActive) {
    const enemyX = mapX + gameState.enemy.x * cellSize;
    const enemyY = mapY + gameState.enemy.y * cellSize;
    
    ctx.fillStyle = '#f00';
    ctx.beginPath();
    ctx.arc(enemyX, enemyY, cellSize * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  
  // Draw static eyes (level 0) or skeletons (level 1)
  if (gameState.level === 0) {
    gameState.staticEyes.forEach(eye => {
      const eyeX = mapX + eye.x * cellSize;
      const eyeY = mapY + eye.y * cellSize;
      
      ctx.fillStyle = '#ff0';
      ctx.beginPath();
      ctx.arc(eyeX, eyeY, cellSize * 0.15, 0, Math.PI * 2);
      ctx.fill();
    });
  } else {
    gameState.skeletons.forEach(skeleton => {
      const skeletonX = mapX + skeleton.x * cellSize;
      const skeletonY = mapY + skeleton.y * cellSize;
      
      ctx.fillStyle = '#ccc';
      ctx.beginPath();
      ctx.arc(skeletonX, skeletonY, cellSize * 0.15, 0, Math.PI * 2);
      ctx.fill();
    });
  }
};

const drawRetroEffects = (ctx: CanvasRenderingContext2D, gameState: GameState) => {
  // Scanlines
  ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
  for (let y = 0; y < SCREEN_HEIGHT; y += 4) {
    ctx.fillRect(0, y, SCREEN_WIDTH, 2);
  }
  
  // CRT curvature effect (subtle)
  const imageData = ctx.getImageData(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
  ctx.putImageData(imageData, 0, 0);
  
  // Stress visual distortion
  if (gameState.stress > 50) {
    const distortionIntensity = (gameState.stress - 50) / 50;
    ctx.fillStyle = `rgba(255, 0, 0, ${distortionIntensity * 0.1})`;
    ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
    
    // Screen shake effect
    if (Math.random() < distortionIntensity * 0.1) {
      const shakeX = (Math.random() - 0.5) * 10 * distortionIntensity;
      const shakeY = (Math.random() - 0.5) * 10 * distortionIntensity;
      ctx.translate(shakeX, shakeY);
    }
  }
};