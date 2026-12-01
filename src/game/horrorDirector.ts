import * as THREE from 'three';
import { BinauralAudioEngine } from './binauralAudio';
import { FloorSurface, ZoneId } from './types';
import { BuiltZone } from './worldBuilder';

export interface DirectorFrameOutput {
  tension: number;
  trackingTear: number;
  flash: number;
  blackout: number;
  lightsBlackout: number;
  whisperText: string | null;
  cameraNudgeYaw: number;
  cameraNudgePitch: number;
  batteryDrain: number;
  scareTriggered: boolean;
  doorSlamTriggered: boolean;
  sanityDelta: number;
  sanityWarp: number;
  blackoutTriggered: boolean;
  crucifixWarded: boolean;
}

const _toEntity = new THREE.Vector3();
const _forward = new THREE.Vector3();

export class HorrorDirector {
  private tension = 0.12;
  private nextAmbientCueTimer = 6.0;
  private nextScareWindowTimer = 34.0;
  private sightingTimer = 0;
  private sightingActive = false;
  private lampDisperseAccum = 0;
  private jumpscareTimer = 0;
  private blackoutTimer = 0;
  private lightsDropoutTimer = 0;
  private doorSlamCooldown = 14.0;
  private whisperTimer = 0;
  private whisperText: string | null = null;
  private phantomStepsRemaining = 0;
  private phantomStepTimer = 0;
  private phantomStepOffset = new THREE.Vector3();
  private stalkerRoamPos = new THREE.Vector3(8, 0, -8);
  private stalkerStepTimer = 0;
  private dripTimer = 2.5;
  private heartbeatTimer = 1.8;
  private scareLookPending = false;
  private hidingPassTimer = 0;
  private crucifixWardCooldown = 0;
  private hallucinationCueTimer = 2.8;

  public resetForZone(zoneId: ZoneId, playerPos: THREE.Vector3): void {
    this.sightingActive = false;
    this.sightingTimer = 0;
    this.lampDisperseAccum = 0;
    this.lightsDropoutTimer = 0;
    this.doorSlamCooldown = 10.0;
    this.phantomStepsRemaining = 0;
    this.hallucinationCueTimer = 2.8;
    this.nextAmbientCueTimer = 5 + Math.random() * 5;
    if (zoneId === 'basement') {
      this.stalkerRoamPos.set(10, 0, -10);
    } else if (zoneId === 'cells') {
      this.stalkerRoamPos.set(10, 0, 8);
    } else if (zoneId === 'vault') {
      this.stalkerRoamPos.set(playerPos.x, 0, playerPos.z + 10);
    }
  }

  public triggerScriptedScare(
    entity: THREE.Group,
    playerPos: THREE.Vector3,
    playerYaw: number,
    audio: BinauralAudioEngine,
    reasonWhisper?: string
  ): void {
    const dirX = -Math.sin(playerYaw);
    const dirZ = -Math.cos(playerYaw);
    entity.position.set(playerPos.x + dirX * 1.25, 0.02, playerPos.z + dirZ * 1.25);
    entity.lookAt(playerPos.x, 0.02, playerPos.z);
    entity.visible = true;

    this.sightingActive = false;
    this.lampDisperseAccum = 0;
    this.jumpscareTimer = 0.52;
    this.blackoutTimer = 0.95;
    this.lightsDropoutTimer = Math.max(this.lightsDropoutTimer, 2.2);
    this.nextScareWindowTimer = 36 + Math.random() * 28;
    this.scareLookPending = true;

    if (reasonWhisper) {
      this.whisperText = reasonWhisper;
      this.whisperTimer = 3.2;
    }

    audio.playJumpscare({
      x: entity.position.x,
      y: 1.75,
      z: entity.position.z,
    });
  }

  public spawnHallwaySighting(
    entity: THREE.Group,
    playerPos: THREE.Vector3,
    playerYaw: number,
    distance = 10.5
  ): void {
    const dirX = -Math.sin(playerYaw);
    const dirZ = -Math.cos(playerYaw);
    entity.position.set(playerPos.x + dirX * distance, 0, playerPos.z + dirZ * distance);
    entity.lookAt(playerPos.x, 0, playerPos.z);
    entity.visible = true;
    this.sightingActive = true;
    this.sightingTimer = 5.2;
    this.lampDisperseAccum = 0;
  }

  public stunStalker(entity: THREE.Group, cooldownSec = 18): boolean {
    const active = entity.visible || this.sightingActive || this.jumpscareTimer > 0;
    if (!active) return false;
    entity.visible = false;
    this.sightingActive = false;
    this.sightingTimer = 0;
    this.jumpscareTimer = 0;
    this.blackoutTimer = 0;
    this.lampDisperseAccum = 0;
    this.nextScareWindowTimer = Math.max(this.nextScareWindowTimer, cooldownSec);
    this.tension = Math.max(0.15, this.tension - 0.35);
    this.whisperText = 'Your .38 round drove the silhouette back into the dark!';
    this.whisperTimer = 3.0;
    return true;
  }

  public update(
    dt: number,
    elapsed: number,
    zone: BuiltZone,
    entity: THREE.Group,
    playerPos: THREE.Vector3,
    playerYaw: number,
    playerPitch: number,
    flashlightOn: boolean,
    nightVisionOn: boolean,
    zoomLevel: number,
    escapeActive: boolean,
    reducedFlash: boolean,
    sanity: number,
    isHiding: boolean,
    audio: BinauralAudioEngine,
    directorsPass = false,
    suppressStalkerAndScares = false,
    graveyardSafeFinale = false,
    sanityDropMult = 1.0,
    inLitRoom = false,
    heavyTorchOn = false,
    hasCrucifix = false
  ): DirectorFrameOutput {
    let trackingTear = 0.04;
    let flash = 0;
    let blackout = 0;
    let cameraNudgeYaw = 0;
    let cameraNudgePitch = 0;
    let batteryDrain = 0;
    let scareTriggered = false;
    let doorSlamTriggered = false;
    let sanityDelta = 0;
    let crucifixWarded = false;

    if (this.lightsDropoutTimer > 0) {
      this.lightsDropoutTimer = Math.max(0, this.lightsDropoutTimer - dt);
    }
    if (this.doorSlamCooldown > 0) {
      this.doorSlamCooldown = Math.max(0, this.doorSlamCooldown - dt);
    }
    if (this.crucifixWardCooldown > 0) {
      this.crucifixWardCooldown = Math.max(0, this.crucifixWardCooldown - dt);
    }

    // When Director's Pass is active, disable all hallucinations, jumpscares, and sanity collapse
    if (directorsPass) {
      this.sightingActive = false;
      this.jumpscareTimer = 0;
      this.blackoutTimer = 0;
      this.lightsDropoutTimer = 0;
      this.phantomStepsRemaining = 0;
      entity.visible = false;
      this.tension = THREE.MathUtils.damp(this.tension, 0.22, 0.5, dt);
      return {
        tension: this.tension,
        trackingTear: 0.04,
        flash: 0,
        blackout: 0,
        lightsBlackout: 1.0,
        whisperText: this.whisperText,
        cameraNudgeYaw: 0,
        cameraNudgePitch: 0,
        batteryDrain: 0,
        scareTriggered: false,
        doorSlamTriggered: false,
        sanityDelta: 100 - sanity,
        sanityWarp: 0,
        blackoutTriggered: false,
        crucifixWarded: false,
      };
    }

    // Safe psychological graveyard finale: zero entities, zero harm, zero sanity collapse
    if (graveyardSafeFinale) {
      this.sightingActive = false;
      this.jumpscareTimer = 0;
      this.blackoutTimer = 0;
      this.lightsDropoutTimer = 0;
      this.phantomStepsRemaining = 0;
      entity.visible = false;
      this.tension = THREE.MathUtils.damp(this.tension, 0.44, 0.4, dt);

      if (this.whisperTimer > 0) {
        this.whisperTimer -= dt;
        if (this.whisperTimer <= 0) this.whisperText = null;
      }

      this.nextAmbientCueTimer -= dt;
      if (this.nextAmbientCueTimer <= 0) {
        this.nextAmbientCueTimer = 5.5 + Math.random() * 6.5;
        const angle = Math.random() * Math.PI * 2;
        const r = 6.5 + Math.random() * 8.0;
        const cuePos = {
          x: playerPos.x + Math.cos(angle) * r,
          y: 0.9,
          z: playerPos.z + Math.sin(angle) * r,
        };
        const roll = Math.random();
        if (roll < 0.45) {
          audio.playSpatialCue('tomb_scratch', cuePos);
          if (Math.random() < 0.4) {
            this.whisperText = 'Faint clawing echoed from inside one of the stone tombs...';
            this.whisperTimer = 2.6;
          }
        } else if (roll < 0.8) {
          audio.playSpatialCue('distant_howl', {
            x: playerPos.x + Math.cos(angle) * 18,
            y: 2.2,
            z: playerPos.z + Math.sin(angle) * 18,
          });
        } else {
          audio.playSpatialCue('guttural_groan', cuePos);
        }
      }

      return {
        tension: this.tension,
        trackingTear: 0.05,
        flash: 0,
        blackout: 0,
        lightsBlackout: 1.0,
        whisperText: this.whisperText,
        cameraNudgeYaw: 0,
        cameraNudgePitch: 0,
        batteryDrain: 0,
        scareTriggered: false,
        doorSlamTriggered: false,
        sanityDelta: Math.min(2.5 * dt, 100 - sanity),
        sanityWarp: 0.04,
        blackoutTriggered: false,
        crucifixWarded: false,
      };
    }

    const hasHandheldLight = flashlightOn || heavyTorchOn;
    const hasLight = hasHandheldLight || inLitRoom;
    const inDark = !hasLight && !nightVisionOn;

    // 1. Tension accumulation based on zone depth, darkness, hiding, and escape state
    const zoneBase =
      zone.zoneId === 'reception'
        ? 0.30
        : zone.zoneId === 'cells'
          ? 0.38
          : zone.zoneId === 'infirmary'
            ? 0.42
            : zone.zoneId === 'second_floor'
              ? 0.50
              : zone.zoneId === 'attic'
                ? 0.56
                : zone.zoneId === 'hydrotherapy'
                  ? 0.48
                  : zone.zoneId === 'basement'
                    ? 0.62
                    : zone.zoneId === 'sewer'
                      ? 0.85
                      : 0.68;

    const darknessBoost = inDark && !isHiding ? 0.24 : 0;
    const panicBoost = sanity < 45 ? (45 - sanity) / 85 : 0;
    const targetTension = Math.min(
      1.0,
      Math.max(
        0.08,
        zoneBase +
          darknessBoost +
          panicBoost +
          (escapeActive ? 0.35 : 0) +
          (this.sightingActive ? 0.22 : 0) +
          (this.lightsDropoutTimer > 0 ? 0.14 : 0) -
          (isHiding && !hasHandheldLight ? 0.28 : 0)
      )
    );
    this.tension = THREE.MathUtils.damp(this.tension, targetTension, 0.35, dt);

    // 2. Whisper subtitle decay
    if (this.whisperTimer > 0) {
      this.whisperTimer -= dt;
      if (this.whisperTimer <= 0) {
        this.whisperText = null;
      }
    }

    // 3. Active jumpscare recovery
    if (this.jumpscareTimer > 0) {
      this.jumpscareTimer -= dt;
      trackingTear = 1.0;
      if (!reducedFlash) {
        flash = Math.sin(elapsed * 75) > 0 ? 0.85 : 0.12;
      } else {
        flash = 0.15;
      }
      if (this.scareLookPending) {
        this.scareLookPending = false;
        scareTriggered = true;
        batteryDrain = 10;
        sanityDelta -= 18 * sanityDropMult;
        cameraNudgePitch = 0.09;
        cameraNudgeYaw = (Math.random() - 0.5) * 0.16;
      }
      if (this.jumpscareTimer <= 0) {
        entity.visible = false;
      }
    } else if (this.blackoutTimer > 0) {
      this.blackoutTimer -= dt;
      blackout = Math.min(0.82, this.blackoutTimer * 0.9);
      trackingTear = 0.65 * this.blackoutTimer;
    }

    // 5. Sighting check (vanishes if player zooms in, gets close, or burns it away with the lamp)
    _forward
      .set(
        -Math.sin(playerYaw) * Math.cos(playerPitch),
        Math.sin(playerPitch),
        -Math.cos(playerYaw) * Math.cos(playerPitch)
      )
      .normalize();

    let lookingAtEntity = false;
    let entityDist = 99;

    if (entity.visible) {
      _toEntity.subVectors(entity.position, playerPos);
      entityDist = _toEntity.length();
      if (entityDist > 0.01) {
        _toEntity.normalize();
        lookingAtEntity = _forward.dot(_toEntity) > 0.85;
      }
    }

    if (this.sightingActive && entity.visible) {
      this.sightingTimer -= dt;
      if (lookingAtEntity) {
        trackingTear = Math.max(trackingTear, 0.28 + (zoomLevel > 1.2 ? 0.25 : 0));
      }

      if (hasHandheldLight && lookingAtEntity && entityDist < (heavyTorchOn ? 16.5 : 12.5)) {
        this.lampDisperseAccum += dt * (heavyTorchOn ? 1.35 : 1.0);
      } else {
        this.lampDisperseAccum = Math.max(0, this.lampDisperseAccum - dt * 0.5);
      }

      const dispersedByLamp = this.lampDisperseAccum >= 0.55;
      if (
        dispersedByLamp ||
        entityDist < 4.5 ||
        (lookingAtEntity && zoomLevel > 1.35 && this.sightingTimer < 3.6) ||
        this.sightingTimer <= 0
      ) {
        this.sightingActive = false;
        this.lampDisperseAccum = 0;
        entity.visible = false;
        trackingTear = 0.65;
        if (dispersedByLamp) {
          sanityDelta += 5.5;
          this.whisperText = heavyTorchOn
            ? 'The heavy searchlight beam burned the silhouette out of the frame.'
            : 'The halogen beam burned the silhouette out of the frame.';
          this.whisperTimer = 2.6;
        }
        audio.playSpatialCue('static_pop', {
          x: entity.position.x,
          y: 1.6,
          z: entity.position.z,
        });
      }
    }

    // 6. Sanity Drain & Recovery (Unlit areas drain sanity; illuminated rooms/lights or closed lockers recover sanity)
    if (isHiding) {
      if (!hasHandheldLight && !nightVisionOn) {
        sanityDelta += 9.5 * dt;
      } else {
        sanityDelta += 2.6 * dt;
      }
    } else {
      if (inDark) {
        const crucifixMult = hasCrucifix ? 0.5 : 1.0;
        const darkDrainRate = 3.2;
        sanityDelta -= darkDrainRate * sanityDropMult * crucifixMult * dt;
      } else if (!hasLight && nightVisionOn) {
        // IR gain lets you see in pitch darkness, but true darkness still wears down nerves slowly
        const crucifixMult = hasCrucifix ? 0.5 : 1.0;
        sanityDelta -= 0.95 * sanityDropMult * crucifixMult * dt;
      } else if (hasLight) {
        // Illuminated areas stabilize nerves and steadily recover sanity when unthreatened
        if (!entity.visible || entityDist >= 10) {
          sanityDelta += (inLitRoom ? 3.4 : hasHandheldLight ? 2.2 : 1.6) * dt;
        }
      } else if (this.tension < 0.38 && !entity.visible) {
        sanityDelta += 0.7 * dt;
      }

      if (entity.visible && entityDist < 10) {
        sanityDelta -= (10 - entityDist) * 0.48 * sanityDropMult * dt;
        if (lookingAtEntity && !this.sightingActive) {
          sanityDelta -= 2.4 * sanityDropMult * dt;
        }
      }

      if (escapeActive) {
        sanityDelta -= 1.6 * sanityDropMult * dt;
      }
    }

    // 7. Visual & Auditory Hallucination Threshold (< 25% Sanity triggers acute hallucinations)
    let sanityWarp = 0;
    if (sanity < 25) {
      const severity = (25 - sanity) / 25;
      sanityWarp = 0.36 + severity * 0.64;
      if (hasLight && !isHiding) {
        sanityWarp *= 0.58;
      }
    } else if (sanity < 45) {
      // Mild peripheral tension tremor before full hallucination onset below 25%
      sanityWarp = ((45 - sanity) / 20) * 0.14 * (hasLight ? 0.45 : 1.0);
    }

    // Heartbeat cadence scaled below 50% and spiking below 25%
    if (sanity < 55 && (!isHiding || sanity < 35)) {
      this.heartbeatTimer -= dt;
      if (this.heartbeatTimer <= 0) {
        if (sanity < 25) {
          this.heartbeatTimer = 0.74;
          audio.playHeartbeat(0.92);
        } else {
          this.heartbeatTimer = 1.48;
          audio.playHeartbeat(0.45);
        }
      }
    }

    // Visual tearing + auditory hallucinations specifically triggered below 25% Sanity
    if (sanity < 25 && !isHiding) {
      trackingTear = Math.max(
        trackingTear,
        (hasLight ? 0.12 : 0.24) + Math.abs(Math.sin(elapsed * 18)) * 0.1
      );
      this.hallucinationCueTimer -= dt;
      if (this.hallucinationCueTimer <= 0) {
        this.hallucinationCueTimer = 3.2 + Math.random() * 3.4;
        const side = Math.random() < 0.5 ? -1 : 1;
        const rightX = Math.cos(playerYaw);
        const rightZ = -Math.sin(playerYaw);
        const dirX = -Math.sin(playerYaw);
        const dirZ = -Math.cos(playerYaw);
        const cuePos = {
          x: playerPos.x + rightX * side * (1.8 + Math.random() * 1.4) - dirX * 1.2,
          y: 1.5,
          z: playerPos.z + rightZ * side * (1.8 + Math.random() * 1.4) - dirZ * 1.2,
        };
        const hRoll = Math.random();
        if (hRoll < 0.38) {
          audio.playSpatialCue('whisper', cuePos);
          this.whisperText = 'Hallucination (<25% Sanity): overlapping whispers hiss right behind your neck...';
          this.whisperTimer = 2.6;
        } else if (hRoll < 0.7) {
          audio.playSpatialCue('quiet_smile_laugh', cuePos);
          this.whisperText = 'Hallucination (<25% Sanity): muffled laughter echoes from an empty corner...';
          this.whisperTimer = 2.6;
        } else {
          audio.playSpatialCue('entity_breath', cuePos);
          if (!this.sightingActive && !suppressStalkerAndScares) {
            this.spawnHallwaySighting(entity, playerPos, playerYaw, 6.2);
            this.sightingTimer = 1.35;
          }
        }
      }
    } else {
      this.hallucinationCueTimer = 1.8;
    }

    // 8. Escape active Stalker patrol OR natural low-sanity (< 35%) manifestation in Sub-Basement
    // Continuous roaming/attacking ghost figures in the Sub-Basement are removed; ghost only stalks there if sanity drops below 35 naturally.
    const lowSanityBasementStalk = zone.zoneId === 'basement' && sanity < 35;
    if ((escapeActive || lowSanityBasementStalk) && !suppressStalkerAndScares && this.jumpscareTimer <= 0) {
      const hiddenSafe = isHiding && !hasHandheldLight;

      if (hiddenSafe) {
        // Stalker paces slowly off to the side and drifts away instead of attacking
        this.hidingPassTimer += dt;
        const orbitAngle = this.hidingPassTimer * 0.45;
        const targetX = playerPos.x + Math.cos(orbitAngle) * 5.4;
        const targetZ = playerPos.z + Math.sin(orbitAngle) * 5.4;
        const dx = targetX - this.stalkerRoamPos.x;
        const dz = targetZ - this.stalkerRoamPos.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.2) {
          this.stalkerRoamPos.x += (dx / dist) * 1.45 * dt;
          this.stalkerRoamPos.z += (dz / dist) * 1.45 * dt;
        }
        if (!this.sightingActive) {
          entity.position.set(this.stalkerRoamPos.x, 0, this.stalkerRoamPos.z);
          entity.lookAt(targetX, 0, targetZ);
          entity.visible = Math.hypot(playerPos.x - this.stalkerRoamPos.x, playerPos.z - this.stalkerRoamPos.z) < 8.5;
        }
      } else {
        this.hidingPassTimer = 0;
        const dx = playerPos.x - this.stalkerRoamPos.x;
        const dz = playerPos.z - this.stalkerRoamPos.z;
        const dist = Math.hypot(dx, dz);

        if (dist > 0.2) {
          const speed = escapeActive ? 2.75 : 1.35;
          this.stalkerRoamPos.x += (dx / dist) * speed * dt;
          this.stalkerRoamPos.z += (dz / dist) * speed * dt;
        }

        if (!this.sightingActive) {
          entity.position.set(this.stalkerRoamPos.x, 0, this.stalkerRoamPos.z);
          entity.lookAt(playerPos.x, 0, playerPos.z);
          entity.visible = dist < 12.0 || nightVisionOn;
        }

        if (dist < 6.5) {
          trackingTear = Math.max(trackingTear, (6.5 - dist) / 9.0);
        }

        if (dist < 1.65 && this.nextScareWindowTimer < 42) {
          if (hasCrucifix && this.crucifixWardCooldown <= 0) {
            crucifixWarded = true;
            this.crucifixWardCooldown = 28.0;
            entity.visible = false;
            trackingTear = Math.max(trackingTear, 0.5);
            this.whisperText = 'Your Chapel Crucifix burned cold — repelling the stalker ambush!';
            this.whisperTimer = 3.2;
            audio.playUiSound('crucifix_ward');
          } else {
            this.triggerScriptedScare(
              entity,
              playerPos,
              playerYaw,
              audio,
              'Your fractured sanity drew it back out of the dark water.'
            );
          }
          this.nextScareWindowTimer = 46 + Math.random() * 22;
          this.stalkerRoamPos.set(
            playerPos.x > 0 ? -12 : 12,
            0,
            playerPos.z > 0 ? -12 : 12
          );
        }
      }

      const stalkerDist = Math.hypot(
        playerPos.x - this.stalkerRoamPos.x,
        playerPos.z - this.stalkerRoamPos.z
      );
      this.stalkerStepTimer -= dt;
      if (this.stalkerStepTimer <= 0 && stalkerDist < 18) {
        this.stalkerStepTimer = escapeActive ? 0.39 : 0.72;
        const surf: FloorSurface = zone.zoneId === 'basement' || escapeActive ? 'water' : 'concrete';
        audio.playFootstep(
          surf,
          { x: this.stalkerRoamPos.x, y: 0.2, z: this.stalkerRoamPos.z },
          0.32
        );
      }
    } else if (
      zone.zoneId === 'basement' &&
      !suppressStalkerAndScares &&
      !this.sightingActive &&
      this.jumpscareTimer <= 0
    ) {
      // Sanity >= 35% in Sub-Basement: keep ghost entity completely hidden
      entity.visible = false;
    }

    // 8B. Articulated limb, stride, and head-twitch animation on visible Stalker entity
    if (entity.visible) {
      const torsoGroup = entity.userData.torsoGroup as THREE.Group | undefined;
      const headGroup = entity.userData.headGroup as THREE.Group | undefined;
      const leftArm = entity.userData.leftArm as THREE.Group | undefined;
      const rightArm = entity.userData.rightArm as THREE.Group | undefined;
      const leftLeg = entity.userData.leftLeg as THREE.Group | undefined;
      const rightLeg = entity.userData.rightLeg as THREE.Group | undefined;

      const isWalking =
        this.jumpscareTimer > 0 ||
        ((escapeActive || lowSanityBasementStalk) && !(isHiding && !hasHandheldLight));

      if (headGroup) {
        headGroup.rotation.z = 0.19 + Math.sin(elapsed * 22) * 0.06;
        headGroup.rotation.x = isWalking ? Math.sin(elapsed * 6.5) * 0.06 : Math.sin(elapsed * 2.1) * 0.04;
      }
      if (torsoGroup) {
        torsoGroup.rotation.z = isWalking ? Math.sin(elapsed * 3.8) * 0.06 : Math.sin(elapsed * 1.4) * 0.03;
        torsoGroup.rotation.x = isWalking ? 0.09 : 0.04;
      }
      if (leftLeg && rightLeg) {
        const stride = isWalking ? Math.sin(elapsed * 5.6) * 0.38 : 0;
        leftLeg.rotation.x = stride;
        rightLeg.rotation.x = -stride;
      }
      if (leftArm && rightArm) {
        if (this.jumpscareTimer > 0) {
          leftArm.rotation.x = -1.25 + Math.sin(elapsed * 26) * 0.14;
          rightArm.rotation.x = -1.25 - Math.sin(elapsed * 26) * 0.14;
        } else if (isWalking) {
          const armSwing = Math.sin(elapsed * 5.6) * 0.34;
          leftArm.rotation.x = -0.25 - armSwing;
          rightArm.rotation.x = -0.25 + armSwing;
        } else {
          leftArm.rotation.x = -0.14 + Math.sin(elapsed * 1.6) * 0.05;
          rightArm.rotation.x = -0.28 - Math.sin(elapsed * 1.3) * 0.05;
        }
      }
    }

    // 9. Ambient water drips in wet lower levels (omitted from CCTV Room to keep tape room eerie & chirp-free)
    if (zone.zoneId === 'hydrotherapy' || zone.zoneId === 'basement') {
      this.dripTimer -= dt;
      if (this.dripTimer <= 0) {
        this.dripTimer = 2.1 + Math.random() * 3.8;
        const angle = Math.random() * Math.PI * 2;
        const r = 3 + Math.random() * 8;
        audio.playSpatialCue('drip', {
          x: playerPos.x + Math.cos(angle) * r,
          y: 2.6,
          z: playerPos.z + Math.sin(angle) * r,
        });
      }
    } else if (zone.zoneId === 'vault' && !suppressStalkerAndScares) {
      this.dripTimer -= dt;
      if (this.dripTimer <= 0) {
        this.dripTimer = 6.5 + Math.random() * 6.0;
        const angle = Math.random() * Math.PI * 2;
        const r = 5 + Math.random() * 7;
        audio.playSpatialCue('pipe_creak', {
          x: playerPos.x + Math.cos(angle) * r,
          y: 1.8,
          z: playerPos.z + Math.sin(angle) * r,
        });
      }
    }

    // 10. Phantom footsteps behind player
    if (this.phantomStepsRemaining > 0) {
      this.phantomStepTimer -= dt;
      if (this.phantomStepTimer <= 0) {
        this.phantomStepTimer = 0.44;
        this.phantomStepsRemaining -= 1;
        const stepPos = {
          x: playerPos.x + this.phantomStepOffset.x,
          y: 0.15,
          z: playerPos.z + this.phantomStepOffset.z,
        };
        audio.playFootstep(zone.defaultSurface, stepPos, 0.3);
      }
    }

    // 11. Unpredictable Psychological Scares, Door Slams & Light Dropouts
    const cuePaceMult = sanity < 20 ? 0.52 : sanity < 45 ? 0.72 : 1.0;
    this.nextAmbientCueTimer -= dt;
    if (this.nextAmbientCueTimer <= 0 && !escapeActive && !isHiding) {
      this.nextAmbientCueTimer = (8.8 + Math.random() * 11.0 - this.tension * 3.2) * cuePaceMult;
      const roll = Math.random();
      const dirX = -Math.sin(playerYaw);
      const dirZ = -Math.cos(playerYaw);
      const rightX = Math.cos(playerYaw);
      const rightZ = -Math.sin(playerYaw);
      const earSide = Math.random() < 0.5 ? -1 : 1;

      // Occasional sudden door slam behind the player in indoor wards
      let slammed = false;
      if (
        roll < 0.18 &&
        this.doorSlamCooldown <= 0 &&
        this.tension > 0.36
      ) {
        for (const door of zone.swingingDoors) {
          if (!door.locked && door.isOpen) {
            const distToDoor = playerPos.distanceTo(door.worldPos);
            _toEntity.subVectors(door.worldPos, playerPos).normalize();
            if (distToDoor > 2.6 && distToDoor < 9.5 && _forward.dot(_toEntity) < 0.25) {
              door.isOpen = false;
              door.targetAngle = 0;
              door.collider.active = true;
              door.interactable.subLabel = 'Open Door';
              this.doorSlamCooldown = 22.0;
              doorSlamTriggered = true;
              slammed = true;
              trackingTear = Math.max(trackingTear, 0.48);
              audio.playDoorCreak(door.worldPos, false);
              audio.playSpatialCue('knock', {
                x: door.worldPos.x,
                y: 1.4,
                z: door.worldPos.z,
              });
              this.whisperText = 'A door slammed shut down the corridor behind you.';
              this.whisperTimer = 2.6;
              break;
            }
          }
        }
      }

      if (!slammed) {
        if (roll < 0.34 || (sanity < 45 && roll < 0.48)) {
          // Scary tactile floorboard creaks, metallic scrapes, or close guttural groans in the dark
          const pick = Math.random();
          const useWoodCreak =
            (zone.zoneId === 'reception' || zone.zoneId === 'infirmary') &&
            pick < 0.45;
          const cue: 'floorboard_creak' | 'metal_scrape' | 'guttural_groan' = useWoodCreak
            ? 'floorboard_creak'
            : pick < 0.72
              ? 'metal_scrape'
              : 'guttural_groan';
          const cuePos = {
            x: playerPos.x - dirX * (1.2 + Math.random() * 1.8) + rightX * earSide * (0.9 + Math.random() * 1.4),
            y: cue === 'floorboard_creak' ? 0.15 : 1.45,
            z: playerPos.z - dirZ * (1.2 + Math.random() * 1.8) + rightZ * earSide * (0.9 + Math.random() * 1.4),
          };
          audio.playSpatialCue(cue, cuePos);
          if (Math.random() < 0.32) {
            this.whisperText =
              cue === 'floorboard_creak'
                ? 'A floorboard creaked under weight just behind you...'
                : cue === 'metal_scrape'
                  ? 'Something dragged cold metal across the corridor wall...'
                  : 'A low guttural groan rumbled from the dark behind you...';
            this.whisperTimer = 2.4;
          }
          trackingTear = Math.max(trackingTear, 0.28);
        } else if (roll < 0.52) {
          this.phantomStepsRemaining = 5;
          this.phantomStepTimer = 0.05;
          this.phantomStepOffset.set(
            -dirX * 2.1 + rightX * earSide * 0.45,
            0,
            -dirZ * 2.1 + rightZ * earSide * 0.45
          );
        } else if (roll < 0.68) {
          // Brief ceiling-bulb dropout blackout in the ward
          this.lightsDropoutTimer = 2.4;
          audio.playSpatialCue('static_pop', {
            x: playerPos.x + dirX * 2.5,
            y: 2.8,
            z: playerPos.z + dirZ * 2.5,
          });
          trackingTear = Math.max(trackingTear, 0.35);
        } else if (
          roll < 0.72 &&
          (zone.zoneId === 'infirmary' ||
            zone.zoneId === 'reception' ||
            zone.zoneId === 'cells' ||
            zone.zoneId === 'hydrotherapy' ||
            zone.zoneId === 'basement')
        ) {
          // Barely-audible smiling/chuckle audio emanating from behind curtains, bars, beds, or dark corners
          audio.playSpatialCue('quiet_smile_laugh', {
            x: playerPos.x + rightX * earSide * (2.6 + Math.random() * 3.2) + dirX * (Math.random() * 2.4 - 0.8),
            y: zone.zoneId === 'infirmary' ? 0.55 : 1.1,
            z: playerPos.z + rightZ * earSide * (2.6 + Math.random() * 3.2) + dirZ * (Math.random() * 2.4 - 0.8),
          });
          if (Math.random() < 0.35) {
            this.whisperText = 'Faint suppressed smiling drifted from behind the dark corner...';
            this.whisperTimer = 2.4;
          }
        } else if (roll < 0.84) {
          const cue =
            zone.zoneId === 'basement' || zone.zoneId === 'hydrotherapy' ? 'pipe_creak' : 'knock';
          audio.playSpatialCue(cue, {
            x: playerPos.x + rightX * earSide * 6.5 + dirX * 2.5,
            y: 1.7,
            z: playerPos.z + rightZ * earSide * 6.5 + dirZ * 2.5,
          });
        } else if (
          roll < 0.94 &&
          !this.sightingActive &&
          !suppressStalkerAndScares &&
          zone.zoneId !== 'sewer' &&
          (zone.zoneId !== 'basement' || sanity < 35) &&
          !hasLight
        ) {
          // Subtle peripheral corner shadow glimpses only (in Sub-Basement, strictly gated below 35% sanity)
          const dist = sanity < 20 ? 7.0 : 10.5;
          this.spawnHallwaySighting(entity, playerPos, playerYaw, dist);
          this.sightingTimer = 2.1;
          audio.playSpatialCue('guttural_groan', {
            x: entity.position.x,
            y: 1.65,
            z: entity.position.z,
          });
        } else if (zone.displaceableProps.length > 0) {
          for (const prop of zone.displaceableProps) {
            _toEntity.subVectors(prop.position, playerPos).normalize();
            if (_forward.dot(_toEntity) < -0.2) {
              prop.rotation.y += (Math.random() > 0.5 ? 1 : -1) * 0.85;
              audio.playSpatialCue('metal_scrape', {
                x: prop.position.x,
                y: 0.6,
                z: prop.position.z,
              });
              break;
            }
          }
        }
      }
    }

    // 12. Rare unpredictable high-tension jumpscare spike (suppressed inside lockers, climax/sewer, and Sub-Basement unless sanity < 35%)
    if (
      !isHiding &&
      !suppressStalkerAndScares &&
      zone.zoneId !== 'sewer' &&
      (zone.zoneId !== 'basement' || sanity < 35)
    ) {
      this.nextScareWindowTimer -= dt * (0.75 + this.tension * 0.85);
      if (
        this.nextScareWindowTimer <= 0 &&
        this.tension > 0.50 &&
        !escapeActive
      ) {
        if (hasCrucifix && this.crucifixWardCooldown <= 0) {
          crucifixWarded = true;
          this.crucifixWardCooldown = 28.0;
          this.nextScareWindowTimer = 40 + Math.random() * 24;
          entity.visible = false;
          trackingTear = Math.max(trackingTear, 0.45);
          this.whisperText = 'Your Chapel Crucifix burned cold — repelling an unseen ambush!';
          this.whisperTimer = 3.2;
          audio.playUiSound('crucifix_ward');
        } else {
          this.triggerScriptedScare(entity, playerPos, playerYaw, audio);
        }
      }
    }

    const blackoutTriggered = sanity + sanityDelta <= 0;

    return {
      tension: this.tension,
      trackingTear,
      flash,
      blackout,
      lightsBlackout: this.lightsDropoutTimer > 0 ? 0.1 : 1.0,
      whisperText: this.whisperText,
      cameraNudgeYaw,
      cameraNudgePitch,
      batteryDrain,
      scareTriggered,
      doorSlamTriggered,
      sanityDelta,
      sanityWarp,
      blackoutTriggered,
      crucifixWarded,
    };
  }
}
