import { _decorator, Color, Material, Node, sp, SpriteFrame, Tween, tween, UITransform, Vec2, Vec3 } from 'cc';
import BaseModel from 'db://assets/script/Base/BaseModel';
import ResMgr, { BundleType } from 'db://assets/script/Message/ResMgr';
import { PawnMsgType } from './GameMsgEnum';
import { ObjectPool } from 'db://assets/script/Message/ObjectPool';
import { Game_FenBao1_Type } from 'db://assets/script/Message/UIEnum';
import { bulletitem, BulletHitResult } from './bulletitem';
import { effectitem } from './effectitem';
import { ZD_Effect_Url } from './GameModel';
import type { MyPawn } from './GameModel';
import { LoginData, LoginJsonData } from 'db://assets/login/script/LoginData';
const { ccclass } = _decorator;

export enum PawnZType {
  /** 刀兵 */
  dao = 0,
  /** 盾兵 */
  dunpai = 1,
  /** 骑兵 */
  qi = 2,
  /** 弓兵 */
  gong = 3,
  /** 刺客 */
  cike = 4,
}
export enum PawnCampType {
  /** 我 */
  my = 0,
  /** 敌人 */
  diren = 1,
}

export enum PawnAttackType {
  /** 近战 */
  melee = 0,
  /** 远程 */
  remote = 1,
}

/** 战斗单位状态 */
export enum UnitState {
  Idle = 0,
  Moving = 1,
  Attacking = 2,
  Dead = 3,
}

/**
 * 兵种动画播放名称
 */
export enum PawnAttackNamneType {
  /**攻击 */
  gongji = "attack",
  /**攻击(敌方) */
  gongji_df = "attack2",
  /**待机 */
  daiji = "idle",
  /**移动 */
  move = "walk",
  /**敌方(敌方) */
  move_df = "walk2"
}

const PAWN_HERO_ID_BY_TYPE: Record<number, number> = {
  0: 1,
  1: 4,
  2: 3,
  3: 2,
  4: 24,
};
const PAWN_FLASH_FRAME_COUNT = 2;
const PAWN_EFFECT_MATERIAL_URL = 'game/material/PawnSpineEffect';

@ccclass('PawnModel')
export class PawnModel extends BaseModel {
  private pawnViews = new Map<MyPawn, PawnViewRuntime>();
  private remoteBullets: RemoteBulletRuntime[] = [];
  private deathEffects: DeathEffectRuntime[] = [];
  private remoteAttackParent: Node | null = null;

  /**所有小兵英雄数据 */
  private pawnheroData: Record<number, PawnHeroData> = {};
  /**所有子弹数据 */
  private bullteData: Record<number, BullteData> = {};

  /** 初始化小兵与子弹配置数据 */
  public initData(): void {
    this.initPawnHero();
    this.initBullet();
  }

  /** 初始化小兵配置数据 */
  public initPawnHero(): void {
    if (Object.keys(this.pawnheroData).length > 0) return;
    const heroData = LoginData.Self.GetJsonData<PawnHeroData[]>(LoginJsonData.hero);
    if (!heroData) return;
    for (let i = 0; i < heroData.length; i++) {
      const data = heroData[i];
      this.pawnheroData[data.hero_id] = data;
    }
  }

  /** 初始化子弹配置数据 */
  public initBullet(): void {
    if (Object.keys(this.bullteData).length > 0) return;
    const bulletData = LoginData.Self.GetJsonData<BullteData[]>(LoginJsonData.bullet);
    if (!bulletData) return;
    for (let i = 0; i < bulletData.length; i++) {
      const data = bulletData[i];
      this.bullteData[data.bullet_id] = data;
    }
  }

  /** 指定远程攻击子弹的父节点（UIGame/center/map/YCTX）。 */
  public setRemoteAttackParent(parent: Node | null): void {
    this.remoteAttackParent = parent;
  }

  /** 加载普通兵种 Spine 数据，路径固定为 spine/xiaobing。 */
  public loadPawnSkeleton(spineName: string, callback: (data: sp.SkeletonData) => void): void {
    ResMgr.fenbaoLoad_Spine('game/spine/xiaobing/' + spineName, (success: boolean, data: sp.SkeletonData) => {
      if (success) callback(data);
    }, BundleType.fenbao1);
  }

  /** 加载远程攻击子弹 Spine 数据，路径固定为 spine/RemoteAttack。 */
  public loadRemoteBulletSkeleton(bulletId: string, callback: (data: sp.SkeletonData | null) => void): void {
    ResMgr.fenbaoLoad_Spine('game/spine/RemoteAttack/' + bulletId, (success: boolean, data: sp.SkeletonData) => {
      callback(success ? data : null);
    }, BundleType.fenbao1);
  }

  /**
   * 加载小兵image
   * @param url 
   * @param cb 
   */
  public async loadBingIamge(url: string, cb: Function) {
    await ResMgr.fenbaoLoad_Image("game/image/bing/" + url, (issuess: boolean, imge: SpriteFrame) => {
      if (issuess) {
        cb && cb(imge);
      }
    }, BundleType.fenbao1)
  }

  /** 战斗单元视图只负责绑定 Skeleton，资源加载与效果均由 PawnModel 管理。 */
  public bindPawnView(pawn: MyPawn, skeleton: sp.Skeleton, spineName: string): void {
    const runtime: PawnViewRuntime = {
      pawn,
      skeleton,
      spineName,
      spineLoaded: false,
      currentAnimation: null,
      effectMaterial: null,
      materialTemplate: null,
      flashRemainingFrames: 0,
      flashPending: false,
      attackPlaying: false,
      attackHit: false,
      attackTarget: null,
      attackFoes: [],
    };
    this.pawnViews.set(pawn, runtime);
    this.loadPawnSkeleton(spineName, (data: sp.SkeletonData) => {
      if (!skeleton.isValid || this.pawnViews.get(pawn) !== runtime) {
        ResMgr.fenbaorelease_Spine('xiaobing/' + spineName, BundleType.fenbao1);
        return;
      }
      skeleton.skeletonData = data;
      runtime.spineLoaded = true;
      const initialAnimation = pawn.state === UnitState.Moving ? this.getPawnMoveAnimation(pawn) : PawnAttackNamneType.daiji;
      this.playPawnAnimation(pawn, initialAnimation, true);
      this.applyPawnEffect(runtime);
    });
  }

  /**
   * 为单个 sp.Skeleton 创建独立材质实例并挂载红色描边、白色闪烁效果。
   * 返回值必须由调用方在对象销毁时传给 releaseSpineEffect。
   */
  public applySpineEffect(
    skeleton: sp.Skeleton,
    materialTemplate: Material,
    outlineColor: Color = new Color(255, 0, 0, 255),
    outlineScale: number = 1.035,
    outlineCenter: Vec2 = new Vec2(0, 0),
    flashColor: Color = new Color(255, 255, 255, 255),
    flashIntensity: number = 0,
  ): SpineEffectMaterial {
    const material = new Material();
    material.copy(materialTemplate);
    this.setSpineOutline(material, outlineColor, outlineScale, outlineCenter);
    this.setSpineFlash(material, flashColor, flashIntensity);
    skeleton.customMaterial = material;
    const instance: Material = skeleton.customMaterialInstance!;
    return { material, instance };
  }

  /**
   * 为仅需要描边的 sp.Skeleton 挂载独立材质副本。
   * 不访问 customMaterialInstance，避免对象池复用时复用已释放的材质实例。
   */
  public applySpineOutline(
    skeleton: sp.Skeleton,
    materialTemplate: Material,
    outlineColor: Color = new Color(255, 0, 0, 255),
    outlineScale: number = 1.035,
    outlineCenter: Vec2 = new Vec2(0, 0),
  ): Material {
    const material = new Material();
    material.copy(materialTemplate);
    this.setSpineOutline(material, outlineColor, outlineScale, outlineCenter);
    skeleton.customMaterial = material;
    return material;
  }

  /** 解除仅描边材质并销毁材质副本。 */
  public releaseSpineOutline(skeleton: sp.Skeleton, material: Material): void {
    if (skeleton.isValid) skeleton.customMaterial = null;
    if (material.isValid) material.destroy();
  }

  /** 设置红色描边颜色、外扩比例和缩放中心。 */
  public setSpineOutline(
    material: Material,
    outlineColor: Color = new Color(255, 0, 0, 255),
    outlineScale: number = 1.035,
    outlineCenter: Vec2 = new Vec2(0, 0),
  ): void {
    material.setProperty('outlineColor', outlineColor, 0);
    material.setProperty('outlineScale', outlineScale, 0);
    material.setProperty('outlineCenter', outlineCenter, 0);
  }

  /** 设置白色闪烁颜色和强度。 */
  public setSpineFlash(
    material: Material,
    flashColor: Color = new Color(255, 255, 255, 255),
    flashIntensity: number = 1,
  ): void {
    material.setProperty('flashColor', flashColor, 1);
    material.setProperty('flashIntensity', flashIntensity, 1);
  }

  /** 解除 Skeleton 的自定义材质并释放独立材质实例。 */
  public releaseSpineEffect(skeleton: sp.Skeleton, effectMaterial: SpineEffectMaterial): void {
    if (skeleton.isValid) skeleton.customMaterial = null;
    if (effectMaterial.instance.isValid) effectMaterial.instance.destroy();
    if (effectMaterial.material.isValid) effectMaterial.material.destroy();
  }

  /** 为战斗单位加载闪烁材质；敌方启用红色描边，我方仅保留闪烁。 */
  private applyPawnEffect(runtime: PawnViewRuntime): void {
    ResMgr.fenbaoLoad_Material(PAWN_EFFECT_MATERIAL_URL, (success: boolean, material: Material) => {
      if (!success || !runtime.skeleton.isValid || this.pawnViews.get(runtime.pawn) !== runtime) {
        console.warn('[PawnFlash] material load failed type=' + runtime.pawn.type + ' success=' + success + ' skeletonValid=' + runtime.skeleton.isValid + ' runtimeValid=' + (this.pawnViews.get(runtime.pawn) === runtime));
        if (success) material.decRef();
        return;
      }
      runtime.materialTemplate = material;
      const outlineColor = runtime.pawn.camp === PawnCampType.diren
        ? new Color(255, 0, 0, 255)
        : new Color(255, 0, 0, 0);
      const effectMaterial = this.applySpineEffect(runtime.skeleton, material, outlineColor);
      runtime.effectMaterial = effectMaterial;
      if (runtime.flashPending) {
        runtime.flashPending = false;
        this.setSpineFlash(effectMaterial.instance);
      }
    }, BundleType.fenbao1);
  }

  /** 战斗单位受击时触发一次白色闪烁。 */
  public playPawnHitEffect(pawn: MyPawn): void {
    const runtime = this.pawnViews.get(pawn);
    if (!runtime) {
      console.warn('[PawnFlash] runtime missing type=' + pawn.type);
      return;
    }
    runtime.flashRemainingFrames = PAWN_FLASH_FRAME_COUNT;
    if (runtime.effectMaterial) {
      this.setSpineFlash(runtime.effectMaterial.instance);
    } else {
      runtime.flashPending = true;
    }
  }

  /** 每帧推进敌人的白色闪烁效果。 */
  public update(_dt: number): void {
    this.pawnViews.forEach((runtime: PawnViewRuntime) => {
      if (runtime.flashRemainingFrames <= 0 || !runtime.effectMaterial) return;
      runtime.flashRemainingFrames -= 1;
      if (runtime.flashRemainingFrames <= 0) {
        runtime.effectMaterial.instance.setProperty('flashIntensity', 0, 1);
      }
    });
  }

  /** 解绑视图并释放 Spine 与材质资源。 */
  public unbindPawnView(pawn: MyPawn): void {
    const runtime = this.pawnViews.get(pawn);
    if (!runtime) return;
    this.pawnViews.delete(pawn);
    if (runtime.spineLoaded) ResMgr.fenbaorelease_Spine('xiaobing/' + runtime.spineName, BundleType.fenbao1);
    if (runtime.effectMaterial) {
      this.releaseSpineEffect(runtime.skeleton, runtime.effectMaterial);
    }
    if (runtime.materialTemplate) runtime.materialTemplate.decRef();
  }

  /** 播放指定兵种动画。 */
  public playPawnAnimation(pawn: MyPawn, animationName: PawnAttackNamneType, loop: boolean = true): void {
    const runtime = this.pawnViews.get(pawn);
    if (!runtime || !runtime.spineLoaded || !runtime.skeleton.isValid || runtime.attackPlaying) return;
    if (runtime.currentAnimation === animationName) return;
    runtime.currentAnimation = animationName;
    runtime.skeleton.setAnimation(0, animationName, loop);
  }

  /** 根据阵营选择移动动画。 */
  private getPawnMoveAnimation(pawn: MyPawn): PawnAttackNamneType {
    return pawn.camp === PawnCampType.diren ? PawnAttackNamneType.move_df : PawnAttackNamneType.move;
  }

  /** 根据阵营选择攻击动画。 */
  private getPawnAttackAnimation(pawn: MyPawn): PawnAttackNamneType {
    return pawn.camp === PawnCampType.diren ? PawnAttackNamneType.gongji_df : PawnAttackNamneType.gongji;
  }

  /** 外部显示层：播放移动动画。 */
  public playPawnMove(pawn: MyPawn): void {
    this.playPawnAnimation(pawn, this.getPawnMoveAnimation(pawn), true);
  }

  /** 外部显示层：播放待机动画。 */
  public playPawnIdle(pawn: MyPawn): void {
    this.playPawnAnimation(pawn, PawnAttackNamneType.daiji, true);
  }

  /** 播放攻击动画；远程在动画开始时发射子弹，近战由轨道事件或完成帧结算一次。 */
  public playPawnAttack(pawn: MyPawn, target: MyPawn, foes: MyPawn[]): boolean {
    const runtime = this.pawnViews.get(pawn);
    if (!runtime || !runtime.spineLoaded || !runtime.skeleton.isValid || runtime.attackPlaying) return false;
    runtime.attackPlaying = true;
    runtime.attackHit = false;
    runtime.attackTarget = target;
    runtime.attackFoes = foes;
    const attackAnimation = this.getPawnAttackAnimation(pawn);
    runtime.currentAnimation = attackAnimation;
    const entry = runtime.skeleton.setAnimation(0, attackAnimation, false);
    if (!entry) {
      runtime.attackPlaying = false;
      runtime.currentAnimation = null;
      return false;
    }

    if (runtime.pawn.attackType === PawnAttackType.remote) {
      runtime.attackHit = true;
      this.resolvePawnAttack(runtime.pawn, runtime.attackTarget, runtime.attackFoes);
    }

    runtime.skeleton.setTrackEventListener(entry, () => {
      if (runtime.attackHit || !runtime.pawn.alive) return;
      runtime.attackHit = true;
      this.resolvePawnAttack(runtime.pawn, runtime.attackTarget, runtime.attackFoes);
    });
    runtime.skeleton.setTrackCompleteListener(entry, () => {
      if (!runtime.attackHit && runtime.pawn.alive) {
        runtime.attackHit = true;
        this.resolvePawnAttack(runtime.pawn, runtime.attackTarget, runtime.attackFoes);
      }
      runtime.attackPlaying = false;
      runtime.attackTarget = null;
      runtime.attackFoes = [];
      runtime.currentAnimation = null;
      if (runtime.pawn.alive) this.playPawnIdle(runtime.pawn);
    });
    return true;
  }

  /** 单个战斗单位的移动/待机/攻击决策。 */
  public stepPawn(pawn: MyPawn, foes: MyPawn[], dt: number, mapWidth: number, mapHeight: number): void {
    if (!pawn.alive) return;
    const runtime = this.pawnViews.get(pawn);
    if (runtime && runtime.attackPlaying) {
      pawn.atkCd = Math.max(0, pawn.atkCd - dt);
      return;
    }
    const target = this.findNearestEnemy(pawn, foes);
    if (!target) {
      pawn.target = null;
      pawn.state = UnitState.Idle;
      this.playPawnIdle(pawn);
      return;
    }
    pawn.target = target;
    const distance = Vec3.distance(pawn.pos, target.pos);
    if (distance <= pawn.atkRange + pawn.radius + target.radius) {
      pawn.state = UnitState.Attacking;
      pawn.atkCd = Math.max(0, pawn.atkCd - dt);
      if (pawn.atkCd <= 0 && this.playPawnAttack(pawn, target, foes)) pawn.atkCd = pawn.atkInterval;
      return;
    }
    pawn.state = UnitState.Moving;
    this.playPawnMove(pawn);
    this.movePawn(pawn, target, dt, mapWidth, mapHeight);
  }

  /** 朝目标移动一步，碰撞解重叠仍由 GameModel 战场层处理。 */
  private movePawn(pawn: MyPawn, target: MyPawn, dt: number, mapWidth: number, mapHeight: number): void {
    const direction = target.pos.clone().subtract(pawn.pos);
    const distance = direction.length();
    if (distance <= 0.001) return;
    direction.multiplyScalar(1 / distance);
    const step = pawn.moveSpeed * dt;
    const next = pawn.pos.clone().add(direction.multiplyScalar(step));
    const halfWidth = mapWidth / 2 - pawn.radius;
    const halfHeight = mapHeight / 2 - pawn.radius;
    next.x = Math.max(-halfWidth, Math.min(halfWidth, next.x));
    next.y = Math.max(-halfHeight, Math.min(halfHeight, next.y));
    pawn.pos.set(next);
  }

  /** 最近敌方小兵。 */
  private findNearestEnemy(pawn: MyPawn, enemies: MyPawn[]): MyPawn | null {
    let best: MyPawn | null = null;
    let bestDistance = Infinity;
    for (const enemy of enemies) {
      if (!enemy.alive) continue;
      const distance = Vec3.distance(pawn.pos, enemy.pos);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = enemy;
      }
    }
    return best;
  }

  /** 攻击动作触发后按攻击方式结算近战伤害或发射远程子弹。 */
  private resolvePawnAttack(attacker: MyPawn, target: MyPawn | null, foes: MyPawn[]): void {
    if (!attacker.alive || !target || !target.alive) return;
    if (attacker.attackType === PawnAttackType.remote) {
      this.launchRemoteBullet(attacker, target, foes);
      return;
    }
    this.applyDamage(attacker, target);
  }

  /** 攻击与死亡结算统一在 PawnModel 内完成。 */
  public applyDamage(attacker: MyPawn, victim: MyPawn, emitHitEvent: boolean = true): boolean {
    if (!victim.alive) return false;
    victim.hp -= attacker.atk;
    if (emitHitEvent && victim.view) victim.view.emit(PawnMsgType.hit, victim);
    if (victim.hp > 0) {
      if (victim.view) victim.view.emit(PawnMsgType.hp, victim);
      return false;
    }
    victim.hp = 0;
    victim.alive = false;
    victim.state = UnitState.Dead;
    if (victim.view) {
      victim.view.emit(PawnMsgType.hp, victim);
      victim.view.emit(PawnMsgType.dead, victim);
    }
    return true;
  }

  /** 播放死亡收缩并生成通用死亡特效，特效结束后回收到对象池。 */
  public playPawnDeath(pawn: MyPawn): void {
    const view = pawn.view;
    if (!view || !view.isValid) return;
    const effectParent = view.parent;
    if (effectParent && effectParent.isValid) {
      const effectPosition = view.position.clone();
      ObjectPool.Self().acquire(Game_FenBao1_Type.effectitem, (node: Node) => {
        if (!effectParent.isValid) {
          ObjectPool.Self().release(Game_FenBao1_Type.effectitem, node);
          return;
        }
        const effect = node.getComponent(effectitem);
        if (!effect) {
          console.error('[PawnModel] effectitem 组件缺失');
          ObjectPool.Self().release(Game_FenBao1_Type.effectitem, node);
          return;
        }
        node.parent = effectParent;
        node.layer = effectParent.layer;
        node.setPosition(effectPosition);
        const runtime: DeathEffectRuntime = { node, effect, finished: false };
        this.deathEffects.push(runtime);
        effect.play(ZD_Effect_Url.siwang, () => this.finishDeathEffect(runtime));
      });
    }
    tween(view).to(0.25, { scale: new Vec3(0, 0, 0) }).call(() => {
      if (view.isValid) view.destroy();
    }).start();
  }

  /** 从对象池获取 bulletitem，并让其在到达终点后检测圆形范围碰撞。 */
  private launchRemoteBullet(attacker: MyPawn, target: MyPawn, foes: MyPawn[]): void {
    const parent = this.remoteAttackParent;
    const bulletId = attacker.remoteBulletId;
    if (!parent || !parent.isValid || !bulletId) return;
    const start = attacker.pos.clone();
    const end = target.pos.clone();

    ObjectPool.Self().acquire(Game_FenBao1_Type.bulletitem, (node: Node) => {
      if (!parent.isValid || this.remoteAttackParent !== parent) {
        ObjectPool.Self().release(Game_FenBao1_Type.bulletitem, node);
        return;
      }
      const bullet = node.getComponent(bulletitem);
      if (!bullet) {
        console.error('[PawnModel] bulletitem 组件缺失');
        ObjectPool.Self().release(Game_FenBao1_Type.bulletitem, node);
        return;
      }

      node.parent = parent;
      node.layer = parent.layer;
      const runtime: RemoteBulletRuntime = {
        node,
        bullet,
        attacker,
        finished: false,
      };
      this.remoteBullets.push(runtime);
      bullet.configureCombat(
        foes,
        (result: BulletHitResult) => this.resolveRemoteBulletHit(runtime, result),
        () => this.finishRemoteBullet(runtime),
      );
      bullet.init(attacker.camp, bulletId, start, end);
    });
  }

  /** 子弹碰撞成功后统一结算伤害，并播放 PawnModel 的受击闪烁材质。 */
  private resolveRemoteBulletHit(runtime: RemoteBulletRuntime, result: BulletHitResult): void {
    if (runtime.finished) return;
    for (const foe of result.targets) {
      if (!foe.alive) continue;
      this.applyDamage(runtime.attacker, foe, false);
      this.playPawnHitEffect(foe);
    }
    this.finishRemoteBullet(runtime);
  }

  /** 结束并将远程子弹退回对象池。 */
  private finishRemoteBullet(runtime: RemoteBulletRuntime): void {
    if (runtime.finished) return;
    runtime.finished = true;
    const index = this.remoteBullets.indexOf(runtime);
    if (index >= 0) this.remoteBullets.splice(index, 1);
    if (runtime.node.isValid) {
      runtime.bullet.resetBullet();
      ObjectPool.Self().release(Game_FenBao1_Type.bulletitem, runtime.node);
    }
  }

  /** 死亡特效播放完成或界面关闭时释放节点。 */
  private finishDeathEffect(runtime: DeathEffectRuntime): void {
    if (runtime.finished) return;
    runtime.finished = true;
    const index = this.deathEffects.indexOf(runtime);
    if (index >= 0) this.deathEffects.splice(index, 1);
    if (runtime.node.isValid) {
      runtime.effect.resetEffect();
      ObjectPool.Self().release(Game_FenBao1_Type.effectitem, runtime.node);
    }
  }

  /** 界面关闭时停止并释放所有仍在飞行的远程子弹与死亡特效。 */
  public clearCombatEffects(): void {
    const bullets = this.remoteBullets.slice();
    for (const bullet of bullets) this.finishRemoteBullet(bullet);
    const effects = this.deathEffects.slice();
    for (const effect of effects) this.finishDeathEffect(effect);
  }

  /** 同步所有存活战斗单元的显示坐标。 */
  public syncPawnViews(units: MyPawn[]): void {
    for (const unit of units) {
      if (!unit.alive || !unit.view || !unit.view.isValid) continue;
      unit.view.setPosition(unit.pos.x, unit.pos.y, 0);
    }
  }

  /**
     * 获取对应小兵英雄数据
     * @param id 下标
     */
  public getPawnHeroDataData(type: number): PawnHeroData | null {
    const heroId = PAWN_HERO_ID_BY_TYPE[type];
    if (heroId === undefined) return null;
    return this.pawnheroData[heroId] || null;
  }

  /**
     * 获取对应子弹数据
     * @param id 下标
     */
  public getBulletDataData(bulletId: number): BullteData | null {
    return this.bullteData[bulletId] || null;
  }
}

export interface SpineEffectMaterial {
  material: Material;
  instance: Material;
}

interface PawnViewRuntime {
  pawn: MyPawn;
  skeleton: sp.Skeleton;
  spineName: string;
  spineLoaded: boolean;
  currentAnimation: PawnAttackNamneType | null;
  effectMaterial: SpineEffectMaterial | null;
  materialTemplate: Material | null;

  flashRemainingFrames: number;
  flashPending: boolean;
  attackPlaying: boolean;
  attackHit: boolean;
  attackTarget: MyPawn | null;
  attackFoes: MyPawn[];
}

interface RemoteBulletRuntime {
  node: Node;
  bullet: bulletitem;
  attacker: MyPawn;
  finished: boolean;
}

interface DeathEffectRuntime {
  node: Node;
  effect: effectitem;
  finished: boolean;
}

/** 战斗单位的视图显示数据 */
export interface PawnData {
  type: number;
  hpval: string;
  attackval: string;
  attactRange: number;
  movespeed: number;
  camp: number;
  curhpval: string;
  x: number;
  y: number;
  level: number;
}

/**小兵英雄数据 */
export interface PawnHeroData {
  /**英雄编号 */
  hero_id: number,
  /**名称 */
  name: string,
  /**单体生命值 */
  hp: number,
  /**单体生命值加成 */
  hp_bonus: number,
  /**单体攻击力 */
  attack: number,
  /**单体攻击力加成 */
  attack_bonus: number,
  /**移速（像素/秒） */
  move_speed_px_s: number,
  /**移速加成 */
  move_speed_px_s_bonus: number,
  /**近战攻速（次/秒） */
  attack_rate_s: number,
  /**攻速加成 */
  attack_rate_s_bonus: number,
  /**攻击范围（像素） */
  attack_range_px: number,
  /**攻击范围加成 */
  attack_range_px_bonus: number,
  /**英雄比例 */
  hero_scale: number,
  /**初始开放（1是0否） */
  initially_unlocked: number,
  /**解锁所需碎片 */
  unlock_fragments: number,
  /**英雄品阶类型 */
  tier: number,
  /**品阶说明 */
  tier_name: string,
  /**英雄描述 */
  hero_description: string,
  /**英雄攻击类型（1近战2远程） */
  attack_tier: number,
  /**子弹编号【KEY】 */
  bullet_id: number;
  /**图片地址 */
  img: string;
  /**谷歌动画地址 */
  spinename: string;
}

/**子弹数据 */
export interface BullteData {
  /**子弹编号 */
  bullet_id: number,
  /**子弹名称 */
  bullet_name: string,
  /**关联英雄id */
  hero_id: number,
  /**关联英雄名称 */
  hero_name: string,
  /**弹道类型(1直线2抛射3穿透4追踪) */
  bullet_type: number,
  /**基础伤害 */
  base_damage: number,
  /**飞行速度(像素/秒) */
  fly_speed: number,
  /**单次发射数量 */
  proj_count: number,
  /**攻击目标上限 */
  max_targets: number,
  /**溅射范围(像素) */
  splash_radius: number,
  /**溅射伤害系数(%) */
  splash_dmg_pct: number,
  /**穿透目标数 */
  pierce_count: number,
  /**特性编号(见图鉴) */
  effect_type: number,
  /**特性名称 */
  effect_name: string,
  /**命中附带特性(精确机制描述) */
  effect_desc: string,
  /**特性数值 */
  effect_value: number,
  /**数值单位 */
  effect_unit: string,
  /**特性持续时间(秒) */
  effect_duration: number,
  /**触发概率(%) */
  effect_trigger_chance: number,
  /**作用对象 */
  effect_target: string,
  /**可叠加层数上限 */
  effect_stack_max: number,
  /**互斥/共存规则 */
  effect_exclusive: string,
  /**子弹贴图 */
  ui_spine: string,
  /**命中特效 */
  hit_vfx: string,
  /**命中音效 */
  hit_sound: string,
  /**设计说明 */
  remark: string
}