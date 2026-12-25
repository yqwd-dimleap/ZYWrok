import { _decorator, Label, Node, UITransform, Vec3 } from 'cc';
import BaseView from 'db://assets/script/Base/BaseView';
import { Game_FenBao1_Type } from 'db://assets/script/Message/UIEnum';
import UIMgr, { GameView_Cengji } from 'db://assets/script/Message/UIMgr';
import { ObjectPool } from 'db://assets/script/Message/ObjectPool';
import { MatchModel, MatchSession, PiPeiItemData } from './MatchModel';
import { PawnCampType } from '../../game/script/PawnModel';
import { pipeiitem } from './pipeiitem';

const { ccclass } = _decorator;

/** 匹配界面状态：Appear/Rolling/RollEnd */
enum MatchState {
    Idle,
    Appearing,
    Rolling,
    RollEnd,
    Finished,
}

/** 原版普通匹配配置：10 个 OpponentInfoDisplay，正式对手索引为 6 */
const MATCH_SLOT_COUNT: number = 10;
const SELECTED_ROLL_INDEX: number = 6;

/** 原版 1927.5 宽 Stats 换算到当前 900 宽界面后的槽距 */
const MATCH_SLOT_PITCH: number = 843.5;

/** 原版 Rolling 每 1/12 秒前进一槽，共 10 次，等效槽速度 */
const ROLLING_CYCLE: number = 0.8333333;
const ROLLING_SPEED: number = MATCH_SLOT_COUNT * MATCH_SLOT_PITCH / ROLLING_CYCLE;

const APPEAR_DURATION: number = 0.55;
const ROLL_END_DURATION: number = 2.8333333;
const LABTIP_FRAME_DURATION: number = 0.3333;
const ENTER_GAME_DELAY: number = 1;
const LABTIP_FRAMES: ReadonlyArray<string> = [
    '匹配中.',
    '匹配中..',
    '匹配中...',
];

/** 原版入场 y 轴位移按 1927.5 -> 900 换算 */
const PANEL_ENTRY_DISTANCE: number = 3000 * 900 / 1927.5;
const PANEL_ENTRY_SETTLE: number = 20 * 900 / 1927.5;

/** 原版 RollEnd 在 1.5s 越过终点 259 设计单位，再于 1.8333333s 回正 */
const ROLL_END_DESIGN_SCALE: number = 900 / 1927.5;
const ROLL_END_OVERSHOOT_DISTANCE: number = 259 * ROLL_END_DESIGN_SCALE;
const ROLL_END_APPROACH_DURATION: number = 1.5;
const ROLL_END_REBOUND_END: number = 1.8333333;

/** 原版 m_AnchoredPosition.x 起始段归一化后的 Hermite 关键帧 */
const ROLL_END_APPROACH_KEYS: ReadonlyArray<HermiteKey> = [
    { time: 0, value: 0, inSlope: 0, outSlope: 2.0848783394 },
    { time: 1.5, value: 1, inSlope: 0.0000000652433525, outSlope: 0 },
];

/** 原版终点回弹已映射到 walkerOffset 域：正偏移对应条目向左，斜率方向同步取反 */
const ROLL_END_REBOUND_KEYS: ReadonlyArray<HermiteKey> = [
    { time: 1.5, value: 259 * ROLL_END_DESIGN_SCALE, inSlope: 0.0013020834 * ROLL_END_DESIGN_SCALE, outSlope: 0 },
    { time: 1.6499999762, value: 0, inSlope: 8338.53125 * ROLL_END_DESIGN_SCALE, outSlope: 8338.53027344 * ROLL_END_DESIGN_SCALE },
    { time: 1.75, value: 0, inSlope: 2955.82080078 * ROLL_END_DESIGN_SCALE, outSlope: 2955.81860352 * ROLL_END_DESIGN_SCALE },
    { time: 1.8333333731, value: 0, inSlope: 0, outSlope: 0 },
];

/** 原版 Bubble 缩放入口、峰值和回正时间 */
const ROLL_END_SCALE_KEYS: ReadonlyArray<HermiteKey> = [
    { time: 1.8333333731, value: 1, inSlope: 0, outSlope: 0 },
    { time: 2.0666666031, value: 1.1, inSlope: 0, outSlope: 0 },
    { time: 2.2166666985, value: 1, inSlope: 0, outSlope: 0 },
];

/** pipeiitem 统一等比缩放，避免父节点拉伸 touxbg */
const MATCH_ITEM_SCALE: number = 657.3 / 570;

/** 原版关键帧时间点 */
const APPEAR_VS_SCALE_KEYS: ReadonlyArray<readonly [number, number]> = [
    [0, 0],
    [0.3166667, 0],
    [0.4166667, 1.1],
    [0.55, 1],
];
const APPEAR_OPPONENT_Y_KEYS: ReadonlyArray<readonly [number, number]> = [
    [0, PANEL_ENTRY_DISTANCE],
    [0.3833333, -PANEL_ENTRY_SETTLE],
    [0.5166667, 0],
];
const APPEAR_PLAYER_Y_KEYS: ReadonlyArray<readonly [number, number]> = [
    [0, -PANEL_ENTRY_DISTANCE],
    [0.3833333, PANEL_ENTRY_SETTLE],
    [0.5166667, 0],
];

/**
 * UIMatch：普通匹配界面
 * 按 Appear -> Rolling -> 4～8 秒等待 -> 平滑 RollEnd 时间轴实现。
 */
@ccclass('UIMatch')
export class UIMatch extends BaseView {
    private _mode: string = 'rank';
    private _state: MatchState = MatchState.Idle;
    private _model: MatchModel = MatchModel.Self();
    private _session: MatchSession | null = null;

    private _stateElapsed: number = 0;
    private _searchDuration: number = 0;
    private _slotCount: number = MATCH_SLOT_COUNT;
    private _selectedSlotIndex: number = SELECTED_ROLL_INDEX;
    private _walkerSpacing: number = MATCH_SLOT_PITCH;
    private _walkerSpeed: number = ROLLING_SPEED;
    private _walkerStartX: number = 0;
    private _walkerSpan: number = 0;
    private _walkerOffset: number = 0;
    private _walkers: MatchWalkerState[] = [];
    private _selectedWalker: MatchWalkerState | null = null;

    private _labtipFrameIndex: number = 0;
    private _labtipElapsed: number = 0;
    private _vsShownElapsed: number = 0;
    private _acceptPoolCallbacks: boolean = false;

    private _selectedStartOffset: number = 0;
    private _selectedTargetOffset: number = 0;

    private _rouletteBasePosition: Vec3 = new Vec3();
    private _myBasePosition: Vec3 = new Vec3();

    protected _roulette: Node;
    protected _myNode: Node;
    protected _labtipLabel: Label;

    public init(): void {
        super.init();
        this._cengji = GameView_Cengji.UI;
        this.EventList.push();
    }

    protected onLoad(): void {
        super.onLoad();
        this._roulette = this.centerNode.getChildByName('roulette')!;
        this._myNode = this.centerNode.getChildByName('my')!;
        this._labtipLabel = this.centerNode.getChildByName('labtip')!.getComponent(Label)!;
        this.captureBasePositions();
    }

    protected onDestroy(): void {
        this.cleanupMatch();
    }

    start(): void {
        this._acceptPoolCallbacks = true;
        this._state = MatchState.Appearing;
        this._stateElapsed = 0;
        this._walkerOffset = 0;
        this._labtipFrameIndex = 0;
        this._labtipElapsed = 0;
        this._vsShownElapsed = 0;
        this._selectedWalker = null;
        this._session = this._model.createSession(this._mode);
        this._searchDuration = this.randomIn(this._model.getMinSearchTime(), this._model.getMaxSearchTime());
        this._model.session = this._session;

        this._labtipLabel.string = LABTIP_FRAMES[this._labtipFrameIndex];
        this.showMyInfo();
        this.buildEnemyList();
        this.applyAppear(0);
    }

    /** 显示自己的 PlayerTag，并按匹配界面的目标尺寸做局部缩放 */
    protected showMyInfo(): void {
        const item: pipeiitem = this._myNode.getComponent(pipeiitem);
        if (item) {
            item.initData({ name: '我', camp: PawnCampType.my, headid: 1 });
        }
        this._myNode.setScale(MATCH_ITEM_SCALE, MATCH_ITEM_SCALE, 1);
    }

    /** 生成随机敌人数据，玩家编号保持原项目格式 */
    protected randomEnemyData(): PiPeiItemData {
        const id = Math.floor(Math.random() * 9999) + 1;
        const name = '玩家' + String(id).padStart(4, '0');
        return { name: name, camp: PawnCampType.diren, headid: Math.floor(Math.random() * 11) + 1 };
    }

    /** 创建原版配置的 10 个 OpponentInfoDisplay */
    protected buildEnemyList(): void {
        const rouletteWidth = this._roulette.getComponent(UITransform)!.width;
        this._walkerSpan = this._slotCount * this._walkerSpacing;
        this._walkerStartX = -rouletteWidth / 2 - this._walkerSpacing / 2;
        for (let slotIndex = 0; slotIndex < this._slotCount; slotIndex++) {
            const data: PiPeiItemData = this.randomEnemyData();

            ObjectPool.Self().acquire(Game_FenBao1_Type.pipeiitem, (node: Node) => {
                if (!this._acceptPoolCallbacks || !this.node.isValid) {
                    ObjectPool.Self().release(Game_FenBao1_Type.pipeiitem, node);
                    return;
                }

                node.parent = this._roulette;
                node.active = true;
                node.setScale(MATCH_ITEM_SCALE, MATCH_ITEM_SCALE, 1);

                const walker: MatchWalkerState = {
                    node: node,
                    slotIndex: slotIndex,
                };
                const item: pipeiitem = node.getComponent(pipeiitem);
                if (item) {
                    item.initData(data);
                }

                this._walkers.push(walker);
                if (slotIndex === this._selectedSlotIndex) {
                    this._selectedWalker = walker;
                }
                this.setWalkerPosition(walker);
            });
        }
    }

    update(dt: number): void {
        if (this._state === MatchState.Appearing) {
            this.updateAppearing(dt);
            return;
        }
        if (this._state === MatchState.Rolling) {
            this.updateRolling(dt);
            return;
        }
        if (this._state === MatchState.RollEnd) {
            this.updateRollEnd(dt);
            return;
        }
    }

    protected updateAppearing(dt: number): void {
        this._stateElapsed += dt;
        this.updateLabtip(dt);
        const progress = Math.min(this._stateElapsed, APPEAR_DURATION);
        this.applyAppear(progress);
        if (this._stateElapsed >= APPEAR_DURATION) {
            this.beginRolling();
        }
    }

    protected applyAppear(time: number): void {
        const vsScale = this.sampleKeyframes(time, APPEAR_VS_SCALE_KEYS);
        const opponentY = this.sampleKeyframes(time, APPEAR_OPPONENT_Y_KEYS);
        const playerY = this.sampleKeyframes(time, APPEAR_PLAYER_Y_KEYS);

        this._labtipLabel.node.setScale(vsScale, vsScale, 1);
        this._roulette.setPosition(
            this._rouletteBasePosition.x,
            this._rouletteBasePosition.y + opponentY,
            this._rouletteBasePosition.z,
        );
        this._myNode.setPosition(
            this._myBasePosition.x,
            this._myBasePosition.y + playerY,
            this._myBasePosition.z,
        );
    }

    protected beginRolling(): void {
        this._state = MatchState.Rolling;
        this._stateElapsed = 0;
        this._roulette.setPosition(this._rouletteBasePosition);
        this._myNode.setPosition(this._myBasePosition);
        this._labtipLabel.node.setScale(1, 1, 1);
    }

    protected updateRolling(dt: number): void {
        this._stateElapsed += dt;
        this.updateLabtip(dt);
        this.moveWalkers(dt);
        if (this._model.advance(this._session!, dt, this._searchDuration)) {
            this.beginRollEnd();
        }
    }

    /** 跑马灯期间循环切换匹配中省略号 */
    protected updateLabtip(dt: number): void {
        this._labtipElapsed += dt;
        while (this._labtipElapsed >= LABTIP_FRAME_DURATION) {
            this._labtipElapsed -= LABTIP_FRAME_DURATION;
            this._labtipFrameIndex = (this._labtipFrameIndex + 1) % LABTIP_FRAMES.length;
            this._labtipLabel.string = LABTIP_FRAMES[this._labtipFrameIndex];
        }
    }

    /** Rolling 阶段保持原版等效速度，循环一整组 10 个槽位 */
    protected moveWalkers(dt: number): void {
        this._walkerOffset = (this._walkerOffset + this._walkerSpeed * dt) % this._walkerSpan;
        this.applyWalkerPositions();
    }

    protected applyWalkerPositions(): void {
        for (let i = 0; i < this._walkers.length; i++) {
            this.setWalkerPosition(this._walkers[i]);
        }
    }

    protected setWalkerPosition(walker: MatchWalkerState): void {
        if (!walker.node.isValid) return;
        const rawX = walker.slotIndex * this._walkerSpacing - this._walkerOffset;
        const x = this._walkerStartX + this.normalize(rawX, this._walkerSpan);
        walker.node.setPosition(x, 0, walker.node.position.z);
    }

    /** 进入 RollEnd：从当前滚动位置连续减速，并轻微过冲后回正 */
    protected beginRollEnd(): void {
        this._state = MatchState.RollEnd;
        this._stateElapsed = 0;
        this._vsShownElapsed = 0;
        this._labtipLabel.string = 'VS';
        this._labtipLabel.node.setScale(1, 1, 1);

        const selectedX = this.getWalkerX(this._selectedSlotIndex);
        const distance = this.normalize(selectedX, this._walkerSpan);
        this._selectedStartOffset = this._walkerOffset;
        this._selectedTargetOffset = this._walkerOffset + distance;
    }

    protected getWalkerX(slotIndex: number): number {
        const rawX = slotIndex * this._walkerSpacing - this._walkerOffset;
        return this._walkerStartX + this.normalize(rawX, this._walkerSpan);
    }

    protected updateRollEnd(dt: number): void {
        this._stateElapsed += dt;
        this._vsShownElapsed += dt;
        this.updateRollEndPosition();
        this.applyRollEndBubbleScale();
        if (
            this._stateElapsed >= ROLL_END_DURATION
            && this._vsShownElapsed >= ENTER_GAME_DELAY
        ) {
            this.enterGame();
        }
    }

    /** 按原版 Hermite 时间轴接近、固定 259 单位回弹并在 1.8333333s 回正 */
    protected updateRollEndPosition(): void {
        if (this._stateElapsed <= ROLL_END_APPROACH_DURATION) {
            const progress = this.sampleHermiteKeyframes(
                this._stateElapsed,
                ROLL_END_APPROACH_KEYS,
            );
            const overshootTarget = this._selectedTargetOffset + ROLL_END_OVERSHOOT_DISTANCE;
            this._walkerOffset = this._selectedStartOffset
                + (overshootTarget - this._selectedStartOffset) * progress;
        } else {
            const reboundTime = Math.min(this._stateElapsed, ROLL_END_REBOUND_END);
            const reboundOffset = this.sampleHermiteKeyframes(
                reboundTime,
                ROLL_END_REBOUND_KEYS,
            );
            this._walkerOffset = this._selectedTargetOffset + reboundOffset;
        }
        this.applyWalkerPositions();
    }

    /** 使用原版关键帧时间点完成 1.0 -> 1.1 -> 1.0 的平滑缩放 */
    protected applyRollEndBubbleScale(): void {
        const scale = this.sampleHermiteKeyframes(
            this._stateElapsed,
            ROLL_END_SCALE_KEYS,
        );
        this.setSelectedWalkerScale(scale);
    }

    protected setSelectedWalkerScale(scale: number): void {
        if (!this._selectedWalker || !this._selectedWalker.node.isValid) return;
        this._selectedWalker.node.setScale(
            MATCH_ITEM_SCALE * scale,
            MATCH_ITEM_SCALE * scale,
            1,
        );
    }

    protected captureBasePositions(): void {
        this._rouletteBasePosition.set(
            this._roulette.position.x,
            this._roulette.position.y,
            this._roulette.position.z,
        );
        this._myBasePosition.set(
            this._myNode.position.x,
            this._myNode.position.y,
            this._myNode.position.z,
        );
    }

    protected sampleHermiteKeyframes(
        time: number,
        keys: ReadonlyArray<HermiteKey>,
    ): number {
        if (time <= keys[0].time) return keys[0].value;
        for (let i = 1; i < keys.length; i++) {
            if (time <= keys[i].time) {
                const start = keys[i - 1];
                const end = keys[i];
                const duration = end.time - start.time;
                const progress = (time - start.time) / duration;
                const progress2 = progress * progress;
                const progress3 = progress2 * progress;
                const startTangent = start.outSlope * duration;
                const endTangent = end.inSlope * duration;
                return (2 * progress3 - 3 * progress2 + 1) * start.value
                    + (progress3 - 2 * progress2 + progress) * startTangent
                    + (-2 * progress3 + 3 * progress2) * end.value
                    + (progress3 - progress2) * endTangent;
            }
        }
        return keys[keys.length - 1].value;
    }

    protected sampleKeyframes(
        time: number,
        keys: ReadonlyArray<readonly [number, number]>,
    ): number {
        if (time <= keys[0][0]) return keys[0][1];
        for (let i = 1; i < keys.length; i++) {
            if (time <= keys[i][0]) {
                const startTime = keys[i - 1][0];
                const endTime = keys[i][0];
                const progress = (time - startTime) / (endTime - startTime);
                return keys[i - 1][1] + (keys[i][1] - keys[i - 1][1]) * progress;
            }
        }
        return keys[keys.length - 1][1];
    }

    protected normalize(value: number, span: number): number {
        return (value % span + span) % span;
    }

    protected clamp01(value: number): number {
        return Math.max(0, Math.min(1, value));
    }

    /** RollEnd 完成并满足 VS 最短显示时间后进入 UIGame */
    protected enterGame(): void {
        if (this._state === MatchState.Finished) return;
        this._state = MatchState.Finished;
        this.cleanupMatch();

        ObjectPool.Self().preload(Game_FenBao1_Type.bulletitem, () => {
            if (!this.node.isValid) return;
            UIMgr.show(Game_FenBao1_Type.UIGame, () => {
                this.uiClose();
            });
        });
    }

    /** 清理匹配会话、异步对象池回调与所有动态创建条目 */
    protected cleanupMatch(): void {
        this._acceptPoolCallbacks = false;
        this._session = null;
        this._selectedWalker = null;
        this._model.session = null;

        for (let i = 0; i < this._walkers.length; i++) {
            const node = this._walkers[i].node;
            if (!node.isValid) continue;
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

/** 单个跑马灯条目的运行状态 */
interface MatchWalkerState {
    node: Node;
    slotIndex: number;
}

/** Unity StreamedClip 的 Hermite 关键帧 */
interface HermiteKey {
    time: number;
    value: number;
    inSlope: number;
    outSlope: number;
}
