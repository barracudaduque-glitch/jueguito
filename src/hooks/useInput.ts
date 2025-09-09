import { useState, useEffect, useCallback } from 'react';

interface InputState {
  keys: { [key: string]: boolean };
  justPressed: { [key: string]: boolean };
  mouseDelta: { x: number; y: number };
  mousePosition: { x: number; y: number };
}

export const useInput = () => {
  const [input, setInput] = useState<InputState>({
    keys: {},
    justPressed: {},
    mouseDelta: { x: 0, y: 0 },
    mousePosition: { x: 0, y: 0 }
  });

  const resetJustPressed = useCallback(() => {
    setInput(prev => ({
      ...prev,
      justPressed: {},
      mouseDelta: { x: 0, y: 0 }
    }));
  }, []);

  useEffect(() => {

    const handleKeyDown = (e: KeyboardEvent) => {
      setInput(prev => ({
        ...prev,
        keys: { ...prev.keys, [e.code]: true },
        justPressed: { ...prev.justPressed, [e.code]: !prev.keys[e.code] }
      }));
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      setInput(prev => ({
        ...prev,
        keys: { ...prev.keys, [e.code]: false }
      }));
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (document.pointerLockElement) {
        setInput(prev => ({
          ...prev,
          mouseDelta: {
            x: e.movementX,
            y: e.movementY
          }
        }));
      } else {
        setInput(prev => ({
          ...prev,
          mousePosition: {
            x: e.clientX,
            y: e.clientY
          }
        }));
      }
    };

    const handleClick = async () => {
      if (!document.pointerLockElement) {
        try {
          await document.body.requestPointerLock();
        } catch (error) {
          console.warn('Pointer lock failed');
        }
      }
    };


    // Reset just pressed keys every frame
    const intervalId = setInterval(resetJustPressed, 16);

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('click', handleClick);

    return () => {
      clearInterval(intervalId);
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('keyup', handleKeyUp);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('click', handleClick);
    };
  }, [resetJustPressed]);

  return input;
};