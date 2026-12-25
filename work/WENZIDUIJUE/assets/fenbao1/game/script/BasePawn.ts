import { _decorator, Component, find, Node, Vec3, view } from 'cc';
import { PawnData } from './PawnModel';

const { ccclass, property } = _decorator;

@ccclass('BasePawn')
export default class BasePawn extends Component {
    /**对应数据 */
    protected _mydata: PawnData = null;

    /**设置界面消息名称 */
    public set mydata(data: PawnData) {
        this._mydata = data;
    }
    /**获得界面消息名称 */
    public get mydata(): PawnData {
        return this._mydata;
    }

    /**我的位置 */
    private _mypos: Vec3 = null;
    protected set mypos(value: Vec3) {
        this._mypos = value;
        this.node.position = this._mypos;
    }

    protected get mypos(): Vec3 {
        return this._mypos;
    }
    
    start() {

    }

    update(deltaTime: number) {

    }
}




