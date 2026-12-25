import { _decorator, Component, JsonAsset, Node } from 'cc';
import ResMgr, { BundleType } from '../../script/Message/ResMgr';
import UtilTool from '../../script/tool/UtilTools';
import { Game_FenBao1_Type, Sound } from '../../script/Message/UIEnum';
export const LoginJsonData = {
    /**角色信息 */
    userdata: "userdata",
    /**英雄 */
    hero: "hero",
    /**卡牌 */
    rouge: "rouge",
    /**子弹 */
    bullet:"bullet"
}

/**登录最大加载文件数量 */
const LoadMax: number = 2;

export class LoginData {
    private static _self: LoginData = null;
    public static get Self(): LoginData {
        if (LoginData._self == null) {
            LoginData._self = new LoginData();
        }
        return LoginData._self;
    }

    myJson: { key: string, json: unknown }[] = [];

    private JsonList: string[] = []

    /**当前加载文件数量 */
    private curloadval: number = 0;

    private loadnum:number = 0;

    public loadAssets(cb: Function) {
        this.JsonList.length = 0;
        // const values = Object.values(LoginJsonData);
        this.JsonList.push(...Object.values(LoginJsonData));
        this.loadnum = this.JsonList.length + LoadMax;
        console.log("需要加载JsonLiebiao:", this.JsonList);

        this.loadJson(cb);
        this.loadPreHall(cb);
        this.loadPreSound(cb);
    }

    /**
     * 获取对应的json数据
     * @param key
     * @returns
     */
    public GetJsonData<T>(key: string): T | null {
        const _json = this.myJson.find(item => item.key == key);
        return _json ? _json.json as T : null;
    }

    /**加载登录必要的json文件 */
    private async loadJson(cb: Function) {
        for (let i = 0; i < this.JsonList.length; i++) {
            await ResMgr.fenbaoLoad_Json("json/" + this.JsonList[i], (isscuess: boolean, _json: JsonAsset) => {
                if (isscuess) {
                    this.curloadval++;
                    this.myJson.push({ key: this.JsonList[i], json: _json.json })
                    cb && cb(UtilTool.Math.getBfbXiaoshu(this.curloadval, this.loadnum));
                }
            }, BundleType.Login)
        }
    }

    /**预加载大厅数据 */
    private async loadPreHall(cb: Function) {
        await ResMgr.fenbaoPreLoad_Prefab(Game_FenBao1_Type.UIHall, () => {
            this.curloadval++;
            cb && cb(UtilTool.Math.getBfbXiaoshu(this.curloadval, this.loadnum));
        }, BundleType.fenbao1)
    }

    /**预加载背景音效 */
    private async loadPreSound(cb: Function) {
        await ResMgr.fenbaoPreLoad_Sound(Sound.BGM, () => {
            this.curloadval++;
            cb && cb(UtilTool.Math.getBfbXiaoshu(this.curloadval, this.loadnum));
        }, BundleType.fenbao1)
    }
}


