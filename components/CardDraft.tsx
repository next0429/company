import React, { useState, useEffect } from 'react';
import { Card, Player } from '../types';
import { CARDS } from '../constants';
import { Briefcase, Coffee, Flame, Layers, Minimize, Heart, Eye, Copy, Shuffle, Sword, Feather, Target, Shield, Zap, Skull, Anchor, Magnet, Activity, Snowflake, ArrowLeftRight, Star, Wifi, ArrowUp, Clock, Coins, GraduationCap, Mail, Settings, Hexagon, MousePointer2 } from 'lucide-react';

interface CardDraftProps {
  loser: Player;
  onSelect: (card: Card) => void;
}

const IconMap: Record<string, any> = {
  Briefcase, Coffee, Flame, Layers, Minimize, Heart, Eye, Copy, Shuffle, Sword, Feather, Target, Shield, Zap,
  Skull, Anchor, Magnet, Activity, Snowflake, ArrowLeftRight, Star, Wifi, ArrowUp, Clock, Coins, GraduationCap, Mail,
  Gear: Settings,     // Gear icon
  Nut: Hexagon,       // Nut icon
  Bolt: Zap  // Reuse Zap for Bolt (Speed) or use MousePointer2 for "Pointy" look. Going with Zap for consistency with speed or just Zap. 
};

const CardDraft: React.FC<CardDraftProps> = ({ loser, onSelect }) => {
  const [options, setOptions] = useState<Card[]>([]);

  useEffect(() => {
    // Filter out cards the player already has
    let availableCards = CARDS.filter(card => !loser.cards.includes(card.id));
    
    // Rarity Logic: Executive Sword is VERY RARE
    // If the sword card is in the pool, remove it 90% of the time to simulate "Low Probability" (10% keep)
    // independently of the shuffle order.
    if (Math.random() < 0.9) {
        availableCards = availableCards.filter(c => c.id !== 'executive_sword');
    }

    // --- MECHA PART LOGIC ---
    const mechaParts = ['bolt', 'nut', 'gear'];
    const ownedParts = mechaParts.filter(id => loser.cards.includes(id));
    
    // 1. Initial Scarcity: If player has NO parts, make them harder to find.
    if (ownedParts.length === 0) {
        availableCards = availableCards.filter(c => {
             if (mechaParts.includes(c.id)) {
                 // 85% chance to remove the part from the pool this round
                 return Math.random() > 0.85; 
             }
             return true;
        });
    }
    
    let forcedCards: Card[] = [];
    
    // 2. Set Completion Boost: If player has started the set (1 or 2 parts) but not finished it
    if (ownedParts.length > 0 && ownedParts.length < 3) {
        const missingPartIds = mechaParts.filter(id => !loser.cards.includes(id));
        // Find the missing cards in available pool
        const missingCards = availableCards.filter(c => missingPartIds.includes(c.id));
        
        if (missingCards.length > 0) {
            // Remove them from general pool temporarily to add them back at the top or weighted
            availableCards = availableCards.filter(c => !missingPartIds.includes(c.id));
            forcedCards = missingCards;
        }
    }

    // Fisher-Yates Shuffle on the remaining cards
    const shuffled = [...availableCards];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    
    // Recombine: Put forced cards (missing parts) at the VERY FRONT to guarantee appearance if drafted
    // We only take the top 3, so putting them at index 0 and 1 ensures they are seen.
    const finalPool = [...forcedCards, ...shuffled];

    // Fallback if we run out of cards
    if (finalPool.length < 3) {
        // Could replenish from removed cards if desperate, but pool is large enough.
    }

    setOptions(finalPool.slice(0, 3));
  }, [loser.cards]); 

  if (options.length === 0) return null;

  return (
    <div className="absolute inset-0 bg-slate-900/95 flex flex-col items-center justify-center z-50 animate-in fade-in duration-300">
      <div className="text-center mb-10">
        <h2 className="text-5xl font-black text-white mb-2 tracking-tight">
            인사 고과 평가
        </h2>
        <p className="text-xl text-slate-400">
          <span style={{ color: loser.color }} className="font-bold text-2xl mx-2">{loser.name}</span>
          님을 위한 역량 강화 계획입니다.
        </p>
      </div>

      <div className="flex gap-8 flex-wrap justify-center p-4">
        {options.map((card, idx) => {
          const Icon = IconMap[card.icon] || Briefcase;
          const isLegendary = card.rarity === 'LEGENDARY';
          const isRare = card.rarity === 'RARE';

          return (
            <button
              key={card.id + idx}
              onClick={() => onSelect(card)}
              className={`
                relative group w-72 h-[420px] bg-slate-800 rounded-2xl p-6 flex flex-col items-center text-center transition-all duration-300 transform hover:-translate-y-4 hover:scale-105
                border-4
                ${isLegendary 
                    ? 'border-amber-500 shadow-[0_0_40px_rgba(245,158,11,0.5)] hover:shadow-[0_0_60px_rgba(245,158,11,0.7)]' 
                    : isRare 
                        ? 'border-cyan-400 shadow-[0_0_30px_rgba(34,211,238,0.4)]' 
                        : 'border-slate-600 hover:border-white shadow-xl'}
              `}
            >
              {/* Rarity Badge */}
              <div className={`absolute top-4 right-4 text-[10px] font-bold px-2 py-1 rounded-full tracking-wider uppercase
                ${isLegendary ? 'bg-amber-500 text-slate-900' : isRare ? 'bg-cyan-500 text-slate-900' : 'bg-slate-600 text-slate-300'}
              `}>
                {isLegendary ? '전설' : isRare ? '희귀' : '일반'}
              </div>

              {/* Icon */}
              <div className={`mt-8 mb-6 p-6 rounded-full transition-transform group-hover:rotate-12 duration-300
                ${isLegendary ? 'bg-amber-500/20 text-amber-500' : isRare ? 'bg-cyan-500/20 text-cyan-400' : 'bg-slate-700 text-slate-300'}
              `}>
                <Icon size={56} strokeWidth={1.5} />
              </div>

              {/* Text */}
              <h3 className={`text-2xl font-black mb-4 break-keep ${isLegendary ? 'text-amber-400' : isRare ? 'text-cyan-400' : 'text-white'}`}>
                {card.name}
              </h3>
              
              <div className="flex-grow flex items-start justify-center pt-2">
                <p className="text-slate-300 text-md font-medium leading-relaxed break-keep px-2">
                  {card.description}
                </p>
              </div>

              <div className="w-full text-xs text-slate-500 mt-4 font-mono">
                  클릭하여 선택
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default CardDraft;