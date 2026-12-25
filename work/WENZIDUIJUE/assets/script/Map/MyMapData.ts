import { assetManager, director, JsonAsset, log, Node, rect, Rect, resources, TiledMap, UITransform, v2, v3, Vec2, Vec3 } from "cc";
import MyPathData, { PathData_Dian } from "./MyPathData";
// import RandomSeed from "db://assets/script/MyData/RandomSeed";
// import { MapData_FW_Max } from "../../scene/MoveCamera";
// import { ShangHaiFontType } from "db://assets/script/MyData/MyZhandouXSData";
// import { hallguaiwuitem } from "db://assets/hallscript/guaiwuPre/hallguaiwuitem";
// import MyGameData from "db://assets/script/MyData/MyGameData";
// import { AStarPathFinder } from "db://assets/hallscript/map/AStarPathFinder";

// import MyHallData, { MapData_Jisha_GaiwuData, MapData_JiShaData, viewMSType } from "db://assets/script/MyData/MyHallData";
// import { FrameScheduler } from "db://assets/hallscript/map/FrameScheduler";
// import ResMgr from "../../script/Manager/ResMgr";
// import { BundlesName } from "../../script/Manager/ui/UIEnums";
// import MyGuaiwuData, { GuaiwuData_Hall } from "../../script/MyData/MyGuaiwuData";
// import { MapData_Hall_FWQ } from "../../script/Manager/Global";

/**绘制路径颜色（移动范围） */
export const draw_PathColor_yidong = "#000000";
/**绘制路径颜色（透明范围） */
export const draw_PathColor_toumng = "#0029FF";
/**绘制路径颜色（障碍范围） */
export const draw_PathColor_zhangai = "#FF0000";
/**绘制路径颜色（角色生成点） */
export const draw_PathColor_SC_Role = "#33FF00";
/**绘制路径颜色（怪物生成点） */
export const draw_PathColor_SC_Guaiwu = "#00FFFF";
/**绘制路径颜色（NPC生成点） */
export const draw_PathColor_SC_NPC = "#1400FF";
/**地图角色层级最高层id */
export const Map_role_max_cengId = 99;

/**地图角色名称位置高度(大厅) */
export const Map_role_name_pos_Y = 100;
/**地图角色等级位置高度(大厅) */
export const Map_role_level_pos_Y = 125;
/**地图角色等级位置高度(称号) */
export const Map_role_chenghao_pos_Y = 175;

/**地图角色杀敌位置间隔（X） */
export const Map_role_ShaDi_JG_X = 120;
/**地图角色杀敌位置间隔（Y） */
export const Map_role_ShaDi_JG_Y = -1;
/**地图角色杀敌触发范围 */
export const Map_role_ShaDi_ChuFaFW = 250;
/**地图角色杀敌触发范围(加速) */
export const Map_role_ShaDi_ChuFaFW_JS = 2000;
/**地图角色移动路径值 */
export const Map_role_move_pathval = 30;
/**地图角色移动速度(像素/秒) */
export const Map_role_move_XSval = 250;
/**快速杀敌冲刺速度（像素/秒），对应灵画师 30 帧下每帧约 32 像素。 */
export const Map_role_move_XSval_JS = 960;
/**地图角色篝火时间（秒）最低建议10秒，防止杀怪时短暂待机导致无法杀死怪物 */
export const Map_role_gouhuo_time = 10;
/**地图角色杀敌结束停留时间（秒） */
export const Map_role_ShaDi_Over_Time = 0.2;
/**地图角色检测自动抓怪时，出现待机异常时长（秒） */
export const Map_role_JCFindGW_Time = 3;
/**地图角色检测怪物透明范围 */
export const Map_role_JC_Guaiwu_TM = 750;

/**地图装备掉落数量（第一圈） */
export const Map_zbdl_Val = 6;
/**地图装备掉落圆形半径（第一圈） */
export const Map_zbdl_Yuan_Banjing = 50;
/**地图装备掉落圆形偏移量（第一圈） */
export const Map_zbdl_Yuan_pianyi = 60;

/**地图格子大小 */
export const Map_Rect_Val = 32;
/**地图角色攻击动画时间 */
export const Map_role_gongji_time = 2.25;
/**地图角色攻击动画时间(加速)  */
export const Map_role_gongji_time_JS = 3;
/**大厅杀敌单段攻击的表现暴击率，与灵画师一致。 */
export const Map_role_baoji_rate = 30;
/**地图角色其他动画时间 */
export const Map_role_qita_time = 1;
/**地图攻击伤害数字偏移量（Y） */
export const Map_attck_sjtx_py_y_val = 50;
/**地图角色冲刺动画时间 */
export const Map_role_chongci_time = 0.2;
/**地图角色冲刺动画时间(加速) */
export const Map_role_chongci_time_JS = 0.15;
/**地图角色移动距离加速距离判断像素(加速) */
export const Map_role_move_juli_JS = 700;
/**地图角色其他篝火状态下重置动画时间 */
export const Map_role_gouhuo_chongzhi_time = 2;


/**地图跟随副将偏移值 X */
export const Map_fujiang_genshui_PY_X = 100;
/**地图跟随副将偏移值 X(协同) */
export const Map_fujiang_genshui_PY_X_XT = 200;
/**地图跟随副将偏移值 Y */
export const Map_fujiang_genshui_PY_Y = -20;
/**地图跟随副将偏移值 Y */
export const Map_fujiang_genshui_PY_Y_XT = 20;
/**地图跟随副将误差移动值 */
export const Map_fujiang_genshui_juli_Val = 10;
/**地图跟随副将跟随平滑系数（值越大跟随越快） */
export const Map_fujiang_genshui_Speed = 4;
/**地图跟随副将父节点大小 */
export const Map_fujiang_F_Node_Size = 0.8;
/**地图跟随副将龙骨动画时间 */
export const Map_fujiang_lg_time = 1;


/**地图角色层级计算时间 */
export const Map_role_cengji_time = 0.2;
/**地图装备掉落(出现时间) */
export const Map_zbdiaoluo_time_Chu = 0.25;
/**地图装备掉落(展示时间) */
export const Map_zbdiaoluo_time_Show = 0.4;
/**地图装备回收初始步长（以60帧为基准） */
export const Map_zbdiaoluo_huishou_speed = 10;
/**地图装备回收每帧加速倍率（以60帧为基准） */
export const Map_zbdiaoluo_huishou_acceleration = 1.01;
/**地图自动找怪，发现没有怪，则停顿时间再次查找 */
export const Map_FindGW_Null_time_val = 1;
/**地图怪物重生刷新时间 */
export const Map_Guaiwu_UpData_time_val = 11;
/**地图怪物缩放值(父节点大小+翔子指定值) */
export const Map_Guaiwu_size_Val = 0.9;

/**地图伤害字体出现点位置偏移值（Y） */
export const Map_ShangHai_PY_Y_Val = 50;
/**地图伤害字体暴击时大小 */
export const Map_ShangHai_Baoji_Size = 1.2;
/**是否绘制地图格子 */
export const Map_Draw = false;

/**
 * 地图层类型
 */
export enum Map_ceng_Type {
    /**透明层 */
    toumingceng = "Objest_Transparent",
    /**怪物层 */
    guaiwuceng = "Monsters",
    /**角色层 */
    roleceng = "Players",
    /**障碍物层 */
    zhangaiwuceng = "Objest_Obstacle"
}

/**
 * 地图障碍物类型
 */
export enum Map_ZAW_Type {
    /**透明范围 */
    touming,
    /**障碍 */
    zhangai,
    /**可移动 */
    yidong,
    /**角色生成点 */
    role_sc,
    /**怪物生成点 */
    guaiwu_sc,
    /**npc生成点 */
    npc_sc
}

/**
 * 地图区域类型
 */
export enum Map_Quyu_Type {
    /**正方形 */
    zhengfangxing,
    /**多边形 */
    duobianxing
}

/**
 * 地图加载类型
 */
export enum Map_Load_Type {
    /**战斗 */
    zhandou = 1,
    /**休闲 */
    xiuxian
}

/**
 * 地图加载过程类型
 */
export enum Map_Load_Process_Type {
    /**开始加载地图 */
    kaishi_jiazai_ditu = "开始加载地图",
    /**加载地图中 */
    jiazai_ditu_zhong = "加载地图中",
    /**加载地图完成 */
    jiazai_ditu_wancheng = "加载地图完成"
}

/**
 * 地图其他玩家事件类型
 * */
export enum Map_play_Event_Type {
    /**位置 */
    pos,
    /**杀敌 */
    kill,
    /**退出 */
    exit,
    /**状态刷新 */
    action,
}

/**
 * 我的地图数据
 */
export default class MyMapData {
    private static _self: MyMapData = null;
    public static get self(): MyMapData {
        if (MyMapData._self == null) {
            MyMapData._self = new MyMapData();
        }
        return MyMapData._self;
    }

    /**生成位置层级 */
    public scPos_ids: string[] = [Map_ceng_Type.guaiwuceng, Map_ceng_Type.roleceng];

    public mydata_config: Record<number, MapData_ConfigData> = {};

    /**地图加载过程状态，供地图切换和异步生成流程判断当前地图是否仍在加载。 */
    private mapLoadProcessType: Map_Load_Process_Type = Map_Load_Process_Type.jiazai_ditu_wancheng;

    /**灵画师在一次运行周期内只为主角的首次攻击保底一次暴击。 */
    private hasTriggeredFirstSelfCrit: boolean = false;

    /**
     * 设置地图加载过程状态。
     * @param type 当前地图加载过程
     */
    public setMapLoadProcessType(type: Map_Load_Process_Type) {
        this.mapLoadProcessType = type;
    }

    /**
     * 获取地图加载过程状态。
     */
    public getMapLoadProcessType(): Map_Load_Process_Type {
        return this.mapLoadProcessType;
    }

    initDta() {
        let mapdata: MapData_ConfigData[] = MyGameData.self.m_Data.GameMapDB.concat();
        for (let i = 0; i < mapdata.length; i++) {
            this.mydata_config[mapdata[i].id] = mapdata[i];
        }
    }

    // 网格坐标转Cocos像素坐标
    tileToWorld(tileX: number, tileY: number, tileMap: UITransform): Vec3 {
        return v3(tileX - tileMap.width / 2, -(tileY - tileMap.height / 2));
    }

    // 网格坐标转Cocos像素坐标
    tileToWorld_v2(tileX: number, tileY: number, tileMap: UITransform): Vec2 {
        return v2(tileX - tileMap.width / 2, -(tileY - tileMap.height / 2));
    }

    // Cocos像素坐标转网格坐标
    worldToTile(pos: Vec3, tileMap: TiledMap): Vec3 {
        const tileSize = tileMap.getTileSize();
        const mapHeight = tileMap.getMapSize().height * tileSize.height;
        return v3(
            Math.floor(pos.x / tileSize.width),
            Math.floor((mapHeight - pos.y) / tileSize.height)
        );
    }


    /**
      * 获取怪物数据（地图怪物出生）
      * @param data 
      * @returns 
      */
    public getGuaiwuData_Map_CS(data: Record<string, [number, number]> | null): [GuaiwuData_Hall[], MapData_Jisha_GaiwuData[]] {
        if (data == null) {
            return [[], []]
        }
        let cs_data: GuaiwuData_Hall[] = [];
        let js_data: MapData_Jisha_GaiwuData[] = [];
        for (const key in data) {
            let t_id = Number(key);
            let t_data = data[key];
            let t_time = t_data["0"];
            let t_suiji = t_data["1"];
            if (t_time <= 0) {
                const hallData = this.getGuaiwuData_Hall(t_id, 1, t_suiji);
            if (hallData) {
                cs_data.push(hallData);
            }
            } else {
                js_data.push({
                    id: t_id,
                    curtime: 0,
                    time: t_time + 1,
                    movesjZZ: t_suiji
                })
            }
        }
        return [
            cs_data,
            js_data
        ]
    }


    /**
       * 获取大厅怪物数据
       * @param t_id 下标
       * @param t_level 等级
       * @param t_movesjZZ 随机种子
       * @param t_time 经历时间
       * @returns 
       */
    public getGuaiwuData_Hall(t_id: number, t_level: number, t_movesjZZ: number): GuaiwuData_Hall | undefined {
        if (Number(MyHallData.self.mymapdata?.mapId) == 20001) {
            return;
        }
        let _wgindex = 0;
        if (t_id <= 6) {
            _wgindex = 0;
        } else if (t_id <= 12) {
            _wgindex = 1;
        } else {
            _wgindex = 2;
        }
        let t_gwid = Number(MyMapData.self.getMapData(MyHallData.self.mymapdata.mapId).mosterList.split('|')[_wgindex]);
        let _gwdata = MyGuaiwuData.self.getguaiwuData(t_gwid);
        return {
            id: t_id,
            level: t_level,
            imageurl: _gwdata.appearanceId,
            movesjZZ: t_movesjZZ,
            gwid: t_gwid
        }
    }



    /**
     * 获取地图数据（障碍物）
     * @param map 地图数据
     * @param map_Size 地图节点大小
     * @param ceng 地图层级列表
     * @returns 
     */
    getMapData_ZAW(map: TiledMap, map_Size: UITransform, ceng: string[]): MapData_ZAW {
        let tmpos = [];
        let zawpos = [];
        let yidongpos = [];
        let role_cs = [];
        let guaiwu_cs = [];
        let npc_cs = [];
        for (let i = 0; i < ceng.length; i++) {
            let t_ceng = ceng[i];
            let group = map.getObjectGroup(t_ceng);
            if (!group) {
                console.warn(`地图缺少对象层: ${t_ceng}`);
                continue;
            }
            let quyus = group.getObjects();
            for (let i = 0; i < quyus.length; i++) {
                let t_quyu = quyus[i];
                if (Object.keys(t_quyu.properties).length > 0) {  //有自定义范围
                    if (this.scPos_ids.indexOf(t_ceng) >= 0) {
                        let cspos = v3(t_quyu.offset.x, t_quyu.offset.y);
                        let cspos_dbx = MyMapData.self.tileToWorld(cspos.x, cspos.y, map_Size);
                        let diandata: PathData_Dian = {
                            id: t_quyu.properties.myid as number,
                            pos: cspos_dbx
                        }
                        if (t_ceng == Map_ceng_Type.roleceng) {
                            role_cs.push(diandata);
                        } else if (t_ceng == Map_ceng_Type.guaiwuceng) {
                            guaiwu_cs.push(diandata);
                        }
                    } else {
                        let t_pos: Vec3[] = [];
                        t_pos = MyPathData.self.getPathPos_TiledMap_DBX(t_quyu.offset.x, t_quyu.offset.y, t_quyu.points);
                        let t_pos_dbx: Vec3[] = [];
                        for (let i = 0; i < t_pos.length; i++) {
                            t_pos_dbx.push(MyMapData.self.tileToWorld(t_pos[i].x, t_pos[i].y, map_Size))
                        }
                        if (t_ceng == Map_ceng_Type.toumingceng) {
                            tmpos.push(t_pos_dbx);
                        } else if (t_ceng == Map_ceng_Type.zhangaiwuceng) {
                            zawpos.push(t_pos_dbx);
                        }
                    }
                }
            }
        }

        let newdata = [];
        newdata[Map_ZAW_Type.touming] = tmpos;
        newdata[Map_ZAW_Type.zhangai] = zawpos;
        newdata[Map_ZAW_Type.yidong] = yidongpos;
        newdata[Map_ZAW_Type.guaiwu_sc] = guaiwu_cs;
        newdata[Map_ZAW_Type.role_sc] = role_cs;
        newdata[Map_ZAW_Type.npc_sc] = npc_cs;
        return newdata;
    }

    /**
     * 加载地图
     * @param url 地图路径
     * @param cb 加载完成回调
     */
    loadMapData(url: string, cb: Function) {
        let t_url = `TiledMap/${url}/${url}`
        ResMgr.fenbaoLoadMap(t_url, (map) => {
            cb && cb(map)
        }, BundlesName.fenbao1)
    }

    /**
     * 加载预烘焙的寻路网格数据。
     * 找不到资源时返回 null，由运行时回退到旧的实时切格逻辑。
     * @param url 地图路径
     * @param cb 加载完成回调
     */
    loadMapNavGridData(url: string, cb: (data: MapNavGridData | null) => void) {
        let t_url = `TiledMap/${url}/${url}_navgrid`;
        let loadJson = (bundle) => {
            bundle.load(t_url, JsonAsset, (err, jsonAsset: JsonAsset) => {
                if (err) {
                    console.warn(`预烘焙寻路网格加载失败，回退旧逻辑: ${t_url}`, err);
                    cb && cb(null);
                    return;
                }
                cb && cb(jsonAsset?.json as MapNavGridData);
            });
        };

        let bundle = assetManager.bundles.get(BundlesName.fenbao1);
        if (bundle) {
            loadJson(bundle);
            return;
        }

        ResMgr.fenbaoLoadBundle(BundlesName.fenbao1, (issuccess, res) => {
            if (!issuccess || !res) {
                console.warn(`预烘焙寻路网格分包加载失败，回退旧逻辑: ${t_url}`);
                cb && cb(null);
                return;
            }
            loadJson(res);
        });
    }

    /**
     * 获取随机种子
     * @param zhongzi 种子
     */
    getRandomSeed(zhongzi: number, isSelf: boolean = false): MapData_JiShaData {
        // console.log("随机种子:" + zhongzi);
        let _suiji = new RandomSeed(zhongzi);
        let pachu = _suiji.nextInt(1, 11);
        let daoshu = 1;
        if (pachu <= 6) {
            daoshu = 1;
        } else if (pachu <= 9) {
            daoshu = 2;
        } else {
            daoshu = 3;
        }

        let baojiids: number[] = [];
        for (let i = 0; i < daoshu; i++) {
            let baoji = _suiji.nextInt(0, 100) < Map_role_baoji_rate;
            if (baoji) {
                baojiids.push(i);
            }
        }
        if (isSelf && !this.hasTriggeredFirstSelfCrit) {
            this.hasTriggeredFirstSelfCrit = true;
            if (baojiids.indexOf(0) < 0) {
                baojiids.unshift(0);
            }
        }
        _suiji = null;
        // console.log("随机数:" + daoshu);
        return {
            val: daoshu,
            baojival: baojiids
        }
    }

    /**
     * 获取地图层数据
     * @param type 地图加载类型
     * @returns 
     */
    getMapCengData(type: Map_Load_Type): string[] {
        let list = [];
        list.push(Map_ceng_Type.zhangaiwuceng);
        list.push(Map_ceng_Type.roleceng);
        list.push(Map_ceng_Type.toumingceng)
        switch (type) {
            case Map_Load_Type.zhandou:
                list.push(Map_ceng_Type.guaiwuceng)
                break;
            case Map_Load_Type.xiuxian:
                // list.push(Map_ceng_Type.guaiwuceng)
                break;
            default:
                break;
        }
        return list;
    }

    /**
     * 划分地图格子数据
     * @param mapSize 地图大小
     * @param polygon 障碍物区域
     * @param gridSize 格子大小
     * @param isCurrentLoad 当前地图加载是否仍有效，切图后旧分帧任务不再继续生成寻路网格
     * @param loadMapId 本次划格绑定的大厅地图 id，避免异步完成时写成新地图 id
     * @returns 
     */
    fenHuaGridShuju(mapSize: UITransform, polygon: Vec3[][], gridSize: number, node: Node, overcb: Function, isCurrentLoad: (() => boolean) = null, loadMapId: number | null = null) {
        AStarPathFinder.self.isgeziloadover = false;
        let frameScheduler = node.addComponent(FrameScheduler)
        let list: MapData_Grid[] = [];
        let hang = Math.floor(mapSize.width / gridSize);
        let lie = Math.floor(mapSize.height / gridSize);
        let index = 0;
        for (let x = 0; x < hang; x++) {
            for (let y = 0; y < lie; y++) {
                frameScheduler.addTask(() => {
                    if (isCurrentLoad && !isCurrentLoad()) {
                        return;
                    }
                    let _pos = MyMapData.self.tileToWorld(y * gridSize, x * gridSize + gridSize, mapSize);
                    let _gezi = new Rect(_pos.x, _pos.y, gridSize, gridSize);
                    let _isrun = true;
                    for (let i = 0; i < polygon.length; i++) {
                        if (MyPathData.self.PanduanRecTXiangjiao(_gezi, polygon[i])) {
                            _isrun = false;
                            break;
                        }
                    }
                    let _newdata: MapData_Grid = {
                        id: index,
                        isrun: _isrun,
                        rect: _gezi
                    }
                    list.push(_newdata)
                    index++;
                })
            }
        }
        frameScheduler.setOverCB(() => {
            frameScheduler.destroy();
            frameScheduler = null;
            if (isCurrentLoad && !isCurrentLoad()) {
                return;
            }
            //MyHallData.self.LoadMapTimeShow("规划格子完成：");
            let t_view = node.addComponent(FrameScheduler);
            AStarPathFinder.self.generateGrid(list, Map_Rect_Val, t_view, overcb, loadMapId);
        })
        frameScheduler.startProcessing();
    }

    /**
     * 获取地图数据
     * @param id 
     */
    getMapData(id: number): MapData_ConfigData {
        if (id in this.mydata_config) {
            return this.mydata_config[id]
        } else {
            return null;
        }
    }

    /**
     * 获取地图数据（加载）
     * @param data 
     */
    getMapData_Load(data: MapData_ConfigData): MapData_Load {
        // 沉浸模式使用表内独立安全边界，避免镜头越过地图贴图下沿产生漏空。
        const range = data.type === 1 && MyHallData.self.curviewMSType === viewMSType.chenjin
            ? data.range2
            : data.range;
        let fwstr = range.split("|");
        console.log("fwstr:", fwstr[0], fwstr[1], fwstr[2], fwstr[3]);
        let mapData: MapData_Load = {
            url: '' + data.background,
            type: data.type,
            fanwei_map: {
                minX: Number(fwstr[0]),
                maxX: Number(fwstr[1]),
                minY: Number(fwstr[2]),
                maxY: Number(fwstr[3])
            }
        }
        return mapData;
    }
}


/**
 * 地图数据(加载)
 */
export interface MapData_Load {
    /**路径 */
    url: string;
    /**类型 */
    type: number;
    /**地图范围 */
    fanwei_map: MapData_FW_Max;
}

/**
 * 地图数据结构
 */
export interface MapData {
    /**地图加载类型 */
    type: Map_Load_Type,
    /**地图资源数据 */
    image_map: MapData_Show[],
    /**自己的出生点 */
    chushengdian: MapData_Pos[],
    /**地图范围 */
    fanwei_map: MapData_FW_Max,
    /**地图怪物生成点 */
    guaiwupos: MapData_Pos[],
    /**可移动范围 */
    fanwei_yidong: Vec3[],
    /**透明范围 */
    fanwei_tm: Vec3[][],
    /**障碍范围 */
    fanwei_zaw: Vec3[][],
    /**npc生成点 */
    npcpos: MapData_Pos[],
}

/**
 * 地图数据（显示）
 */
export interface MapData_Show {
    /**下标 */
    id: number;
    /**生成点 */
    pos: Vec3;
    /**资源路径 */
    urlname: string;
}


/**
 * 地图数据（生成点）
 */
export interface MapData_Pos {
    /**下标 */
    id: number;
    /**生成点 */
    pos: Vec3;
}



/**
 * 地图伤害数据
 */
export interface MapData_ShowSHData {
    /**位置 */
    pos: Vec3,
    /**伤害类型 */
    shType: ShangHaiFontType,
    /**伤害数值 */
    shval: string,
    /**是否自己 */
    ismy: boolean
}

/**
 * 地图特效数据
 */
export interface MapData_ShowTXData {
    /**位置 */
    pos: Vec3,
    /**特效路径 */
    texiaourl: string,
}

/**
 * 地图格子数据
 */
export interface MapData_Grid {
    /**对应下标 */
    id: number;
    /**是否可以行走 */
    isrun: boolean,
    /**对应的格子数据 */
    rect: Rect
}

/**
 * 地图预烘焙寻路网格数据
 */
export interface MapNavGridData {
    /** 版本号 */
    version: number;
    /** 地图 id */
    mapId: string;
    /** 格子大小 */
    gridSize: number;
    /** 行数 */
    rows: number;
    /** 列数 */
    cols: number;
    /** 网格最小 X */
    minX: number;
    /** 网格最小 Y */
    minY: number;
    /** 可走数据，1=可走，0=不可走 */
    walkable: string;
}

/**
 * 地图其他玩家事件数据
 */
export interface Map_play_Event_Data {
    /**下标 */
    id: number;
    /**类型 */
    type: number;
    /**去往位置 */
    gotoposid: Map_play_Event_GotoData;
    /**杀怪数据 */
    shaguaiData: Map_play_Event_KillData;
    /**退出回调 */
    exitcb: Function;
}

export interface Map_play_Event_GotoData {
    /**去往终点 */
    gotoPos: Vec3,
    /**攻击id -1表示普通移动 */
    attack: number,
    /**是否加速 */
    isjs: number;
}

/**
* 地图其他玩家事件数据
*/
export interface Map_play_Event_KillData {
    /**去往位置 */
    nodePos: Vec3;
    /**下一次随机 */
    suijiZZ: number;
    /**回调 */
    cb: Function;
    /**是否加速 */
    isjs: number;
    /**杀敌怪物 */
    itemview: hallguaiwuitem;
}

/**
 * 地图配置数据
 */
export interface MapData_ConfigData {
    /**下标 */
    id: number;
    /**名称 */
    name: string;
    /**背景id */
    background: number;
    /**类型 */
    type: number;
    /**怪物数量 */
    monsterNum: number;
    /**玩家数量 */
    playerNum: number;
    /**玩家初始坐标 */
    initialPoint: string;
    /**范围边界（minX maxX minY maxY） */
    range: string;
    /**范围边界2（minX maxX minY maxY）用于沉浸模式 */
    range2: string;
    /**怪物类型 */
    mosterList: string;
    /**精英怪id */
    specialMoster: number;
}


