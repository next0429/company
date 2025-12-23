
import React, { useRef, useEffect } from 'react';
import { Player, GameState, Projectile, Particle, Platform, Vector2 } from '../types';
import { CANVAS_WIDTH, CANVAS_HEIGHT, GRAVITY, FRICTION, TERMINAL_VELOCITY, BLOCK_COOLDOWN, SHIELD_MAX_HP, BLOCK_MAX_DURATION, BLOCK_REGEN_RATE, SHIELD_REGEN_RATE, INITIAL_STATS, BLOCK_ACTIVATION_COST } from '../constants';

interface GameCanvasProps {
  players: Player[];
  setPlayers: React.Dispatch<React.SetStateAction<Player[]>>;
  gameState: GameState;
  setGameState: (s: GameState) => void;
  onRoundEnd: (loserId: number) => void;
  mapLayout: Platform[]; 
}

const GameCanvas: React.FC<GameCanvasProps> = ({ players, setPlayers, gameState, setGameState, onRoundEnd, mapLayout }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<number>(0);
  const didInit = useRef<boolean>(false);
  
  // Constants
  const MAX_CHARGE_FRAMES = 120;

  // Mutable state for the game loop
  const gameStateRef = useRef<{
    players: Player[];
    projectiles: Projectile[];
    particles: Particle[];
    platforms: Platform[];
    screenshake: number;
    slowMoFactor: number;
    winnerId: number | null;
    needsSync: boolean; 
  }>({
    players: JSON.parse(JSON.stringify(players)), 
    projectiles: [],
    particles: [],
    platforms: JSON.parse(JSON.stringify(mapLayout)), 
    screenshake: 0,
    slowMoFactor: 1.0,
    winnerId: null,
    needsSync: false,
  });

  useEffect(() => {
    if (gameState === GameState.PLAYING) {
       if (!didInit.current) {
          const newPlayers = JSON.parse(JSON.stringify(players));
          newPlayers.forEach((p: Player) => {
              p.poisonTimer = 0;
              p.freezeTimer = 0;
              p.stationaryTime = 0;
              p.invincibilityTimer = 0;
              p.chargeTimer = 0;
          });
          gameStateRef.current.players = newPlayers;
          gameStateRef.current.projectiles = [];
          gameStateRef.current.particles = [];
          gameStateRef.current.winnerId = null;
          gameStateRef.current.slowMoFactor = 1.0;
          gameStateRef.current.platforms = JSON.parse(JSON.stringify(mapLayout));
          didInit.current = true;
       }
    } else {
       didInit.current = false;
    }
  }, [gameState, mapLayout]);

  const keys = useRef<Record<string, boolean>>({});
  useEffect(() => {
    const down = (e: KeyboardEvent) => { keys.current[e.code] = true; };
    const up = (e: KeyboardEvent) => { keys.current[e.code] = false; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const loop = () => {
      const state = gameStateRef.current;
      if (gameState === GameState.PLAYING || gameState === GameState.ROUND_END) {
        update(state);
        draw(ctx, state);
      } else {
         draw(ctx, state);
      }
      frameRef.current = requestAnimationFrame(loop);
    };

    frameRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frameRef.current);
  }, [gameState]);

  const spawnParticle = (pos: Vector2, count: number, color: string, speed: number = 2) => {
    for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const velSpeed = Math.random() * speed;
        gameStateRef.current.particles.push({
            id: Math.random().toString(),
            pos: { ...pos },
            vel: { x: Math.cos(angle) * velSpeed, y: Math.sin(angle) * velSpeed },
            life: 1.0,
            color: color,
            size: Math.random() * 4 + 2
        });
    }
  };

  const checkCollision = (rect1: {x:number, y:number, w:number, h:number}, rect2: {x:number, y:number, w:number, h:number}) => {
    return (rect1.x < rect2.x + rect2.w &&
            rect1.x + rect1.w > rect2.x &&
            rect1.y < rect2.y + rect2.h &&
            rect1.y + rect1.h > rect2.y);
  };

  const update = (state: typeof gameStateRef.current) => {
    const { players, platforms, projectiles, particles } = state;
    if (state.screenshake > 0) state.screenshake *= 0.9;
    if (state.screenshake < 0.5) state.screenshake = 0;
    const dt = state.slowMoFactor; 

    players.forEach((p, idx) => {
        if (p.health <= 0) return; 

        const isP1 = p.id === 1;
        const left = isP1 ? keys.current['KeyA'] : keys.current['ArrowLeft'];
        const right = isP1 ? keys.current['KeyD'] : keys.current['ArrowRight'];
        const jump = isP1 ? keys.current['KeyW'] : keys.current['ArrowUp'];
        const down = isP1 ? keys.current['KeyS'] : keys.current['ArrowDown'];
        const shoot = isP1 ? keys.current['Space'] : keys.current['Enter'];

        if (p.poisonTimer > 0) {
            p.poisonTimer -= dt;
            if (Math.random() < 0.1) spawnParticle(p.pos, 1, '#10b981', 1);
            if (gameState === GameState.PLAYING && Math.floor(Date.now() / 500) % 2 === 0 && Math.random() < 0.05 * dt) {
                 if (p.invincibilityTimer <= 0) {
                     p.health -= 0.5;
                     p.hitFlash = 2;
                     state.needsSync = true;
                 }
            }
        }
        
        let moveSpeedMult = 1.0;
        if (p.freezeTimer > 0) {
            p.freezeTimer -= dt;
            moveSpeedMult = 0.5;
            if (Math.random() < 0.1) spawnParticle(p.pos, 1, '#67e8f9', 0.5);
        }

        if (p.stats.regen > 0 && gameState === GameState.PLAYING) {
             const prevHealth = p.health;
             p.health = Math.min(p.stats.maxHealth, p.health + (p.stats.regen / 60) * dt);
             if (Math.floor(prevHealth) !== Math.floor(p.health)) state.needsSync = true;
        }

        if (p.stats.stationaryBonus) {
            const speed = Math.abs(p.vel.x) + Math.abs(p.vel.y);
            if (p.invincibilityTimer > 0) {
                p.invincibilityTimer -= dt;
                if (Math.random() < 0.2) spawnParticle(p.pos, 1, '#fbbf24', 3);
            } else {
                if (speed < 0.5) {
                    p.stationaryTime += dt;
                    if (p.stationaryTime >= 180) {
                        p.invincibilityTimer = 600;
                        p.stationaryTime = 0;
                        spawnParticle(p.pos, 50, '#fbbf24', 5);
                        state.screenshake += 5;
                    }
                } else {
                    p.stationaryTime = Math.max(0, p.stationaryTime - dt * 2);
                }
            }
        }

        if (p.stats.isMech && Math.abs(p.vel.x) > 1 && Math.random() < 0.2) {
             spawnParticle({x: p.pos.x + 20, y: p.pos.y + 50}, 2, '#94a3b8', 2);
        }

        if (p.blockCooldown > 0) {
            p.blockCooldown -= dt;
            if (p.blockCooldown <= 0) {
                p.blockCooldown = 0;
                p.isBlockBroken = false;
                p.shieldHealth = SHIELD_MAX_HP;
                p.blockDuration = BLOCK_MAX_DURATION;
            }
        }

        if (p.stats.caffeineRush && gameState === GameState.PLAYING && Math.random() < 0.05) {
             if (p.invincibilityTimer <= 0) {
                 p.health = Math.max(1, p.health - 0.05);
                 state.needsSync = true;
             }
        }

        const acceleration = 0.8 * p.stats.moveSpeed * moveSpeedMult;
        if (left) { p.vel.x -= acceleration * dt; p.facingRight = false; }
        if (right) { p.vel.x += acceleration * dt; p.facingRight = true; }
        p.vel.x *= FRICTION;
        p.vel.y += (GRAVITY * p.stats.gravityScale) * dt;
        if (p.vel.y > TERMINAL_VELOCITY) p.vel.y = TERMINAL_VELOCITY;

        if (jump && p.isGrounded) {
            p.vel.y = -p.stats.jumpForce;
            p.isGrounded = false;
            spawnParticle({x: p.pos.x + 10, y: p.pos.y + 40}, 5, 'white', 1);
        }

        // Block Logic (Modified for Activation Cost & Spam Protection)
        if (down && p.blockCooldown <= 0) {
            if (!p.isBlocking) {
                // Just started blocking: Deduct cost
                p.blockDuration -= BLOCK_ACTIVATION_COST;
                state.needsSync = true; 
                
                // Immediate break if cost exceeds current
                if (p.blockDuration <= 0) {
                    p.isBlockBroken = true;
                    p.blockCooldown = BLOCK_COOLDOWN * 1.2; // Spam break penalty
                    spawnParticle({x: p.pos.x + 20, y: p.pos.y + 20}, 40, '#ef4444', 8);
                    state.screenshake += 15;
                } else {
                    p.isBlocking = true;
                    spawnParticle({x: p.pos.x + 20, y: p.pos.y + 20}, 10, 'cyan', 2);
                }
            }
            
            if (p.isBlocking) {
                p.vel.x *= 0.5;
                p.blockDuration -= dt * 1.8; // Holding drain
                if (p.blockDuration <= 0) {
                    p.isBlocking = false;
                    p.isBlockBroken = true;
                    p.blockCooldown = BLOCK_COOLDOWN;
                    spawnParticle({x: p.pos.x + 20, y: p.pos.y + 20}, 25, 'gray', 4);
                    state.screenshake += 8;
                }
                if (frameRef.current % 10 === 0) state.needsSync = true;
            }
        } else {
            if (p.isBlocking) {
                p.isBlocking = false;
                state.needsSync = true;
            }
            if (p.blockCooldown <= 0) {
                const prev = p.blockDuration;
                p.blockDuration = Math.min(BLOCK_MAX_DURATION, p.blockDuration + BLOCK_REGEN_RATE * dt);
                if (Math.floor(prev) !== Math.floor(p.blockDuration)) state.needsSync = true;
                p.shieldHealth = Math.min(SHIELD_MAX_HP, p.shieldHealth + SHIELD_REGEN_RATE * dt);
            }
        }

        const canShoot = !p.isBlocking || p.stats.shootWhileBlocking;
        if (p.attackTimer > 0) p.attackTimer -= dt;

        const fireBullet = (angleOffset: number, speedMult: number = 1.0, posOffset: Vector2 = {x:0, y:0}, dmgMult: number = 1.0, sizeMult: number = 1.0) => {
            const baseDir = p.facingRight ? 0 : Math.PI;
            const finalAngle = baseDir + angleOffset;
            let speed = p.stats.projectileSpeed * speedMult;
            let dmg = p.stats.damage * dmgMult;
            if (p.stats.airDamage && !p.isGrounded) dmg *= 1.5;
            let isCrit = false;
            if (Math.random() < p.stats.critChance) { dmg *= 3; isCrit = true; }
            const useSword = p.stats.usesSword;
            const isFullHp = p.health >= p.stats.maxHealth - 0.5;
            let projType: 'bullet' | 'beam' | 'slash' = 'bullet';
            let lifeTime = 120;
            let radius = (5 + (dmg / 5)) * sizeMult;
            let gravityScale = 0.1;
            let ignorePlatforms = p.stats.ignorePlatforms;
            let isExplosive = p.stats.explosiveHits;
            let bouncesLeft = p.stats.bulletBounces;
            let color = undefined;
            if (useSword) {
                if (isFullHp) { projType = 'beam'; lifeTime = 60; radius = 25 * sizeMult; gravityScale = 0; ignorePlatforms = true; }
                else { projType = 'slash'; lifeTime = 10; radius = 65 * sizeMult; gravityScale = 0; speed = 3; }
            }
            if (p.stats.isMech) { radius *= 1.5; lifeTime *= 1.2; }
            if (p.stats.wildCard) {
                dmg *= (0.5 + Math.random() * 2.0);
                radius *= (0.8 + Math.random() * 0.7);
                speed *= (0.5 + Math.random() * 1.5);
                if (Math.random() < 0.2) isExplosive = true;
                bouncesLeft = Math.floor(Math.random() * 4);
                const colors = ['#f472b6', '#a78bfa', '#34d399', '#facc15', '#60a5fa'];
                color = colors[Math.floor(Math.random() * colors.length)];
            }
            const vx = Math.cos(finalAngle) * speed;
            const vy = Math.sin(finalAngle) * speed;
            projectiles.push({
                id: Math.random().toString(), ownerId: p.id,
                pos: { x: p.pos.x + 20 + posOffset.x, y: p.pos.y + 20 + posOffset.y },
                vel: { x: vx, y: vy }, radius, damage: dmg, isExplosive,
                lifeTime, bouncesLeft, homingStrength: p.stats.homing,
                ignorePlatforms, accel: p.stats.accelBullets, isCrit, freeze: p.stats.freezeTime, poison: p.stats.poisonDamage,
                type: projType, color
            });
        };

        if (p.stats.chargeShot && canShoot) {
            if (shoot) {
                const attackSpeedMult = INITIAL_STATS.attackCooldown / Math.max(5, p.stats.attackCooldown);
                p.chargeTimer = Math.min(MAX_CHARGE_FRAMES, p.chargeTimer + (dt * attackSpeedMult));
                p.vel.x *= 0.9;
                if (Math.random() < 0.4) {
                    const angle = Math.random() * Math.PI * 2;
                    const ratio = p.chargeTimer / MAX_CHARGE_FRAMES;
                    const r = 30 * (1 - ratio * 0.5);
                    spawnParticle({ x: p.pos.x + 20 + Math.cos(angle) * r, y: p.pos.y + 30 + Math.sin(angle) * r }, 1, p.color, -1);
                }
                if (p.chargeTimer >= MAX_CHARGE_FRAMES && Math.random() < 0.2) spawnParticle({x:p.pos.x+20, y:p.pos.y+20}, 2, 'white', 5);
            } else {
                if (p.chargeTimer > 0) {
                    const ratio = p.chargeTimer / MAX_CHARGE_FRAMES;
                    let dmgMult = 0.2, sizeMult = 0.5, speedMult = 0.5;
                    if (ratio >= 0.99) {
                        dmgMult = 15.0; sizeMult = 3.0; speedMult = 1.8;
                        state.screenshake += 35;
                        p.vel.x -= (p.facingRight ? 25 : -25);
                        spawnParticle({x:p.pos.x+20, y:p.pos.y+20}, 40, p.color, 10);
                    } else {
                        dmgMult = 0.2 + (ratio * 0.6);
                        sizeMult = 0.4 + (ratio * 0.6);
                        speedMult = 0.5 + (ratio * 0.5);
                    }
                    fireBullet(0, speedMult, {x:0, y:0}, dmgMult, sizeMult);
                    p.attackTimer = p.stats.attackCooldown;
                    p.chargeTimer = 0;
                }
            }
        } else {
            if (shoot && p.attackTimer <= 0 && canShoot) {
                p.attackTimer = p.stats.attackCooldown;
                fireStandardShot(p, fireBullet);
            }
        }

        p.pos.x += p.vel.x * dt;
        p.pos.y += p.vel.y * dt;
        p.isGrounded = false;
        const playerRect = { x: p.pos.x, y: p.pos.y, w: 40 * p.stats.size, h: 60 * p.stats.size };
        if (p.pos.y > CANVAS_HEIGHT + 100) {
            p.health = 0; state.needsSync = true;
            spawnParticle(p.pos, 50, p.color, 5);
        }
        platforms.forEach(plat => {
            if (p.vel.y >= 0 && 
                p.pos.y + playerRect.h <= plat.y + plat.h &&
                p.pos.y + playerRect.h + p.vel.y * dt >= plat.y &&
                p.pos.x + playerRect.w > plat.x &&
                p.pos.x < plat.x + plat.w
            ) {
                 p.pos.y = plat.y - playerRect.h; p.vel.y = 0; p.isGrounded = true;
            }
        });
        if (p.hitFlash > 0) p.hitFlash -= dt;
    });

    for (let i = projectiles.length - 1; i >= 0; i--) {
        const proj = projectiles[i];
        proj.lifeTime -= dt;
        if (proj.homingStrength > 0 && proj.type !== 'slash') {
            let closestTarget = null;
            let minDist = 500;
            for (const target of players) {
                if (target.id !== proj.ownerId && target.health > 0) {
                    const dx = target.pos.x - proj.pos.x, dy = target.pos.y - proj.pos.y;
                    const dist = Math.sqrt(dx*dx + dy*dy);
                    if (dist < minDist) { minDist = dist; closestTarget = target; }
                }
            }
            if (closestTarget) {
                const dx = closestTarget.pos.x - proj.pos.x, dy = closestTarget.pos.y - proj.pos.y;
                const angleToTarget = Math.atan2(dy, dx);
                const speed = Math.sqrt(proj.vel.x**2 + proj.vel.y**2);
                proj.vel.x += (Math.cos(angleToTarget) * speed - proj.vel.x) * proj.homingStrength;
                proj.vel.y += (Math.sin(angleToTarget) * speed - proj.vel.y) * proj.homingStrength;
                const newSpeed = Math.sqrt(proj.vel.x**2 + proj.vel.y**2);
                proj.vel.x = (proj.vel.x / newSpeed) * speed;
                proj.vel.y = (proj.vel.y / newSpeed) * speed;
            }
        }
        if (proj.accel && proj.type !== 'slash') { proj.vel.x *= 1.02; proj.vel.y *= 1.02; }
        proj.pos.x += proj.vel.x * dt; proj.pos.y += proj.vel.y * dt;
        if (proj.type === 'bullet') proj.vel.y += 0.1 * dt;
        let bounced = false;
        if (proj.pos.x < 0 || proj.pos.x > CANVAS_WIDTH) {
            if (proj.bouncesLeft > 0 && proj.type !== 'slash') { proj.vel.x *= -1; proj.bouncesLeft--; bounced = true; }
            else if (proj.pos.x < -100 || proj.pos.x > CANVAS_WIDTH + 100) { projectiles.splice(i, 1); continue; }
        }
        if (proj.pos.y > CANVAS_HEIGHT + 50) { projectiles.splice(i, 1); continue; }
        if (bounced) continue;
        if (!proj.ignorePlatforms && proj.type !== 'slash') {
            let hitPlatform = false;
            for (const plat of platforms) {
                if (checkCollision({ x: proj.pos.x - proj.radius, y: proj.pos.y - proj.radius, w: proj.radius*2, h: proj.radius*2 }, plat)) { hitPlatform = true; break; }
            }
            if (hitPlatform) {
                if (proj.bouncesLeft > 0) { proj.vel.y *= -0.8; proj.bouncesLeft--; }
                else { spawnParticle(proj.pos, 5, 'gray'); if (proj.isExplosive) createExplosion(state, proj.pos, players); projectiles.splice(i, 1); }
                continue;
            }
        }
        for (const p of players) {
            if (p.id === proj.ownerId || p.health <= 0) continue;
            const pRect = { x: p.pos.x, y: p.pos.y, w: 40 * p.stats.size, h: 60 * p.stats.size };
            const closestX = Math.max(pRect.x, Math.min(proj.pos.x, pRect.x + pRect.w));
            const closestY = Math.max(pRect.y, Math.min(proj.pos.y, pRect.y + pRect.h));
            const distanceX = proj.pos.x - closestX, distanceY = proj.pos.y - closestY;
            const distanceSquared = (distanceX * distanceX) + (distanceY * distanceY);
            if (distanceSquared < (proj.radius * proj.radius)) {
                if (proj.type !== 'beam') projectiles.splice(i, 1);
                if (p.invincibilityTimer > 0) { spawnParticle(proj.pos, 5, '#fbbf24', 3); break; }
                if (p.isBlocking) {
                    spawnParticle(proj.pos, 5, 'cyan', 5); p.shieldHealth -= proj.damage; state.screenshake += 2;
                    if (p.shieldHealth <= 0) {
                        p.isBlocking = false; p.isBlockBroken = true; p.blockCooldown = BLOCK_COOLDOWN;
                        spawnParticle({x: p.pos.x + 20, y: p.pos.y + 20}, 20, 'cyan', 5); state.screenshake += 5;
                    } else if (p.stats.teleportOnBlock) {
                        const attacker = players.find(pl => pl.id === proj.ownerId);
                        if (attacker) { const tempPos = { ...p.pos }; p.pos = { ...attacker.pos }; attacker.pos = tempPos; spawnParticle(p.pos, 15, '#a855f7', 8); spawnParticle(attacker.pos, 15, '#a855f7', 8); }
                    }
                } else {
                    p.health -= proj.damage; state.needsSync = true;
                    if (proj.poison > 0) p.poisonTimer = 180;
                    if (proj.freeze > 0) p.freezeTimer = proj.freeze;
                    p.hitFlash = 10; state.screenshake += Math.min(20, proj.damage);
                    const dir = proj.vel.x > 0 ? 1 : -1; p.vel.x += dir * 10 * p.stats.knockbackMult; p.vel.y -= 5;
                    const attacker = players.find(pl => pl.id === proj.ownerId);
                    if (attacker && attacker.stats.lifesteal) { attacker.health = Math.min(attacker.stats.maxHealth, attacker.health + (proj.damage * 0.5)); state.needsSync = true; }
                    spawnParticle(proj.pos, 15, p.color, 4);
                    if (proj.isExplosive) createExplosion(state, proj.pos, players);
                }
                break;
            }
        }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
        const part = particles[i]; part.life -= 0.03 * dt; part.pos.x += part.vel.x * dt; part.pos.y += part.vel.y * dt;
        if (part.life <= 0) particles.splice(i, 1);
    }
    if (state.needsSync && frameRef.current % 5 === 0) { setPlayers(JSON.parse(JSON.stringify(players))); state.needsSync = false; }
    if (gameState === GameState.PLAYING && state.winnerId === null) {
        const alive = players.filter(p => p.health > 0);
        if (alive.length <= 1) {
            state.winnerId = alive.length === 1 ? alive[0].id : 0; setGameState(GameState.ROUND_END); setPlayers(JSON.parse(JSON.stringify(players)));
            state.slowMoFactor = 0.2;
            setTimeout(() => { const loserId = alive.length === 1 ? (alive[0].id === 1 ? 2 : 1) : 0; onRoundEnd(loserId === 0 ? 1 : loserId); }, 2000);
        }
    }
  };

  const fireStandardShot = (p: Player, fireBullet: any) => {
        const spread = p.stats.projectileSpread || 0.1, count = p.stats.projectileCount, useSword = p.stats.usesSword, isFullHp = p.health >= p.stats.maxHealth - 0.5;
        if (useSword && !isFullHp) fireBullet(0, 1.0); 
        else {
            if (p.stats.replyAll) { const angleStep = (Math.PI * 2) / count; for(let i=0; i<count; i++) fireBullet(i * angleStep); }
            else if (p.stats.shotType === 'parallel' && count > 1) { const spacing = 35, dir = p.facingRight ? 1 : -1; for(let i=0; i<count; i++) fireBullet(0, 1.0, { x: (i * spacing * dir), y: 0 }); }
            else { for(let i=0; i<count; i++) { const currentAngle = -((count-1)*spread)/2 + (i * spread); fireBullet(currentAngle); } }
            if (p.stats.backwardsShot && (!useSword || isFullHp)) fireBullet(Math.PI); 
        }
        if (!p.stats.isMech) p.vel.x -= (p.facingRight ? 6 : -6);
  };

  const createExplosion = (state: any, pos: Vector2, players: Player[]) => {
      state.screenshake += 10; spawnParticle(pos, 30, '#f97316', 6);
      players.forEach((p: Player) => {
          if (p.invincibilityTimer > 0) return;
          const dist = Math.hypot(p.pos.x - pos.x, p.pos.y - pos.y);
          if (dist < 150) {
              const force = (150 - dist) / 150, knockbackFactor = p.stats.knockbackMult;
              p.vel.x += (p.pos.x - pos.x) * 0.1 * force * knockbackFactor; p.vel.y -= 10 * force * knockbackFactor;
              if (!p.isBlocking) { p.health -= 15 * force; state.needsSync = true; }
          }
      });
  };

  const draw = (ctx: CanvasRenderingContext2D, state: typeof gameStateRef.current) => {
    const { players, platforms, projectiles, particles, screenshake } = state;
    const shakeX = (Math.random() - 0.5) * screenshake, shakeY = (Math.random() - 0.5) * screenshake;
    ctx.setTransform(1, 0, 0, 1, shakeX, shakeY);
    ctx.clearRect(-100, -100, CANVAS_WIDTH+200, CANVAS_HEIGHT+200);
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 4; ctx.beginPath();
    for(let x=0; x<CANVAS_WIDTH; x+=100) { ctx.moveTo(x, 0); ctx.lineTo(x, CANVAS_HEIGHT); }
    for(let y=0; y<CANVAS_HEIGHT; y+=100) { ctx.moveTo(0, y); ctx.lineTo(CANVAS_WIDTH, y); }
    ctx.stroke();
    platforms.forEach(p => {
        if (p.type === 'floor') { ctx.fillStyle = '#334155'; ctx.fillRect(p.x, p.y, p.w, p.h); ctx.fillStyle = '#475569'; ctx.fillRect(p.x, p.y, p.w, 10); }
        else if (p.type === 'desk') { ctx.fillStyle = '#64748b'; ctx.fillRect(p.x + 10, p.y + 10, 8, 40); ctx.fillRect(p.x + p.w - 18, p.y + 10, 8, 40); ctx.fillStyle = '#e2e8f0'; ctx.fillRect(p.x, p.y, p.w, 15); ctx.fillStyle = '#94a3b8'; ctx.fillRect(p.x, p.y+15, p.w, 4); }
    });
    players.forEach(p => {
        if (p.health <= 0) return;
        const w = 40 * p.stats.size, h = 60 * p.stats.size, centerX = p.pos.x + w/2, centerY = p.pos.y + h/2;
        ctx.save(); ctx.translate(centerX, centerY);
        const leanAngle = (p.vel.x * 0.05) + (Math.sin(Date.now() / 200) * 0.05); ctx.rotate(leanAngle);
        if (p.hitFlash > 0) { ctx.globalCompositeOperation = 'source-over'; ctx.strokeStyle = 'white'; ctx.fillStyle = 'white'; }
        else {
            if (p.freezeTimer > 0) { ctx.strokeStyle = '#67e8f9'; ctx.fillStyle = '#67e8f9'; }
            else if (p.poisonTimer > 0) { ctx.strokeStyle = '#34d399'; ctx.fillStyle = '#34d399'; }
            else if (p.stats.isMech) { ctx.strokeStyle = '#cbd5e1'; ctx.fillStyle = '#cbd5e1'; }
            else { ctx.strokeStyle = p.color; ctx.fillStyle = p.color; }
        }
        ctx.lineWidth = 4 * p.stats.size; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        const time = Date.now() / 100, speed = Math.abs(p.vel.x), runAnim = Math.sin(time * 2) * Math.min(speed * 0.1, 1), flyAnim = !p.isGrounded ? Math.PI/4 : 0;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h/2.5); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, -h/2.5 - (12*p.stats.size), 12*p.stats.size, 0, Math.PI*2); ctx.fill(); ctx.stroke(); 
        if (p.stats.isMech && p.hitFlash <= 0) { ctx.fillStyle = '#ef4444'; ctx.shadowColor = '#ef4444'; ctx.shadowBlur = 8; ctx.fillRect(-8 * p.stats.size, -h/2.5 - (14*p.stats.size), 16 * p.stats.size, 4 * p.stats.size); ctx.shadowBlur = 0; ctx.fillStyle = '#cbd5e1'; }
        if (p.stats.isBoss) { ctx.save(); ctx.translate(0, -h/2.5 - (12*p.stats.size) - 20); ctx.fillStyle = '#fbbf24'; ctx.strokeStyle = '#b45309'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-15, 0); ctx.lineTo(-15, -15); ctx.lineTo(-5, -5); ctx.lineTo(0, -20); ctx.lineTo(5, -5); ctx.lineTo(15, -15); ctx.lineTo(15, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
        if (p.stats.stationaryBonus) {
            if (p.invincibilityTimer > 0) { ctx.save(); ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.arc(0, -h/4, h/1.2 + 10, 0 + time*5, Math.PI*2 + time*5); ctx.stroke(); ctx.fillStyle = 'rgba(251, 191, 36, 0.2)'; ctx.fill(); ctx.restore(); }
            else if (p.stationaryTime > 0) { const chargeRatio = p.stationaryTime / 180; ctx.save(); ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, w, -Math.PI/2, -Math.PI/2 + (Math.PI*2 * chargeRatio)); ctx.stroke(); ctx.restore(); }
        }
        if (p.chargeTimer > 0) { const chargeRatio = Math.min(1, p.chargeTimer / MAX_CHARGE_FRAMES); ctx.fillStyle = p.chargeTimer >= MAX_CHARGE_FRAMES ? 'white' : p.color; ctx.globalAlpha = 0.5 + (chargeRatio * 0.3); ctx.beginPath(); ctx.arc(0, 0, w * (1 + chargeRatio * 0.5), 0, Math.PI*2); ctx.fill(); ctx.globalAlpha = 1.0; }
        if (!p.stats.isMech) { ctx.fillStyle = p.tieColor; ctx.beginPath(); ctx.moveTo(0, -h/2.5); ctx.lineTo(-4*p.stats.size, -h/4); ctx.lineTo(0, -h/6); ctx.lineTo(4*p.stats.size, -h/4); ctx.fill(); }
        else { ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(0, -h/3.5, 5 * p.stats.size, 0, Math.PI*2); ctx.fill(); }
        const legLen = h/2.2, lLegAngle = runAnim + flyAnim + (p.isGrounded ? 0 : 0.5), kneeX = Math.sin(lLegAngle) * legLen/2, kneeY = Math.cos(lLegAngle) * legLen/2;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(kneeX*1.5, kneeY, Math.sin(lLegAngle)*legLen, Math.cos(lLegAngle)*legLen); ctx.stroke();
        const rLegAngle = -runAnim - flyAnim + (p.isGrounded ? 0 : 0.2), rKneeX = Math.sin(rLegAngle) * legLen/2, rKneeY = Math.cos(rLegAngle) * legLen/2;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(rKneeX*1.5, rKneeY, Math.sin(rLegAngle)*legLen, Math.cos(rLegAngle)*legLen); ctx.stroke();
        const armLen = h/2.5, bArmAngle = -runAnim + (p.isBlocking ? 2 : 0), bElbowX = Math.sin(bArmAngle) * armLen/2, bElbowY = Math.cos(bArmAngle) * armLen/2 - h/3;
        ctx.beginPath(); ctx.moveTo(0, -h/3); ctx.lineTo(Math.sin(bArmAngle)*armLen, Math.cos(bArmAngle)*armLen - h/3); ctx.stroke();
        const fArmAngle = p.isBlocking ? -2 : (Math.PI/2 * (p.facingRight?1:-1)) - (p.vel.y * 0.05), fElbowX = Math.sin(fArmAngle) * armLen/2, fElbowY = Math.cos(fArmAngle) * armLen/2 - h/3;
        ctx.beginPath(); ctx.moveTo(0, -h/3); ctx.lineTo(Math.sin(fArmAngle)*armLen, Math.cos(fArmAngle)*armLen - h/3); ctx.stroke();
        if (p.stats.isMech && p.hitFlash <= 0) { ctx.fillStyle = '#475569'; const jointSize = 3 * p.stats.size; ctx.beginPath(); ctx.arc(kneeX*1.2, kneeY, jointSize, 0, Math.PI*2); ctx.fill(); ctx.beginPath(); ctx.arc(rKneeX*1.2, rKneeY, jointSize, 0, Math.PI*2); ctx.fill(); ctx.beginPath(); ctx.arc(0, -h/3, jointSize, 0, Math.PI*2); ctx.fill(); ctx.beginPath(); ctx.arc(bElbowX, bElbowY, jointSize, 0, Math.PI*2); ctx.fill(); ctx.beginPath(); ctx.arc(fElbowX, fElbowY, jointSize, 0, Math.PI*2); ctx.fill(); }
        if (p.stats.usesSword) { ctx.save(); ctx.translate(Math.sin(fArmAngle)*armLen, Math.cos(fArmAngle)*armLen - h/3); ctx.rotate(fArmAngle - Math.PI/2); ctx.fillStyle = '#b45309'; ctx.fillRect(-2, -5, 4, 15); ctx.fillStyle = '#fbbf24'; ctx.fillRect(-8, -5, 16, 4); ctx.fillStyle = '#e2e8f0'; ctx.beginPath(); ctx.moveTo(-4, -5); ctx.lineTo(4, -5); ctx.lineTo(0, -50 * p.stats.size); ctx.fill(); if (p.health >= p.stats.maxHealth - 0.5) { ctx.shadowColor = '#60a5fa'; ctx.shadowBlur = 10; ctx.strokeStyle = 'white'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(0, -45 * p.stats.size); ctx.stroke(); } ctx.restore(); }
        ctx.fillStyle = 'white'; ctx.font = 'bold 12px "JetBrains Mono"'; ctx.textAlign = 'center'; ctx.fillText(p.name, 0, -h - 10 - (p.stats.isBoss ? 25 : 0) - (p.stats.isMech ? 20 : 0)); 
        const barW = 50; ctx.fillStyle = '#334155'; ctx.fillRect(-barW/2, -h - 5, barW, 6); ctx.fillStyle = p.health > 30 ? '#22c55e' : '#ef4444'; ctx.fillRect(-barW/2, -h - 5, barW * (p.health / p.stats.maxHealth), 6);
        if (p.isBlocking) { const shieldRatio = p.shieldHealth / SHIELD_MAX_HP; ctx.strokeStyle = `rgba(34, 211, 238, ${shieldRatio})`; ctx.lineWidth = 3; ctx.fillStyle = `rgba(34, 211, 238, 0.1)`; ctx.beginPath(); ctx.arc(0, -h/4, h/1.2, 0, Math.PI*2); ctx.stroke(); ctx.fill(); const durationRatio = p.blockDuration / BLOCK_MAX_DURATION; ctx.strokeStyle = 'white'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, -h/4, h/1.2 + 5, -Math.PI/2, -Math.PI/2 + (Math.PI*2 * durationRatio)); ctx.stroke(); }
        else if (p.blockCooldown > 0) { ctx.fillStyle = 'gray'; ctx.font = '10px monospace'; ctx.textAlign = 'center'; ctx.fillText("BREAK!", 0, -h - 20); const cdRatio = p.blockCooldown / BLOCK_COOLDOWN; ctx.fillStyle = '#4b5563'; ctx.fillRect(-20, -h - 25, 40, 4); ctx.fillStyle = '#ef4444'; ctx.fillRect(-20, -h - 25, 40 * cdRatio, 4); }
        ctx.restore();
    });
    projectiles.forEach(p => {
        ctx.save(); ctx.translate(p.pos.x, p.pos.y); ctx.rotate(Math.atan2(p.vel.y, p.vel.x));
        if (p.isCrit) { ctx.shadowColor = '#facc15'; ctx.shadowBlur = 10; ctx.fillStyle = '#facc15'; }
        else { ctx.shadowBlur = 0; ctx.fillStyle = p.color || (p.isExplosive ? '#f97316' : '#f8fafc'); }
        if (p.type === 'beam') { ctx.fillStyle = '#60a5fa'; ctx.shadowColor = '#3b82f6'; ctx.shadowBlur = 15; ctx.beginPath(); ctx.roundRect(-20, -p.radius/2, 60, p.radius, 5); ctx.fill(); ctx.fillStyle = 'white'; ctx.shadowBlur = 0; ctx.beginPath(); ctx.roundRect(-10, -p.radius/4, 40, p.radius/2, 2); ctx.fill(); }
        else if (p.type === 'slash') { ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 4; ctx.shadowColor = 'white'; ctx.shadowBlur = 5; ctx.beginPath(); ctx.arc(0, 0, p.radius, -Math.PI/3, Math.PI/3); ctx.stroke(); }
        else { ctx.beginPath(); ctx.ellipse(0, 0, p.radius * 1.5, p.radius, 0, 0, Math.PI*2); ctx.fill(); }
        ctx.shadowBlur = 0; ctx.restore();
    });
    particles.forEach(p => { ctx.fillStyle = p.color; ctx.globalAlpha = p.life; ctx.beginPath(); ctx.fillRect(p.pos.x, p.pos.y, p.size, p.size); ctx.fill(); ctx.globalAlpha = 1.0; });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  };

  return <canvas ref={canvasRef} width={CANVAS_WIDTH} height={CANVAS_HEIGHT} className="bg-slate-900 rounded-lg shadow-2xl border-4 border-slate-700 w-full max-w-[1200px]" />;
};

export default GameCanvas;
