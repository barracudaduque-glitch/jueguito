import { useState, useCallback, useRef } from 'react';
import { GameState, Player, Enemy } from '../types/game';
import { mazes } from '../data/mazes';
import { findPath } from '../utils/pathfinding';

export const useGameState = (): GameState & {
  update: (input: any, deltaTime: number) => void;
  restart: () => void;
} => {
  const [state, setState] = useState<GameState>({
    level: 0,
    gameTime: 0,
    battery: 100,
    stress: 0,
    flashlightOn: false,
    gameOver: false,
    victory: false,
    gameStarted: false,
    gameOverReason: '',
    minimapCooldown: 0,
    minimapActiveTime: 0,
    player: {
      x: 1.5,
      y: 1.5,
      angle: 0,
      velocityX: 0,
      velocityY: 0
    },
    enemy: {
      x: 10,
      y: 10,
      targetX: 10,
      targetY: 10,
      speed: 0.001,
      isActive: true,
      lastSoundTime: 0,
      fleeTime: 0,
      isFleeing: false
    },
    maze: mazes[0],
    eyes: [], // Dynamic eyes that move
    staticEyes: [
      { x: 3, y: 5, size: 25 },
      { x: 8, y: 3, size: 30 },
      { x: 15, y: 7, size: 20 },
      { x: 5, y: 12, size: 35 },
      { x: 12, y: 15, size: 28 },
      { x: 18, y: 10, size: 22 },
      { x: 7, y: 18, size: 32 },
      { x: 14, y: 4, size: 26 }
    ],
    skeletons: [
      { x: 4, y: 8 },
      { x: 11, y: 6 },
      { x: 16, y: 12 },
      { x: 6, y: 15 },
      { x: 13, y: 18 },
      { x: 9, y: 4 }
    ],
    electricEffects: []
  });

  const lastStressUpdate = useRef(0);
  const eyeAnimationTime = useRef(0);

  const update = useCallback((input: any, deltaTime: number) => {
    setState(prevState => {
      if (prevState.gameOver || prevState.victory || !prevState.gameStarted) return prevState;

      const newState = { ...prevState };
      newState.gameTime += deltaTime;

      // Handle flashlight toggle
      if (input.justPressed['KeyF']) {
        newState.flashlightOn = !newState.flashlightOn;
      }

      // Handle minimap toggle
      if (input.justPressed['KeyM']) {
        // Solo permitir activar si no hay cooldown
        if (newState.minimapCooldown <= 0 && !newState.showMinimap) {
          newState.showMinimap = true;
          newState.minimapActiveTime = 20000; // 20 segundos
        }
      }

      // Update battery
      if (newState.flashlightOn) {
        newState.battery = Math.max(0, newState.battery - deltaTime * 0.0017);
        if (newState.battery <= 0) {
          newState.flashlightOn = false;
        }
      } else {
        // Auto-recharge when flashlight is off
        newState.battery = Math.min(100, newState.battery + deltaTime * 0.01);
      }

      // Update minimap timer
      if (newState.showMinimap) {
        newState.minimapActiveTime -= deltaTime;
        if (newState.minimapActiveTime <= 0) {
          newState.showMinimap = false;
          newState.minimapCooldown = 30000; // 30 segundos de cooldown
        }
      }

      // Update minimap cooldown
      if (newState.minimapCooldown > 0) {
        newState.minimapCooldown -= deltaTime;
      }

      // Player movement
      const player = { ...newState.player };
      const moveSpeed = 0.001 * deltaTime;
      const rotSpeed = 0.002 * deltaTime;

      // Reset velocities for more direct movement
      player.velocityX = 0;
      player.velocityY = 0;

      if (input.keys['KeyW']) {
        player.velocityX = Math.cos(player.angle) * moveSpeed;
        player.velocityY = Math.sin(player.angle) * moveSpeed;
      }
      if (input.keys['KeyS']) {
        player.velocityX = -Math.cos(player.angle) * moveSpeed;
        player.velocityY = -Math.sin(player.angle) * moveSpeed;
      }
      if (input.keys['KeyA']) {
        player.velocityX = Math.cos(player.angle - Math.PI/2) * moveSpeed;
        player.velocityY = Math.sin(player.angle - Math.PI/2) * moveSpeed;
      }
      if (input.keys['KeyD']) {
        player.velocityX = Math.cos(player.angle + Math.PI/2) * moveSpeed;
        player.velocityY = Math.sin(player.angle + Math.PI/2) * moveSpeed;
      }

      // Mouse look
      if (input.mouseDelta.x !== 0) {
        player.angle += input.mouseDelta.x * 0.003;
      }

      // Collision detection
      const newX = player.x + player.velocityX;
      const newY = player.y + player.velocityY;

      // Check if new position is valid (not a wall)
      const canMoveX = newState.maze[Math.floor(player.y)] && 
                      newState.maze[Math.floor(player.y)][Math.floor(newX)] !== 1;
      const canMoveY = newState.maze[Math.floor(newY)] && 
                      newState.maze[Math.floor(newY)][Math.floor(player.x)] !== 1;
      const canMoveBoth = newState.maze[Math.floor(newY)] && 
                         newState.maze[Math.floor(newY)][Math.floor(newX)] !== 1;

      // Apply movement with proper collision detection
      if (canMoveBoth) {
        player.x = newX;
        player.y = newY;
      } else if (canMoveX) {
        player.x = newX;
      } else if (canMoveY) {
        player.y = newY;
      }

      newState.player = player;

      // Check for level exit
      if (newState.maze[Math.floor(player.y)][Math.floor(player.x)] === 2) {
        if (newState.level === 0) {
          // Move to next level
          newState.level = 1;
          newState.maze = mazes[1];
          newState.player.x = 1.5;
          newState.player.y = 1.5;
          newState.enemy.x = 10;
          newState.enemy.y = 10;
          newState.enemy.speed = 0.002;
          newState.enemy.fleeTime = 0;
          newState.enemy.isFleeing = false;
          newState.stress = Math.min(100, newState.stress + 20);
          newState.eyes = []; // Clear dynamic eyes from previous level
        } else {
          // Victory!
          newState.victory = true;
        }
      }

      // Update stress based on environment
      if (newState.gameTime - lastStressUpdate.current > 100) {
        let stressIncrease = 0;
        
        if (newState.level === 0) {
          // Ommetafobia - stress from being watched
          stressIncrease = newState.flashlightOn ? 0.4 : 0.8;
          
          // Extra stress when near static eyes
          newState.staticEyes.forEach(eye => {
            const eyeDistance = Math.sqrt(
              Math.pow(player.x - eye.x, 2) + 
              Math.pow(player.y - eye.y, 2)
            );
            if (eyeDistance < 2) {
              stressIncrease += (2 - eyeDistance) * 0.5;
            }
          });
        } else {
          // Electrofobia - stress from electrical hazards
          stressIncrease = 0.6;
          
          // Extra stress near enemy
          const enemyDistance = Math.sqrt(
            Math.pow(player.x - newState.enemy.x, 2) + 
            Math.pow(player.y - newState.enemy.y, 2)
          );
          if (enemyDistance < 3) {
            stressIncrease += (3 - enemyDistance) * 2;
          }
          
          // Extra stress when near skeletons
          newState.skeletons.forEach(skeleton => {
            const skeletonDistance = Math.sqrt(
              Math.pow(player.x - skeleton.x, 2) + 
              Math.pow(player.y - skeleton.y, 2)
            );
            if (skeletonDistance < 1.5) {
              stressIncrease += (1.5 - skeletonDistance) * 0.3;
            }
          });
        }

        newState.stress = Math.min(100, newState.stress + stressIncrease * 0.01);
        lastStressUpdate.current = newState.gameTime;
      }

      // Game over conditions
      if (newState.stress >= 100) {
        newState.gameOver = true;
        newState.gameOverReason = 'FEAR CONSUMED YOU';
      }

      // Update enemy AI
      if (newState.enemy.isActive) {
        const enemy = { ...newState.enemy };
        const dx = player.x - enemy.x;
        const dy = player.y - enemy.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < 0.8) {
          newState.gameOver = true;
          newState.gameOverReason = newState.level === 0 ? 'THE EYE CONSUMED YOU' : 'SOMETHING CAUGHT YOU';
        }

        // Check if player is shining light on enemy (level 0 only)
        if (newState.level === 0 && newState.flashlightOn && newState.battery > 0) {
          // Calculate if enemy is in flashlight cone
          const angleToEnemy = Math.atan2(dy, dx);
          const angleDiff = Math.abs(angleToEnemy - player.angle);
          const normalizedAngleDiff = Math.min(angleDiff, 2 * Math.PI - angleDiff);
          
         if (normalizedAngleDiff < Math.PI / 4 && distance < 10) { // 45 degree cone, 10 units range
            enemy.isFleeing = true;
           enemy.fleeTime = 5000; // Flee for 5 seconds
          }
        }

        // Update flee timer
        if (enemy.fleeTime > 0) {
          enemy.fleeTime -= deltaTime;
          if (enemy.fleeTime <= 0) {
            enemy.isFleeing = false;
          }
        }

        // Movement behavior
        if (newState.level === 0) {
          // Giant eye behavior - pathfinding pursuit, flees from light
         const baseSpeed = 0.0005;
          
          if (enemy.isFleeing) {
            // Move away from player when fleeing
           const fleeSpeed = baseSpeed * 3;
            const moveX = (-dx / distance) * fleeSpeed * deltaTime;
            const moveY = (-dy / distance) * fleeSpeed * deltaTime;
            
            const newX = enemy.x + moveX;
            const newY = enemy.y + moveY;
            
            // Check bounds and collision for fleeing
            if (newY >= 0 && newY < newState.maze.length && 
                newX >= 0 && newX < newState.maze[0].length &&
                newState.maze[Math.floor(newY)] && 
                newState.maze[Math.floor(newY)][Math.floor(newX)] === 0) {
              enemy.x = newX;
              enemy.y = newY;
            }
          } else {
            // Use pathfinding to pursue player through maze
            const path = findPath(newState.maze, enemy.x, enemy.y, player.x, player.y);
            
            if (path.length > 0) {
              const nextPoint = path[0];
              const pathDx = nextPoint.x - enemy.x;
              const pathDy = nextPoint.y - enemy.y;
              const pathDistance = Math.sqrt(pathDx * pathDx + pathDy * pathDy);
              
              if (pathDistance > 0.1) {
                const moveX = (pathDx / pathDistance) * baseSpeed * deltaTime;
                const moveY = (pathDy / pathDistance) * baseSpeed * deltaTime;
                
                enemy.x += moveX;
                enemy.y += moveY;
              }
            }
          }
        } else {
          // Level 1 behavior - faster pursuit
          enemy.speed = Math.min(0.002, enemy.speed + deltaTime * 0.000001);
          const moveX = (dx / distance) * enemy.speed * deltaTime;
          const moveY = (dy / distance) * enemy.speed * deltaTime;

          const newX = enemy.x + moveX;
          const newY = enemy.y + moveY;
          
          // Check bounds and collision
          if (newY >= 0 && newY < newState.maze.length && 
              newX >= 0 && newX < newState.maze[0].length &&
              newState.maze[Math.floor(newY)] && 
              newState.maze[Math.floor(newY)][Math.floor(newX)] === 0) {
            enemy.x += moveX;
            enemy.y += moveY;
          }
        }

        newState.enemy = enemy;
      }

      // Update eyes animation and behavior
      eyeAnimationTime.current += deltaTime;
      if (newState.level === 0) {
        // Spawn fewer dynamic eyes occasionally
        if (Math.random() < 0.00005 && newState.eyes.length < 5) {
          newState.eyes.push({
            x: Math.random() * 20,
            y: Math.random() * 20,
            size: Math.random() * 40 + 20,
            blinkTime: 0,
            blinkInterval: Math.random() * 3000 + 1000,
            isBlinking: false
          });
        }

        newState.eyes = newState.eyes.map(eye => ({
          ...eye,
          blinkTime: eye.blinkTime + deltaTime,
          isBlinking: (eye.blinkTime % eye.blinkInterval) < 200
        }));

        // Some eyes move towards player (jumpscare effect)
        if (Math.random() < 0.00005) {
          const runningEye = newState.eyes.find(eye => !eye.isBlinking);
          if (runningEye) {
            const dx = player.x - runningEye.x;
            const dy = player.y - runningEye.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance > 1) {
              runningEye.x += (dx / distance) * 0.01 * deltaTime;
              runningEye.y += (dy / distance) * 0.01 * deltaTime;
              
              // Increase stress when eyes get close
              if (distance < 3) {
                newState.stress = Math.min(100, newState.stress + 0.5);
              }
            }
          }
        }
      }

      return newState;
    });
  }, []);

  const startGame = useCallback(() => {
    setState(prevState => ({
      ...prevState,
      gameStarted: true
    }));
  }, []);

  const restart = useCallback(() => {
    setState({
      level: 0,
      gameTime: 0,
      battery: 100,
      stress: 0,
      flashlightOn: false,
      gameOver: false,
      victory: false,
      gameStarted: false,
      showMinimap: false,
      minimapCooldown: 0,
      minimapActiveTime: 0,
      gameOverReason: '',
      player: {
        x: 1.5,
        y: 1.5,
        angle: 0,
        velocityX: 0,
        velocityY: 0
      },
      enemy: {
        x: 10,
        y: 10,
        targetX: 10,
        targetY: 10,
       speed: 0.0005,
        isActive: true,
        lastSoundTime: 0,
        fleeTime: 0,
        isFleeing: false
      },
      maze: mazes[0],
      eyes: [],
      staticEyes: [
        { x: 3, y: 5, size: 25 },
        { x: 8, y: 3, size: 30 },
        { x: 15, y: 7, size: 20 },
        { x: 5, y: 12, size: 35 },
        { x: 12, y: 15, size: 28 },
        { x: 18, y: 10, size: 22 },
        { x: 7, y: 18, size: 32 },
        { x: 14, y: 4, size: 26 }
      ],
      skeletons: [
        { x: 4, y: 8 },
        { x: 11, y: 6 },
        { x: 16, y: 12 },
        { x: 6, y: 15 },
        { x: 13, y: 18 },
        { x: 9, y: 4 }
      ],
      electricEffects: []
    });
  }, []);

  return { ...state, update, restart, startGame };
};