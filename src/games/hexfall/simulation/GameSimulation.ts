import { SoundManager } from '../audio/SoundManager';
import { BattlePhase, BattleStats, ControlState, Difficulty, GameSettings, MatchSnapshot } from '../types/game';
import { AIController } from '../ai/AIController';
import { ThreeScene } from '../rendering/ThreeScene';
import { CollisionEvent, CollisionSystem } from './CollisionSystem';
import { Mech } from './Mech';
import { TileGrid } from './TileGrid';
import { ARENA_TUNING, STOMP_TUNING } from '../config/tuning';

export class GameSimulation {
  public phase: BattlePhase = 'menu';
  public grid: TileGrid;
  public mechs: Mech[] = [];
  public aiControllers: AIController[] = [];
  public playerMech: Mech | null = null;
  public threeScene: ThreeScene | null = null;

  public settings: GameSettings = {
    masterVolume: 0.8,
    sfxVolume: 0.8,
    cameraShake: 1.0,
    aiCount: 2,
    difficulty: 'normal',
  };

  public stats: BattleStats = {
    duration: 0,
    eliminations: 0,
    parriesLanded: 0,
    stompsUsed: 0,
    tilesDestroyed: 0,
    winnerName: '',
    winnerIsPlayer: false,
  };

  private countdownTimer = 3.5;
  private lastCountdownFloor = 4;
  private snapshotCallback: ((snapshot: MatchSnapshot) => void) | null = null;
  private recentEventText = '';
  private eventTextTimer = 0;
  private victoryTriggered = false;

  // Input state
  public controlState: ControlState = {
    moveX: 0,
    moveZ: 0,
    chargePressed: false,
    shieldPressed: false,
    stompPressed: false,
    pausePressed: false,
  };

  constructor() {
    this.grid = new TileGrid();
  }

  public setSnapshotCallback(cb: (snapshot: MatchSnapshot) => void) {
    this.snapshotCallback = cb;
  }

  public bindThreeScene(scene: ThreeScene) {
    this.threeScene = scene;
    this.threeScene.initTiles(this.grid);
  }

  public applySettings(settings: GameSettings) {
    this.settings = { ...settings };
    SoundManager.getInstance().setVolumes(settings.masterVolume, settings.sfxVolume);
  }

  public startMatch() {
    SoundManager.getInstance().init();
    this.phase = 'countdown';
    this.countdownTimer = 3.4;
    this.lastCountdownFloor = 4;
    this.victoryTriggered = false;
    this.recentEventText = '';
    this.eventTextTimer = 0;

    // Reset stats
    this.stats = {
      duration: 0,
      eliminations: 0,
      parriesLanded: 0,
      stompsUsed: 0,
      tilesDestroyed: 0,
      winnerName: '',
      winnerIsPlayer: false,
    };

    // Regenerate arena
    this.grid.generate();
    if (this.threeScene) {
      this.threeScene.initTiles(this.grid);
    }

    // Spawn mechs
    this.spawnMechs();

    if (this.threeScene) {
      this.threeScene.initMechs(this.mechs);
    }

    this.emitSnapshot();
  }

  private spawnMechs() {
    this.mechs = [];
    this.aiControllers = [];

    const totalCount = 1 + this.settings.aiCount;
    const spawnRadius = 6.8; // Spawns across ring 4-5 of the 10-ring arena (331 tiles)

    // Player mech (Spawns at bottom/south)
    const playerAngle = Math.PI;
    const playerPos = {
      x: Math.sin(playerAngle) * spawnRadius,
      y: 0,
      z: Math.cos(playerAngle) * spawnRadius,
    };
    this.playerMech = new Mech('player', 'VANGUARD (YOU)', true, playerPos, '#38bdf8');
    this.playerMech.data.facing = 0;
    this.playerMech.data.targetFacing = 0;
    this.mechs.push(this.playerMech);

    // AI bot names and colors
    const botArchetypes = [
      { name: 'TITAN-X', color: '#f43f5e' },
      { name: 'COLOSSUS', color: '#eab308' },
      { name: 'WARHAMMER', color: '#a855f7' },
    ];

    for (let i = 0; i < this.settings.aiCount; i++) {
      const angle = (Math.PI / (this.settings.aiCount + 1)) * (i + 1) - Math.PI / 2;
      const pos = {
        x: Math.sin(angle) * spawnRadius,
        y: 0,
        z: -Math.cos(angle) * spawnRadius,
      };

      const arch = botArchetypes[i % botArchetypes.length];
      const bot = new Mech(`bot_${i + 1}`, arch.name, false, pos, arch.color);
      bot.data.facing = Math.PI;
      bot.data.targetFacing = Math.PI;
      this.mechs.push(bot);

      const aiCtrl = new AIController(bot, this.settings.difficulty);
      this.aiControllers.push(aiCtrl);
    }
  }

  public update(dt: number) {
    if (this.phase === 'paused' || this.phase === 'menu') return;

    if (this.eventTextTimer > 0) {
      this.eventTextTimer -= dt;
      if (this.eventTextTimer <= 0) this.recentEventText = '';
    }

    if (this.phase === 'countdown') {
      this.updateCountdown(dt);
      return;
    }

    if (this.phase === 'battle') {
      this.stats.duration += dt;
      this.updateBattle(dt);
    } else if (this.phase === 'victory' || this.phase === 'defeat') {
      // Continue visual simulation for falling mechs / tiles
      this.grid.update(dt);
      for (const m of this.mechs) {
        m.updateMovement(dt, { x: 0, z: 0 });
      }
      if (this.threeScene) {
        this.threeScene.updateTiles(this.grid);
        this.threeScene.updateMechs(this.mechs, dt);
        this.threeScene.updateEffects(dt);
        this.threeScene.updateCamera(this.mechs, dt, this.settings.cameraShake);
      }
      // LOW-05: Emit snapshot during victory/defeat celebration
      this.emitSnapshot();
    }
  }

  private updateCountdown(dt: number) {
    this.countdownTimer -= dt;
    const currentFloor = Math.ceil(this.countdownTimer);

    if (currentFloor < this.lastCountdownFloor && currentFloor >= 1) {
      SoundManager.getInstance().playCountdownTick(false);
      this.lastCountdownFloor = currentFloor;
    }

    if (this.countdownTimer <= 0) {
      this.phase = 'battle';
      SoundManager.getInstance().playCountdownTick(true);
      this.recentEventText = 'BATTLE START!';
      this.eventTextTimer = 1.0;
    }

    // HIGH-02: Render mechs at their spawn positions during countdown
    if (this.threeScene) {
      this.threeScene.updateMechs(this.mechs, dt);
      this.threeScene.updateCamera(this.mechs, dt, 0.2);
    }
    this.emitSnapshot();
  }

  private updateBattle(dt: number) {
    const sound = SoundManager.getInstance();

    // 1. Process Player Input
    if (this.playerMech && !this.playerMech.data.eliminated && this.playerMech.data.state !== 'falling') {
      if (this.controlState.chargePressed) {
        if (this.playerMech.triggerCharge({ x: this.controlState.moveX, z: this.controlState.moveZ })) {
          sound.playChargeWindup();
        }
        this.controlState.chargePressed = false;
      }

      if (this.controlState.shieldPressed) {
        if (this.playerMech.triggerShield()) {
          sound.playShieldActivate();
        }
        this.controlState.shieldPressed = false;
      }

      if (this.controlState.stompPressed) {
        // HIGH-03: triggerStomp initiates windup; shockwave is deferred to post-windup
        if (this.playerMech.triggerStomp()) {
          sound.playClick();
        }
        this.controlState.stompPressed = false;
      }

      this.playerMech.updateCooldowns(dt);
      this.playerMech.updateMovement(dt, {
        x: this.controlState.moveX,
        z: this.controlState.moveZ,
      });
    }

    // 2. Process AI bots
    for (const ctrl of this.aiControllers) {
      const bot = ctrl.mech;
      if (!bot.data.eliminated && bot.data.state !== 'falling') {
        bot.updateCooldowns(dt);
        const botInput = ctrl.update(dt, this.mechs, this.grid);
        bot.updateMovement(dt, { x: botInput.moveX, z: botInput.moveZ });
      }
    }

    // HIGH-03: Check for completed stomp windup discharges (enforces STOMP_TUNING.windupTime)
    for (const mech of this.mechs) {
      if (mech.stompPendingDischarge && !mech.data.eliminated && mech.data.state !== 'falling') {
        mech.stompPendingDischarge = false;
        sound.playEMPStomp();
        this.handleStomp(mech);
        if (mech.data.isPlayer) {
          this.stats.stompsUsed++;
        }
      }
    }

    // 3. Resolve Collisions
    CollisionSystem.resolveMechCollisions(
      this.mechs,
      (event: CollisionEvent) => {
        if (this.threeScene) {
          this.threeScene.triggerCollisionVisuals(event);
        }

        if (event.type === 'shield_reflect') {
          sound.playShieldReflect();
          this.recentEventText = 'KINETIC REFLECT!';
          this.eventTextTimer = 1.2;
          if (event.sourceId === 'player') {
            this.stats.parriesLanded++;
          }
        } else if (event.type === 'charge_hit') {
          sound.playChargeHit();
          this.recentEventText = 'IMPACT!';
          this.eventTextTimer = 0.8;
        }
      },
      this.stats.duration
    );

    // 4. Update Hex Grid Lifecycle & HIGH-05 Dwell Decay
    const occupiedTileIds = new Set<string>();
    for (const m of this.mechs) {
      if (!m.data.eliminated && m.data.state !== 'falling' && m.data.currentTile) {
        occupiedTileIds.add(TileGrid.coordKey(m.data.currentTile));
      }
    }

    this.grid.update(
      dt,
      () => {
        sound.playTileCrack();
      },
      () => {
        sound.playTileFall();
        this.stats.tilesDestroyed++;
      },
      occupiedTileIds
    );

    // 5. Support Checks & Falling
    for (const mech of this.mechs) {
      if (mech.data.eliminated) continue;

      if (mech.data.state === 'falling') {
        // Falling in progress
        mech.updateMovement(dt, { x: 0, z: 0 });
        if (mech.data.eliminated) {
          sound.playElimination();
          if (this.threeScene) {
            this.threeScene.addCameraShake(0.6 * this.settings.cameraShake);
          }
          this.stats.eliminations++;

          // MED-02: Credit kill only to the attacker that dealt knockback within 4.0s
          const timeSincePush = this.stats.duration - mech.lastPushedTime;
          if (mech.lastPushedBy && timeSincePush <= 4.0) {
            const pusher = this.mechs.find(m => m.data.id === mech.lastPushedBy);
            if (pusher && !pusher.data.eliminated) {
              pusher.data.kills++;
            }
          }
        }
      } else {
        mech.checkSupport(this.grid, dt, () => {
          sound.playTileCrack();
        });

        if ((mech.data.state as string) === 'falling') {
          sound.playMechFall();
          this.recentEventText = `${mech.data.name} FELL!`;
          this.eventTextTimer = 1.5;
        }
      }
    }

    // 6. Check Win / Loss Condition
    this.checkMatchOutcome();

    // 7. Render Updates
    if (this.threeScene) {
      this.threeScene.updateTiles(this.grid);
      this.threeScene.updateMechs(this.mechs, dt);
      this.threeScene.updateEffects(dt);
      this.threeScene.updateCamera(this.mechs, dt, this.settings.cameraShake);
    }

    // 8. Snapshot for UI
    this.emitSnapshot();
  }

  private handleStomp(stomper: Mech) {
    if (this.threeScene) {
      this.threeScene.triggerCollisionVisuals({
        type: 'stomp_hit',
        sourceId: stomper.data.id,
        targetId: 'ground',
        position: { ...stomper.data.position },
        intensity: 1.2,
      });
    }

    // LOW-01: Exclude stomper's own tile on shockwave
    this.grid.crackRadius(
      { x: stomper.data.position.x, z: stomper.data.position.z },
      STOMP_TUNING.tileCrackRadius,
      () => SoundManager.getInstance().playTileCrack(),
      stomper.data.currentTile ?? undefined
    );

    // Apply radial knockback to other mechs
    CollisionSystem.resolveStompShockwave(stomper, this.mechs, undefined, this.stats.duration);
  }

  private checkMatchOutcome() {
    if (this.victoryTriggered) return;

    const aliveMechs = this.mechs.filter(m => !m.data.eliminated && m.data.state !== 'falling');
    const playerAlive = this.playerMech && !this.playerMech.data.eliminated && this.playerMech.data.state !== 'falling';

    if (!playerAlive) {
      // Player eliminated -> Defeat
      this.victoryTriggered = true;
      this.phase = 'defeat';
      SoundManager.getInstance().playDefeat();
      this.stats.winnerIsPlayer = false;
      const winner = aliveMechs[0];
      this.stats.winnerName = winner ? winner.data.name : 'ABYSS';
      this.emitSnapshot();
    } else if (aliveMechs.length === 1 && playerAlive) {
      // Only player remains -> Victory!
      this.victoryTriggered = true;
      this.phase = 'victory';
      SoundManager.getInstance().playVictory();
      this.stats.winnerIsPlayer = true;
      this.stats.winnerName = 'PLAYER';
      this.emitSnapshot();
    }
  }

  private emitSnapshot() {
    if (!this.snapshotCallback) return;

    const aliveCount = this.mechs.filter(m => !m.data.eliminated && m.data.state !== 'falling').length;
    let playerSnap = null;

    if (this.playerMech) {
      const tile = this.grid.getTileAtWorld(this.playerMech.data.position);
      const isDanger = tile ? tile.state === 'cracked' : true;
      const ring = TileGrid.hexDistance(TileGrid.worldToAxial(this.playerMech.data.position));
      const outermost = this.grid.getOutermostIntactRing();
      // MED-03: Dynamic edge check relative to outermost intact ring
      const nearEdge = ring >= Math.max(2, outermost - 1);

      playerSnap = {
        state: this.playerMech.data.state,
        abilities: {
          charge: {
            remaining: this.playerMech.data.abilities.charge.cooldownRemaining,
            max: this.playerMech.data.abilities.charge.cooldownMax,
            ready: this.playerMech.data.abilities.charge.cooldownRemaining <= 0,
            active: this.playerMech.data.abilities.charge.isActive,
          },
          shield: {
            remaining: this.playerMech.data.abilities.shield.cooldownRemaining,
            max: this.playerMech.data.abilities.shield.cooldownMax,
            ready: this.playerMech.data.abilities.shield.cooldownRemaining <= 0,
            active: this.playerMech.data.abilities.shield.isActive,
          },
          stomp: {
            remaining: this.playerMech.data.abilities.stomp.cooldownRemaining,
            max: this.playerMech.data.abilities.stomp.cooldownMax,
            ready: this.playerMech.data.abilities.stomp.cooldownRemaining <= 0,
            active: this.playerMech.data.abilities.stomp.isActive,
          },
        },
        onDangerTile: isDanger,
        nearEdge,
        kills: this.playerMech.data.kills,
      };
    }

    // CRIT-04: Synchronize collapse timer with ARENA_TUNING.collapseWaveInterval
    const interval = ARENA_TUNING.collapseWaveInterval;
    const timeRemaining = Math.max(0, interval - this.grid.collapseTimer);

    this.snapshotCallback({
      phase: this.phase,
      countdown: Math.max(0, Math.ceil(this.countdownTimer)),
      aliveCount,
      totalMechs: this.mechs.length,
      collapseTimer: timeRemaining,
      collapseWarning: this.grid.collapseWarningRing !== null,
      playerState: playerSnap,
    });
  }

  public setPaused(paused: boolean) {
    if (this.phase === 'battle' && paused) {
      this.phase = 'paused';
      this.emitSnapshot();
    } else if (this.phase === 'paused' && !paused) {
      this.phase = 'battle';
      this.emitSnapshot();
    }
  }

  public resetToMenu() {
    this.phase = 'menu';
    this.emitSnapshot();
  }
}
