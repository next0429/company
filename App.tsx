import React, { useState, useEffect } from 'react';
import GameCanvas from './components/GameCanvas';
import CardDraft from './components/CardDraft';
import UIOverlay from './components/UIOverlay';
import { GameState, Player, Card, Platform } from './types';
import { INITIAL_STATS, WINS_REQUIRED, BLOCK_MAX_DURATION, SHIELD_MAX_HP, MAP_LAYOUTS } from './constants';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  const [round, setRound] = useState(1);
  const [loserId, setLoserId] = useState<number | null>(null);
  
  // Score State (P1, P2)
  const [wins, setWins] = useState<Record<number, number>>({ 1: 0, 2: 0 });
  // Final game winner tracker
  const [finalWinnerId, setFinalWinnerId] = useState<number | null>(null);

  // Current Map State
  const [currentMap, setCurrentMap] = useState<Platform[]>(MAP_LAYOUTS[0]);
  
  // Initial Player Factory
  const createInitialPlayers = (): Player[] => [
    {
      id: 1,
      name: "김대리 (Dave)",
      color: "#60a5fa", // Lighter Blue for visibility on dark bg
      tieColor: "#f87171", // Red tie
      pos: { x: 200, y: 500 },
      vel: { x: 0, y: 0 },
      isGrounded: false,
      health: 100,
      stats: { ...INITIAL_STATS },
      facingRight: true,
      attackTimer: 0,
      blockTimer: 0,
      isBlocking: false,
      shieldHealth: SHIELD_MAX_HP,
      blockDuration: BLOCK_MAX_DURATION,
      blockCooldown: 0,
      isBlockBroken: false,
      hitFlash: 0,
      animOffset: 0,
      // Status Effects
      poisonTimer: 0,
      freezeTimer: 0,
      stationaryTime: 0,
      invincibilityTimer: 0, // NEW
      chargeTimer: 0, // NEW
      cards: [], // Inventory
    },
    {
      id: 2,
      name: "이부장 (Karen)",
      color: "#f87171", // Lighter Red for visibility on dark bg
      tieColor: "#60a5fa", // Blue tie
      pos: { x: 900, y: 500 },
      vel: { x: 0, y: 0 },
      isGrounded: false,
      health: 100,
      stats: { ...INITIAL_STATS },
      facingRight: false,
      attackTimer: 0,
      blockTimer: 0,
      isBlocking: false,
      shieldHealth: SHIELD_MAX_HP,
      blockDuration: BLOCK_MAX_DURATION,
      blockCooldown: 0,
      isBlockBroken: false,
      hitFlash: 0,
      animOffset: 10,
      // Status Effects
      poisonTimer: 0,
      freezeTimer: 0,
      stationaryTime: 0,
      invincibilityTimer: 0, // NEW
      chargeTimer: 0, // NEW
      cards: [], // Inventory
    }
  ];

  const [players, setPlayers] = useState<Player[]>(createInitialPlayers());

  // Helper to pick a random map
  const randomizeMap = () => {
    const randomIndex = Math.floor(Math.random() * MAP_LAYOUTS.length);
    setCurrentMap(MAP_LAYOUTS[randomIndex]);
  };

  const startGame = () => {
    randomizeMap();
    setGameState(GameState.PLAYING);
  };

  const restartGame = () => {
    setGameState(GameState.MENU);
    setRound(1);
    setWins({ 1: 0, 2: 0 });
    setFinalWinnerId(null);
    setPlayers(createInitialPlayers());
    setLoserId(null);
    setCurrentMap(MAP_LAYOUTS[0]); // Reset to default map for menu bg
  };

  const handleRoundEnd = (lId: number) => {
    setLoserId(lId);
    
    // Determine winner of this round
    const roundWinnerId = lId === 1 ? 2 : 1;
    
    // Update Score
    const newWins = { ...wins, [roundWinnerId]: wins[roundWinnerId] + 1 };
    setWins(newWins);

    // Check Win Condition
    if (newWins[roundWinnerId] >= WINS_REQUIRED) {
        setFinalWinnerId(roundWinnerId);
        setGameState(GameState.GAME_OVER);
    } else {
        // Continue to Draft
        setGameState(GameState.DRAFT);
    }
  };

  const handleCardSelect = (card: Card) => {
    // Pick new map for next round
    randomizeMap();

    // Apply card to loser and reset the round
    setPlayers(prev => prev.map((p, idx) => {
        let newStats = p.stats;
        let newCards = p.cards;

        // Apply upgrade to loser
        if (p.id === loserId) {
            newStats = card.apply(p.stats);
            newCards = [...p.cards, card.id];
        }

        // Return reset player state with new stats/cards
        return {
            ...p,
            stats: newStats,
            cards: newCards,
            health: newStats.maxHealth, // Full heal based on NEW stats
            pos: idx === 0 ? { x: 200, y: 500 } : { x: 900, y: 500 },
            vel: { x: 0, y: 0 },
            hitFlash: 0,
            isBlocking: false,
            shieldHealth: SHIELD_MAX_HP,
            blockDuration: BLOCK_MAX_DURATION,
            blockCooldown: 0,
            isBlockBroken: false,
            poisonTimer: 0,
            freezeTimer: 0,
            stationaryTime: 0,
            invincibilityTimer: 0,
            chargeTimer: 0,
        };
    }));
    
    setRound(r => r + 1);
    setGameState(GameState.PLAYING);
  };

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-slate-950 overflow-hidden">
      <div className="scanline"></div>
      
      {/* Menu */}
      {gameState === GameState.MENU && (
        <div className="absolute z-50 flex flex-col items-center animate-in fade-in zoom-in duration-500">
            <h1 className="text-6xl md:text-8xl font-black text-white mb-2 tracking-tighter uppercase drop-shadow-[0_0_15px_rgba(255,255,255,0.5)] text-center leading-none">
                사내 난투<br/><span className="text-red-600 text-5xl md:text-7xl">야근의 시작</span>
            </h1>
            <p className="text-slate-400 mb-10 font-mono text-lg mt-4">물리 기반 HR 시뮬레이터</p>
            <button 
                onClick={startGame}
                className="bg-red-600 hover:bg-red-500 text-white font-bold py-6 px-16 rounded-full text-3xl transition-all hover:scale-110 shadow-[0_0_40px_rgba(220,38,38,0.6)] border-4 border-red-800"
            >
                출근 하기
            </button>
            <div className="mt-12 text-slate-500 text-sm font-mono bg-black/50 px-4 py-2 rounded">
                키보드 필요 • 2인 로컬 플레이 (WASD vs 방향키)
            </div>
        </div>
      )}

      {/* Game Layer */}
      <div className={`transition-opacity duration-1000 ${gameState === GameState.MENU ? 'opacity-20 blur-sm' : 'opacity-100'}`}>
        <GameCanvas 
            players={players} 
            setPlayers={setPlayers}
            gameState={gameState} 
            setGameState={setGameState}
            onRoundEnd={handleRoundEnd}
            mapLayout={currentMap} // Pass current map
        />
      </div>

      {/* UI Overlay */}
      {gameState !== GameState.MENU && (
          <UIOverlay 
            players={players} 
            round={round} 
            gameState={gameState} 
            winner={gameState === GameState.GAME_OVER ? finalWinnerId! : undefined}
            wins={wins}
            winsRequired={WINS_REQUIRED}
            onRestart={restartGame}
          />
      )}

      {/* Draft Screen */}
      {gameState === GameState.DRAFT && loserId && (
        <CardDraft 
            loser={players.find(p => p.id === loserId)!} 
            onSelect={handleCardSelect} 
        />
      )}
    </div>
  );
};

export default App;