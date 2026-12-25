import { _decorator, Color, Component, Material, find, Graphics, Node, sp, UITransform, Vec3 } from 'cc';
import ResMgr, { BundleType } from 'db://assets/script/Message/ResMgr';
import { IsCeshi } from './GameModel';
import type { MyPawn } from './GameModel';
import { PawnAttackNamneType, PawnCampType, PawnModel } from './PawnModel';

const { ccclass } = _decorator;

const REMOTE_BULLET_SPEED = 600;
const REMOTE_BULLET_EFFECT_MATERIAL_URL = 'game/material/PawnSpineEffect';
const REMOTE_BULLET_BEZIER_LENGTH_SAMPLE_COUNT = 24;
const REMOTE_BULLET_CURVE_PEAK_RATIO = 0.2;
const REMOTE_BULLET_CURVE_NEAR_CONTROL_RATIO = 1 / 3;
const REMOTE_BULLET_CURVE_FAR_CONTROL_RATIO = 2 / 3;
const REMOTE_BULLET_ENEMY_BEZIER_LENGTH_RATIO = 0.3;
const REMOTE_BULLET_ENEMY_REAR_DISTANCE = 10;
// TODO: 后续改为从子弹表读取。
const REMOTE_BULLET_COLLISION_RADIUS = 5;
const XBITEM_ATTACK_RANGE_NODE_NAME = 'attack_range';
const RAD_TO_DEGREE = 180 / Math.PI;

@ccclass('bulletitem')
export class bulletitem extends Component {
  /** 负责子弹旋转和阵营镜像的节点。 */
  private fLg: Node = null!;
  /** B_cike_tx 上的骨骼动画组件。 */
  private bulletSkeleton: sp.Skeleton = null!;
  /** 攻击圆形碰撞区域父节点。 */
  private rangeParent: Node = null!;
  private rangeTransform: UITransform = null!;

  private rangeGraphics: Graphics = null!;
  private readonly fLgBasePosition = new Vec3();
  private readonly startPoint = new Vec3();
  private readonly nearControlPoint = new Vec3();
  private readonly farControlPoint = new Vec3();
  private readonly endPoint = new Vec3();
  private readonly currentPoint = new Vec3();
  private readonly tangentPoint = new Vec3();
  private readonly enemyBezierEndPoint = new Vec3();
  private readonly enemyRearPoint = new Vec3();
  private camp: PawnCampType = PawnCampType.my;
  private bulletId = '';
  private mirrorY = 1;
  private arrowLength = 0;
  private collisionRadius = 0;
  private enemyRearProgressRatio = 0;
  private enemyBezierProgressRatio = 0;
  private travelDuration = 0;
  private elapsed = 0;
  private initSerial = 0;
  private skeletonLoaded = false;
  private moving = false;
  private hitTriggered = false;
  private completed = false;
  private foes: MyPawn[] = [];
  private hitCallback: BulletHitCallback | null = null;
  private finishedCallback: BulletFinishedCallback | null = null;
  private materialTemplate: Material | null = null;
  private outlineMaterial: Material | null = null;

  protected onLoad(): void {
    this.fLg = find('f_lg', this.node)!;
    this.fLgBasePosition.set(this.fLg.position);
    this.bulletSkeleton = find('f_lg/B_cike_tx', this.node)!.getComponent(sp.Skeleton)!;
    this.rangeParent = find('fanwei', this.node)!;
    this.rangeTransform = this.rangeParent.getComponent(UITransform)!;
    const graphics = this.rangeParent.getComponent(Graphics);
    this.rangeGraphics = graphics || this.rangeParent.addComponent(Graphics);
    this.rangeGraphics.enabled = false;
  }

  protected onDestroy(): void {
    this.releaseOutlineEffect();
    this.releaseSkeletonData();
  }

  /** 注入当前阵营的敌方单位以及子弹结束回调。 */
  public configureCombat(
    foes: MyPawn[],
    hitCallback: BulletHitCallback,
    finishedCallback: BulletFinishedCallback,
  ): void {
    this.foes = foes.slice();
    this.hitCallback = hitCallback;
    this.finishedCallback = finishedCallback;
  }

  /** 初始化阵营、子弹资源、生成点和终点。 */
  public init(camp: PawnCampType, bulletId: string, start: Vec3, end: Vec3): void {
    this.releaseOutlineEffect();
    this.releaseSkeletonData();
    const initSerial = ++this.initSerial;
    this.hitTriggered = false;
    this.completed = false;
    this.moving = false;
    this.elapsed = 0;
    this.travelDuration = 0;
    this.enemyRearProgressRatio = 0;
    this.enemyBezierProgressRatio = 0;
    this.camp = camp;
    this.bulletId = bulletId;
    this.startPoint.set(start.x, start.y, 0);
    this.endPoint.set(end.x, end.y, 0);
    this.node.setPosition(start);

    const deltaX = end.x - start.x;
    const deltaY = end.y - start.y;
    const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
    if (distance <= 0) {
      this.collisionRadius = REMOTE_BULLET_COLLISION_RADIUS;
      this.completeAtEndPoint();
      return;
    }

    this.mirrorY = camp === PawnCampType.my ? 1 : -1;
    this.fLg.setPosition(
      this.fLgBasePosition.x,
      this.fLgBasePosition.y * this.mirrorY,
      this.fLgBasePosition.z,
    );

    const curveDirectionY = camp === PawnCampType.my ? 1 : -1;
    const curveBaseY = curveDirectionY > 0
      ? Math.max(start.y, end.y)
      : Math.min(start.y, end.y);
    const peakY = curveBaseY + curveDirectionY * distance * REMOTE_BULLET_CURVE_PEAK_RATIO;
    this.nearControlPoint.set(
      start.x + deltaX * REMOTE_BULLET_CURVE_NEAR_CONTROL_RATIO,
      peakY,
      0,
    );
    this.farControlPoint.set(
      start.x + deltaX * REMOTE_BULLET_CURVE_FAR_CONTROL_RATIO,
      peakY,
      0,
    );

    this.travelDuration = distance / REMOTE_BULLET_SPEED;
    if (camp === PawnCampType.diren) {
      const directionX = deltaX / distance;
      const directionY = deltaY / distance;
      const rearDirectionY = -this.mirrorY;
      const curveDistance = distance * REMOTE_BULLET_ENEMY_BEZIER_LENGTH_RATIO;
      const straightLength = distance - curveDistance;
      const controlDistance = curveDistance * REMOTE_BULLET_CURVE_NEAR_CONTROL_RATIO;
      this.enemyRearPoint.set(
        start.x,
        start.y + rearDirectionY * REMOTE_BULLET_ENEMY_REAR_DISTANCE,
        0,
      );
      this.enemyBezierEndPoint.set(
        start.x + directionX * curveDistance,
        start.y + directionY * curveDistance,
        0,
      );
      this.nearControlPoint.set(
        this.enemyRearPoint.x,
        this.enemyRearPoint.y + rearDirectionY * REMOTE_BULLET_ENEMY_REAR_DISTANCE,
        0,
      );
      this.farControlPoint.set(
        this.enemyBezierEndPoint.x - directionX * controlDistance,
        this.enemyBezierEndPoint.y - directionY * controlDistance,
        0,
      );
      const bezierLength = this.calculateBezierLength(this.enemyRearPoint, this.enemyBezierEndPoint);
      const travelLength = REMOTE_BULLET_ENEMY_REAR_DISTANCE + bezierLength + straightLength;
      this.enemyRearProgressRatio = REMOTE_BULLET_ENEMY_REAR_DISTANCE / travelLength;
      this.enemyBezierProgressRatio = (REMOTE_BULLET_ENEMY_REAR_DISTANCE + bezierLength) / travelLength;
    }
    this.fLg.setScale(1, this.mirrorY, 1);
    this.updateBulletTransform(0);

    PawnModel.Self().loadRemoteBulletSkeleton(bulletId, (data: sp.SkeletonData | null) => {
      if (!data) {
        if (initSerial === this.initSerial && !this.completed) this.finishMovement();
        return;
      }
      if (initSerial !== this.initSerial || bulletId !== this.bulletId || !this.node.isValid || !this.node.activeInHierarchy || this.completed) {
        ResMgr.fenbaorelease_Spine('RemoteAttack/' + bulletId, BundleType.fenbao1);
        return;
      }

      // 远程攻击 Spine 动画自身已包含 90°朝向，由 fLg 统一控制行进方向，避免基础旋转叠加。
      this.bulletSkeleton.node.setRotationFromEuler(0, 0, 0);
      this.bulletSkeleton.skeletonData = data;
      this.skeletonLoaded = true;
      this.bulletSkeleton.setAnimation(0, PawnAttackNamneType.gongji, true);
      this.layoutBullet();
      this.moving = true;
      if (camp === PawnCampType.diren) this.applyEnemyBulletOutline(initSerial);
    });
  }

  /** 对象池复用前清理一次子弹状态与资源。 */
  public resetBullet(): void {
    this.initSerial += 1;
    this.moving = false;
    this.hitTriggered = false;
    this.completed = true;
    this.releaseOutlineEffect();
    this.releaseSkeletonData();
    this.foes = [];
    this.hitCallback = null;
    this.finishedCallback = null;
    this.bulletId = '';
    this.arrowLength = 0;
    this.collisionRadius = 0;
    this.travelDuration = 0;
    this.enemyRearProgressRatio = 0;
    this.enemyBezierProgressRatio = 0;
    this.elapsed = 0;
    this.fLg.setRotationFromEuler(0, 0, 0);
    this.fLg.setScale(1, 1, 1);
    this.fLg.setPosition(this.fLgBasePosition);
    this.drawCollisionRange();
  }

  protected update(deltaTime: number): void {
    if (!this.moving || this.completed || this.hitTriggered) return;

    this.elapsed = Math.min(this.travelDuration, this.elapsed + deltaTime);
    const progress = this.elapsed / this.travelDuration;
    this.updateBulletTransform(progress);
    if (progress >= 1) this.completeAtEndPoint();
  }

  /** 估算指定起止点的贝塞尔曲线长度，用于敌方分段进度映射。 */
  private calculateBezierLength(curveStartPoint: Vec3, curveEndPoint: Vec3): number {
    let previousX = curveStartPoint.x;
    let previousY = curveStartPoint.y;
    let length = 0;
    for (let index = 1; index <= REMOTE_BULLET_BEZIER_LENGTH_SAMPLE_COUNT; index++) {
      const progress = index / REMOTE_BULLET_BEZIER_LENGTH_SAMPLE_COUNT;
      const inverse = 1 - progress;
      const inverseSquared = inverse * inverse;
      const inverseCubed = inverseSquared * inverse;
      const progressSquared = progress * progress;
      const progressCubed = progressSquared * progress;
      const nearWeight = 3 * inverseSquared * progress;
      const farWeight = 3 * inverse * progressSquared;
      const x = inverseCubed * curveStartPoint.x
        + nearWeight * this.nearControlPoint.x
        + farWeight * this.farControlPoint.x
        + progressCubed * curveEndPoint.x;
      const y = inverseCubed * curveStartPoint.y
        + nearWeight * this.nearControlPoint.y
        + farWeight * this.farControlPoint.y
        + progressCubed * curveEndPoint.y;
      const deltaX = x - previousX;
      const deltaY = y - previousY;
      length += Math.sqrt(deltaX * deltaX + deltaY * deltaY);
      previousX = x;
      previousY = y;
    }
    return length;
  }

  /** 计算指定终点下的三次贝塞尔曲线位置。 */
  private evaluateCubicBezier(progress: number, result: Vec3, curveStartPoint: Vec3, curveEndPoint: Vec3): void {
    const inverse = 1 - progress;
    const inverseSquared = inverse * inverse;
    const inverseCubed = inverseSquared * inverse;
    const progressSquared = progress * progress;
    const progressCubed = progressSquared * progress;
    const nearWeight = 3 * inverseSquared * progress;
    const farWeight = 3 * inverse * progressSquared;
    result.set(
      inverseCubed * curveStartPoint.x
        + nearWeight * this.nearControlPoint.x
        + farWeight * this.farControlPoint.x
        + progressCubed * curveEndPoint.x,
      inverseCubed * curveStartPoint.y
        + nearWeight * this.nearControlPoint.y
        + farWeight * this.farControlPoint.y
        + progressCubed * curveEndPoint.y,
      0,
    );
  }

  /** 我方使用完整贝塞尔；敌方依次执行后方直线、贝塞尔和终点直线。 */
  private evaluateBulletPosition(progress: number, result: Vec3): void {
    if (this.camp === PawnCampType.diren) {
      if (progress <= this.enemyRearProgressRatio) {
        const rearProgress = progress / this.enemyRearProgressRatio;
        result.set(
          this.startPoint.x + (this.enemyRearPoint.x - this.startPoint.x) * rearProgress,
          this.startPoint.y + (this.enemyRearPoint.y - this.startPoint.y) * rearProgress,
          0,
        );
      } else if (progress <= this.enemyBezierProgressRatio) {
        const bezierProgress = (progress - this.enemyRearProgressRatio)
          / (this.enemyBezierProgressRatio - this.enemyRearProgressRatio);
        this.evaluateCubicBezier(bezierProgress, result, this.enemyRearPoint, this.enemyBezierEndPoint);
      } else {
        const straightProgress = (progress - this.enemyBezierProgressRatio)
          / (1 - this.enemyBezierProgressRatio);
        result.set(
          this.enemyBezierEndPoint.x + (this.endPoint.x - this.enemyBezierEndPoint.x) * straightProgress,
          this.enemyBezierEndPoint.y + (this.endPoint.y - this.enemyBezierEndPoint.y) * straightProgress,
          0,
        );
      }
      return;
    }

    this.evaluateCubicBezier(progress, result, this.startPoint, this.endPoint);
  }

  /** 计算当前轨迹段切线，敌方曲线与前后直线平滑衔接。 */
  private evaluateBulletTangent(progress: number, result: Vec3): void {
    if (this.camp === PawnCampType.diren) {
      if (progress <= this.enemyRearProgressRatio) {
        result.set(this.enemyRearPoint.x - this.startPoint.x, this.enemyRearPoint.y - this.startPoint.y, 0);
        return;
      }
      if (progress < this.enemyBezierProgressRatio) {
        const bezierProgress = (progress - this.enemyRearProgressRatio)
          / (this.enemyBezierProgressRatio - this.enemyRearProgressRatio);
        const inverse = 1 - bezierProgress;
        const inverseSquared = inverse * inverse;
        const progressSquared = bezierProgress * bezierProgress;
        result.set(
          3 * inverseSquared * (this.nearControlPoint.x - this.enemyRearPoint.x)
            + 6 * inverse * bezierProgress * (this.farControlPoint.x - this.nearControlPoint.x)
            + 3 * progressSquared * (this.enemyBezierEndPoint.x - this.farControlPoint.x),
          3 * inverseSquared * (this.nearControlPoint.y - this.enemyRearPoint.y)
            + 6 * inverse * bezierProgress * (this.farControlPoint.y - this.nearControlPoint.y)
            + 3 * progressSquared * (this.enemyBezierEndPoint.y - this.farControlPoint.y),
          0,
        );
        return;
      }
      result.set(this.endPoint.x - this.enemyBezierEndPoint.x, this.endPoint.y - this.enemyBezierEndPoint.y, 0);
      return;
    }

    const inverse = 1 - progress;
    const inverseSquared = inverse * inverse;
    const progressSquared = progress * progress;
    result.set(
      3 * inverseSquared * (this.nearControlPoint.x - this.startPoint.x)
        + 6 * inverse * progress * (this.farControlPoint.x - this.nearControlPoint.x)
        + 3 * progressSquared * (this.endPoint.x - this.farControlPoint.x),
      3 * inverseSquared * (this.nearControlPoint.y - this.startPoint.y)
        + 6 * inverse * progress * (this.farControlPoint.y - this.nearControlPoint.y)
        + 3 * progressSquared * (this.endPoint.y - this.farControlPoint.y),
      0,
    );
  }

  /** 按当前轨迹段的切线更新子弹位置与朝向。 */
  private updateBulletTransform(progress: number): void {
    this.evaluateBulletPosition(progress, this.currentPoint);
    this.evaluateBulletTangent(progress, this.tangentPoint);
    this.node.setPosition(this.currentPoint.x, this.currentPoint.y, this.node.position.z);
    this.fLg.angle = Math.atan2(this.tangentPoint.y, this.tangentPoint.x) * RAD_TO_DEGREE - 90 * this.mirrorY;
  }

  /** 按加载后的骨骼尺寸设置子弹长度与碰撞范围。 */
  private layoutBullet(): void {
    const skeletonTransform = this.bulletSkeleton.getComponent(UITransform)!;
    const holderTransform = this.fLg.getComponent(UITransform)!;
    const skeletonSize = skeletonTransform.contentSize;
    this.arrowLength = skeletonSize.width;
    holderTransform.setContentSize(skeletonSize.height, this.arrowLength);
    this.bulletSkeleton.node.setPosition(0, this.arrowLength * 0.5, 0);

    this.collisionRadius = REMOTE_BULLET_COLLISION_RADIUS;
    this.rangeTransform.setContentSize(this.collisionRadius * 2, this.collisionRadius * 2);

    this.drawCollisionRange();
  }

  /** 在子弹到达终点后执行唯一一次碰撞判定。 */
  private completeAtEndPoint(): void {
    if (this.completed) return;
    this.moving = false;
    if (!this.detectCollision()) this.finishMovement();
  }

  /** 检测终点处圆形碰撞区域是否与敌方方形碰撞区域相交。 */
  private detectCollision(): boolean {
    const center = this.rangeParent.worldPosition.clone();
    const targets: MyPawn[] = [];
    for (const foe of this.foes) {
      if (!foe.alive || foe.camp === this.camp || !foe.view || !foe.view.isValid) continue;
      const rangeNode = foe.view.getChildByName(XBITEM_ATTACK_RANGE_NODE_NAME);
      if (!rangeNode || !rangeNode.isValid) continue;
      const targetTransform = rangeNode.getComponent(UITransform);
      if (!targetTransform) continue;
      const targetRect = targetTransform.getBoundingBoxToWorld();
      const closestX = Math.max(targetRect.x, Math.min(center.x, targetRect.x + targetRect.width));
      const closestY = Math.max(targetRect.y, Math.min(center.y, targetRect.y + targetRect.height));
      const deltaX = closestX - center.x;
      const deltaY = closestY - center.y;
      if (deltaX * deltaX + deltaY * deltaY <= this.collisionRadius * this.collisionRadius) targets.push(foe);
    }
    if (targets.length === 0) return false;

    this.hitTriggered = true;
    this.completed = true;
    this.moving = false;
    if (this.hitCallback) {
      this.hitCallback({
        targets,
        impactPoint: center.clone(),
        radius: this.collisionRadius,
      });
    }
    return true;
  }

  /** 到达终点且未发生碰撞时通知外部回收。 */
  private finishMovement(): void {
    if (this.completed) return;
    this.completed = true;
    this.moving = false;
    if (this.finishedCallback) this.finishedCallback();
  }

  /** 绘制或清理圆形碰撞区域。 */
  private drawCollisionRange(): void {
    if (!this.rangeGraphics) return;
    this.rangeGraphics.clear();
    const visible = IsCeshi && this.collisionRadius > 0;
    this.rangeGraphics.enabled = visible;
    if (!visible) return;

    this.rangeGraphics.lineWidth = 5;
    this.rangeGraphics.strokeColor = new Color(0, 255, 0, 255);
    this.rangeGraphics.circle(0, 0, this.collisionRadius);
    this.rangeGraphics.stroke();
  }

  /** 为敌方远程子弹加载并应用红色描边材质。 */
  private applyEnemyBulletOutline(initSerial: number): void {
    ResMgr.fenbaoLoad_Material(REMOTE_BULLET_EFFECT_MATERIAL_URL, (success: boolean, material: Material) => {
      if (!success) return;
      if (initSerial !== this.initSerial
        || this.camp !== PawnCampType.diren
        || !this.skeletonLoaded
        || this.completed
        || !this.bulletSkeleton.isValid) {
        material.decRef();
        return;
      }
      this.materialTemplate = material;
      this.outlineMaterial = PawnModel.Self().applySpineOutline(
        this.bulletSkeleton,
        material,
        new Color(255, 0, 0, 255),
      );
    }, BundleType.fenbao1);
  }

  /** 释放敌方子弹的独立描边材质。 */
  private releaseOutlineEffect(): void {
    if (this.outlineMaterial) {
      PawnModel.Self().releaseSpineOutline(this.bulletSkeleton, this.outlineMaterial);
      this.outlineMaterial = null;
    }
    if (this.materialTemplate) {
      this.materialTemplate.decRef();
      this.materialTemplate = null;
    }
  }

  /** 释放当前子弹骨骼资源。 */
  private releaseSkeletonData(): void {
    if (this.skeletonLoaded) {
      ResMgr.fenbaorelease_Spine('RemoteAttack/' + this.bulletId, BundleType.fenbao1);
      this.skeletonLoaded = false;
    }
    if (this.bulletSkeleton && this.bulletSkeleton.isValid) this.bulletSkeleton.skeletonData = null;
  }
}

export interface BulletHitResult {
  targets: MyPawn[];
  impactPoint: Vec3;
  radius: number;
}

export interface BulletHitCallback {
  (result: BulletHitResult): void;
}

export interface BulletFinishedCallback {
  (): void;
}
