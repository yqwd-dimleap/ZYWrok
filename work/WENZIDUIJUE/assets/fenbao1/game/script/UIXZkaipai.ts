import { _decorator, Button, find, Label, Node, ProgressBar } from 'cc';
import BaseView from 'db://assets/script/Base/BaseView';
import { Game_FenBao1_Type } from 'db://assets/script/Message/UIEnum';
import { GameView_Cengji } from 'db://assets/script/Message/UIMgr';
import { ObjectPool } from 'db://assets/script/Message/ObjectPool';
import MsgMgr from 'db://assets/script/Message/MsgMgr';
import { CardData, KaiPaiModel, CARD_TIMEOUT_SECONDS, XZKaipaiPanelData } from './KaiPaiModel';
import { GameModel, ROUND_PICK_COUNT } from './GameModel';
import { PawnCampType } from './PawnModel';
import { GameMsgType } from './GameMsgEnum';
import { xzkaipaiitem } from './xzkaipaiitem';

const { ccclass } = _decorator;

@ccclass('UIXZkaipai')
export class UIXZkaipai extends BaseView {
  private f_kapai: Node = null;
  private cards: CardData[] = [];
  private isBlessingPick = false;
  private tgcf: Node = null;
  private timebg: Node = null;
  private labjushu: Label = null;
  private jdt: ProgressBar = null;
  private btnUpdata:Button = null;
  private btnCFTGCFAd: Button = null;
  private timeoutElapsed = 0;
  private timeoutRunning = false;
  /** 本局当前第几次选择（labjushu 当前值） */
  private curPick = 0;
  /** 已显示所在局（换局时重置 curPick） */
  private lastRound = -1;

  public init(): void {
    super.init();
    this._cengji = GameView_Cengji.Window;
    this.EventList.push({ msgenum: GameMsgType.openUIXZkaipai, eventCb: this.openUIXZkaipaiCallBack.bind(this) });
  }

  protected onLoad(): void {
    super.onLoad();
    this.f_kapai = find('center/kapai', this.node);
    this.timebg = this.centerNode.getChildByName("default_btn_disabled");
    this.labjushu = this.centerNode.getChildByName("labjushu").getComponent(Label);
    this.jdt = this.centerNode.getChildByName("ProgressBar").getComponent(ProgressBar);
    this.tgcf = this.centerNode.getChildByName("tgbg");
    this.btnUpdata = this.centerNode.getChildByName("btnupdata").getComponent(Button);
    this.btnCFTGCFAd = this.centerNode.getChildByName("btnCFTGCFAd").getComponent(Button);
  }

  start(): void {
    this.btnUpdata.node.on(Node.EventType.TOUCH_END,this.onclick,this);
    this.btnCFTGCFAd.node.on(Node.EventType.TOUCH_END,this.onCFTGCFAd,this);
  }

  protected onDestroy(): void {
    this.timeoutRunning = false;
    if (this.btnUpdata && this.btnUpdata.node && this.btnUpdata.node.isValid &&
      this.btnCFTGCFAd && this.btnCFTGCFAd.node && this.btnCFTGCFAd.node.isValid) {
      this.btnUpdata.node.off(Node.EventType.TOUCH_END, this.onclick, this);
      this.btnCFTGCFAd.node.off(Node.EventType.TOUCH_END, this.onCFTGCFAd, this);
    }
  }

  update(dt: number): void {
    if (!this.timeoutRunning) return;
    this.timeoutElapsed += dt;
    if (this.timeoutElapsed >= CARD_TIMEOUT_SECONDS) {
      this.timeoutElapsed = CARD_TIMEOUT_SECONDS;
      this.jdt.progress = 1;
      this.timeoutRunning = false;
      this.selectOnTimeout();
      return;
    }
    this.jdt.progress = this.timeoutElapsed / CARD_TIMEOUT_SECONDS;
  }

  /** 打开/刷新候选牌（隐藏后再次打开时同样走这里） */
  private openUIXZkaipaiCallBack(data: XZKaipaiPanelData) {
    // 每次打开面板计为一次新的选择；换局时重置计数
    const curRound = GameModel.Self().curRound;
    if (this.lastRound !== curRound) {
      this.lastRound = curRound;
      this.curPick = 0;
    }
    this.curPick++;
    this.isBlessingPick = data.isBlessingPick;
    this.refreshPanel(data.cards);
  }

  /** 重建候选牌、轮数显示与超时进度 */
  private refreshPanel(data: CardData[]): void {
    this.cards = data || [];
    if (!this.f_kapai) return;
    // 先清理上一轮节点，避免重复堆叠
    this.clearCards();
    for (const card of this.cards) {
      ObjectPool.Self().acquire(Game_FenBao1_Type.xzkaipaiitem, (node: Node) => {
        node.parent = this.f_kapai;
        node.active = true;
        const comp = node.getComponent(xzkaipaiitem);
        if (comp) comp.initData(card.rogueId);
      });
    }
    this.refreshDisplay();
    this.resetTimeout();
  }

  /** 刷新天官赐福与当前轮数显示 */
  private refreshDisplay(): void {
    const hasTgcf = this.isBlessingPick;
    this.tgcf.active = hasTgcf;
    this.btnUpdata.node.active = !hasTgcf;
    this.btnCFTGCFAd.node.active = hasTgcf;
    // 本局可选卡总数按配置 ROUND_PICK_COUNT[curRound-1]，当前值为本局已进行的第几次选择
    if (hasTgcf) {
      this.labjushu.string = '';
    } else {
      const total = ROUND_PICK_COUNT[GameModel.Self().curRound - 1] || 0;
      this.labjushu.string = this.curPick + '/' + total;
    }
  }

  /** 重置 10 秒选卡超时进度 */
  private resetTimeout(): void {
    this.timeoutElapsed = 0;
    this.timeoutRunning = this.cards.length > 0;
    this.jdt.progress = 0;
  }

  /** 超时后从当前候选中随机选择一张，复用点击卡牌消息链路 */
  private selectOnTimeout(): void {
    if (this.cards.length <= 0) return;
    const card = this.cards[Math.floor(Math.random() * this.cards.length)];
    MsgMgr.emit(GameMsgType.clickxzkaipaiitem, card.rogueId);
  }

  /** 回收候选牌节点 */
  private clearCards(): void {
    if (!this.f_kapai) return;
    const len = this.f_kapai.children.length;
    for (let i = len - 1; i >= 0; i--) {
      ObjectPool.Self().release(Game_FenBao1_Type.xzkaipaiitem, this.f_kapai.children[i]);
    }
  }

  /** 广告免费：提交当前全部候选卡。 */
  private onCFTGCFAd(): void {
    if (!this.isBlessingPick || this.cards.length <= 0) return;
    this.timeoutRunning = false;
    MsgMgr.emit(GameMsgType.clickCFTGCFAd, this.cards.slice());
  }

  private onclick(): void {
    console.log("按钮刷新被点击");
    this.refreshPanel(KaiPaiModel.Self().genOffer(PawnCampType.my));
  }

  uiClose() {
    this.timeoutRunning = false;
    this.isBlessingPick = false;
    this.clearCards();
    super.uiClose();
  }
}