import { useEffect, useRef, useCallback } from 'react';
import { GameState } from '../types/game';

export const useAudio = (gameState: GameState) => {
  const audioContextRef = useRef<AudioContext | null>(null);
  const heartbeatRef = useRef<OscillatorNode | null>(null);
  const ambienceRef = useRef<OscillatorNode | null>(null);

  useEffect(() => {
    // Initialize audio context on first user interaction
    const initAudio = () => {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
    };

    document.addEventListener('click', initAudio, { once: true });
    document.addEventListener('keydown', initAudio, { once: true });

    return () => {
      document.removeEventListener('click', initAudio);
      document.removeEventListener('keydown', initAudio);
    };
  }, []);

  const playBlinkSound = useCallback(() => {
    const ctx = audioContextRef.current;
    if (!ctx) return;

    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.frequency.value = Math.random() * 100 + 50;
    oscillator.type = 'sawtooth';

    gainNode.gain.setValueAtTime(0, ctx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 0.01);
    gainNode.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.1);

    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + 0.1);
  }, []);

  const playElectricSound = useCallback(() => {
    const ctx = audioContextRef.current;
    if (!ctx) return;

    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    const filterNode = ctx.createBiquadFilter();

    oscillator.connect(filterNode);
    filterNode.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.frequency.value = Math.random() * 2000 + 1000;
    oscillator.type = 'sawtooth';
    filterNode.type = 'highpass';
    filterNode.frequency.value = 800;

    gainNode.gain.setValueAtTime(0, ctx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.1, ctx.currentTime + 0.005);
    gainNode.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.05);

    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + 0.05);
  }, []);

  const update = useCallback(() => {
    const ctx = audioContextRef.current;
    if (!ctx || gameState.gameOver || gameState.victory) return;

    // Heartbeat based on stress
    if (gameState.stress > 30) {
      const heartbeatRate = 0.5 + (gameState.stress / 100);
      
      if (!heartbeatRef.current) {
        const heartbeat = ctx.createOscillator();
        const gainNode = ctx.createGain();
        
        heartbeat.connect(gainNode);
        gainNode.connect(ctx.destination);
        
        heartbeat.frequency.value = 60;
        heartbeat.type = 'sine';
        gainNode.gain.value = Math.min(0.1, gameState.stress / 1000);
        
        heartbeat.start();
        heartbeatRef.current = heartbeat;
      }
    }

    // Random ambient sounds
    if (Math.random() < 0.0005) {
      if (gameState.level === 0) {
        playBlinkSound();
      } else {
        playElectricSound();
      }
    }
  }, [gameState, playBlinkSound, playElectricSound]);

  return { update, playBlinkSound, playElectricSound };
};