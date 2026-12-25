import { instantiate, log, Node, UIOpacity } from "cc";
import MsgMgr from "./MsgMgr";
import ResMgr from "./ResMgr";
import BaseView from "../Base/BaseView";
import { UIEnum } from "./UIEnum";



/**
 * UI管理器事件类型
 */
enum UIMgrEvent {
  LOAD = "LOAD_MODULE",
  LOAD_COMPLETED = "LOAD_MODULE_COMPLETED",
  UPDATE_PREFAB = "UPDATE_PREFAB"
}

/**
 * 游戏UI层级枚举
 */
export enum GameView_Cengji {
  /**ui */
  UI,
  /**窗口 */
  Window,
  /**引导 */
  Yindao,
  /**Loading */
  Loading,
  /**提示 */
  Tip
}

/**
 * 游戏UI动画类型枚举
 */
export enum GameView_Ani {
  /**无动画 */
  Null,
}

/**
 * 游戏UI消息类型枚举
 */
export enum GameView_Msg {
  /**显示 */
  Show = "GameViewShow",
  /**关闭 */
  Close = "GameViewClose",
  /**隐藏 */
  Hide = "GameViewHide",
}

/**
 * 未收集的消息接口
 */
interface UncollectedMessage {
  name: string;
  data: unknown;
}

/**
 * 模块实例映射接口
 */
interface ModuleInstanceMap {
  [key: string]: BaseView;
}

/**
 * 预制体对象映射接口
 */
interface PrefabObjectMap {
  [key: string]: Node;
}

/**
 * 未收集消息映射接口
 */
interface UncollectedMessagesMap {
  [key: string]: UncollectedMessage[];
}

/**
 * 检查函数类型定义
 */
type CheckFunction = (moduleName: string, page?: number) => boolean;

/**
 * 回调函数类型定义
 */
type CallbackFunction = () => void;

/**
 * UI管理器 - 负责UI模块的加载、显示、隐藏和销毁
 */
export default class UIMgr {
  // 事件常量
  public static readonly LOAD: string = UIMgrEvent.LOAD;
  public static readonly LOAD_COMPLETED: string = UIMgrEvent.LOAD_COMPLETED;
  public static readonly UPDATE_PREFAB: string = UIMgrEvent.UPDATE_PREFAB;

  // 检测是否可打开的函数
  public static checkFunction: CheckFunction | null = null;

  // 所有模块实例
  public static allModuleInstance: ModuleInstanceMap = {};

  // 预制体对象缓存
  public static prefabObj: PrefabObjectMap = {};

  // loadAndDispatch 发送的事件，加载完后发出
  private static uncollectedMsgs: UncollectedMessagesMap = {};

  // 是否正在打开界面
  public static isopenview: boolean = false;

  /**
   * 分发UI事件
   * @param name 模块名称
   * @param e 事件名称
   * @param data 事件数据
   * @param cb 回调函数
   */
  public static dispatch(name: string, e: string, data: unknown = null, cb: CallbackFunction | null = null): void {
    // 参数验证
    if (!name || !e) {
      console.error("UIMgr.dispatch: 模块名称和事件名称不能为空");
      return;
    }

    UIMgr.isopenview = true;

    if (!UIMgr.allModuleInstance[name]) {
      UIMgr.loadModule(name, e, data, cb);
    } else {
      if (!UIMgr.isModuleHideing(name)) { //没有隐藏，而是关闭则需要重新挂载
        UIMgr.openModule(name, e, data, cb)
      } else {
        UIMgr.emitExistingModule(e, data);
      }
    }
  }

  /**
   * 加载模块
   * @param name 模块名称
   * @param e 事件名称
   * @param data 事件数据
   * @param cb 回调函数
   */
  private static loadModule(
    name: string,
    e: string,
    data: unknown,
    cb: CallbackFunction | null
  ): void {
    // 初始化未收集消息数组
    if (!UIMgr.uncollectedMsgs[name]) {
      UIMgr.uncollectedMsgs[name] = [];
    }

    UIMgr.uncollectedMsgs[name].push({ name: e, data: data });

    const resName: string = name.split("_")[0];

    const bundleName: string = UIEnum.Self.panduanBundleType(name);//name.split("_")[1] || "fenbao2";
    // MyLoadingData.self.setLoadingShow(true);

    ResMgr.fenbaoLoad_Prefab(
      resName,
      (isSuccess: boolean, prefab: Node | null) => {
        UIMgr.handleLoadResult(name, resName, isSuccess, prefab, cb);
      },
      bundleName
    );
  }

  /**
   * 重新再次打开模块
   */
  private static openModule(name: string, e: string, data: unknown, cb: CallbackFunction | null) {
    if (!UIMgr.uncollectedMsgs[name]) {
      UIMgr.uncollectedMsgs[name] = [];
    }
    const resName: string = name.split("_")[0];
    UIMgr.uncollectedMsgs[name].push({ name: e, data: data });
    UIMgr.onLoad(resName, UIMgr.prefabObj[name]);

    if (cb) {
      cb();
    }

    UIMgr.isopenview = false;
  }

  /**
   * 处理加载结果
   * @param name 模块名称
   * @param resName 资源名称
   * @param isSuccess 是否成功
   * @param prefab 预制体
   * @param cb 回调函数
   */
  private static handleLoadResult(
    name: string,
    resName: string,
    isSuccess: boolean,
    prefab: Node | null,
    cb: CallbackFunction | null
  ): void {
    if (isSuccess && prefab) {
      if (!UIMgr.prefabObj[name]) {
        MsgMgr.emit(UIMgr.LOAD_COMPLETED, name);
        UIMgr.prefabObj[name] = prefab;
      }

      UIMgr.onLoad(resName, prefab);

      if (cb) {
        cb();
      }


    } else {

      console.error(`UIMgr: 加载模块失败 - ${name}`);
    }

    // MyLoadingData.self.setLoadingShow(false);
    UIMgr.isopenview = false;
  }

  /**
   * 发送已存在模块的事件
   * @param e 事件名称
   * @param data 事件数据
   */
  private static emitExistingModule(e: string, data: unknown): void {
    if (data !== null && data !== undefined) {
      MsgMgr.emit(e, data);
    } else {
      MsgMgr.emit(e);
      MsgMgr.emit(UIMgr.UPDATE_PREFAB);
    }

    UIMgr.isopenview = false;
  }

  /**
   * 显示UI模块
   * @param moduleName 模块名称
   * @param cb 回调函数
   */
  public static show(moduleName: string, cb: CallbackFunction | null = null): void {
    if (!UIMgr.canOpenModule(moduleName)) {
      return;
    }
    UIMgr.dispatch(moduleName, moduleName + GameView_Msg.Show, null, cb);
  }

  // /**
  //  * 跳转到指定页面
  //  * @param moduleName 模块名称
  //  * @param page 页面编号
  //  */
  // public static jumpPage(moduleName: string, page: number): void {
  //   if (!UIMgr.canOpenModule(moduleName, page)) {
  //     return;
  //   }
  //   UIMgr.dispatch(moduleName, moduleName + UIBase.JUMP, page);
  // }

  /**
   * 关闭UI模块
   * @param moduleName 模块名称
   */
  public static close(moduleName: string): void {
    const moduleInstance = UIMgr.allModuleInstance[moduleName];
    if (moduleInstance && moduleInstance.isShow) {
      MsgMgr.emit(moduleInstance.msgname + GameView_Msg.Close);
    }
  }


  /**
   * 隐藏UI模块
   * @param moduleName 模块名称
   */
  public static hide(moduleName: string): void {
    const moduleInstance = UIMgr.allModuleInstance[moduleName];
    if (moduleInstance && moduleInstance.isShow) {
      MsgMgr.emit(moduleInstance.msgname + GameView_Msg.Hide);
    }
  }


  /**
   * 销毁所有UI模块
   */
  public static hideAll(): void {
    const moduleInstances = UIMgr.allModuleInstance;

    if (Object.keys(moduleInstances).length === 0) {
      return;
    }

  }

  // /**
  //  * 设置模块显示/隐藏状态
  //  * @param moduleName 模块名称
  //  * @param isVisible 是否显示
  //  */
  // public static setVisible(moduleName: string, isVisible: boolean): void {
  //   const moduleInstance = UIMgr.allModuleInstance[moduleName];
  //   if (moduleInstance && moduleInstance.isShow) {
  //     UIMgr.dispatch(moduleName, moduleName + UIBase.HIDING, isVisible);
  //   }
  // }

  // /**
  //  * 设置模块透明度
  //  * @param moduleName 模块名称
  //  * @param isActive 是否激活
  //  */
  // public static setActive(moduleName: string, isActive: boolean): void {
  //   const moduleInstance = UIMgr.allModuleInstance[moduleName];
  //   if (moduleInstance && moduleInstance.isShow && moduleInstance.node) {
  //     const opacityComponent = moduleInstance.node.getComponent(UIOpacity);
  //     if (opacityComponent) {
  //       opacityComponent.opacity = isActive ? 255 : 0;
  //     }
  //   }
  // }

  /**
   * 检查模块是否存在
   * @param moduleName 模块名称
   * @returns 是否存在
   */
  public static checkModule(moduleName: string): boolean {
    return !!UIMgr.allModuleInstance[moduleName];
  }

  // /**
  //  * 切换模块显示状态
  //  * @param moduleName 模块名称
  //  */
  // public static swap(moduleName: string): void {
  //   if (!UIMgr.canOpenModule(moduleName)) {
  //     return;
  //   }
  //   UIMgr.dispatch(moduleName, moduleName + UIBase.SWAP);
  // }

  // /**
  //  * 刷新模块数据
  //  * @param moduleName 模块名称
  //  * @param data 数据
  //  */
  // public static flushData(moduleName: string, data?: unknown): void {
  //   MsgMgr.emit(moduleName + UIBase.FLUSH_DATA, data);
  // }

  /**
   * 检查是否可以打开模块
   * @param moduleName 模块名称
   * @param page 页面编号（可选）
   * @returns 是否可以打开
   */
  private static canOpenModule(moduleName: string, page?: number): boolean {
    if (!UIMgr.checkFunction) {
      return true;
    }
    return UIMgr.checkFunction(moduleName, page);
  }

  /**
   * 加载完成后的处理
   * @param moduleName 模块名称
   * @param prefab 预制体
   */
  private static onLoad(moduleName: string, prefab: Node): void {
    // 检查是否已经存在
    if (UIMgr.allModuleInstance[moduleName]) {
      return;
    }

    // 检查预制体是否有效
    if (!prefab) {
      console.error(`UIMgr: 预制体无效 - ${moduleName}`);
      return;
    }

    const moduleNode: Node = instantiate(prefab);
    if (!moduleNode) {
      console.error(`UIMgr: 实例化失败 - ${moduleName}`);
      return;
    }

    const script: BaseView = moduleNode.getComponent(BaseView);
    if (!script) {
      console.error(`UIMgr: 找不到对应的BaseView脚本 - ${moduleName}`);
      if (moduleNode.isValid) {
        moduleNode.destroy();
      }
      return;
    }

    script.msgname = moduleName;
    //console.log(`UIMgr: 打开界面 - ${script.node.name}`);

    script.init();

    UIMgr.allModuleInstance[moduleName] = script;
    const msgname = moduleName + GameView_Msg.Show
    MsgMgr.emit(msgname);
    console.log("界面打开,发送消息:" + msgname);

    // 处理未收集的消息
    UIMgr.processUncollectedMessages(moduleName);
  }

  /**
   * 处理未收集的消息
   * @param moduleName 模块名称
   */
  private static processUncollectedMessages(moduleName: string): void {
    if (!UIMgr.uncollectedMsgs.hasOwnProperty(moduleName)) {
      return;
    }

    const messages = UIMgr.uncollectedMsgs[moduleName];
    if (!messages || messages.length === 0) {
      delete UIMgr.uncollectedMsgs[moduleName];
      return;
    }

    for (let i = 0; i < messages.length; i++) {
      const message = messages[i];
      if (!message) continue;

      if (message.data !== null && message.data !== undefined) {
        MsgMgr.emit(message.name, message.data);
      } else {
        MsgMgr.emit(message.name);
      }
    }

    delete UIMgr.uncollectedMsgs[moduleName];
  }

  /**
   * 销毁UI模块
   * @param moduleName 模块名称
   */
  public static destroy(moduleName: string): void {
    const moduleInstance = UIMgr.allModuleInstance[moduleName];

    if (!moduleInstance) {
      return;
    }

    delete UIMgr.allModuleInstance[moduleName];

    if (moduleInstance.node && moduleInstance.node.isValid) {
      moduleInstance.node.destroy();
    }

    //console.log(`UIMgr: 销毁模块 - ${moduleName}`);
  }

  /**
   * 清理所有资源
   */
  public static cleanup(): void {
    // 销毁所有模块实例
    for (const moduleName in UIMgr.allModuleInstance) {
      if (UIMgr.allModuleInstance.hasOwnProperty(moduleName)) {
        UIMgr.destroy(moduleName);
      }
    }

    // 清理缓存
    UIMgr.prefabObj = {};
    UIMgr.uncollectedMsgs = {};
    UIMgr.isopenview = false;

    //console.log("UIMgr: 清理完成");
  }

  /**
   * 获取模块实例
   * @param moduleName 模块名称
   * @returns 模块实例或null
   */
  public static getInstance(moduleName: string): BaseView | null {
    return UIMgr.allModuleInstance[moduleName] || null;
  }

  /**
   * 获取所有已加载的模块名称
   * @returns 模块名称数组
   */
  public static getAllLoadedModules(): string[] {
    return Object.keys(UIMgr.allModuleInstance);
  }

  /**
   * 检查模块是否正在显示
   * @param moduleName 模块名称
   * @returns 是否正在显示
   */
  public static isModuleShowing(moduleName: string): boolean {
    const instance = UIMgr.allModuleInstance[moduleName];
    return instance ? instance.isShow : false;
  }

  /**
   * 检查模块是否隐藏
   * @param moduleName
   * @returns
   */
  public static isModuleHideing(moduleName: string): boolean {
    const instance = UIMgr.allModuleInstance[moduleName];
    return instance ? instance.ishide : false;
  }

  // 保持原有的方法名兼容性
  public static destory = UIMgr.destroy; // 保持原有拼写错误的兼容性
  public static allhide = UIMgr.hideAll; // 保持原有方法名

}