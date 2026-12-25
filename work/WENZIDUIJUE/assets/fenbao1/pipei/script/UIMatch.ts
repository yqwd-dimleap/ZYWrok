import { _decorator, Node, Tween, tween, UITransform, Vec3 } from 'cc';
import BaseView from 'db://assets/script/Base/BaseView';
import { Game_FenBao1_Type } from 'db://assets/script/Message/UIEnum';
import UIMgr, { GameView_Cengji } from 'db://assets/script/Message/UIMgr';
import { ObjectPool } from 'db://assets/script/Message/ObjectPool';
import { MatchModel, MatchSession } from './MatchModel';
import { PawnCampType } from '../../game/script/PawnModel';
import { pipeiitem } from './pipeiitem';

const { ccclass } = _decorator;

/** 匹配界面状态 */
enum MatchState {
    Idle,
    Searching,     // 跑马灯移动中
    Decelerating,  // 跑马灯减速中
    Matched,       // 已命中、匹配成功
}

/** 锁定回弹路径：以中心为基准交替左右摆动，幅度逐次减半 */
const LOCK_REBOUND_RATIOS: number[] = [0.5, -0.25, 0.125, -0.0625, 0];


/**
 * UIMatch：匹配对局界面
 * 采用原版跑马灯匹配动效：头像保持固定间距单行高速循环移动，锁定后从左侧回弹并定位到中心。
 * 匹配成功后延迟 1 秒自动进入 UIGame。
 */

@ccclass('UIMatch')
export class UIMatch extends BaseView {
    private _mode: string = 'rank';
    private _state: MatchState = MatchState.Idle;
    private _model: MatchModel = MatchModel.Self();
    private _session: MatchSession | null = null;
    private _searchTime: number = 0;
    private _maxSearchTime: number = 5;

    /** 原版跑马灯参数：固定单行队列、统一速度循环移动 */
    private _slotCount: number = 8;
    private _walkerSpacing: number = 770;
    private _walkerSpeed: number = 4050;

    /** 原版锁定表现：实际对手到达左侧锁定点后带动整个列表回弹居中 */
    private _lockTriggerX: number = -375;
    private _lockReboundDuration: number = 0.55;
    private _lockedSlotIndex: number = -1;
    private _lockedWalker: MatchWalkerState | null = null;
    private _decelerationStarted: boolean = false;
    private _decelerationStartOffset: number = 0;
    private _decelerationDistance: number = 0;
    private _decelerationElapsed: number = 0;
    private _decelerationDuration: number = 0;
    private _walkerStartX: number = 0;
    private _walkerSpan: number = 0;
    private _walkerOffset: number = 0;
    private _walkers: MatchWalkerState[] = [];

    protected _roulette: Node;
    protected _myNode: Node;

    public init(): void {
        super.init();
        this._cengji = GameView_Cengji.UI;
        this.EventList.push();
    }

    protected onLoad(): void {
        super.onLoad();
        this._roulette = this.centerNode.getChildByName('roulette');
        this._myNode = this.centerNode.getChildByName('my');
    }


    start() {
        this._state = MatchState.Searching;
        this._session = this._model.createSession(this._mode);
        this._session.opponent = this._model.pickOpponent(this._session.seed, this._mode);
        this._lockedSlotIndex = Math.floor(Math.random() * this._slotCount);
        this._lockedWalker = null;
        this._decelerationStarted = false;
        this._searchTime = 0;
        this._maxSearchTime = this.randomIn(this._model.getMinSearchTime(), this._model.getMaxSearchTime());
        this._model.session = this._session;

        this.showMyInfo();
        this.buildEnemyList();
    }

    /** 显示自己的排版信息（my 节点） */
    protected showMyInfo(): void {
        const item: pipeiitem = this._myNode.getComponent(pipeiitem);
        if (item) {
            item.initData({ name: '我', camp: PawnCampType.my, headid: 1 });
        }
    }

    /** 生成随机敌人排版信息名称：玩家+四位数字（不足四位补 0） */
    protected randomEnemyData() {
        const id = Math.floor(Math.random() * 9999) + 1;
        const name = '玩家' + String(id).padStart(4, '0');
        return { name: name, camp: PawnCampType.diren, headid: Math.floor(Math.random() * 11) + 1 };
    }


    /** 构建原版跑马灯头像：全部固定在单行，并按固定间距排成连续队列 */
    protected buildEnemyList(): void {
        const rouletteWidth = this._roulette.getComponent(UITransform)!.width;
        this._walkerSpan = this._slotCount * this._walkerSpacing;
        this._walkerStartX = -rouletteWidth / 2 - this._walkerSpacing / 2;
        const opponent = this._session!.opponent!;
        this._walkerOffset = 0;

        for (let i = 0; i < this._slotCount; i++) {
            const slotIndex = i;
            const data = slotIndex === this._lockedSlotIndex
                ? { camp: PawnCampType.diren, name: opponent.name, headid: opponent.headId }
                : this.randomEnemyData();
            ObjectPool.Self().acquire(Game_FenBao1_Type.pipeiitem, (node: Node) => {
                node.parent = this._roulette;
                node.active = true;

                const walker: MatchWalkerState = {
                    node: node,
                    slotIndex: slotIndex,
                };
                const x = this._walkerStartX + slotIndex * this._walkerSpacing;
                node.setPosition(x, 0, 0);

                const item: pipeiitem = node.getComponent(pipeiitem);
                if (item) {
                    item.initData(data);
                }
                if (slotIndex === this._lockedSlotIndex) this._lockedWalker = walker;
                this._walkers.push(walker);
            });
        }
    }

    update(dt: number): void {
        if (this._state === MatchState.Searching) {
            this._searchTime += dt;
            this.moveWalkers(dt);

            if (this._model.advance(this._session, dt, this._maxSearchTime)) {
                this.beginDeceleration();
            }
            return;
        }

        if (this._state === MatchState.Decelerating) {
            this.updateDeceleration(dt);
        }
    }

    /** 原版跑马灯：全部头像固定单行、统一速度移动并保持队列间距 */
    protected moveWalkers(dt: number): void {
        this._walkerOffset = (this._walkerOffset + this._walkerSpeed * dt) % this._walkerSpan;
        this.applyWalkerPositions();
    }

    /** 按当前列表偏移刷新全部头像位置，保证整个队列同步移动 */
    protected applyWalkerPositions(): void {
        for (let i = 0; i < this._walkers.length; i++) {
            const walker = this._walkers[i];
            if (!walker.node.isValid) continue;

            const rawX = walker.slotIndex * this._walkerSpacing - this._walkerOffset;
            const x = this._walkerStartX + (rawX % this._walkerSpan + this._walkerSpan) % this._walkerSpan;
            walker.node.setPosition(x, 0, walker.node.position.z);
        }
    }

    /** 匹配成功后进入减速阶段，实际对手继续随整个列表移动 */
    protected beginDeceleration(): void {
        this._state = MatchState.Decelerating;
        this._decelerationStarted = false;
    }

    /** 实际对手进入左侧锁定范围后开始由快到慢 */
    protected updateDeceleration(dt: number): void {
        if (!this._decelerationStarted) {
            const distance = this.getLockDistance();
            if (distance > this._walkerSpacing) {
                this.moveWalkers(dt);
                return;
            }

            if (distance === 0) {
                this.playLockRebound();
                return;
            }

            this.startDeceleration(distance);
        }

        this._decelerationElapsed += dt;
        const progress = Math.min(this._decelerationElapsed / this._decelerationDuration, 1);
        const easedProgress = 1 - Math.pow(1 - progress, 3);
        this._walkerOffset = this._decelerationStartOffset + this._decelerationDistance * easedProgress;
        this.applyWalkerPositions();

        if (progress >= 1) {
            this.playLockRebound();
        }
    }

    /** 计算实际对手沿移动方向到锁定点的距离 */
    protected getLockDistance(): number {
        const lockedX = this._lockedWalker!.node.position.x;
        return ((this._lockTriggerX - lockedX) % this._walkerSpan + this._walkerSpan) % this._walkerSpan;
    }

    /** easeOutCubic 的起始速度为平均速度 3 倍，用该时长保持速度连续 */
    protected startDeceleration(distance: number): void {
        this._decelerationStarted = true;
        this._decelerationStartOffset = this._walkerOffset;
        this._decelerationDistance = distance;
        this._decelerationElapsed = 0;
        this._decelerationDuration = 3 * distance / this._walkerSpeed;
    }

    /** 锁定回弹：锁定 item 带整个列表做 5 段递减摆动，最终定位到中心 */
    protected playLockRebound(): void {
        this._state = MatchState.Matched;
        const reboundScale = -this._lockTriggerX;
        const segmentDuration = this._lockReboundDuration / LOCK_REBOUND_RATIOS.length;

        for (let i = 0; i < this._walkers.length; i++) {
            const node = this._walkers[i].node;
            if (!node.isValid) continue;

            const position = node.position;
            let nodeTween = tween(node);
            for (let j = 0; j < LOCK_REBOUND_RATIOS.length; j++) {
                const travelOffset = LOCK_REBOUND_RATIOS[j] * reboundScale - this._lockTriggerX;
                nodeTween = nodeTween.to(segmentDuration, {
                    position: new Vec3(position.x + travelOffset, position.y, position.z),
                }, { easing: 'quadOut' });
            }
            nodeTween.start();
        }

        this.scheduleOnce(this.enterGame, 1);
    }

    /** 匹配成功 1 秒后自动进入游戏 */
    protected enterGame(): void {
        this.cleanupMatch();
        ObjectPool.Self().preload(Game_FenBao1_Type.bulletitem, () => {
            UIMgr.show(Game_FenBao1_Type.UIGame, () => {
                this.uiClose();
            });
        });
    }


    /** 清理匹配资源：回收对象池排版项 */
    protected cleanupMatch(): void {
        this.unschedule(this.enterGame);
        this._session = null;
        this._lockedWalker = null;
        this._lockedSlotIndex = -1;
        this._decelerationStarted = false;
        for (let i = 0; i < this._walkers.length; i++) {
            const walker = this._walkers[i];
            const node = walker.node;
            if (!node.isValid) continue;

            Tween.stopAllByTarget(node);
            ObjectPool.Self().release(Game_FenBao1_Type.pipeiitem, node);
        }
        this._walkers = [];
    }

    public uiClose(): void {
        this.cleanupMatch();
        super.uiClose();
    }


    protected randomIn(min: number, max: number): number {
        return min + Math.random() * (max - min);
    }
}

/** 单个跑马灯头像的运行状态 */
interface MatchWalkerState {
    node: Node;
    slotIndex: number;
}
