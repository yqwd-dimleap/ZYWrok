import { _decorator, Button, Component, error, Label, Node, Sprite, SpriteFrame } from 'cc';
import { PawnConfig } from './GameModel';
import { KaiPaiModel, RandomCardData } from './KaiPaiModel';
import { PawnModel } from './PawnModel';
import MsgMgr from 'db://assets/script/Message/MsgMgr';
import { GameMsgType } from './GameMsgEnum';

const { ccclass } = _decorator;

@ccclass('xzkaipaiitem')
export class xzkaipaiitem extends Component {
  /** 卡牌 rogue_id */
  public xzData: number = 0;
  /** 小兵icon */
  private icon: Sprite = null;
  /**名称 */
  private labnum: Label = null;
  /**点击按钮 */
  private mybtn: Button = null;
  /**卡牌背景 */
  private bg: Sprite = null;
  /**卡牌描述 */
  private labdes: Label = null;
  /** 小兵角标icon */
  private xbjbicon: Sprite = null;
  /**当前卡牌id */
  private mycardid: number = 1;

  protected onLoad(): void {
    this.icon = this.node.getChildByName('icon').getComponent(Sprite);
    this.labnum = this.node.getChildByName('labnum').getComponent(Label);
    this.mybtn = this.node.getComponent(Button);
    this.bg = this.node.getComponent(Sprite);
    this.labdes = this.node.getChildByName('labdes').getComponent(Label);
    this.xbjbicon = this.node.getChildByName('xbjb1').getComponent(Sprite);
  }

  protected start(): void {
    this.mybtn.node.on(Node.EventType.TOUCH_END, this.onClick, this);
  }

  protected onDestroy(): void {
    this.mybtn.node.off(Node.EventType.TOUCH_END, this.onClick, this);
  }

  /** 初始化卡牌显示 */
  /** 按 rogue_id 初始化卡牌显示（需求1：用 id 取 RandomCardData） */
  public initData(cardId: number) {
    this.mycardid = cardId;
    this.xzData = cardId;
    const _randomcarddata: RandomCardData = KaiPaiModel.Self().getRandomCardData(cardId);
    if (_randomcarddata) {
      this.labdes.string = _randomcarddata.skill_desc;
      KaiPaiModel.Self().getXZCardBGImage(_randomcarddata.tier, (spr: SpriteFrame) => {
        if (this.node && this.node.isValid) {
          this.bg.spriteFrame = spr;
        }
      })
      KaiPaiModel.Self().getXZCardIconImage(_randomcarddata.tier, (spr: SpriteFrame) => {
        if (this.node && this.node.isValid) {
          this.xbjbicon.spriteFrame = spr;
        }
      })
      // target_hero_id → PawnZType 后取兵种图标
      const zType = KaiPaiModel.targetHeroToZType(_randomcarddata.target_hero_id);
      const img = PawnConfig[zType] ? PawnConfig[zType].img : '';
      this.labnum.string = KaiPaiModel.Self().getXZCardNumDes(_randomcarddata);
      // PawnModel.Self().loadBingIamge(img, (spr: SpriteFrame) => {
      //   // 防止异步回调覆盖已被复用的卡牌图标
      //   if (this.icon && this.icon.isValid && this.mycardid === cardId) this.icon.spriteFrame = spr;
      // });
    } else {
      console.error(`${this.node.name}获取随机卡牌数据错误，错误id${cardId}`);
    }
  }

  /** 点击派发消息 */
  public onClick(): void {
    MsgMgr.emit(GameMsgType.clickxzkaipaiitem, this.xzData);
  }
}