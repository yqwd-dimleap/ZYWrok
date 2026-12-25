import { Gradient, Graphics, Intersection2D, Layers, log, Node, path, Rect, v2, v3, Vec2, Vec3 } from "cc";
// import { UIEnums_YuanC } from "../../script/Manager/ui/UIEnums";
// import { MapData_Grid } from "./MyMapData";
// import MyHallData from "../../script/MyData/MyHallData";
// import { pathdianitem } from "../map/pathdianitem";
// import { pathRectitem } from "../map/pathRectitem";
/**
 * 圆上八个标准方向的点
 */
const angles = [0, 45, 90, 135, 180, 225, 270, 315];
/**是否绘画（各个玩家，怪物点击区域） */
export const ishuihua_click: boolean = false;

/**角色发送移动数据类型 */
export enum RoleSendMoveType {
    /**普通 */
    putong,
    /**冲刺 */
    chongci,
    /**加速 */
    jiasu
}

/**角色状态类型 */
export enum RoleActionType{
    /**停留等待 */
    tingliuDengDai = 1,
}

/**
 * 我的引导数据
 */
export default class MyPathData {

    private static _self: MyPathData = null;
    public static get self(): MyPathData {
        if (MyPathData._self == null) {
            MyPathData._self = new MyPathData();
        }
        return MyPathData._self;
    }

    /**
     * 计算行驶路径
     * @param state 起点
     * @param end 终点
     * @param path 路径间隔
     * @param zhangaiwu 障碍物数组
     * @param qiexian_R 绕点切线圆半径
     * @returns 
     */
    jisuanPath(state: Vec3, end: Vec3, path: number, zhangaiwu: Vec3[][]): Vec3[] {
        let gotopath: Vec3[] = [];
        let _jiludata: ZAWData_julu[] = [];
        //console.log("云子，起点值:", state);
        //console.log("云子，终点值:", end);
        for (let i = 0; i < zhangaiwu.length; i++) {
            _jiludata.push(this.getData_jilu(zhangaiwu[i], i))
        }
        let diguici = 0;
        let lastDianid: PD_RaoXingData = null;
        gotopath = this.jisuanPath_DG(state, end, path, _jiludata, diguici, lastDianid);
        gotopath.push(end);
        return gotopath
    }

    /**
     * 计算行驶路径(递归计算)
     * @param state 起点
     * @param end 终点
     * @param path 路径间隔
     * @param zhangaiwu 障碍物数组
     * @param qiexian_R 绕点切线圆半径
     * @param diguici 递归次数
     * @param lastDianid 上次绕行数据
     * @param left 是否向左绕行
     * @param lastraodain 上次是否绕点
     * @returns 
     */
    jisuanPath_DG(state: Vec3, end: Vec3, path: number, zhangaiwu: ZAWData_julu[], diguici: number, lastDianid: PD_RaoXingData): Vec3[] {
        let gotopath: Vec3[] = [];
        let gotop = this.getPathPos(state, end, path);

        for (let i = 0; i < zhangaiwu.length; i++) {
            let js_pathdata = this.jisuanPath_dan(state, end, gotop, zhangaiwu[i], lastDianid, path);
            lastDianid = js_pathdata.lastDianid
            if (js_pathdata.israodian) {  //如果是绕点，则绕点便是路径
                //console.log("当前绕点数据:" + JSON.stringify(js_pathdata));
                gotop = js_pathdata.pathpos;
                break;
            }
        }

        diguici++;
        let newdata = JSON.stringify(zhangaiwu);
        //console.log("云子，第" + diguici + "次计算" /*+ ",去往点:" + gotop + "，障碍物数据:" + newdata*/);
        gotopath.push(gotop);
        let t_juli = this.jisuanliangdianJuli(gotop, end);
        if (t_juli <= path) {
            return gotopath
        } else {
            let t_list = this.jisuanPath_DG(gotop, end, path, zhangaiwu, diguici, lastDianid);
            for (let i = 0; i < t_list.length; i++) {
                gotopath.push(t_list[i])
            }
            return gotopath;
        }
    }

    /**
     * 计算单个前进点是否处于障碍物中（如果是，则返回绕点）
     * @param state 起点
     * @param end 终点
     * @param pathpos 路径点
     * @param zhangaiwu 障碍物数据
     * @returns 
     */
    private jisuanPath_dan(state: Vec3, end: Vec3, pathpos: Vec3, zhangaiwu: ZAWData_julu, lastDianid: PD_RaoXingData, path: number): PD_PathData_RD {
        let gotop = pathpos;
        let isczZAW = this.isPointInPolygon_dian(pathpos, zhangaiwu.dian);
        if (isczZAW) {//在障碍物中
            let t_yuanxin: PathData_Dian = null;
            //console.log("云子，上次绕行数据：" + JSON.stringify(lastDianid));
            //console.log("云子，当前障碍物id：" + zhangaiwu.id);
            if (lastDianid && lastDianid.zawid == zhangaiwu.id) {   //还是在上一次绕行的障碍物中
                let xldian = [];
                let lastid = lastDianid.zuobiaoid - 1;
                if (lastid < 0) {
                    lastid = zhangaiwu.dian.length - 1;
                }
                let nextid = lastDianid.zuobiaoid + 1;
                if (nextid >= zhangaiwu.dian.length) {
                    nextid = 0;
                }
                //console.log("云子，当前相邻的id：" + lastid + "," + nextid);
                xldian.push(zhangaiwu.dian[lastid])
                xldian.push(zhangaiwu.dian[nextid])
                t_yuanxin = this.panduanduobianxingzuijindian(state, end, xldian, zhangaiwu.jilu);
            } else {
                t_yuanxin = this.panduanduobianxingzuijindian(state, end, zhangaiwu.dian, zhangaiwu.jilu);
            }

            lastDianid = {
                zawid: zhangaiwu.id,
                zuobiaoid: t_yuanxin.id,
                pos: t_yuanxin.pos
            }
            zhangaiwu.jilu.push(t_yuanxin);
            let qiexianpos = t_yuanxin.pos;//this.calculateTangentPoints_DBX(state, end, t_yuanxin, qiexian_R, zhangaiwu.dian);
            gotop = qiexianpos;
            //console.log("云子，设置去网点为当前绕点 gotop:" + gotop);
        }
        let newdata: PD_PathData_RD = {
            israodian: isczZAW,
            pathpos: gotop,
            lastDianid: lastDianid
        };
        return newdata;
    }

    /**
     * 获取终点到起点的路径点
     * @param state 起点
     * @param end 终点
     * @param path 路径间隔
     * @returns 
     */
    getPathPos(state: Vec3, end: Vec3, path: number): Vec3 {
        const direction = new Vec3();
        Vec3.subtract(direction, end, state);
        // 计算移动距离（速度*时间）
        const moveDistance = path;
        // 标准化方向向量并移动
        direction.normalize();
        // 每帧移动：position += direction * (speed * deltaTime)
        let gotop = new Vec3();
        Vec3.scaleAndAdd(
            gotop,
            state,
            direction,
            moveDistance
        );
        gotop.x = Math.floor(gotop.x);
        gotop.y = Math.floor(gotop.y);
        return gotop;
    }

    /**
     * 获取多边形切点圆切线点
     * @param point 起点
     * @param end 终点
     * @param center 圆心
     * @param radius 半径
     * @param dian 多边形障碍区域 
     * @returns 
     */
    calculateTangentPoints_DBX(point: Vec3, end: Vec3, center: Vec3, radius: number, dian: Vec3[]): Vec3 {
        const dx = point.x - center.x;
        const dy = point.y - center.y;
        const distanceSq = dx * dx + dy * dy;
        // 向量法计算两条切线
        const distance = Math.sqrt(distanceSq);
        const angle = Math.atan2(dy, dx);
        const theta = Math.acos(radius / distance);
        let new_x_r = center.x + radius * Math.cos(angle + theta);
        let new_y_r = center.y + radius * Math.sin(angle + theta)
        let new_x_l = center.x + radius * Math.cos(angle - theta)
        let new_y_l = center.y + radius * Math.sin(angle - theta)
        let pos_l = v3(new_x_l, new_y_l);
        let pos_r = v3(new_x_r, new_y_r);
        let iscz_l = this.isPointInPolygon(pos_l, dian);
        let iscz_r = this.isPointInPolygon(pos_r, dian);
        if (iscz_l) {
            return pos_r
        } else if (iscz_r) {
            return pos_l
        }
        let juli_l = this.jisuanliangdianJuli(end, pos_l);
        let juli_r = this.jisuanliangdianJuli(end, pos_r);
        return juli_l - juli_r <= 0 ? pos_l : pos_r;
    }

    /**
     * 计算两点之间的距离
     * @param point1 
     * @param point2 
     * @returns 
     */
    jisuanliangdianJuli(point1: Vec3, point2: Vec3): number {
        const dx = point1.x - point2.x;
        const dy = point1.y - point2.y;
        return Math.sqrt(dx * dx + dy * dy);
    }

    /**
     * 判断是否在多边形范围内(自定义点)
     * @param point 位置点
     * @param polygon 多边形
     * @returns 
     */
    isPointInPolygon_dian(point: Vec3, polygon: PathData_Dian[]): boolean {
        let dians = [];
        for (let i = 0; i < polygon.length; i++) {
            dians.push(polygon[i].pos);
        }
        return this.isPointInPolygon(point, dians);
    }

    /**
     * 判断是否在多边形范围内
     * @param point 位置点
     * @param polygon 多边形
     * @returns 
     */
    isPointInPolygon(point: Vec3, polygon: Vec3[]): boolean {
        let inside = false;
        for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
            const xi = polygon[i].x, yi = polygon[i].y;
            const xj = polygon[j].x, yj = polygon[j].y;

            const intersect = ((yi > point.y) !== (yj > point.y))
                && (point.x < (xj - xi) * (point.y - yi) / (yj - yi) + xi);
            if (intersect) inside = !inside;
        }
        return inside;
    }

    /**
     * 判断位置是否处于圆内
     * @param point 位置点
     * @param center 圆心位置
     * @param radius 半径
     * @returns 
     */
    isPointInCircle(point: Vec3, center: Vec3, radius: number): boolean {
        // 计算点到圆心的距离平方
        const distanceSquared = Math.pow(point.x - center.x, 2) + Math.pow(point.y - center.y, 2);
        // 比较距离平方与半径平方(避免开方运算提高性能)
        return distanceSquared <= Math.pow(radius, 2);
    }

    /**
     * 判断是否存在透明范围内
     * @param point 路径点
     * @param polygon 透明区域数组
     */
    panduanInTmFanwei(point: Vec3, polygon: Vec3[][]): boolean {
        let istm: boolean = false;
        for (let i = 0; i < polygon.length; i++) {
            let t_cz = this.isPointInPolygon(point, polygon[i]);
            if (t_cz) {
                istm = true;
                break;
            }
        }
        return istm
    }

    /**
     * 判断障碍区域与起点的切线点与终点距离最近点为绕点
     * @param pos 起点
     * @param zhong 终点
     * @param dian 多边形障碍区域
     * @param tiaoguo 已经判断过的绕点
     * @returns 
     */
    panduanduobianxingzuijindian(pos: Vec3, zhong: Vec3, dian: PathData_Dian[], tiaoguo: PathData_Dian[]): PathData_Dian {
        let juli = [];
        let pddian: PathData_Dian[] = [];
        for (let i = 0; i < dian.length; i++) {
            let ishave = false;
            for (let k = 0; k < tiaoguo.length; k++) {
                if (dian[i].id == tiaoguo[k].id) {
                    ishave = true;
                    break;
                }
            }
            if (!ishave) {
                pddian.push(dian[i]);
            }
        }
        for (let i = 0; i < pddian.length; i++) {
            juli.push({
                juli: this.jisuanliangdianJuli(pos, pddian[i].pos),
                data: pddian[i],
            })
        }
        juli.sort((a, b) => {
            return a.juli - b.juli;
        })
        let newdata: PathData_Dian = {
            id: 0,
            pos: Vec3.ZERO
        }
        if (juli.length == 1) {
            newdata = juli[0].data;
        } else if (juli.length > 1) {
            let t_juli = 0;
            for (let i = 0; i < 2; i++) {
                if (i == 0) {
                    t_juli = juli[i].juli + this.jisuanliangdianJuli(zhong, juli[i].data.pos);
                    newdata = juli[i].data;
                } else {
                    let tmp_juli = juli[i].juli + this.jisuanliangdianJuli(zhong, juli[i].data.pos);
                    if (tmp_juli < t_juli) {
                        newdata = juli[i].data;
                    }
                }
            }
        }
        return newdata;
    }

    /**
     * 查找终点
     * @param start 起点 
     * @param end 需要去往的终点
     * @param path 路径距离
     * @param zhangaiwu 障碍物数组
     * @param fanwei 可移动的范围
     * @returns 
     */
    findZhongdian(start: Vec3, end: Vec3, path: number, zhangaiwu: Vec3[][], fanwei: Vec3[]): Vec3 {
        let ishave: boolean = true;
        if (fanwei.length > 3) {
            if (this.isPointInPolygon(end, fanwei)) {
                ishave = true;
            } else {  //不在可移动范围，则不能使用改终点
                ishave = false;
            }
        }
        if (ishave) {
            for (let i = 0; i < zhangaiwu.length; i++) {
                if (this.isPointInPolygon(end, zhangaiwu[i])) {
                    ishave = false;
                    break;
                }
            }
        }

        if (ishave) {
            end.x = Math.floor(end.x);
            end.y = Math.floor(end.y);
            return end;
        } else {
            let nextpos = this.getPathPos(end, start, path);
            if (this.jisuanliangdianJuli(nextpos, start) <= path) {
                let t_dian = v3(Math.floor(start.x), Math.floor(start.y));
                return t_dian;
            } else {
                return this.findZhongdian(start, nextpos, path, zhangaiwu, fanwei);
            }
        }
    }

    /**
     * 获取数据（记录点数据）
     * @param _dian 多边形障碍物
     */
    getData_jilu(_dian: Vec3[], index: number): ZAWData_julu {
        let _dian_list: PathData_Dian[] = [];
        for (let i = 0; i < _dian.length; i++) {
            _dian_list.push({
                id: i,
                pos: _dian[i]
            })
        }
        return {
            id: index,
            dian: _dian_list,
            jilu: []
        }
    }

    /**
     * 判断终点在起点的左边还是右边
     * @param start 起点
     * @param end 终点
     * @returns 1左边 2右边
     */
    PD_Left_Right(start: Vec3, end: Vec3): number {
        if(!start || !end){
            return 1
        }else{
            return start.x > end.x ? 1 : 2
        }
    }

    /**
     * 获取路径坐标（地图正方形）
     * @param x 
     * @param y 
     * @param w 
     * @param h 
     */
    getPathPos_TiledMap_ZFX(x: number, y: number, w: number, h: number): Vec3[] {
        let list: Vec3[] = [];
        list.push(v3(x, y));
        list.push(v3(w, y));
        list.push(v3(w, -h));
        list.push(v3(x, -h));
        return list;
    }

    /**
     * 获取路径坐标（地图多边形）
     * @param x 
     * @param y 
     * @param w 
     * @param h 
     */
    getPathPos_TiledMap_DBX(x: number, y: number, poss: ReadonlyArray<{ x: number; y: number }>): Vec3[] {
        let list: Vec3[] = [];
        for (let i = 0; i < poss.length; i++) {
            list.push(v3(x + poss[i].x, y - poss[i].y));
        }
        return list;
    }

    /**
     * 获取圆上八个方向的点
     * @param radius 
     * @param center 
     * @returns 
     */
    getYuanBaFXPos(radius: number, center: Vec3): Vec3[] {
        return angles.map(angle => {
            const radian = angle * Math.PI / 180;
            return v3(Math.floor(center.x + radius * Math.cos(radian)), Math.floor(center.y + radius * Math.sin(radian)))
        });
    }

    /**
     * 获取可行驶区域的坐标
     * @param stage 
     * @param end 
     * @param dian 
     * @param path 
     */
    getKeXingShiPath(stage: Vec3, end: Vec3, dian: Vec3[], path: number, julu: Vec3[] = [], curnum: number = 0): Vec3[] {
        stage = v3(Math.floor(stage.x), Math.floor(stage.y));
        end = v3(Math.floor(end.x), Math.floor(end.y));
        let jilulstr = JSON.stringify(julu);
        let _list: Vec3[] = [];
        curnum++;
        let gotopos = this.getKeXingShiPath_dan(stage, end, dian, path, julu);
        if (gotopos == null) {    //没有可行驶的点
            return _list
        }
        julu.push(gotopos);
        _list.push(gotopos);
        let juli = this.jisuanliangdianJuli(end, gotopos);
        console.log(`计算第${curnum}次,juli:${juli},pos${gotopos},jilulstr:${jilulstr}`);
        if (juli <= path) {
            return _list;
        } else {
            let t_list = this.getKeXingShiPath(gotopos, end, dian, path, julu, curnum);
            for (let i = 0; i < t_list.length; i++) {
                _list.push(t_list[i]);
            }
            return _list;
        }
    }

    /**
     * 获取可行驶区域的坐标
     */
    getKeXingShiPath_dan(stage: Vec3, end: Vec3, dian: Vec3[], path: number, juli: Vec3[]): Vec3 {
        let pos_ba = this.getYuanBaFXPos(path, stage);
        let kxs_pos: Vec3[] = [];    //可行驶的点
        for (let i = 0; i < pos_ba.length; i++) {
            if (this.isPointInPolygon(pos_ba[i], dian)) {
                let ishave = false;
                for (let k = 0; k < juli.length; k++) {
                    if (pos_ba[i].x == juli[k].x && pos_ba[i].y == juli[k].y) {
                        ishave = true;
                        break;
                    }
                }
                if (!ishave) {
                    kxs_pos.push(pos_ba[i]);
                }
            }
        }
        if (kxs_pos.length > 0) {
            return this.findZuiJinDian(kxs_pos, end);
        } else {
            return null;
        }
    }

    /**
     * 查找最近点
     * @param pddian 点数组 
     * @param endpos 位置
     * @returns 
     */
    findZuiJinDian(pddian: Vec3[], endpos: Vec3): Vec3 {
        let juli = [];
        for (let i = 0; i < pddian.length; i++) {
            juli.push({
                juli: this.jisuanliangdianJuli(endpos, pddian[i]),
                data: pddian[i],
            })
        }
        juli.sort((a, b) => {
            return a.juli - b.juli;
        })
        return juli[0].data
    }

    // 绘制多边形限制区域
    drawLimitRect(areaGraphics: Graphics, x: number, y: number, w: number, h: number, color: string, line: number, isfill: boolean) {
        // if (areaPoints.length < 3) {
        //     return;
        // }
        areaGraphics.lineWidth = line;
        if (!isfill) {
            areaGraphics.strokeColor.fromHEX(color);
        } else {
            areaGraphics.fillColor.fromHEX(color);
        }

        areaGraphics.rect(x, y, w, h);
        // areaGraphics.moveTo(areaPoints[0].x, areaPoints[0].y);
        // for (let i = 1; i < areaPoints.length; i++) {
        //     areaGraphics.lineTo(areaPoints[i].x, areaPoints[i].y);
        // }
        // areaGraphics.close();
        if (!isfill) {
            areaGraphics.stroke();
        } else {
            areaGraphics.fill();
        }
    }

    // 绘制多边形限制区域
    drawLimitArea(areaGraphics: Graphics, areaPoints: Vec3[], color: string, line: number, isfill: boolean) {
        if (areaPoints.length < 3) {
            return;
        }
        areaGraphics.lineWidth = line;
        if (!isfill) {
            areaGraphics.strokeColor.fromHEX(color);
        } else {
            areaGraphics.fillColor.fromHEX(color);
        }

        areaGraphics.moveTo(areaPoints[0].x, areaPoints[0].y);
        for (let i = 1; i < areaPoints.length; i++) {
            areaGraphics.lineTo(areaPoints[i].x, areaPoints[i].y);
        }
        areaGraphics.close();
        if (!isfill) {
            areaGraphics.stroke();
        } else {
            areaGraphics.fill();
        }
    }

    /**
     * 绘制圆形限制区域
     * @param areaGraphics 画笔
     * @param yuanxinpos 圆心位置
     * @param banjing 半径
     * @param color 画笔颜色
     * @param line 画笔大小
     * @param isfill 是否填充
     */
    drawLimitYuan(areaGraphics: Graphics, yuanxinpos: Vec3, banjing: number, color: string, line: number, isfill: boolean) {
        areaGraphics.lineWidth = line;
        if (!isfill) {
            areaGraphics.strokeColor.fromHEX(color);
        } else {
            areaGraphics.fillColor.fromHEX(color);
        }
        // 开始绘制
        areaGraphics.circle(yuanxinpos.x, yuanxinpos.y, banjing); // 圆心(0,0)，半径100
        if (!isfill) {
            areaGraphics.stroke();
        } else {
            areaGraphics.fill();
        }
    }

    /**
     * 绘制路径点
     * @param f_path 路径点生成父节点 
     * @param paths 路径点数组
     */
    drawitemPath(f_path: Node, paths: Vec3[], ismap: boolean = true) {
        for (let i = f_path.children.length - 1; i >= 0; i--) {
            MyHallData.self.pushPerObj(UIEnums_YuanC.pre_pathdianitem, f_path.children[i])
        }

        for (let i = 0; i < paths.length; i++) {
            MyHallData.self.getPerObj(UIEnums_YuanC.pre_pathdianitem, this, (_node: Node) => {
                if (!ismap) {
                    this.DG_setNodeLayer(_node, Layers.Enum.UI_2D);
                }
                _node.parent = f_path;
                _node.setPosition(paths[i]);
                _node.getComponent(pathdianitem).setId("" + i);
            })
        }
    }

    /**
     * 绘制矩阵点
     * @param f_path 路径点生成父节点 
     * @param paths 路径点数组
     */
    drawitemRect(f_path: Node, paths: MapData_Grid[], ismap: boolean = true) {
        for (let i = f_path.children.length - 1; i >= 0; i--) {
            MyHallData.self.pushPerObj(UIEnums_YuanC.pre_pathRectitem, f_path.children[i])
        }

        for (let i = 0; i < paths.length; i++) {
            MyHallData.self.getPerObj(UIEnums_YuanC.pre_pathRectitem, this, (_node: Node) => {
                if (!ismap) {
                    this.DG_setNodeLayer(_node, Layers.Enum.UI_2D);
                }
                _node.parent = f_path;
                _node.setPosition(v3(paths[i].rect.x, paths[i].rect.y));
                _node.getComponent(pathRectitem).setId("" + paths[i].id, paths[i].isrun);
            })
        }
    }

    /**
     * 递归改变节点所属层
     * @param node 节点
     * @param id 所属层id
     */
    DG_setNodeLayer(node: Node, id: number) {
        node.layer = id;
        if (node.children.length > 0) {
            for (let i = 0; i < node.children.length; i++) {
                this.DG_setNodeLayer(node.children[i], id);
            }
        }
    }

    /**
     * 判断格子与多边形区域是否相交
     * @param rect 
     * @param polygon 
     * @returns 
     */
    PanduanRecTXiangjiao(rect: Rect, polygon: Vec3[]): boolean {
        let pos = [];
        for (let i = 0; i < polygon.length; i++) {
            pos.push(v2(polygon[i].x, polygon[i].y))
        }
        return Intersection2D.rectPolygon(rect, pos);
    }
}

/**
 * 障碍物数据（记录）
 */
export interface ZAWData_julu {
    /**障碍物下标 */
    id: number;
    /**障碍物数据 */
    dian: PathData_Dian[];
    /**记录逃过点 */
    jilu: PathData_Dian[];
}

/**
 * 判断路径点（绕点数据）
 */
export interface PD_PathData_RD {
    /**是否绕点 */
    israodian: boolean,
    /**路径点（如果是绕点则路径点是绕点） */
    pathpos: Vec3,
    /**上次绕行点 */
    lastDianid: PD_RaoXingData
}

/**
 * 判断路径点（绕行数据）
 */
export interface PD_PathData_RXData {
    /**上一个绕行位置 */
    last: Vec3;
    /**当前绕行位置 */
    next: Vec3;
}

/**
 * 判断绕行数据
 */
export interface PD_RaoXingData {
    /**绕行障碍物id */
    zawid: number;
    /**绕行坐标id */
    zuobiaoid: number;
    /**绕形坐标 */
    pos: Vec3;
}

/**
 * 路径数据（点）
 */
export interface PathData_Dian {
    /**下标 */
    id: number;
    /**坐标点 */
    pos: Vec3;
}

/**
 * 角色发送移动数据
 */
export interface RoleSendMoveData {
    x:number,
    y:number,
    /**攻击类型 */
    attack: number,
    /**是否加速 */
    quick: number,
}

