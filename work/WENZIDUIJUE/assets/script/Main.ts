import { _decorator, Component, find, Node } from 'cc';
import ResMgr, { BundleType } from './Message/ResMgr';
import UIMgr from './Message/UIMgr';
import { Game_Login_Type, UIEnum } from './Message/UIEnum';

const { ccclass, property } = _decorator;

@ccclass('Main')
export class Main extends Component {
    /**启动界面 */
    mainNode: Node = null;
    protected onLoad(): void {
        this.mainNode = find("Camera/Main", this.node);
    }

    start() {
        this.addNode();
        console.log("主线是否静止");
    }

    async addNode() {
        await ResMgr.fenbaoLoad_Prefab(Game_Login_Type.GameView, (issuess: boolean, prefab: Node | null) => {
            console.log("方法调用结束");
            if (issuess && prefab) {
                prefab.setParent(this.mainNode);
                UIMgr.show(Game_Login_Type.UILogin);
            }
        }, BundleType.Login);
    }

    update(deltaTime: number) {

    }
}


