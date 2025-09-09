import { useEffect, useCallback, useRef } from 'react';
import { GameState } from '../types/game';
import { renderFrame } from '../rendering/renderer';

export const useRenderer = (canvasRef: React.RefObject<HTMLCanvasElement>, gameState: GameState) => {
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctxRef.current = ctx;
    
    // Setup canvas
    ctx.imageSmoothingEnabled = false;
    ctx.imageSmoothingQuality = 'high';
  }, [canvasRef]);

  const render = useCallback(() => {
    const ctx = ctxRef.current;
    const canvas = canvasRef.current;
    
    if (!ctx || !canvas) return;

    renderFrame(ctx, canvas, gameState);
  }, [canvasRef, gameState]);

  return { render };
};