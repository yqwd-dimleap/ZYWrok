import { _decorator, Color, Component, Label, Node, Sprite, SpriteFrame } from 'cc';
import { PiPeiItemData } from './MatchModel';
import { PawnCampType } from '../../game/script/PawnModel';
import { GameModel } from '../../game/script/GameModel';
import { ViewModel } from 'db://assets/script/Model/ViewModel';


const { ccclass } = _decorator;

@ccclass('pipeiitem')
export class pipeiitem extends Component {
  /**头像背景节点 */
  private txBgNode: Node = null;
  /**对应的头像数据 */
  private head: Sprite = null;
  /**对应名称 */
  private labname: Label = null;
  /**血量节点 */
  private hpNode: Node = null;

  private mydata: PiPeiItemData = null;

  protected onLoad(): void {
    this.txBgNode = this.node.getChildByName("touxbg");
    this.head = this.node.getChildByName("head1").getComponent(Sprite);
    this.labname = this.node.getChildByName("Label").getComponent(Label);
    this.hpNode = this.node.getChildByName("hp");
  }

  protected start(): void {

  }

  protected onDestroy(): void {

  }

  public initData(data: PiPeiItemData): void {
    this.mydata = data;
    this.txBgNode.setScale(this.mydata.camp == PawnCampType.my ? -1 : 1, 1)
    ViewModel.Self().loadHead(this.mydata.headid, this.head);
    this.labname.string = this.mydata.name;
    this.hpNode.children.forEach((_node: Node) => {
      const _spr = _node.getComponent(Sprite);
      ViewModel.Self().loadHpBg(this.mydata.camp, _spr);
    })
  }

  /**
   * 设置剩余血量显示（hp1..hpN 中前 hp 个亮起，用于 UIGame/UIBattleOver 对局血量）
   */
  public setHp(hp: number): void {
    if (!this.hpNode) return;
    const hps = this.hpNode.children;
    for (let i = 0; i < hps.length; i++) {
      if (hps[i]) hps[i].active = i < hp;
    }
  }

}