import { _decorator, tween, Vec3 } from 'cc';
import BaseView from 'db://assets/script/Base/BaseView';
import { BATTLE_MAX_HP } from './GameModel';
import { pipeiitem } from '../../pipei/script/pipeiitem';
import { PawnCampType } from './PawnModel';
import { MatchModel } from '../../pipei/script/MatchModel';
import { GameMsgType } from './GameMsgEnum';
import MsgMgr from 'db://assets/script/Message/MsgMgr';
import { GameView_Cengji } from 'db://assets/script/Message/UIMgr';

const { ccclass } = _decorator;

@ccclass('UIBattleOver')
export class UIBattleOver extends BaseView {
    /**我的item */
    private myitem: pipeiitem = null;
    /**敌方item */
    private dfitem: pipeiitem = null;

    public init(): void {
        super.init();
        this._cengji = GameView_Cengji.Window;
        this.EventList.push({ msgenum: GameMsgType.openUIBattleOver, eventCb: this.openUIBattleOverCallBack.bind(this) });
    }
    protected onLoad(): void {
        super.onLoad();
        this.myitem = this.centerNode.getChildByName("my").getComponent(pipeiitem);
        this.dfitem = this.centerNode.getChildByName("df").getComponent(pipeiitem);
    }

    start() {
        // 数据由 UIMgr.dispatch 派发的 openUIBattleOver 回调加载，启动时不再重复渲染
    }

    update(deltaTime: number) {

    }


    uiClose() {
        this.unscheduleAllCallbacks();
        super.uiClose();
    }

    /**
     * 打开结算界面回调（UIGame 每局结束后通过 UIMgr.dispatch 派发）
     */
    private openUIBattleOverCallBack(data: BattleOverData): void {
        this.refreshBattleOver(data);
    }

    /**
     * 显示双方名称与血量，并做 2 秒隐藏一个 hp 节点的扣血表现
     */
    private refreshBattleOver(data: BattleOverData | null): void {
        const myHp = data ? data.myHp : 0;
        const enHp = data ? data.enHp : 0;
        const loser = data && data.loser !== undefined ? data.loser : PawnCampType.diren;
        const session = MatchModel.Self().session;
        const myName = '我';
        const enName = (session && session.opponent) ? session.opponent.name : '对手';
        if (this.myitem) {
            this.myitem.initData({ name: myName, camp: PawnCampType.my, headid: 1, extraHp: myHp });
            // 失败方先显示扣血前的血量（剩余+1），等待 2 秒动画隐藏刚扣掉的一个
            this.myitem.setHp(loser === PawnCampType.my ? myHp + 1 : myHp);
        }
        if (this.dfitem) {
            this.dfitem.initData({ name: enName, camp: PawnCampType.diren, headid: 1, extraHp: enHp });
            this.dfitem.setHp(loser === PawnCampType.diren ? enHp + 1 : enHp);
        }
        this.playLostHp(loser, myHp, enHp);
    }



    /**
     * 对失败方刚被扣掉的 hp 做 2 秒隐藏动画（扣血表现）
     * @param myHp 我方剩余血量
     * @param enHp 敌方剩余血量
     */
    private playLostHp(loser: number, myHp: number, enHp: number): void {
        const item = loser === PawnCampType.my ? this.myitem : this.dfitem;
        const hp = loser === PawnCampType.my ? myHp : enHp;
        if (!item) return;
        const hpNode = item.node.getChildByName('hp');
        if (!hpNode) return;
        const hpArr = hpNode.children;
        // 剩余 hp 个亮着时，下标 hp 即刚被扣掉的那一个（上一局还亮，本局熄灭）
        if (hp >= BATTLE_MAX_HP) {
            this.scheduleOnce(this.dispatchBattleOverEnd, 0.1);
            return;
        }
        const hn = hpArr[hp];
        if (!hn) {
            this.scheduleOnce(this.dispatchBattleOverEnd, 0.1);
            return;
        }
        hn.active = true;
        hn.setScale(1, 1, 1);
        tween(hn)
            .to(2, { scale: Vec3.ZERO }, { easing: 'quadOut' })
            .call(() => {
                if (hn && hn.isValid) hn.active = false;
                this.dispatchBattleOverEnd();
            })
            .start();
    }

    /**
     * 动画结束：直接关闭界面并转交 UIGame 处理下一局（刷新数据 + 抽卡）
     * 关闭消息通过 UIMgr uiClose 的 MsgMgr 派发，UIGame 监听 GameView_Msg.Close 收到后刷新并 startRound
     */
    private dispatchBattleOverEnd(): void {
        MsgMgr.emit(GameMsgType.closeUIBattleOver, null);
        this.uiClose();
    }
}

/** 每局结算数据（UIGame 通过 UIMgr.dispatch 派发） */
export interface BattleOverData {
    /**我方剩余血量（扣血动画的本局起始血量） */
    myHp: number;
    /**敌方剩余血量 */
    enHp: number;
    /**本局失败方（扣血表现作用方） */
    loser: number;
}