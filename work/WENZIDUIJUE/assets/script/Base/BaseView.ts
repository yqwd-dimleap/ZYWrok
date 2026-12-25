import { _decorator, Component, find, Node, view } from 'cc';
import UIMgr, { GameView_Ani, GameView_Cengji, GameView_Msg } from '../Message/UIMgr';
import MsgMgr from '../Message/MsgMgr';
const { ccclass, property } = _decorator;

@ccclass('BaseView')
export default class BaseView extends Component {
    /** 层级 */
    protected _cengji: number = GameView_Cengji.UI;
    /** UI节点 */
    protected _uiNode: Node | null = null;
    /** 窗口节点 */
    protected _window: Node | null = null;
    /** 引导节点 */
    protected _yindao: Node | null = null;
    /** Loading节点 */
    protected _loading: Node | null = null;
    /** 提示节点 */
    protected _tips: Node | null = null;
    /**动画类型 */
    protected _aniType: number = GameView_Ani.Null;
    /**界面消息名称 */
    protected _msgname: string = "";
    /**界面是否显示 */
    protected _isShow: boolean = false;
    /**界面是否隐藏 */
    protected _isHide: boolean = false;

    protected EventList: { msgenum: string, eventCb: Function }[] = [];
    /**底部节点 */
    protected downNode: Node = null;
    /**顶部节点 */
    protected upNode: Node = null;
    /**中心节点 */
    protected centerNode: Node = null;

    /**
     * 初始化组件
     */
    public init() {
        let _znode = find(`Canvas/Camera/Main/GameView`);
        if (_znode) {
            this._uiNode = _znode.getChildByName("UI");
            this._window = _znode.getChildByName("Window");
            this._yindao = _znode.getChildByName("Yindao");
            this._loading = _znode.getChildByName("Loading");
            this._tips = _znode.getChildByName("Tip");
        } else {
            console.error("主体预制GameView不存在，请检查是否有误");
        }
        this.EventList = [];
        this.addEvent();
        this._cengji = GameView_Cengji.UI;
        this._aniType = GameView_Ani.Null;
    }

    /**设置界面消息名称 */
    public set msgname(name: string) {
        this._msgname = name;
    }
    /**获得界面消息名称 */
    public get msgname(): string {
        return this._msgname;
    }

    public get isShow(): boolean {
        return this._isShow;
    }

    /**获得界面是否隐藏 */
    public get ishide(): boolean {
        return this._isHide;
    }

    /**注册消息 */
    addEvent() {
        MsgMgr.on(this._msgname + GameView_Msg.Show, this.show, this)
        MsgMgr.on(this._msgname + GameView_Msg.Close, this.uiClose, this)
        MsgMgr.on(this._msgname + GameView_Msg.Hide, this.hide, this)
        // const t_name = this._msgname + GameView_Msg.Show;
    }

    /**移除消息 */
    removeEvent() {
        MsgMgr.off(this._msgname + GameView_Msg.Show, this.show, this)
        MsgMgr.off(this._msgname + GameView_Msg.Close, this.uiClose, this)
        MsgMgr.off(this._msgname + GameView_Msg.Hide, this.hide, this)

    }

    /**注册界面所需的消息 */
    addUIEvent() {
        for (let i = 0; i < this.EventList.length; i++) {
            MsgMgr.on(this.EventList[i].msgenum, this.EventList[i].eventCb, this);
        }
        console.log(`界面:${this.msgname}注册消息${JSON.stringify(this.EventList)}`);

    }

    /**移除界面所需的消息 */
    removeUIEvent() {
        for (let i = 0; i < this.EventList.length; i++) {
            MsgMgr.off(this.EventList[i].msgenum, this.EventList[i].eventCb, this);
        }
        console.log(`界面:${this.msgname}移除消息${JSON.stringify(this.EventList)}`);
    }

    protected onLoad(): void {
        this.downNode = find("down", this.node);
        this.upNode = find("up", this.node);
        this.centerNode = find("center", this.node);
        const size_y = (view.getVisibleSize().height - 1334) / 2;
        if (this.downNode) this.downNode.setPosition(this.downNode.position.x, this.downNode.position.y - size_y);
        if (this.upNode) this.upNode.setPosition(this.upNode.position.x, this.upNode.position.y + size_y);
    }

    /**
     * 展示界面
     */
    public show() {
        this._isShow = true;
        this._isHide = false;
        if (this.node.parent) {
            this.node.active = true;
            return;
        }
        this.addUIEvent();
        this.addParent();
        this.setViewPos();
        MsgMgr.emit(GameView_Msg.Show, this.msgname);
    }

    /**关闭界面 */
    public uiClose() {
        this._isShow = false;
        this._isHide = false;
        this.removeEvent();
        this.removeUIEvent();
        this.node.removeFromParent();
        this.node.destroy();
        UIMgr.destory(this.msgname);
        MsgMgr.emit(GameView_Msg.Close, this.msgname);
    }

    /**隐藏界面 */
    public hide() {
        this._isHide = true;
        this._isShow = false;
        this.node.active = false;
        MsgMgr.emit(GameView_Msg.Hide, this.msgname);
    }

    /**
     * 添加到对应层级上
     */
    private addParent() {
        if (!this._uiNode || !this._window || !this._yindao || !this._loading || !this._tips) {
            console.error("某些节点未找到，请检查是否有误");
            return;
        }

        switch (this._cengji) {
            case GameView_Cengji.UI:
                this.node.setParent(this._uiNode);
                break;
            case GameView_Cengji.Window:
                this.node.setParent(this._window);
                break;
            case GameView_Cengji.Yindao:
                this.node.setParent(this._yindao);
                break;
            case GameView_Cengji.Loading:
                this.node.setParent(this._loading);
                break;
            case GameView_Cengji.Tip:
                this.node.setParent(this._tips);
                break;
            default:
                console.error("层级类型错误，请检查是否有误");
                break;
        }
    }

    /**
     * 设置到位置
     */
    private setViewPos() {
        this.node.setPosition(0, 0, 0);
    }



    start() {

    }

    update(deltaTime: number) {

    }
}




