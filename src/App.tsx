import React from 'react';
import GameEngine from './components/GameEngine';
import './index.css';

function App() {
  return (
    <div className="w-full h-screen bg-black overflow-hidden">
      <GameEngine />
    </div>
  );
}

export default App;