
export enum GameState {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  ROUND_END = 'ROUND_END', // Slow motion finish
  DRAFT = 'DRAFT',
  GAME_OVER = 'GAME_OVER'
}

export interface Vector2 {
  x: number;
  y: number;
}

export interface Stats {
  moveSpeed: number;
  jumpForce: number;
  maxHealth: number;
  damage: number;
  attackCooldown: number;
  projectileCount: number;
  projectileSpeed: number;
  size: number;
  // Special Flags
  explosiveHits: boolean;
  lifesteal: boolean;
  teleportOnBlock: boolean;
  caffeineRush: boolean; // Drains HP but fast
  knockbackMult: number;
  bulletBounces: number;
  gravityScale: number;
  vampireMode: boolean;
  shootWhileBlocking: boolean;
  projectileSpread: number;
  isBoss: boolean;
  
  // New Abilities
  poisonDamage: number; // 독 데미지 레벨
  stationaryBonus: boolean; // 가만히 있으면 무적 충전
  homing: number; // 유도 성능 (0~1)
  regen: number; // 초당 체력 회복
  freezeTime: number; // 피격 시 결빙 시간
  backwardsShot: boolean; // 뒤로 발사
  critChance: number; // 치명타 확률 (0~1)
  ignorePlatforms: boolean; // 총알이 지형 관통
  airDamage: boolean; // 공중에서 추가 데미지
  accelBullets: boolean; // 총알 가속
  replyAll: boolean; // 360도 발사
  usesSword: boolean; // 검 사용 여부
  shotType: 'spread' | 'parallel'; // 발사 형태 (부채꼴 | 평행)
  
  // New Requests
  chargeShot: boolean; // 차징 샷
  wildCard: boolean; // 와일드 카드 (무작위 속성)

  // Mecha Set Parts
  hasBolt: boolean;
  hasNut: boolean;
  hasGear: boolean;
  isMech: boolean; // 3세트 완성 시 변신
}

export interface Player {
  id: number;
  pos: Vector2;
  vel: Vector2;
  isGrounded: boolean;
  health: number;
  stats: Stats;
  color: string;
  facingRight: boolean;
  attackTimer: number;
  
  // Blocking System
  isBlocking: boolean;
  blockTimer: number; 
  shieldHealth: number; 
  blockDuration: number; 
  blockCooldown: number; 
  isBlockBroken: boolean; 

  // Status Effects
  poisonTimer: number;
  freezeTimer: number;
  stationaryTime: number; // For Seniority charging
  invincibilityTimer: number; // 무적 시간
  chargeTimer: number; // 차징 샷을 위한 타이머

  // Inventory
  cards: string[]; // List of card IDs owned

  // Visuals
  name: string;
  tieColor: string;
  hitFlash: number;
  animOffset: number;
}

export interface Card {
  id: string;
  name: string;
  description: string;
  rarity: 'COMMON' | 'RARE' | 'LEGENDARY';
  icon: string;
  apply: (stats: Stats) => Stats;
}

export interface Projectile {
  id: string;
  ownerId: number;
  pos: Vector2;
  vel: Vector2;
  radius: number;
  damage: number;
  isExplosive: boolean;
  lifeTime: number;
  bouncesLeft: number;
  // Projectile traits
  homingStrength: number;
  ignorePlatforms: boolean;
  accel: boolean;
  isCrit: boolean;
  freeze: number;
  poison: number;
  type: 'bullet' | 'beam' | 'slash'; // 투사체 타입
  color?: string; // 와일드 카드 등을 위한 커스텀 컬러
}

export interface Particle {
  id: string;
  pos: Vector2;
  vel: Vector2;
  life: number; // 0 to 1
  color: string;
  size: number;
}

export interface Platform {
  x: number;
  y: number;
  w: number;
  h: number;
  type: 'floor' | 'desk' | 'monitor';
}