import { _decorator, Component, Node } from 'cc';
import { BundleType } from '../../script/Message/ResMgr';
import { UIHall } from '../../fenbao1/hall/script/UIHall';
export const Game_Login_Type = {
    /**游戏层级界面 */
    GameView: "GameView",
    /**登录界面 */
    UILogin: "UIlogin",
}

export const Game_FenBao1_Type = {
    /**游戏大厅 */
    UIHall: "hall/prefab/UIHall",
    /**匹配界面(新) */
    UIMatch: "pipei/prefab/UIMatch",
    /**游戏界面 */
    UIGame: "game/prefab/UIGame",
    /**游戏结束界面 */
    UIGameOver:"game/prefab/UIGameOver",
    /** 选择开牌界面 */
    UIXZkaipai: "game/prefab/UIXZkaipai",
    /**战斗结束界面 */
    UIBattleOver:"game/prefab/UIBattleOver",
    /** 单个卡牌item */
    xzkaipaiitem: "game/prefab/xzkaipaiitem",
    /**小兵item */
    xbitem: "game/prefab/xbitem",
    /** 远程攻击子弹item */
    bulletitem: "game/prefab/bulletitem",
    /** 通用特效item */
    effectitem: "game/prefab/effectitem",
    /**物品item */
    wupinitem: "wupin/prefab/wupinitem",
    /**物品item */
    pipeiitem: "pipei/prefab/pipeiitem",
}

export const Game_FenBao2_Type = {

}

export const Sound = {
    /**背景音乐 */
    BGM: "sound/BGM",
    /**按钮点击 */
    btn: "sound/button_click"
}


export class UIEnum {
    private static _self: UIEnum = null;
    public static get Self(): UIEnum {
        if (UIEnum._self == null) {
            UIEnum._self = new UIEnum();
        }
        return UIEnum._self;
    }

    constructor() {
        this.initData();
    }

    private loginlist: string[] = [];
    private fenbao1list: string[] = [];
    private fenbao2list: string[] = [];


    private initData() {
        this.loginlist = [];
        this.fenbao1list = [];
        this.fenbao2list = [];

        for (const key in Game_Login_Type) {
            //console.log("分包名称:", BundlesName[key]);
            this.loginlist.push(Game_Login_Type[key]);
        }

        for (const key in Game_FenBao1_Type) {
            //console.log("分包名称:", BundlesName[key]);
            this.fenbao1list.push(Game_FenBao1_Type[key]);
        }

        for (const key in Game_FenBao2_Type) {
            //console.log("分包名称:", BundlesName[key]);
            this.fenbao2list.push(Game_FenBao2_Type[key]);
        }
    }

    /**
     * 根据UI名称判断属于那个BundleType
     * @param uiname 
     * @returns 
     */
    panduanBundleType(uiname: string): BundleType {
        let _type = BundleType.Login;
        if (this.fenbao1list.indexOf(uiname) >= 0) {
            _type = BundleType.fenbao1
        } else if (this.fenbao2list.indexOf(uiname) >= 0) {
            _type = BundleType.fenbao2
        }
        return _type;
    }
}


