import { _decorator, Color, Component, find, Graphics, Node, sp, UITransform } from 'cc';
import { IsCeshi, MyPawn } from './GameModel';
import { PawnMsgType } from './GameMsgEnum';
import { PawnAttackNamneType, PawnModel } from './PawnModel';

const { ccclass } = _decorator;

const XBITEM_ATTACK_RANGE_SIZE = 50;
const XBITEM_ATTACK_RANGE_LINE_WIDTH = 5;
const XBITEM_ATTACK_RANGE_NODE_NAME = 'attack_range';

@ccclass('xbitem')
export class xbitem extends Component {
  /** 对应逻辑小兵 */
  public pawn: MyPawn = null;
  private lg: sp.Skeleton = null;
  private bulletParent: Node | null = null;

  protected onLoad(): void {
    const lgNode = find('f_lg/lg', this.node);
    this.lg = lgNode ? lgNode.getComponent(sp.Skeleton) : null;
    this.createCollisionRange();
    this.node.on(PawnMsgType.hp, this.onHpChanged, this);
    this.node.on(PawnMsgType.hit, this.onHit, this);
    this.node.on(PawnMsgType.dead, this.onDead, this);
  }

  protected onDestroy(): void {
    this.node.off(PawnMsgType.hp, this.onHpChanged, this);
    this.node.off(PawnMsgType.hit, this.onHit, this);
    this.node.off(PawnMsgType.dead, this.onDead, this);
    if (this.pawn) PawnModel.Self().unbindPawnView(this.pawn);
  }

  /** 创建并绘制战斗单位的方形碰撞区域。 */
  private createCollisionRange(): void {
    const collisionNode = new Node(XBITEM_ATTACK_RANGE_NODE_NAME);
    collisionNode.layer = this.node.layer;
    collisionNode.parent = this.node;
    const transform = collisionNode.addComponent(UITransform);
    transform.setContentSize(XBITEM_ATTACK_RANGE_SIZE, XBITEM_ATTACK_RANGE_SIZE);
    transform.setAnchorPoint(0.5, 0.5);
    if (!IsCeshi) return;
    const graphics = collisionNode.addComponent(Graphics);
    const halfSize = XBITEM_ATTACK_RANGE_SIZE * 0.5;
    graphics.lineWidth = XBITEM_ATTACK_RANGE_LINE_WIDTH;
    graphics.strokeColor = new Color(255, 0, 0, 255);
    graphics.rect(-halfSize, -halfSize, XBITEM_ATTACK_RANGE_SIZE, XBITEM_ATTACK_RANGE_SIZE);
    graphics.stroke();
  }

  /** UIGame 创建战斗单元时注入逻辑数据与远程子弹父节点。 */
  public initData(pawn: MyPawn, bulletParent: Node | null): void {
    this.pawn = pawn;
    this.bulletParent = bulletParent;
    if (this.bulletParent) PawnModel.Self().setRemoteAttackParent(this.bulletParent);
    this.refresh();
    const heroData = PawnModel.Self().getPawnHeroDataData(pawn.type);
    if (this.lg && heroData) PawnModel.Self().bindPawnView(pawn, this.lg, heroData.spinename);
  }

  /** 刷新显示层信息。 */
  public refresh(): void {
    if (!this.pawn) return;
    this.updatePos();
  }

  private onHpChanged(pawn: MyPawn): void {
    if (pawn && pawn === this.pawn) this.refresh();
  }

  private onHit(pawn: MyPawn): void {
    if (pawn && pawn === this.pawn) PawnModel.Self().playPawnHitEffect(this.pawn);
  }

  private onDead(pawn: MyPawn): void {
    if (pawn && pawn === this.pawn) PawnModel.Self().playPawnDeath(this.pawn);
  }

  /** 设置逻辑血量并刷新。 */
  public setHp(value: number): void {
    if (!this.pawn) return;
    this.pawn.hp = value;
    this.refresh();
  }

  /** 外部显示接口：同步逻辑坐标到视图。 */
  public updatePos(): void {
    if (this.pawn && this.node) this.node.setPosition(this.pawn.pos.x, this.pawn.pos.y, 0);
  }

  /** 外部显示接口：移动。 */
  public playMove(): void {
    if (this.pawn) PawnModel.Self().playPawnMove(this.pawn);
  }

  /** 外部显示接口：待机。 */
  public playIdle(): void {
    if (this.pawn) PawnModel.Self().playPawnAnimation(this.pawn, PawnAttackNamneType.daiji, true);
  }

  /** 外部显示接口：攻击。 */
  public playAttack(target: MyPawn, foes: MyPawn[]): boolean {
    return this.pawn ? PawnModel.Self().playPawnAttack(this.pawn, target, foes) : false;
  }
}