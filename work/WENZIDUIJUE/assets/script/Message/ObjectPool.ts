import { instantiate, Node, NodePool } from "cc";
import BaseModel from "../Base/BaseModel";
import ResMgr from "./ResMgr";
import { UIEnum } from "./UIEnum";

export class ObjectPool extends BaseModel {
    // 存储每个路径对应的池子和预制体引用
    private poolMap: Map<string, { pool: NodePool; prefab: Node }> = new Map();

    /**
     * 内部注册：由管理器在初始化时调用，不对外暴露
     */
    private async register(path: string, cb: Function) {
        if (this.poolMap.has(path)) return;

        const pool = new NodePool();

        const bunldname = UIEnum.Self.panduanBundleType(path);
        await ResMgr.fenbaoLoad_Prefab(path, (isscuess: boolean, prefab: Node | null) => {
            if (isscuess && prefab) {
                console.log(`加载对象池预制体成功，检查poolMap是否储存了当前路径:${path},结果${this.poolMap.has(path)}`);
                if (!this.poolMap.has(path)) {
                    this.poolMap.set(path, { pool, prefab });
                }
            }
            cb && cb();
        }, bunldname)
        // 预生成
    }

    /**
     * 预加载对象池预制体，完成后执行回调。
     */
    public preload(path: string, callback: () => void): void {
        if (this.poolMap.has(path)) {
            callback();
            return;
        }
        this.register(path, callback);
    }

    /**
     * ✅ 对外接口：获取对象池节点
     * 如果池中有空闲节点则返回，否则自动根据内部保存的 Prefab 实例化一个新的
     */
    public acquire(path: string, cb: Function) {
        let _fun = (_item: { pool: NodePool; prefab: Node }) => {
            let _node: Node;
            if (_item.pool.size() > 0) {
                _node = _item.pool.get();
            } else {
                // 内部自动创建，外部无感知
                _node = instantiate(_item.prefab);
            }

            _node.active = true;
            cb && cb(_node);
        }

        const item = this.poolMap.get(path);
        if (!item) {
            console.log(`对象池还没有对应的prefab,需要生成`);
            this.preload(path, () => {
                const newitem = this.poolMap.get(path);
                if (newitem) _fun(newitem);
            })
        } else {
            _fun(item)
        }
    }

    /**
     * ✅ 对外接口：回收节点
     * 外部只需传递路径和节点，内部负责重置状态并放回对应的池子
     */
    public release(path: string, node: Node) {
        if (!node || !node.isValid) return;
        const item = this.poolMap.get(path);
        if (!item) {
            console.log(`尝试回收未知路径 ${path} 的节点`);
            return;
        }
        // 内部执行重置逻辑（如位置归零、组件状态复位）
        this._resetNode(node);
        node.active = false;
        item.pool.put(node);
        // console.log("回收对象池成功:" + path);

    }

    // 内部私有方法：重置节点状态
    private _resetNode(node: Node) {
        node.setPosition(0, 0, 0);
        node.setRotationFromEuler(0, 0, 0);
        node.setScale(1, 1, 1);
        // 如果有自定义脚本，可在此遍历调用其 reset 方法
    }
}


