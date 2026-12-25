import { _decorator, Button, Component, error, EventTouch, find, Graphics, instantiate, Label, Node, NodeEventType, Prefab, ProgressBar, Sprite, Vec3 } from 'cc';
import { LoginData } from 'db://assets/login/script/LoginData';
import BaseView from 'db://assets/script/Base/BaseView';
import { SoundManager } from 'db://assets/script/Message/SoundManager';
import { Game_FenBao1_Type, Sound } from 'db://assets/script/Message/UIEnum';
import UIMgr, { GameView_Cengji } from 'db://assets/script/Message/UIMgr';
import { ObjectPool } from 'db://assets/script/Message/ObjectPool';
import { UIHall } from '../../hall/script/UIHall';

const { ccclass, property } = _decorator;

@ccclass('UIGameOver')
export class UIGameOver extends BaseView {
    /**结算标题 */
    private labtitle: Label = null;
    /**我的头像 */
    private myhead: Sprite = null;
    /**我的名称 */
    private labname: Label = null;
    /**物品生成父节点 */
    private f_wpNode: Node = null;
    /**获取奖励数据 */
    private btnget: Button = null;
    /**关闭奖励界面 */
    private btnclose: Button = null;

    public init(): void {
        super.init();
        this._cengji = GameView_Cengji.UI;
        this.EventList.push();
    }
    protected onLoad(): void {
        super.onLoad();
        if (this.centerNode) {
            this.labtitle = this.centerNode.getChildByName("labtitle").getComponent(Label);
            this.myhead = this.centerNode.getChildByName("head1").getComponent(Sprite);
            this.labname = this.centerNode.getChildByName("labname").getComponent(Label);
            this.f_wpNode = this.centerNode.getChildByName("f_node");
            this.btnget = this.centerNode.getChildByName("btnad").getComponent(Button);
            this.btnclose = this.centerNode.getChildByName("btnclose").getComponent(Button);
        } else {
            console.error("中心节点未找到，name:" + this.node.name);
        }
    }

    start() {
        this.btnget.node.on(Node.EventType.TOUCH_END, this.onclick, this);
        this.btnclose.node.on(Node.EventType.TOUCH_END, this.onclick, this);

        this.initData();
    }

    update(deltaTime: number) {

    }

    uiClose() {
        const wplen = this.f_wpNode.children.length
        for (let i = wplen - 1; i >= 0; i--) {
            ObjectPool.Self().release(Game_FenBao1_Type.wupinitem, this.f_wpNode.children[i]);
        }
        // this.btnplay.node.off('click', this.onclick, this);
        super.uiClose();
    }

    /**
     * 初始化数据
     */
    private initData() {
        this.creatorWupinShow(3)
    }

    /**
     * 创建物品数量显示
     * @param id 
     */
    private creatorWupinShow(num: number) {
        for (let i = 0; i < num; i++) {
            ObjectPool.Self().acquire(Game_FenBao1_Type.wupinitem, (_node: Node) => {
                _node.parent = this.f_wpNode;
                _node.setPosition(Vec3.ZERO);
            })
        }
    }

    private onclick(btn: EventTouch) {
        SoundManager.Ins.playClick();
        switch (btn.target) {
            case this.btnget.node:
                console.log("点击游戏开始");
                UIMgr.show(Game_FenBao1_Type.UIHall, () => {
                    this.uiClose();
                })
                break;
            case this.btnclose.node:
                console.log("点击游戏关闭");
                UIMgr.show(Game_FenBao1_Type.UIHall, () => {
                    this.uiClose();
                })
                break;
            default:
                break;
        }
    }
}


