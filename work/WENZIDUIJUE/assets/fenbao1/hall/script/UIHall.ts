import { _decorator, Button, Component, EventTouch, find, Label, Node, NodeEventType, ProgressBar, Tween, tween, UITransform, Vec3 } from 'cc';
import { LoginData, LoginJsonData } from 'db://assets/login/script/LoginData';
import BaseView from 'db://assets/script/Base/BaseView';
import { SoundManager } from 'db://assets/script/Message/SoundManager';
import { Game_FenBao1_Type, Sound } from 'db://assets/script/Message/UIEnum';
import UIMgr, { GameView_Cengji } from 'db://assets/script/Message/UIMgr';
import UtilTool from 'db://assets/script/tool/UtilTools';

const { ccclass, property } = _decorator;

@ccclass('UIHall')
export class UIHall extends BaseView {
    /**按钮开始 */
    private btnplay: Button = null;

    private btnceshi: Button = null;

    public init(): void {
        super.init();
        this._cengji = GameView_Cengji.UI;
        this.EventList.push();
    }
    protected onLoad(): void {
        super.onLoad();
        this.btnplay = find("center/btnplay", this.node).getComponent(Button);
        this.btnceshi = this.centerNode.getChildByName("Button").getComponent(Button);
    }

    start() {
        this.btnplay.node.on(Node.EventType.TOUCH_END, this.onclick, this);
        this.btnceshi.node.on(Node.EventType.TOUCH_END, this.onclick, this);

        // const jsdata = LoginData.Self.GetJsonData(LoginJsonData.hero);
        // const csNode = this.centerNode.getChildByName("Node");
        // const csNode2 = this.centerNode.getChildByName("Node1");
        // console.log("Node A Pos:", csNode.position.toString());
        // console.log("Node B Pos:", csNode2.position.toString());
        // setTimeout(() => {
        //     this.executeRepulsion(csNode, csNode2);

        // }, 200)
        // console.log("加载好的角色表数据:", jsdata);
    }

    update(deltaTime: number) {

    }

    uiClose() {
        this.btnplay.node.off(Node.EventType.TOUCH_END, this.onclick, this);
        // this.btnceshi.node.off(Node.EventType.TOUCH_END, this.onclick, this);
        super.uiClose();
    }

    private onclick(btn: EventTouch) {
        SoundManager.Ins.playClick();
        switch (btn.target) {
            case this.btnplay.node:
                console.log("点击游戏开始");
                UIMgr.show(Game_FenBao1_Type.UIMatch, () => {
                    this.uiClose();
                })
                break;
            case this.btnceshi.node:
                UIMgr.show(Game_FenBao1_Type.UIPipei);
                break;
            default:
                break;
        }
    }

    public executeRepulsion(
        nodeA: Node,
        nodeB: Node,
        distance: number = 50,
        duration: number = 0.2
    ): void {
        if (!nodeA || !nodeB) return;

        // 1. 获取当前世界位置用于计算方向
        const worldPosA = nodeA.worldPosition;
        const worldPosB = nodeB.worldPosition;

        // 2. 计算方向向量 (从 B 指向 A)
        const direction = new Vec3();
        Vec3.subtract(direction, worldPosA, worldPosB);

        // 3. 处理重合或距离极近的情况
        if (direction.lengthSqr() < 0.001) {
            // 如果重合，默认沿 X 轴正方向分离，或者随机方向
            direction.set(1, 0, 0);
        } else {
            // 关键：必须归一化，确保向量长度为 1
            direction.normalize();
        }

        // 4. 计算目标本地位置
        // 注意：tween 修改的是本地坐标 position，所以我们需要基于当前本地坐标计算偏移

        // 获取当前本地坐标
        const localPosA = nodeA.position.clone();
        const localPosB = nodeB.position.clone();

        // 计算偏移量 (方向 * 距离)
        // 注意：这里假设父节点没有旋转或缩放，或者方向是世界空间下的。
        // 如果父节点有旋转，需要将世界方向转换回本地方向，或者直接使用世界坐标 tween (不推荐，易出错)

        // 简化方案：如果节点在同一父节点下且无复杂旋转，直接使用方向向量作为本地偏移
        const offset = direction.multiplyScalar(distance);

        const targetLocalPosA = localPosA.add(offset);
        const targetLocalPosB = localPosB.subtract(offset);

        // 5. 停止旧动画
        Tween.stopAllByTarget(nodeA);
        Tween.stopAllByTarget(nodeB);

        // 6. 执行缓动
        // 使用 backOut 产生挤兑弹开的效果
        tween(nodeA)
            .to(duration, { position: targetLocalPosA }, { easing: 'sineOut' })
            .start();

        tween(nodeB)
            .to(duration, { position: targetLocalPosB }, { easing: 'sineOut' })
            .start();
        console.log("Node A Pos:", nodeA.position.toString());
        console.log("Node B Pos:", nodeB.position.toString());
        console.log("Direction:", direction.toString());
        console.log("Target A:", targetLocalPosA.toString())
        console.log(`Repulsion Start: A -> ${targetLocalPosA}, B -> ${targetLocalPosB}`);
    }

}


