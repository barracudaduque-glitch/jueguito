import React, { forwardRef } from 'react';

const GameCanvas = forwardRef<HTMLCanvasElement>((props, ref) => {
  return (
    <canvas
      ref={ref}
      width={800}
      height={600}
      className="w-full h-full cursor-none image-rendering-pixelated"
      style={{
        imageRendering: 'pixelated',
        imageRendering: '-moz-crisp-edges',
        imageRendering: 'crisp-edges'
      }}
    />
  );
});

GameCanvas.displayName = 'GameCanvas';

export default GameCanvas;