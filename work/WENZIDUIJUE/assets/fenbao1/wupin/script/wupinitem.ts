import { _decorator, Button, Component, find, Graphics, Label, Node, NodeEventType, ProgressBar, Sprite, Vec2, Vec3 } from 'cc';
import { SoundManager } from 'db://assets/script/Message/SoundManager';


const { ccclass, property } = _decorator;

@ccclass('xbitem')
export class xbitem extends Component {
    /**文案 */
    private lab: Label = null;


    protected onLoad(): void {
        // this.lab = this.node.getChildByName("Label").getComponent(Label);

    }

    start() {
        // this.btnplay.node.on('click', this.onclick, this);

    }

    update(deltaTime: number) {
        
    }

    initData(id: number) {
        this.lab.string = `${id}`
    }

    private onclick(btn: Button) {
        SoundManager.Ins.playClick();
        switch (btn) {
            // case this.btnplay:
            //     console.log("点击游戏开始");
            //     break;
            default:
                break;
        }
    }
}


