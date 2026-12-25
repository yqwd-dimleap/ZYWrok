import { _decorator, Graphics, Label, Node, Sprite, Tween, instantiate, Vec3, tween, find } from 'cc';
import BaseView from 'db://assets/script/Base/BaseView';
import { Game_FenBao1_Type } from 'db://assets/script/Message/UIEnum';
import { GameView_Cengji, GameView_Msg } from 'db://assets/script/Message/UIMgr';
import UIMgr from 'db://assets/script/Message/UIMgr';
import MsgMgr from 'db://assets/script/Message/MsgMgr';
import ResMgr, { BundleType } from 'db://assets/script/Message/ResMgr';
import { GameModel, MyPawn, ROUND_PICK_COUNT, BATTLE_MAX_HP, xz_time_min, xz_time_max, XZ_SPAWN_ANIM_TIME, XZ_SPAWN_GAP, XZ_MOVE_ANIM_TIME, CardEffectPlayed } from './GameModel';
import { KaiPaiModel, CardData, XZKaipaiPanelData } from './KaiPaiModel';
import { PawnCampType, PawnModel, UnitState } from './PawnModel';
import { xbitem } from './xbitem';
import { ViewModel } from 'db://assets/script/Model/ViewModel';
import { MatchModel } from '../../pipei/script/MatchModel';
import { BattleMsgType, GameMsgType } from './GameMsgEnum';
import { BattleOverData } from './UIBattleOver';
import { UIGameOver } from './UIGameOver';

const { ccclass } = _decorator;

@ccclass('UIGame')
export class UIGame extends BaseView {
  private huabi: Graphics = null;
  private f_xbNode: Node = null;
  private model: GameModel = null;
  private kaiPai: KaiPaiModel = null;
  private yctxNode: Node = null;

  /** 本局双方剩余选卡次数 */
  private myPickLeft = 0;
  private enPickLeft = 0;
  /** 敌方预取的候选卡（每轮 startRound 同时从池中预取 3 张） */
  private enOffers: CardData[] = [];
  /** 本张是否已选：双方都选完才推进下一张 */
  private myPickedThisPick = false;
  private enPickedThisPick = false;
  /** 本张双方暂存的卡（选择时不立即生成，等双方都选完才统一应用生成） */
  private pendingMyCard: CardData = null;
  private pendingEnCard: CardData = null;
  /** 本次生成中需要从移动到待机收尾的已有单位视图 */
  private movingViews = new Set<Node>();
  /** 本次等待的动画总数（开局部署 + 选卡生成 + 重排平移，统一计数） */
  private animTotal = 0;
  /** 本次等待动画已完成数 */
  private animDone = 0;
  /** 动画计数等待为哪种推进：选卡推进、开局抽牌或天官赐福生成 */
  private advanceMode: 0 | 1 | 2 | 3 = 0;
  private fighting = false;
  /** 上一局失败方（天官赐福：下一局先多选1次；-1=无） */
  private bonusPickCamp: number = -1;
  /** 对局是否已退出（防止重复点击重复销毁） */
  private exited = false;
  /** 是否已绑定即时生成事件（模型单例，需防重复绑定） */
  private effectEventsBound = false;

  /** title 区域双方名称与血量显示 */
  private myTitleNode: Node = null;
  private dfTitleNode: Node = null;
  private myNameLab: Label = null;
  private dfNameLab: Label = null;
  private myHpNode: Node = null;
  private dfHpNode: Node = null;

  /** 提示节点 */
  private tipNode: Node = null;
  /** 提示文案 */
  private labtip: Label = null;
  /** tip 初始位置 */
  private tipInitialPosition: Vec3 = new Vec3();
  /** tip 省略号刷新开关 */
  private tipVisible = false;
  private tipBaseText = '';
  private tipDotIndex = 1;
  private tipDotElapsed = 0;
  /** 本次天官赐福选卡的阵营（-1=无） */
  private blessingCamp = -1;
  /** 是否正在天官赐福选卡 */
  private blessingPicking = false;

  /**自己失败的次数 */
  private mylosenum: number = 0;
  /**敌方失败的次数 */
  private dflosenum: number = 0;

  /** 每局结束扣血动画是否进行中（等待 UIBattleOver 关闭后开下一局） */
  private battleSettling = false;

  public init(): void {
    super.init();
    this._cengji = GameView_Cengji.UI;
    this.EventList.push({ msgenum: GameMsgType.clickxzkaipaiitem, eventCb: this.clickxzkaipaiitemCallBack.bind(this) });
    this.EventList.push({ msgenum: GameMsgType.clickCFTGCFAd, eventCb: this.onCFTGCFAdFree.bind(this) });
    this.EventList.push({ msgenum: GameMsgType.closeUIBattleOver, eventCb: this.onBattleOverClosed.bind(this) });
    this.model = GameModel.Self();
    PawnModel.Self().initPawnHero();
    PawnModel.Self().initBullet();
    this.kaiPai = KaiPaiModel.Self();
    this.kaiPai.initData(); // 打开对局前初始化随机卡数据
  }

  protected onLoad(): void {
    super.onLoad();
    this.huabi = find('center/map/Graphics', this.node) ? find('center/map/Graphics', this.node).getComponent(Graphics) : null;
    this.f_xbNode = find('center/map/XB', this.node);
    this.yctxNode = find('center/map/YCTX', this.node);
    PawnModel.Self().setRemoteAttackParent(this.yctxNode);
    this.myTitleNode = find('center/title/my', this.node);
    this.dfTitleNode = find('center/title/df', this.node);
    this.tipNode = this.centerNode.getChildByName('tip');
    this.labtip = this.tipNode.getChildByName('Label').getComponent(Label);
    this.tipInitialPosition = this.tipNode.position.clone();
    this.tipNode.active = false;
    if (this.myTitleNode) {
      this.myNameLab = this.myTitleNode.getChildByName('Label').getComponent(Label);
      this.myHpNode = this.myTitleNode.getChildByName('hp');
    }
    if (this.dfTitleNode) {
      this.dfNameLab = this.dfTitleNode.getChildByName('Label').getComponent(Label);
      this.dfHpNode = this.dfTitleNode.getChildByName('hp');
    }
  }

  start(): void {
    this.model.drawGridOnNode(this.huabi);
    this.bindRoundEvents();
    this.startMatch();
  }

  update(dt: number): void {
    PawnModel.Self().update(dt);
    if (this.fighting) this.model.battleUpdate(dt);
    if (this.tipVisible) {
      this.tipDotElapsed += dt;
      if (this.tipDotElapsed >= 0.3) {
        this.tipDotElapsed -= 0.3;
        this.tipDotIndex = this.tipDotIndex % 3 + 1;
        if (this.labtip) this.labtip.string = this.tipBaseText + '.'.repeat(this.tipDotIndex);
      }
    }
  }

  /** 刷新 title 区域：双方名称与剩余血量（hp 子节点按剩余血量显示） */
  public refreshTitleInfo(): void {
    const gm = this.model ? this.model : GameModel.Self();
    const session = MatchModel.Self().session;
    const myName = '我';
    const enName = (session && session.opponent) ? session.opponent.name : '对手';
    if (this.myNameLab) this.myNameLab.string = myName;
    if (this.dfNameLab) this.dfNameLab.string = enName;
    this.applyTitleHp(this.myHpNode, PawnCampType.my, gm.myHp);
    this.applyTitleHp(this.dfHpNode, PawnCampType.diren, gm.enHp);
  }

  /** 按剩余血量显示 title 下的 hp 子节点（hp1..hpN 前 hp 个亮起），并加载血量贴图（复用 pipeiitem 的加载方式） */
  private applyTitleHp(hpNode: Node, camp: number, hp: number): void {
    if (!hpNode) return;
    const hps = hpNode.children;
    for (let i = 0; i < hps.length; i++) {
      const n = hps[i];
      if (!n) continue;
      n.active = i < hp;
      const spr = n.getComponent(Sprite);
      if (spr && !spr.spriteFrame) ViewModel.Self().loadHpBg(camp, spr);
    }
  }

  /** 每局结束：打开结算界面（UIMgr.dispatch），等待扣血动画结束（closeUIBattleOver）后进入下一局 */
  private openBattleOver(winCamp: number): void {
    const gm = this.model ? this.model : GameModel.Self();
    const data: BattleOverData = {
      myHp: gm.myHp,
      enHp: gm.enHp,
      loser: winCamp === PawnCampType.my ? PawnCampType.diren : PawnCampType.my,
    };
    this.battleSettling = true;
    this.hidePickPanel();
    UIMgr.dispatch(Game_FenBao1_Type.UIBattleOver, GameMsgType.openUIBattleOver, data);
  }

  /** 结算界面动画结束关闭后回调：刷新 title 并进入下一局 */
  private onBattleOverClosed(): void {
    if (!this.battleSettling) return;
    this.battleSettling = false;
    this.refreshTitleInfo();
    if (this.node && this.node.isValid) {
      this.model.curRound++;
      this.unscheduleAllCallbacks();
      this.startRound();
    }
  }

  /** 开始一场完整比赛（7 局 4 胜） */
  public startMatch(): void {
    this.model.curRound = 1;
    this.model.myWin = 0;
    this.model.enWin = 0;
    this.model.myHp = BATTLE_MAX_HP;
    this.model.enHp = BATTLE_MAX_HP;
    this.model.squadMy.unitCount = {};
    this.model.squadMy.unitLevel = {};
    this.model.squadMy.formationRows = [];
    this.model.squadEn.unitCount = {};
    this.model.squadEn.unitLevel = {};
    this.model.squadEn.formationRows = [];
    this.mylosenum = 0;
    this.dflosenum = 0;
    this.model.ismyCFTGCF = false;
    this.model.isdfCFTGCF = false;
    this.bonusPickCamp = -1;
    this.blessingCamp = -1;
    this.blessingPicking = false;
    this.hideTip();
    this.clearField();
    this.model.initRound();
    this.refreshTitleInfo();
    this.startRound();
  }

  /** 开始一局 */
  public startRound(): void {
    if (this.model.curRound > 7) return;
    console.log('[对局] 第 ' + this.model.curRound + ' 局开始');
    this.fighting = false;
    this.hideTip();
    this.clearField();
    this.model.initRound();
    const count = ROUND_PICK_COUNT[this.model.curRound - 1];
    this.myPickLeft = count;
    this.enPickLeft = count;
    this.myPickedThisPick = false;
    this.enPickedThisPick = false;
    this.animTotal = 0;
    this.animDone = 0;
    this.advanceMode = 0;
    this.model.canChoose = true;
    // 先按上一局累计兵力部署展示；部署结束后再进入天官赐福或正常抽取
    this.deployAll(true);
    if (this.animTotal > 0) {
      this.advanceMode = 1;
      return;
    }
    this.beginRoundSelection();
  }

  /** 部署动画结束后，先完成天官赐福选卡，再开始本轮正常抽取。 */
  private beginRoundSelection(): void {
    this.blessingCamp = this.bonusPickCamp;
    this.bonusPickCamp = -1;
    //先屏蔽天官赐福入口
    // if (this.blessingCamp === PawnCampType.my) { 
    //   this.mylosenum++;
    //   if (this.mylosenum >= 2 && !this.model.ismyCFTGCF) {
    //     this.myPickLeft += 1;
    //     console.log('[天官赐福] 我方上一局失败，本局先额外选卡');
    //     this.beginMyBlessingPick();
    //     return;
    //   }
    // }
    // if (this.blessingCamp === PawnCampType.diren) {
    //   this.dflosenum++;
    //   if (this.dflosenum >= 2 && !this.model.isdfCFTGCF) {
    //     this.enPickLeft += 1;
    //     console.log('[天官赐福] 敌方上一局失败，本局先额外选卡');
    //     this.beginEnemyBlessingPick();
    //     return;
    //   }
    // }
    this.blessingCamp = -1;
    this.prefetchBoth();
  }

  /** 我方天官赐福选卡：等待玩家选择后，再开始本轮正常抽取。 */
  private beginMyBlessingPick(): void {
    this.blessingPicking = true;
    this.myPickedThisPick = false;
    this.enPickedThisPick = false;
    this.showPickPanel(this.kaiPai.genOffer(PawnCampType.my), true);
  }

  /** 敌方天官赐福选卡：显示提示并等待敌方选择后，再开始本轮正常抽取。 */
  private beginEnemyBlessingPick(): void {
    this.blessingPicking = true;
    this.myPickedThisPick = false;
    this.enPickedThisPick = false;
    this.enOffers = this.kaiPai.genOffer(PawnCampType.diren);
    this.showTip('敌方天官赐福');
    const delay = xz_time_min + Math.random() * (xz_time_max - xz_time_min);
    this.scheduleOnce(() => { this.enemyAutoPick(); }, delay);
  }

  /** 请求我方选卡：本张开始时显示候选（不扣次数，等待双方都选中） */
  public requestMyPick(): void {
    if (this.myPickLeft <= 0 || !this.model.canChoose) return;
    const cards = this.kaiPai.genOffer(PawnCampType.my);
    this.showPickPanel(cards, false);
  }

  /** 请求敌方选卡（延迟模拟思考，延迟由 xz_time_min/xz_time_max 决定，从回合初已预取的敌方池中随机选 1 张） */
  public requestEnemyPick(): void {
    if (this.enPickLeft <= 0) return;
    const delay = xz_time_min + Math.random() * (xz_time_max - xz_time_min);
    console.log('[选择卡牌] 敌方 正在思考，' + delay.toFixed(1) + ' 秒后选择');
    this.scheduleOnce(() => { this.enemyAutoPick(); }, delay);
  }

  /** 回合开始：双方同时从各自随机池预取本张候选（我方 3 张立即显示，敌方 3 张供延迟选择） */
  private prefetchBoth(): void {
    this.enOffers = this.kaiPai.genOffer(PawnCampType.diren);
    this.requestMyPick();
    this.requestEnemyPick();
  }

  /** 双方某一张都选完后，推进到下一张；次数用尽则开战 */
  private tryAdvance(): void {
    if (!this.myPickedThisPick || !this.enPickedThisPick) return;
    // 双方选卡统一应用，避免先选一方提前生成。
    if (this.pendingMyCard) this.kaiPai.pick(PawnCampType.my, this.pendingMyCard);
    if (this.pendingEnCard) this.kaiPai.pick(PawnCampType.diren, this.pendingEnCard);
    this.pendingMyCard = null;
    this.pendingEnCard = null;
    this.myPickedThisPick = false;
    this.enPickedThisPick = false;
    // 本轮动画（生成/平移）未结束时，先挂起推进。
    if (this.animTotal > 0) {
      this.advanceMode = 2;
      return;
    }
    this.advanceAfterPick();
  }

  /** 本轮生成动画完成（或无新增单元）后，进入下一张或开战。 */
  private advanceAfterPick(): void {
    if (this.myPickLeft > 0 && this.enPickLeft > 0) {
      this.prefetchBoth();
    } else {
      this.finishPicking();
    }
  }

  /** 显示选卡面板：未创建则创建，已创建则先显示再刷新候选牌 */
  private showPickPanel(cards: CardData[], isBlessingPick: boolean): void {
    const data: XZKaipaiPanelData = { cards, isBlessingPick };
    if (!UIMgr.checkModule(Game_FenBao1_Type.UIXZkaipai)) {
      UIMgr.dispatch(Game_FenBao1_Type.UIXZkaipai, GameMsgType.openUIXZkaipai, data);
    } else {
      UIMgr.show(Game_FenBao1_Type.UIXZkaipai);
      MsgMgr.emit(GameMsgType.openUIXZkaipai, data);
    }
  }

  /** 隐藏选卡面板（保留实例，下次直接刷新） */
  private hidePickPanel(): void {
    UIMgr.hide(Game_FenBao1_Type.UIXZkaipai);
  }

  /** 显示 tip：0.2 秒移动到 x=260，并启动省略号刷新。 */
  private showTip(text: string): void {
    if (!this.tipNode || !this.tipNode.isValid) return;
    this.tipBaseText = text;
    this.tipDotIndex = 1;
    this.tipDotElapsed = 0;
    this.tipVisible = true;
    if (this.labtip) this.labtip.string = text + '.';
    Tween.stopAllByTarget(this.tipNode);
    if (!this.tipNode.active) {
      this.tipNode.setPosition(this.tipInitialPosition);
      this.tipNode.active = true;
    }
    const target = new Vec3(0, this.tipInitialPosition.y, this.tipInitialPosition.z);
    tween(this.tipNode).to(0.2, { position: target }, { easing: 'quadOut' }).start();
  }

  /** 关闭 tip：停止刷新内容，0.2 秒缓动回初始位置后隐藏节点。 */
  private hideTip(): void {
    this.tipVisible = false;
    if (!this.tipNode || !this.tipNode.isValid) return;
    Tween.stopAllByTarget(this.tipNode);
    if (!this.tipNode.active) {
      this.tipNode.setPosition(this.tipInitialPosition);
      return;
    }
    const target = new Vec3(this.tipInitialPosition.x, this.tipInitialPosition.y, this.tipInitialPosition.z);
    tween(this.tipNode)
      .to(0.2, { position: target }, { easing: 'quadOut' })
      .call(() => {
        if (!this.tipVisible && this.tipNode && this.tipNode.isValid) this.tipNode.active = false;
      })
      .start();
  }

  /** 清空战场小兵节点 */
  public clearField(): void {
    this.movingViews.clear();
    if (this.f_xbNode) {
      for (let i = this.f_xbNode.children.length - 1; i >= 0; i--) {
        this.f_xbNode.children[i].destroy();
      }
    }
    if (this.model) {
      this.model.squadMy.units = [];
      this.model.squadEn.units = [];
    }
  }

  /** 部署双方累计兵力到格子（并生成视图） */
  public deployAll(trackDone: boolean = false): void {
    this.deployCamp(PawnCampType.my, this.model.squadMy, trackDone);
    this.deployCamp(PawnCampType.diren, this.model.squadEn, trackDone);
  }

  /** 部署一方并创建视图 */
  public deployCamp(camp: number, sd, trackDone: boolean = false): MyPawn[] {
    const pawns = this.model.deploy(sd, camp);
    const parentNode = this.f_xbNode;
    for (let i = 0; i < pawns.length; i++) {
      if (trackDone) this.animTotal++;
      this.spawnPawnView(pawns[i], parentNode, pawns[i].spawnGroupIndex, trackDone);
    }
    return pawns;
  }

  /** 加载 xbitem 预制体并创建小兵视图（缩放 0.1→1，时长与间隔由常量控制） */
  public spawnPawnView(pawn: MyPawn, parent: Node, delayIndex: number = 0, trackDone: boolean = false): void {
    const fn = (issuess: boolean, pre: Node | null) => {
      if (!issuess || !pre || !this.node || !this.node.isValid) {
        if (trackDone) this.onAnimDone();
        return;
      }
      const delay = delayIndex * XZ_SPAWN_GAP;
      this.scheduleOnce(() => {
        if (!this.node || !this.node.isValid) {
          if (trackDone) this.onAnimDone();
          return;
        }
        const node = instantiate(pre);
        node.parent = parent;
        const start = pawn.spawnFrom;
        node.setPosition(start.x, start.y, 0);
        node.setScale(0.1, 0.1, 0.1);
        if (trackDone) pawn.state = UnitState.Moving;
        const comp = node.getComponent(xbitem);
        if (comp) {
          comp.initData(pawn, this.yctxNode);
          pawn.view = node;
          node.setPosition(start.x, start.y, 0);
        }
        if (trackDone) {
          this.movingViews.add(node);
          if (comp) comp.playMove();
        }
        // 先显现，再移动到本次排布的最终槽位。
        const spawnTween = tween(node)
          .to(XZ_SPAWN_ANIM_TIME, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' })
          .to(XZ_MOVE_ANIM_TIME, { position: new Vec3(pawn.pos.x, pawn.pos.y, 0) });
        if (trackDone) spawnTween.call(() => this.onAnimDone());
        spawnTween.start();
      }, delay);
    };
    ResMgr.fenbaoLoad_Prefab(Game_FenBao1_Type.xbitem, fn, BundleType.fenbao1);
  }

  /** 我方选择一张卡后：应用；若敌方已选则下一步，否则等待敌方选择 */
  public onPlayerPick(card: CardData): void {
    if (!this.model.canChoose || this.myPickedThisPick || this.myPickLeft <= 0) return;
    if (this.blessingPicking) {
      if (this.blessingCamp !== PawnCampType.my) return;
      this.blessingPicking = false;
      this.myPickLeft--;
      this.hidePickPanel();
      console.log('[天官赐福] 我方 选择:' + (card ? card.rogueId : '') + ' 剩余:' + this.myPickLeft);
      this.finishBlessingPick(PawnCampType.my, [card]);
      return;
    }
    this.myPickedThisPick = true;
    this.pendingMyCard = card;
    this.myPickLeft--;
    this.hidePickPanel();
    console.log('[选择卡牌] 我方 选择:' + (card ? card.rogueId : '') + ' 剩余:' + this.myPickLeft);
    if (this.enPickedThisPick) {
      this.hideTip();
      console.log('[选择卡牌] 我方 已选完，双方完成，下一步');
    } else {
      this.showTip('等待敌方选择');
      console.log('[选择卡牌] 我方 选择完成，等待敌方选择');
    }
    this.tryAdvance();
  }

  /** 广告免费：获取当前天官赐福的全部候选卡。 */
  private onCFTGCFAdFree(cards: CardData[]): void {
    if (!this.model.canChoose || !this.blessingPicking || this.blessingCamp !== PawnCampType.my || this.myPickLeft <= 0) return;
    this.myPickLeft--;
    this.hidePickPanel();
    this.finishBlessingPick(PawnCampType.my, cards);
  }

  /** 天官赐福选择完成：应用卡牌并结束本阵营本场天官赐福资格。 */
  private finishBlessingPick(camp: number, cards: CardData[]): void {
    this.blessingPicking = false;
    this.blessingCamp = -1;
    for (const card of cards) {
      this.kaiPai.pick(camp, card);
    }
    if (camp === PawnCampType.my) this.model.ismyCFTGCF = true;
    else this.model.isdfCFTGCF = true;
    this.pendingMyCard = null;
    this.pendingEnCard = null;
    this.myPickedThisPick = false;
    this.enPickedThisPick = false;
    this.hideTip();
    if (this.animTotal > 0) {
      this.advanceMode = 3;
      return;
    }
    this.prefetchBoth();
  }

  /** 敌方自动随机选卡：延迟到点直接选；若我方还没选完则等待，双方都选完才推进 */
  public enemyAutoPick(): void {
    if (this.enPickLeft <= 0 || this.enPickedThisPick) return;
    const offers = this.enOffers;
    if (!offers || offers.length <= 0) return;
    const card: CardData = offers[Math.floor(Math.random() * offers.length)];
    if (this.blessingPicking) {
      if (this.blessingCamp !== PawnCampType.diren) return;
      this.blessingPicking = false;
      this.enPickLeft--;
      console.log('[天官赐福] 敌方 选择:' + (card ? card.rogueId : '') + ' 剩余:' + this.enPickLeft);
      this.finishBlessingPick(PawnCampType.diren, [card]);
      return;
    }
    this.enPickedThisPick = true;
    this.pendingEnCard = card;
    this.enPickLeft--;
    this.hideTip();
    console.log('[选择卡牌] 敌方 选择:' + (card ? card.rogueId : '') + ' 剩余:' + this.enPickLeft);
    if (this.myPickedThisPick) {
      console.log('[选择卡牌] 敌方 已选完，双方完成，下一步');
    } else {
      console.log('[选择卡牌] 敌方 选择完成，等待我方选择');
    }
    this.tryAdvance();
  }

  /** 双方本局选卡全部完成：不重建视图（即时生成已建好），补齐缺视图后开战 */
  public finishPicking(): void {
    if (!this.model.canChoose) return;
    this.model.canChoose = false;
    this.hidePickPanel();
    this.renderAllViews();
    console.log('[对局] 双方选卡完成，开始战斗');
    this.startFighting();
  }

  /** 为所有尚无视图的存活单元补建视图（部署/即时生成后统一兜底） */
  public renderAllViews(): void {
    if (!this.f_xbNode) return;
    let myIdx = 0;
    for (const u of this.model.squadMy.units) {
      if (u.alive && !u.view) { this.spawnPawnView(u, this.f_xbNode, myIdx); myIdx++; }
    }
    let enIdx = 0;
    for (const u of this.model.squadEn.units) {
      if (u.alive && !u.view) { this.spawnPawnView(u, this.f_xbNode, enIdx); enIdx++; }
    }
  }

  /** 双方选卡完成后开始对战 */
  public startFighting(): void {
    if (this.model.playing || this.fighting) return;
    this.model.playing = true;
    this.fighting = true;
  }

  /** 监听一局结束（在 start 里注册） */
  public bindRoundEvents(): void {
    this.model.event.off(BattleMsgType.roundEnd, this.handleRoundEnd, this);
    this.model.event.on(BattleMsgType.roundEnd, this.handleRoundEnd, this);
    if (!this.effectEventsBound) {
      this.effectEventsBound = true;
      this.model.event.on(BattleMsgType.pawnSpawned, this.onPawnSpawned, this);
      this.model.event.on(BattleMsgType.pawnRearranged, this.onPawnRearranged, this);
      this.model.event.on(BattleMsgType.effectPlayed, this.onEffectPlayed, this);
    }
  }

  /** 解除一局结束监听（界面销毁时调用，避免单例模型残留回调） */
  public unbindRoundEvents(): void {
    if (!this.model) return;
    this.model.event.off(BattleMsgType.roundEnd, this.handleRoundEnd, this);
    if (this.effectEventsBound) {
      this.effectEventsBound = false;
      this.model.event.off(BattleMsgType.pawnSpawned, this.onPawnSpawned, this);
      this.model.event.off(BattleMsgType.pawnRearranged, this.onPawnRearranged, this);
      this.model.event.off(BattleMsgType.effectPlayed, this.onEffectPlayed, this);
    }
  }

  /** 即时生成回调：按整批 placement 的顺序错峰创建视图。 */
  private onPawnSpawned(pawn: MyPawn, _camp: number, spawnGroupIndex: number): void {
    if (!this.f_xbNode || !pawn || pawn.view) return;
    this.animTotal++;
    this.spawnPawnView(pawn, this.f_xbNode, spawnGroupIndex, true);
  }

  /** 重排回调：已有单位按 placement 顺序错峰移动到新位置。 */
  private onPawnRearranged(pawn: MyPawn, _from: Vec3, to: Vec3, _camp: number, delayIndex: number): void {
    if (!pawn) return;
    this.animTotal++;
    this.scheduleOnce(() => {
      const view = pawn.view;
      if (!view || !view.isValid || pawn.alive === false) {
        this.onAnimDone();
        return;
      }
      this.movingViews.add(view);
      pawn.state = UnitState.Moving;
      const item = view.getComponent(xbitem);
      if (item) item.playMove();
      tween(view)
        .to(XZ_MOVE_ANIM_TIME, { position: new Vec3(to.x, to.y, 0) })
        .call(() => { this.onAnimDone(); })
        .start();
    }, delayIndex * XZ_SPAWN_GAP);
  }

  /** 动画计数完成回调：整批生成/移动全部完成后统一恢复待机并推进流程。 */
  private onAnimDone(): void {
    this.animDone++;
    if (this.animDone < this.animTotal) return;
    for (const view of this.movingViews) {
      if (!view.isValid) continue;
      const item = view.getComponent(xbitem);
      if (!item) continue;
      if (item.pawn) item.pawn.state = UnitState.Idle;
      item.playIdle();
    }
    this.movingViews.clear();
    const mode = this.advanceMode;
    this.animTotal = 0;
    this.animDone = 0;
    this.advanceMode = 0;
    if (mode === 1) this.beginRoundSelection();
    else if (mode === 2) this.advanceAfterPick();
    else if (mode === 3) this.prefetchBoth();
  }

  /** 卡牌效果播放回调：预留动画演出方法，当前仅日志 */
  private onEffectPlayed(data: CardEffectPlayed): void {
    this.playEffectAnimation(data);
  }

  /**
   * 预留动画演出方法：选中卡牌后播放“卡牌飞入/单元出现/升级闪亮”等动画。
   * 当前为空实现，后续在此接入 tween / spine 演出。
   */
  public playEffectAnimation(data: CardEffectPlayed): void {
    // 预留动画演出入口（card-effect-played 事件数据）
    void data;
  }

  /** 一局结束回调：一方全部战斗单位死亡则对方胜一局 */
  public handleRoundEnd(winCamp: number): void {
    this.fighting = false;
    this.model.playing = false;
    console.log('[对局] 第' + this.model.curRound + '局结束，胜方:', winCamp === PawnCampType.my ? '我方' : '敌方', '比分 ' + this.model.myWin + ':' + this.model.enWin);
    if (this.model.myWin >= 4 || this.model.enWin >= 4 || this.model.curRound >= 7) {
      this.finishMatch();
    } else {
      // 天官赐福：记录本局失败方（胜方对立面）
      this.bonusPickCamp = (winCamp === PawnCampType.my) ? PawnCampType.diren : PawnCampType.my;
      // 打开对局结算界面做扣血动画；动画结束收到 closeUIBattleOver 后再进入下一局
      this.openBattleOver(winCamp);
    }
  }

  /** 整场比赛结束：打开结算界面 */
  public finishMatch(): void {
    const win = this.model.myWin >= 4;
    this.hidePickPanel();
    this.kaiPai.clearMatchPickData();
    this.model.clearMatchSelectData();
    UIMgr.show(Game_FenBao1_Type.UIGameOver, () => {
      const ov = UIMgr.getInstance(Game_FenBao1_Type.UIGameOver) as UIGameOver | null;
      if (ov) {
        const title = find('center/labtitle', ov.node);
        const name = find('center/labname', ov.node);
        const titleLabel = title ? title.getComponent(Label) : null;
        if (titleLabel) titleLabel.string = win ? '胜利' : '失败';
        const nameLabel = name ? name.getComponent(Label) : null;
        if (nameLabel) nameLabel.string = '比分 ' + this.model.myWin + ' : ' + this.model.enWin;
        // 结算面板任何方式关闭后统一清理对局，避免接管其按钮导致重复触发
        MsgMgr.off(GameView_Msg.Close, this.onSettlementClosed, this);
        MsgMgr.on(GameView_Msg.Close, this.onSettlementClosed, this);
      }
    });
  }

  /** 结算面板关闭后清理对局界面与选卡面板 */
  private onSettlementClosed(msgname: string): void {
    if (msgname !== Game_FenBao1_Type.UIGameOver) return;
    if (this.exited) return;
    this.exited = true;
    MsgMgr.off(GameView_Msg.Close, this.onSettlementClosed, this);
    // 选卡面板与主界面都要先解除消息监听再销毁，并从 UIMgr 注册表移除，
    // 否则残留的已销毁实例会导致下一场对局无法再次打开。
    const kp = UIMgr.getInstance(Game_FenBao1_Type.UIXZkaipai);
    if (kp) kp.uiClose();
    UIMgr.destroy(Game_FenBao1_Type.UIXZkaipai);
    this.uiClose();
    UIMgr.destroy(Game_FenBao1_Type.UIGame);
  }

  /** 点击选择卡牌item回调：收到 rogue_id，按 id 取完整卡数据后选中（需求1） */
  private clickxzkaipaiitemCallBack(rogueId: number) {
    const card = this.kaiPai.getCardDataById(PawnCampType.my, rogueId);
    if (!card) {
      console.error('点击的卡牌数据不存在，rogue_id=' + rogueId);
      return;
    }
    this.onPlayerPick(card);
  }

  /** 关闭界面：先解除模型事件与战斗状态，再销毁节点 */
  public uiClose(): void {
    this.unscheduleAllCallbacks();
    this.tipVisible = false;
    this.blessingPicking = false;
    if (this.tipNode && this.tipNode.isValid) Tween.stopAllByTarget(this.tipNode);
    this.unbindRoundEvents();
    PawnModel.Self().clearCombatEffects();
    PawnModel.Self().setRemoteAttackParent(null);
    this.fighting = false;
    if (this.model) {
      this.model.playing = false;
      this.model.canChoose = false;
    }
    super.uiClose();
  }
}