import { Sprite, SpriteFrame } from "cc";
import BaseModel from "../Base/BaseModel";
import ResMgr, { BundleType } from "../Message/ResMgr";
import { PawnCampType } from "../../fenbao1/game/script/PawnModel";


export class ViewModel extends BaseModel {


    constructor() {
        super();
    }

    /**
     * 加载头像
     * @param headid 头像对应id
     * @param spr 
     * @param cb 
     */
    async loadHead(headid: number, spr?: Sprite, cb?: Function) {
        const _url = "tyImage/head/head" + headid;
        await ResMgr.fenbaoLoad_Image(_url, (isscuess: boolean, image: SpriteFrame) => {
            if (isscuess) {
                if (spr) {
                    spr.spriteFrame = image;
                }
                cb && cb(image);
            }
        }, BundleType.fenbao1)
    }

    /**
     * 加载血条背景
     * @param headid 头像对应id
     * @param spr 
     * @param cb 
     */
    async loadHpBg(camp: number, spr?: Sprite, cb?: Function) {
        const _url = "tyImage/hp" + (camp == PawnCampType.my ? 2 : 1);
        await ResMgr.fenbaoLoad_Image(_url, (isscuess: boolean, image: SpriteFrame) => {
            if (isscuess) {
                if (spr) {
                    spr.spriteFrame = image;
                }
                cb && cb(image);
            }
        }, BundleType.fenbao1)
    }
}

/**
 * 对应的格子数据
 */
export interface GridData {
    /**位置x */
    x: number,
    /**位置y */
    y: number,
    /**是否已经生成兵 */
    iscreator: boolean
}


