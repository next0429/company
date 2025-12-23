
import React from 'react';
import { Player, GameState } from '../types';
import { Zap, Bomb, Shield, Ghost, Trophy } from 'lucide-react';
import { BLOCK_MAX_DURATION } from '../constants';

interface UIOverlayProps {
  players: Player[];
  round: number;
  gameState: GameState;
  winner?: number;
  wins: Record<number, number>;
  winsRequired: number;
  onRestart?: () => void;
}

const UIOverlay: React.FC<UIOverlayProps> = ({ players, round, gameState, winner, wins, winsRequired, onRestart }) => {
  return (
    <div className="absolute top-0 left-0 w-full h-full pointer-events-none p-8 flex flex-col justify-between">
      {/* Top Bar */}
      <div className="flex justify-between items-start">
        {players.map((p) => (
          <div key={p.id} className="flex flex-col gap-2 w-72 bg-slate-900/80 p-4 rounded-xl border border-slate-700 backdrop-blur-md shadow-lg transition-transform hover:scale-105">
            <div className="flex justify-between items-center text-white font-bold text-lg">
              <div className="flex items-center gap-2">
                 <span style={{color: p.color}}>{p.name}</span>
              </div>
              <div className="flex gap-2">
                 {p.stats.caffeineRush && <Zap size={16} className="text-yellow-400 animate-pulse" />}
                 {p.stats.explosiveHits && <Bomb size={16} className="text-orange-500" />}
                 {p.stats.teleportOnBlock && <Ghost size={16} className="text-purple-400" />}
              </div>
            </div>
            
            {/* Wins Indicator */}
            <div className="flex gap-1 mb-1">
                {Array.from({length: winsRequired}).map((_, i) => (
                    <div 
                        key={i} 
                        className={`w-full h-2 rounded-full transition-all duration-300 ${i < wins[p.id] ? 'bg-yellow-400 shadow-[0_0_10px_rgba(250,204,21,0.8)]' : 'bg-slate-700'}`}
                    />
                ))}
            </div>

            {/* HP Bar */}
            <div className="w-full h-6 bg-slate-800 rounded-full overflow-hidden border border-slate-600 relative">
              <div 
                className="h-full transition-all duration-300 ease-out" 
                style={{ 
                    width: `${Math.max(0, (p.health / p.stats.maxHealth) * 100)}%`,
                    backgroundColor: p.color
                }} 
              />
              <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-white drop-shadow-md">
                  HP {Math.ceil(p.health)} / {Math.ceil(p.stats.maxHealth)}
              </span>
            </div>

            {/* Shield Stamina Bar (NEW) */}
            <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden border border-slate-700 mt-1">
               <div 
                 className={`h-full transition-all duration-150 ${p.blockCooldown > 0 ? 'bg-red-600 animate-pulse' : 'bg-cyan-500'}`}
                 style={{ width: `${Math.max(0, (p.blockDuration / BLOCK_MAX_DURATION) * 100)}%` }}
               />
            </div>

            {/* Stats Mini */}
            <div className="flex justify-between text-xs text-slate-400 font-mono mt-1">
                <span>공격력: {p.stats.damage.toFixed(0)}</span>
                <span>이동: {(p.stats.moveSpeed * 100).toFixed(0)}%</span>
            </div>
          </div>
        ))}
      </div>

      {/* Center Round Indicator */}
      <div className="absolute top-6 left-1/2 -translate-x-1/2 flex flex-col items-center">
        <div className="bg-slate-900/90 text-white px-8 py-3 rounded-b-2xl border-x border-b-4 border-slate-700 font-black text-2xl tracking-widest shadow-2xl flex items-center gap-4">
            <span>ROUND {round}</span>
            <span className="text-sm font-normal text-slate-400 tracking-normal border-l border-slate-600 pl-4">{winsRequired}선승제</span>
        </div>
        {gameState === GameState.PLAYING && (
            <div className="text-red-500 font-black text-4xl mt-4 animate-bounce drop-shadow-[0_0_10px_rgba(239,68,68,0.8)]">
                FIGHT!
            </div>
        )}
      </div>

      {/* Game Over / Win State */}
      {gameState === GameState.GAME_OVER && winner && (
          <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center pointer-events-auto z-50">
              <Trophy size={80} className="text-yellow-400 mb-6 animate-bounce" />
              <h1 className="text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-red-500 mb-6 animate-pulse">
                {players.find(p => p.id === winner)?.name} 최종 승리!
              </h1>
              <p className="text-2xl text-slate-300 mb-10 font-medium">
                  {wins[winner]}승 달성! 이제 사무실은 당신 것입니다.
              </p>
              <button 
                onClick={onRestart ? onRestart : () => window.location.reload()} 
                className="bg-blue-600 hover:bg-blue-500 text-white px-10 py-4 rounded-xl text-2xl font-bold transition-all transform hover:scale-110 shadow-xl border-b-4 border-blue-800"
              >
                  새로운 계약서 작성
              </button>
          </div>
      )}
    </div>
  );
};

export default UIOverlay;
