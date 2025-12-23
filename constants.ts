
import { Card, Stats, Platform } from './types';

export const GRAVITY = 0.5;
export const FRICTION = 0.85;
export const TERMINAL_VELOCITY = 15;
export const CANVAS_WIDTH = 1200;
export const CANVAS_HEIGHT = 800;
export const WINS_REQUIRED = 5; // 5선승제

// Blocking Balance
export const SHIELD_MAX_HP = 40; 
export const BLOCK_MAX_DURATION = 60; 
export const BLOCK_ACTIVATION_COST = 20; // 상향: 이제 3번 연속 사용 시 바로 파괴됨 (기존 15)
export const BLOCK_COOLDOWN = 300; 
export const BLOCK_REGEN_RATE = 0.3; // 하향: 게이지 회복이 더 오래 걸림 (기존 0.4)
export const SHIELD_REGEN_RATE = 0.2; 

export const INITIAL_STATS: Stats = {
  moveSpeed: 1.2,
  jumpForce: 13,
  maxHealth: 100,
  damage: 10,
  attackCooldown: 30, 
  projectileCount: 1,
  projectileSpeed: 12,
  size: 1,
  explosiveHits: false,
  lifesteal: false,
  teleportOnBlock: false,
  caffeineRush: false,
  knockbackMult: 1.0,
  bulletBounces: 0,
  gravityScale: 1.0,
  vampireMode: false,
  shootWhileBlocking: false,
  projectileSpread: 0.1,
  isBoss: false,
  // New Stats defaults
  poisonDamage: 0,
  stationaryBonus: false,
  homing: 0,
  regen: 0,
  freezeTime: 0,
  backwardsShot: false,
  critChance: 0,
  ignorePlatforms: false,
  airDamage: false,
  accelBullets: false,
  replyAll: false,
  usesSword: false,
  shotType: 'spread',
  chargeShot: false, 
  wildCard: false,   
  // Mecha parts
  hasBolt: false,
  hasNut: false,
  hasGear: false,
  isMech: false,
};

// Define the available cards for the draft phase
export const CARDS: Card[] = [
  {
    id: 'coffee',
    name: '아이스 아메리카노',
    description: '카페인 수혈! 이동 속도가 20% 증가합니다.',
    rarity: 'COMMON',
    icon: 'Coffee',
    apply: (s) => ({ ...s, moveSpeed: s.moveSpeed * 1.2 })
  },
  {
    id: 'briefcase',
    name: '무거운 서류 가방',
    description: '공격력이 15 증가하지만 이동 속도가 10% 감소합니다.',
    rarity: 'COMMON',
    icon: 'Briefcase',
    apply: (s) => ({ ...s, damage: s.damage + 15, moveSpeed: s.moveSpeed * 0.9 })
  },
  {
    id: 'health_insurance',
    name: '실손 의료 보험',
    description: '최대 체력이 50 증가합니다.',
    rarity: 'COMMON',
    icon: 'Heart',
    apply: (s) => ({ ...s, maxHealth: s.maxHealth + 50 })
  },
  {
    id: 'double_shot',
    name: '2절 발언',
    description: '투사체가 1개 추가됩니다. 연사 속도가 소폭 감소합니다.',
    rarity: 'COMMON',
    icon: 'Layers',
    apply: (s) => ({ ...s, projectileCount: s.projectileCount + 1, attackCooldown: s.attackCooldown + 5 })
  },
  {
    id: 'backwards_shot',
    name: '뒤끝 작렬',
    description: '공격 시 뒤로도 탄환을 발사합니다.',
    rarity: 'COMMON',
    icon: 'ArrowLeftRight',
    apply: (s) => ({ ...s, backwardsShot: true })
  },
  {
    id: 'poison_rumor',
    name: '독한 소문',
    description: '적에게 지속 데미지를 입히는 독 속성을 부여합니다.',
    rarity: 'RARE',
    icon: 'Skull',
    apply: (s) => ({ ...s, poisonDamage: s.poisonDamage + 1 })
  },
  {
    id: 'ice_queen',
    name: '냉혹한 인사 평가',
    description: '적을 잠시 동안 느리게 만드는 결빙 속성을 부여합니다.',
    rarity: 'RARE',
    icon: 'Snowflake',
    apply: (s) => ({ ...s, freezeTime: s.freezeTime + 60 })
  },
  {
    id: 'regen_pay',
    name: '월급날의 기쁨',
    description: '초당 체력을 조금씩 회복합니다.',
    rarity: 'RARE',
    icon: 'Activity',
    apply: (s) => ({ ...s, regen: s.regen + 2 })
  },
  {
    id: 'crit_bonus',
    name: '성과금 보너스',
    description: '치명타 확률이 15% 증가합니다.',
    rarity: 'RARE',
    icon: 'Star',
    apply: (s) => ({ ...s, critChance: s.critChance + 0.15 })
  },
  {
    id: 'explosive_docs',
    name: '폭발적인 결재 서류',
    description: '탄환이 명중 시 폭발을 일으킵니다.',
    rarity: 'RARE',
    icon: 'Flame',
    apply: (s) => ({ ...s, explosiveHits: true })
  },
  {
    id: 'caffeine_overdose',
    name: '카페인 과다복용',
    description: '공격 속도와 이동 속도가 대폭 증가하지만 체력이 서서히 줄어듭니다.',
    rarity: 'RARE',
    icon: 'Zap',
    apply: (s) => ({ ...s, caffeineRush: true, moveSpeed: s.moveSpeed * 1.4, attackCooldown: Math.max(5, s.attackCooldown - 15) })
  },
  {
    id: 'homing_missile',
    name: '집요한 추적',
    description: '탄환이 적을 추적합니다.',
    rarity: 'LEGENDARY',
    icon: 'Target',
    apply: (s) => ({ ...s, homing: s.homing + 0.1 })
  },
  {
    id: 'charge_shot',
    name: '기 모으기',
    description: '공격 버튼을 길게 눌러 강력한 한 방을 쏩니다.',
    rarity: 'LEGENDARY',
    icon: 'Zap',
    apply: (s) => ({ ...s, chargeShot: true })
  },
  {
    id: 'reply_all',
    name: '전체 답장',
    description: '모든 방향으로 탄환을 발사합니다.',
    rarity: 'LEGENDARY',
    icon: 'Wifi',
    apply: (s) => ({ ...s, replyAll: true, projectileCount: Math.max(8, s.projectileCount + 4) })
  },
  {
    id: 'executive_sword',
    name: '법인 카드 검',
    description: '총 대신 검을 사용합니다. 체력이 가득 찼을 때 검기를 발사합니다.',
    rarity: 'LEGENDARY',
    icon: 'Sword',
    apply: (s) => ({ ...s, usesSword: true, damage: s.damage + 20 })
  },
  {
    id: 'wild_card',
    name: '와일드 카드',
    description: '탄환의 크기, 속도, 데미지가 매 발사 시 무작위로 변합니다.',
    rarity: 'LEGENDARY',
    icon: 'Shuffle',
    apply: (s) => ({ ...s, wildCard: true })
  },
  // Mecha Parts
  {
    id: 'bolt',
    name: '강철 볼트',
    description: '메카닉 세트 파츠. 이동 속도가 증가합니다.',
    rarity: 'RARE',
    icon: 'Bolt',
    apply: (s) => {
      const next = { ...s, hasBolt: true, moveSpeed: s.moveSpeed + 0.3 };
      if (next.hasBolt && next.hasNut && next.hasGear) next.isMech = true;
      return next;
    }
  },
  {
    id: 'nut',
    name: '강철 너트',
    description: '메카닉 세트 파츠. 최대 체력이 증가합니다.',
    rarity: 'RARE',
    icon: 'Nut',
    apply: (s) => {
      const next = { ...s, hasNut: true, maxHealth: s.maxHealth + 40 };
      if (next.hasBolt && next.hasNut && next.hasGear) next.isMech = true;
      return next;
    }
  },
  {
    id: 'gear',
    name: '강철 기어',
    description: '메카닉 세트 파츠. 공격 속도가 증가합니다.',
    rarity: 'RARE',
    icon: 'Gear',
    apply: (s) => {
      const next = { ...s, hasGear: true, attackCooldown: Math.max(5, s.attackCooldown - 10) };
      if (next.hasBolt && next.hasNut && next.hasGear) next.isMech = true;
      return next;
    }
  }
];

// Map Layouts
export const MAP_LAYOUTS: Platform[][] = [
    // 1. Standard Office (Classic)
    [
        { x: 100, y: 650, w: 1000, h: 50, type: 'floor' },
        { x: 200, y: 450, w: 200, h: 20, type: 'desk' },
        { x: 800, y: 450, w: 200, h: 20, type: 'desk' },
        { x: 450, y: 250, w: 300, h: 20, type: 'desk' },
    ],
    // 2. The Meeting Room (Large Center Table)
    [
        { x: 0, y: 700, w: 1200, h: 100, type: 'floor' },
        { x: 300, y: 500, w: 600, h: 30, type: 'desk' }, // Big table
        { x: 100, y: 400, w: 100, h: 20, type: 'desk' }, // Side chair
        { x: 1000, y: 400, w: 100, h: 20, type: 'desk' }, // Side chair
    ],
    // 3. The Pit (Gap in the middle)
    [
        { x: 0, y: 650, w: 450, h: 150, type: 'floor' }, // Left side
        { x: 750, y: 650, w: 450, h: 150, type: 'floor' }, // Right side
        { x: 500, y: 400, w: 200, h: 20, type: 'desk' }, // Floating bridge
        { x: 100, y: 300, w: 150, h: 20, type: 'desk' },
        { x: 950, y: 300, w: 150, h: 20, type: 'desk' },
    ],
    // 4. The Skyscraper (Verticality)
    [
        { x: 100, y: 700, w: 1000, h: 50, type: 'floor' },
        { x: 150, y: 550, w: 150, h: 20, type: 'desk' },
        { x: 900, y: 550, w: 150, h: 20, type: 'desk' },
        { x: 300, y: 400, w: 150, h: 20, type: 'desk' },
        { x: 750, y: 400, w: 150, h: 20, type: 'desk' },
        { x: 450, y: 250, w: 300, h: 20, type: 'desk' }, // Penthouse
    ],
    // 5. Floating Islands (No floor)
    [
        { x: 100, y: 600, w: 300, h: 40, type: 'floor' }, // P1 spawn area
        { x: 800, y: 600, w: 300, h: 40, type: 'floor' }, // P2 spawn area
        { x: 450, y: 450, w: 300, h: 20, type: 'desk' }, // Mid
        { x: 200, y: 300, w: 100, h: 20, type: 'desk' }, // Top Left
        { x: 900, y: 300, w: 100, h: 20, type: 'desk' }, // Top Right
        { x: 550, y: 700, w: 100, h: 20, type: 'desk' }, // Low center safety
    ],
    // 6. The Cage (Walled in)
    [
        { x: 50, y: 700, w: 1100, h: 50, type: 'floor' },
        { x: 50, y: 200, w: 50, h: 500, type: 'floor' }, // Left Wall
        { x: 1100, y: 200, w: 50, h: 500, type: 'floor' }, // Right Wall
        { x: 200, y: 500, w: 200, h: 20, type: 'desk' },
        { x: 800, y: 500, w: 200, h: 20, type: 'desk' },
        { x: 500, y: 350, w: 200, h: 20, type: 'desk' },
    ],
    // 7. Stairway to Heaven
    [
        { x: 0, y: 750, w: 1200, h: 50, type: 'floor' },
        { x: 100, y: 600, w: 150, h: 20, type: 'desk' },
        { x: 300, y: 500, w: 150, h: 20, type: 'desk' },
        { x: 525, y: 400, w: 150, h: 20, type: 'desk' },
        { x: 750, y: 300, w: 150, h: 20, type: 'desk' },
        { x: 950, y: 200, w: 150, h: 20, type: 'desk' },
    ],
    // 8. The Duel (Flat and open)
    [
        { x: 50, y: 600, w: 1100, h: 50, type: 'floor' }, // Just one long platform
        { x: 550, y: 300, w: 100, h: 20, type: 'desk' }, // Tiny interference in top middle
    ],
    // 9. Bunker (Roof coverage)
    [
        { x: 100, y: 700, w: 1000, h: 50, type: 'floor' },
        { x: 200, y: 400, w: 800, h: 20, type: 'floor' }, // Ceiling/Roof
        { x: 100, y: 550, w: 150, h: 20, type: 'desk' },
        { x: 950, y: 550, w: 150, h: 20, type: 'desk' },
        { x: 500, y: 550, w: 200, h: 20, type: 'desk' }, // Center cover
    ],
    // 10. Chaos (Random scattered)
    [
        { x: 100, y: 700, w: 300, h: 50, type: 'floor' },
        { x: 800, y: 700, w: 300, h: 50, type: 'floor' },
        { x: 450, y: 600, w: 300, h: 20, type: 'desk' },
        { x: 150, y: 450, w: 100, h: 20, type: 'desk' },
        { x: 950, y: 450, w: 100, h: 20, type: 'desk' },
        { x: 500, y: 300, w: 200, h: 20, type: 'desk' },
        { x: 300, y: 150, w: 600, h: 20, type: 'desk' }, // High ceiling
    ]
];
