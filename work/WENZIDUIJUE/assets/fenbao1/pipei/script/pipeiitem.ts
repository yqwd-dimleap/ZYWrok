import { _decorator, Component, Label, Node, Sprite } from 'cc';
import { PiPeiItemData } from './MatchModel';
import { ViewModel } from 'db://assets/script/Model/ViewModel';

const { ccclass } = _decorator;

@ccclass('pipeiitem')
export class pipeiitem extends Component {
    /** 头像背景节点 */
    private txBgNode: Node = null;
    /** 对应的头像数据 */
    private head: Sprite = null;
    /** 对应名称 */
    private labname: Label = null;
    /** 血量节点 */
    private hpNode: Node = null;
    /** 当前条目数据 */
    private mydata: PiPeiItemData = null;

    protected onLoad(): void {
        this.txBgNode = this.node.getChildByName('touxbg');
        this.head = this.node.getChildByName('head1').getComponent(Sprite);
        this.labname = this.node.getChildByName('Label').getComponent(Label);
        this.hpNode = this.node.getChildByName('hp');
    }

    public initData(data: PiPeiItemData): void {
        this.mydata = data;
        this.txBgNode.setScale(-1, 1);
        ViewModel.Self().loadHead(this.mydata.headid, this.head);
        this.labname.string = this.mydata.name;
        this.hpNode.children.forEach((node: Node) => {
            const sprite = node.getComponent(Sprite);
            ViewModel.Self().loadHpBg(this.mydata.camp, sprite);
        });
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
