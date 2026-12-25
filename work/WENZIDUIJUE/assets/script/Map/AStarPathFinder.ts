import { _decorator, Component, Vec2, Rect, Vec3, v3, log, v2, Intersection2D, Node, Graphics } from 'cc';



import { FrameScheduler } from './FrameScheduler';
import { MapData_Grid } from './MyMapData';
import MyPathData from './MyPathData';

export interface GridNode {



    index: number;



    x: number;



    y: number;



    g: number;



    h: number;



    f: number;



    parent?: GridNode;



    isWalkable: boolean;



    distance?: number;



    visited?: boolean;



}







export interface BakedNavGridData {



    version: number;



    mapId: string;



    gridSize: number;



    rows: number;



    cols: number;



    minX: number;



    minY: number;



    walkable: string;



}







interface SearchContext {



    stamp: Int32Array;



    g: Float32Array;



    h: Float32Array;



    f: Float32Array;



    parent: Int32Array;



    distance: Float32Array;



    visited: Uint8Array;



    opened: Uint8Array;



    closed: Uint8Array;



    currentStamp: number;



    inUse: boolean;



}







export class AStarPathFinder {



    private grid: GridNode[][] = [];



    private mygrid: GridNode[][] = [];



    private flatGrid: GridNode[] = [];



    private gridRows: number = 0;



    private gridCols: number = 0;



    private gridSize: number = 32; // 网格大小



    private rects: MapData_Grid[] = [];







    private dangqiandianPos: MapData_Grid[] = [];







    private myminX: number = 0;



    private myminY: number = 0;







    private tmNum: number = 0;



    private searchContextPool: SearchContext[] = [];



    /** JPS 8 方向 X 偏移，顺序保持上、右上、右、右下、下、左下、左、左上。 */
    private static readonly JPS_DIR_X: number[] = [0, 1, 1, 1, 0, -1, -1, -1];



    /** JPS 8 方向 Y 偏移，和 JPS_DIR_X 一一对应。 */
    private static readonly JPS_DIR_Y: number[] = [-1, -1, 0, 1, 1, 1, 0, -1];







    xiefxcb = 1; // 斜向移动成本







    zhengfxcb = 1; //正向移动成本







    /**格子是否加载完毕 */



    isgeziloadover: boolean = false;







    private static _self: AStarPathFinder = null;



    public static get self(): AStarPathFinder {



        if (AStarPathFinder._self == null) {



            AStarPathFinder._self = new AStarPathFinder();



        }



        return AStarPathFinder._self;



    }



    /**已经加载好划分格子的地图id */



    private myloadmapid: number = -1;



    /**寻路网格生成序号，用于切图时废弃旧的分帧划格任务 */



    private gridBuildSerial: number = 0;



    /**分帧计时器 */



    private fztimeout: ReturnType<typeof setTimeout> | null = null;



    /**玩家格子数据 */



    private playGeziGird: Record<string, GridNode[][]> = {};







    /**



     * 初始化网格显示



     * @param data 地图网格数据



     * @param _gridSize 格子大小



     */



    generateGrid(data: MapData_Grid[], _gridSize: number, frameScheduler: FrameScheduler, overcb: Function = null, loadMapId: number | null = null) {
        const buildSerial = ++this.gridBuildSerial;
        this.myloadmapid = loadMapId;
        this.gridSize = _gridSize;
        this.rects = data;
        this.tmNum = this.myloadmapid == 20001 ? 20 : 3;

        // 确定网格范围
        let minX = Infinity, minY = Infinity;
        let maxX = -Infinity, maxY = -Infinity;

        this.rects.forEach(item => {
            const rect = item.rect;
            minX = Math.min(minX, rect.x);
            minY = Math.min(minY, rect.y);
            maxX = Math.max(maxX, rect.x + rect.width);
            maxY = Math.max(maxY, rect.y + rect.height);
        });

        // console.error("minX:" + minX + ",minY:" + minY + ",maxX:" + maxX + ",maxY:" + maxY);
        // 初始化网格
        const cols = Math.ceil((maxX - minX) / this.gridSize);
        const rows = Math.ceil((maxY - minY) / this.gridSize);
        this.myminX = this.rects.reduce((min, item) => Math.min(min, item.rect.x), Infinity);
        this.myminY = this.rects.reduce((min, item) => Math.min(min, item.rect.y), Infinity);
        this.gridRows = rows;
        this.gridCols = cols;
        this.grid = new Array(rows);
        this.flatGrid = new Array(rows * cols);
        let index = 0;
        this.dangqiandianPos.length = 0;
        for (let _y = 0; _y < rows; _y++) {
            this.grid[_y] = new Array(cols);
            for (let _x = 0; _x < cols; _x++) {
                const cellIndex = _y * cols + _x;
                frameScheduler.addTask(() => {
                    if (buildSerial != this.gridBuildSerial) {
                        return;
                    }
                    let _isWalkable = false;
                    let dianPos = this.jisuandianPos(_x, _y);
                    for (let i = 0; i < this.rects.length; i++) {
                        let item = this.rects[i];
                        if (item.rect.contains(dianPos)) {
                            _isWalkable = item.isrun;
                            break;
                        }
                    }
                    this.dangqiandianPos.push({
                        id: cellIndex,
                        isrun: _isWalkable,
                        rect: new Rect(dianPos.x, dianPos.y, 0, 0)
                    });
                    const node: GridNode = {
                        index: cellIndex,
                        x: _x,
                        y: _y,
                        g: 0,
                        h: 0,
                        f: 0,
                        parent: null,
                        isWalkable: _isWalkable
                    };
                    this.grid[_y][_x] = node;
                    this.flatGrid[cellIndex] = node;
                    index++;
                })
            }
        }

        frameScheduler.setOverCB(() => {
            if (buildSerial != this.gridBuildSerial) {
                frameScheduler.destroy();
                frameScheduler = null;
                return;
            }
            this.isgeziloadover = true;
            frameScheduler.destroy();
            frameScheduler = null;
            //MyHallData.self.LoadMapTimeShow("A*移动区域设置完成：");
            this.resetPlayGeziGridPool();
            overcb && overcb();
        })

        frameScheduler.startProcessing();
    }







    /**



     * 直接使用预烘焙好的寻路网格数据，避免运行时重新切格和碰撞检测。



     * @param data 预烘焙网格数据



     * @param overcb 完成回调



     */



    generateGridFromBakedData(data: BakedNavGridData, overcb: Function = null, loadMapId: number | null = null) {



        this.gridBuildSerial++;



        const bakedMapId = Number(data?.mapId);

        // 烘焙网格是异步加载的，必须记录发起加载时的地图 id，不能使用回调回来时可能已经切走的当前地图。
        this.myloadmapid = loadMapId;



        this.gridSize = data?.gridSize || 32;



        this.tmNum = this.myloadmapid == 20001 ? 20 : 3;



        this.rects = [];



        this.myminX = data?.minX ?? 0;



        this.myminY = data?.minY ?? 0;



        this.gridRows = data?.rows || 0;



        this.gridCols = data?.cols || 0;



        this.grid = [];



        this.flatGrid = new Array(this.gridRows * this.gridCols);



        this.dangqiandianPos.length = 0;



        this.isgeziloadover = false;







        if (!data || data.rows <= 0 || data.cols <= 0 || !data.walkable) {



            console.warn("预烘焙寻路网格数据无效，无法直接生成寻路网格", data);



            this.isgeziloadover = true;



            overcb && overcb();



            return;



        }







        let index = 0;



        for (let y = 0; y < data.rows; y++) {



            this.grid[y] = new Array(data.cols);



            for (let x = 0; x < data.cols; x++) {



                const cellIndex = y * data.cols + x;



                const isWalkable = data.walkable.charCodeAt(index) === 49;



                let dianPos = this.jisuandianPos(x, y);



                this.dangqiandianPos.push({



                    id: cellIndex,



                    isrun: isWalkable,



                    rect: new Rect(dianPos.x, dianPos.y, 0, 0)



                });



                const node: GridNode = {



                    index: cellIndex,



                    x, y,



                    g: 0,



                    h: 0,



                    f: 0,



                    parent: null,



                    isWalkable



                };



                this.grid[y][x] = node;



                this.flatGrid[cellIndex] = node;



                index++;



            }



        }







        this.isgeziloadover = true;



        this.resetPlayGeziGridPool();



        overcb && overcb();



    }







    getdianPos(): MapData_Grid[] {



        return this.dangqiandianPos;



    }







    getloadmapid(): number {



        return this.myloadmapid;



    }



    /**
     * 废弃正在异步生成的旧寻路网格，切图开始时调用，避免旧分帧任务继续写入新地图。
     */



    invalidateGridBuild() {



        this.gridBuildSerial++;



    }







    getGeziData(): GridNode[][] {



        return this.grid;



    }







    getGeziSize(): number {



        return this.gridSize



    }







    getPlayGeziData(coid: string): GridNode[][] {



        return this.grid;



    }







    /**



     * 玩家格子新的刷新



     * @param coid 



     * @returns 



     */



    private getPlayGeziNew(coid: string): GridNode[][] {

        return this.grid;

    }



    /**

     * ??????????????

     * @param coid 

     */

    clearPlayGezi(coid: string) {

        delete this.playGeziGird[coid];

    }



    // ??????????????????????????

    private resetPlayGeziGridPool() {

        this.playGeziGird = {};

    }



    // ??????????????????????????

    heuristic(node: GridNode, end: GridNode): number {



        const dx = Math.abs(node.x - end.x);



        const dy = Math.abs(node.y - end.y);



        return Math.sqrt(dx * dx + dy * dy);



    }







    // 曼哈顿距离计算



    private manhattanDistance(node: GridNode, end: GridNode): number {



        return Math.abs(node.x - end.x) + Math.abs(node.y - end.y);



    }







    /**



     * 查找路径



     * @param startPos 起点 



     * @param endPos 终点



     * @returns 



     */



    findPath(startPos: Vec3, endPos: Vec3, coid: string): Vec3[] {



        let paths = this.jisuanPath(startPos, endPos, coid);



        if (paths == null) {



            paths = [];



        }



        if (paths.length > 0) {



            paths.shift();



        }



        return paths;



    }







    /**



     * 清理分帧计数器



     */



    clearTimeOut_FZ() {



        if (this.fztimeout) {



            clearTimeout(this.fztimeout);



            this.fztimeout = null;



        }



    }







    /**



     * A*计算路径



     * @param startPos 起点



     * @param endPos 终点



     * @returns 



     */



    private jisuanPath(startPos: Vec3, endPos: Vec3, coid: string): Vec3[] {

        const jpsGrid: GridNode[][] = coid == "my" ? this.getGeziData() : this.getPlayGeziData(coid);
        const jpsStartNode = this.getNodeAtPosition(startPos, jpsGrid);
        const jpsEndNode = this.getNodeAtPosition(endPos, jpsGrid);

        return this.jisuanJpsPathByNode(jpsGrid, jpsStartNode, jpsEndNode);

        /*
         * 旧 A* 逐格扩展逻辑已由上面的 JPS 搜索替代，暂留注释便于对照回滚。



        let mygrid: GridNode[][] = coid == "my" ? this.getGeziData() : this.getPlayGeziData(coid);



        const startNode = this.getNodeAtPosition(startPos, mygrid);



        const endNode = this.getNodeAtPosition(endPos, mygrid);







        if (!startNode || !endNode || !endNode.isWalkable) {



            return [];



        };







        const context = this.acquireSearchContext();



        try {



            this.beginSearchContext(context);



            this.touchSearchNode(context, startNode.index);



            this.touchSearchNode(context, endNode.index);



            context.h[startNode.index] = this.heuristic(startNode, endNode);



            context.f[startNode.index] = context.h[startNode.index];



            context.opened[startNode.index] = 1;







            const openList: GridNode[] = [startNode];



            let x_val = endNode.x - startNode.x;







            while (openList.length > 0) {



                let currentNode = openList[0];



                let currentIndex = 0;



                for (let i = 1; i < openList.length; i++) {



                    if (context.f[openList[i].index] < context.f[currentNode.index]) {



                        currentNode = openList[i];



                        currentIndex = i;



                    }



                }







                if (currentNode.index === endNode.index) {



                    return this.generatePathFromContext(currentNode.index, context);



                }







                openList.splice(currentIndex, 1);



                context.opened[currentNode.index] = 0;



                context.closed[currentNode.index] = 1;







                let _AStarPathCB = (dx: number, dy: number, neighbor: GridNode) => {



                    const moveCost = (dx != 0 && dy != 0) ? this.xiefxcb : this.zhengfxcb;



                    this.touchSearchNode(context, neighbor.index);







                    if (context.closed[neighbor.index]) {



                        return;



                    }







                    const gCost = context.g[currentNode.index] + moveCost;







                    if (!context.opened[neighbor.index] || gCost < context.g[neighbor.index]) {



                        context.g[neighbor.index] = gCost;



                        context.h[neighbor.index] = this.heuristic(neighbor, endNode);



                        context.f[neighbor.index] = context.g[neighbor.index] + context.h[neighbor.index];



                        context.parent[neighbor.index] = currentNode.index;



                        if (!context.opened[neighbor.index]) {



                            context.opened[neighbor.index] = 1;



                            openList.push(neighbor);



                        }



                    }



                }







                if (x_val < 0) {



                    for (let dx = -1; dx <= 1; dx++) {



                        for (let dy = -1; dy <= 1; dy++) {



                            if (dx == 0 && dy == 0) continue;



                            const neighbor = this.getNeighborNode(mygrid, currentNode.x + dx, currentNode.y + dy);



                            if (!neighbor || !neighbor.isWalkable) {



                                continue;



                            }



                            _AStarPathCB(dx, dy, neighbor)



                        }



                    }



                } else {



                    for (let dx = 1; dx >= -1; dx--) {



                        for (let dy = -1; dy <= 1; dy++) {



                            if (dx == 0 && dy == 0) continue;



                            const neighbor = this.getNeighborNode(mygrid, currentNode.x + dx, currentNode.y + dy);



                            if (!neighbor || !neighbor.isWalkable) {



                                continue;



                            }



                            _AStarPathCB(dx, dy, neighbor)



                        }



                    }



                }



            }



        } finally {



            this.releaseSearchContext(context);



        }







        return [];



        */



    }







    /**
     * JPS 核心搜索入口，保留原 findPath 的坐标输出顺序，外部移动逻辑不需要调整。
     * @param mygrid 当前使用的寻路格子
     * @param startNode 起点格子，角色当前格子可能被占用，所以不强制要求可走
     * @param endNode 终点格子，终点不可走时保持原逻辑返回空路径
     */
    private jisuanJpsPathByNode(mygrid: GridNode[][], startNode: GridNode | null, endNode: GridNode | null): Vec3[] {
        if (!startNode || !endNode || !endNode.isWalkable) {
            return [];
        }

        if (!startNode.isWalkable) {
            return this.jisuanJpsPathFromUnwalkableStart(mygrid, startNode, endNode);
        }

        const context = this.acquireSearchContext();
        const openList: GridNode[] = [];
        const directions: number[] = [];

        try {
            this.beginSearchContext(context);
            this.touchSearchNode(context, startNode.index);
            this.touchSearchNode(context, endNode.index);
            context.g[startNode.index] = 0;
            context.h[startNode.index] = this.heuristic(startNode, endNode);
            context.f[startNode.index] = context.h[startNode.index];
            context.parent[startNode.index] = -1;
            context.opened[startNode.index] = 1;
            this.insertJpsOpenNode(openList, startNode, context);

            while (openList.length > 0) {
                const currentNode = openList.shift();
                if (!currentNode || context.closed[currentNode.index]) {
                    continue;
                }

                context.opened[currentNode.index] = 0;
                if (currentNode.index === endNode.index) {
                    return this.generatePathFromContext(currentNode.index, context, mygrid);
                }

                context.closed[currentNode.index] = 1;
                this.fillJpsSearchDirections(mygrid, currentNode, endNode, context, directions);

                for (let i = 0; i < directions.length; i++) {
                    const dir = directions[i];
                    const jumpNode = this.searchJpsJumpPoint(
                        mygrid,
                        currentNode.x,
                        currentNode.y,
                        AStarPathFinder.JPS_DIR_X[dir],
                        AStarPathFinder.JPS_DIR_Y[dir],
                        endNode
                    );

                    if (!jumpNode) {
                        continue;
                    }

                    this.touchSearchNode(context, jumpNode.index);
                    if (context.closed[jumpNode.index]) {
                        continue;
                    }

                    const gCost = context.g[currentNode.index] + this.getJpsSegmentCost(currentNode, jumpNode, dir);
                    if (!context.opened[jumpNode.index] || gCost < context.g[jumpNode.index]) {
                        context.g[jumpNode.index] = gCost;
                        context.h[jumpNode.index] = this.heuristic(jumpNode, endNode);
                        context.f[jumpNode.index] = context.g[jumpNode.index] + context.h[jumpNode.index];
                        context.parent[jumpNode.index] = currentNode.index;
                        context.opened[jumpNode.index] = 1;
                        this.insertJpsOpenNode(openList, jumpNode, context);
                    }
                }
            }
        } finally {
            this.releaseSearchContext(context);
        }

        return [];
    }


    /**
     * 起点落在不可走区域时，只把起点所在的不可走连通区域当作脱困区忽略。
     * 找到边界可走格子后继续走原 JPS，终点和后续障碍规则不变。
     * @param mygrid 当前使用的寻路格子
     * @param startNode 不可走的起点格子
     * @param endNode 可走的终点格子
     */
    private jisuanJpsPathFromUnwalkableStart(mygrid: GridNode[][], startNode: GridNode, endNode: GridNode): Vec3[] {
        const exitNodes = this.findWalkableExitsFromUnwalkableStart(mygrid, startNode, endNode);

        for (let i = 0; i < exitNodes.length; i++) {
            const exitPath = this.jisuanJpsPathByNode(mygrid, exitNodes[i], endNode);
            if (exitPath.length <= 0) {
                continue;
            }

            const startPos = this.jisuandianPos(startNode.x, startNode.y);
            const path: Vec3[] = [v3(startPos.x, startPos.y)];
            for (let k = 0; k < exitPath.length; k++) {
                path.push(exitPath[k]);
            }
            return path;
        }

        return [];
    }



    /**
     * 搜索不可走起点区域的边界可走格子。
     * 这里只遍历起点所在的不可走连通块，避免普通障碍被全局放行。
     * @param mygrid 当前使用的寻路格子
     * @param startNode 不可走的起点格子
     * @param endNode 终点格子，用于按接近终点优先排序边界出口
     */
    private findWalkableExitsFromUnwalkableStart(mygrid: GridNode[][], startNode: GridNode, endNode: GridNode): GridNode[] {
        const queue: GridNode[] = [];
        const exitNodes: GridNode[] = [];
        const context = this.acquireSearchContext();

        try {
            this.beginSearchContext(context);
            this.touchSearchNode(context, startNode.index);
            context.visited[startNode.index] = 1;
            queue.push(startNode);

            for (let head = 0; head < queue.length; head++) {
                const currentNode = queue[head];

                for (let i = 0; i < AStarPathFinder.JPS_DIR_X.length; i++) {
                    const neighbor = this.getNeighborNode(
                        mygrid,
                        currentNode.x + AStarPathFinder.JPS_DIR_X[i],
                        currentNode.y + AStarPathFinder.JPS_DIR_Y[i]
                    );

                    if (!neighbor) {
                        continue;
                    }

                    this.touchSearchNode(context, neighbor.index);

                    if (neighbor.isWalkable) {
                        if (!context.opened[neighbor.index]) {
                            context.opened[neighbor.index] = 1;
                            exitNodes.push(neighbor);
                        }
                        continue;
                    }

                    if (context.visited[neighbor.index]) {
                        continue;
                    }

                    context.visited[neighbor.index] = 1;
                    queue.push(neighbor);
                }
            }
        } finally {
            this.releaseSearchContext(context);
        }

        exitNodes.sort((a, b) => this.heuristic(a, endNode) - this.heuristic(b, endNode));
        return exitNodes;
    }



    /**
     * 按 JPS 规则裁剪搜索方向，只展开自然邻居和强制邻居，减少无效格子扫描。
     * @param mygrid 当前寻路格子
     * @param currentNode 当前跳点
     * @param endNode 终点格子，用于起点方向排序，尽量保持旧逻辑的左右优先倾向
     * @param context 当前搜索上下文
     * @param directions 复用的方向数组，调用方负责传入临时数组
     */
    private fillJpsSearchDirections(mygrid: GridNode[][], currentNode: GridNode, endNode: GridNode, context: SearchContext, directions: number[]) {
        directions.length = 0;

        const parentIndex = context.parent[currentNode.index];
        if (parentIndex < 0) {
            this.fillJpsStartDirections(mygrid, currentNode, endNode, directions);
            return;
        }

        const parentNode = this.getNodeByIndex(mygrid, parentIndex);
        if (!parentNode) {
            this.fillJpsStartDirections(mygrid, currentNode, endNode, directions);
            return;
        }

        const dx = this.normalizeJpsStep(currentNode.x - parentNode.x);
        const dy = this.normalizeJpsStep(currentNode.y - parentNode.y);

        if (dx !== 0 && dy !== 0) {
            this.addJpsDirectionIfWalkable(mygrid, directions, currentNode.x, currentNode.y, dx, dy);
            this.addJpsDirectionIfWalkable(mygrid, directions, currentNode.x, currentNode.y, dx, 0);
            this.addJpsDirectionIfWalkable(mygrid, directions, currentNode.x, currentNode.y, 0, dy);

            if (!this.isJpsWalkable(mygrid, currentNode.x - dx, currentNode.y) && this.isJpsWalkable(mygrid, currentNode.x - dx, currentNode.y + dy)) {
                this.addJpsDirectionByDelta(directions, -dx, dy);
            }
            if (!this.isJpsWalkable(mygrid, currentNode.x, currentNode.y - dy) && this.isJpsWalkable(mygrid, currentNode.x + dx, currentNode.y - dy)) {
                this.addJpsDirectionByDelta(directions, dx, -dy);
            }
        } else if (dx !== 0) {
            this.addJpsDirectionIfWalkable(mygrid, directions, currentNode.x, currentNode.y, dx, 0);

            if (!this.isJpsWalkable(mygrid, currentNode.x, currentNode.y + 1) && this.isJpsWalkable(mygrid, currentNode.x + dx, currentNode.y + 1)) {
                this.addJpsDirectionByDelta(directions, dx, 1);
            }
            if (!this.isJpsWalkable(mygrid, currentNode.x, currentNode.y - 1) && this.isJpsWalkable(mygrid, currentNode.x + dx, currentNode.y - 1)) {
                this.addJpsDirectionByDelta(directions, dx, -1);
            }
        } else if (dy !== 0) {
            this.addJpsDirectionIfWalkable(mygrid, directions, currentNode.x, currentNode.y, 0, dy);

            if (!this.isJpsWalkable(mygrid, currentNode.x + 1, currentNode.y) && this.isJpsWalkable(mygrid, currentNode.x + 1, currentNode.y + dy)) {
                this.addJpsDirectionByDelta(directions, 1, dy);
            }
            if (!this.isJpsWalkable(mygrid, currentNode.x - 1, currentNode.y) && this.isJpsWalkable(mygrid, currentNode.x - 1, currentNode.y + dy)) {
                this.addJpsDirectionByDelta(directions, -1, dy);
            }
        }
    }



    /**
     * 起点没有父节点，按旧 A* 的左右/上下优先顺序展开全部可走方向，降低路径表现变化。
     * @param mygrid 当前寻路格子
     * @param startNode 起点格子
     * @param endNode 终点格子
     * @param directions 复用的方向数组
     */
    private fillJpsStartDirections(mygrid: GridNode[][], startNode: GridNode, endNode: GridNode, directions: number[]) {
        if (endNode.x - startNode.x < 0) {
            if (endNode.y - startNode.y < 0) {
                for (let dx = -1; dx <= 1; dx++) {
                    for (let dy = -1; dy <= 1; dy++) {
                        this.addJpsDirectionIfWalkable(mygrid, directions, startNode.x, startNode.y, dx, dy);
                    }
                }
            } else {
                for (let dx = -1; dx <= 1; dx++) {
                    for (let dy = 1; dy >= -1; dy--) {
                        this.addJpsDirectionIfWalkable(mygrid, directions, startNode.x, startNode.y, dx, dy);
                    }
                }
            }
        } else {
            if (endNode.y - startNode.y < 0) {
                for (let dx = 1; dx >= -1; dx--) {
                    for (let dy = -1; dy <= 1; dy++) {
                        this.addJpsDirectionIfWalkable(mygrid, directions, startNode.x, startNode.y, dx, dy);
                    }
                }
            } else {
                for (let dx = 1; dx >= -1; dx--) {
                    for (let dy = 1; dy >= -1; dy--) {
                        this.addJpsDirectionIfWalkable(mygrid, directions, startNode.x, startNode.y, dx, dy);
                    }
                }
            }
        }
    }



    /**
     * 沿指定方向跳跃搜索，遇到终点、强制邻居、边界或阻挡时结束。
     * @param mygrid 当前寻路格子
     * @param x 起跳格子 x
     * @param y 起跳格子 y
     * @param dx 搜索方向 x
     * @param dy 搜索方向 y
     * @param endNode 终点格子
     */
    private searchJpsJumpPoint(mygrid: GridNode[][], x: number, y: number, dx: number, dy: number, endNode: GridNode): GridNode | null {
        let nextX = x + dx;
        let nextY = y + dy;

        while (true) {
            const node = this.getNeighborNode(mygrid, nextX, nextY);
            if (!node || !node.isWalkable) {
                return null;
            }

            if (node.index === endNode.index || this.hasJpsForcedNeighbor(mygrid, node, dx, dy)) {
                return node;
            }

            if (dx !== 0 && dy !== 0) {
                if (this.searchJpsJumpPoint(mygrid, nextX, nextY, dx, 0, endNode) || this.searchJpsJumpPoint(mygrid, nextX, nextY, 0, dy, endNode)) {
                    return node;
                }
            }

            nextX += dx;
            nextY += dy;
        }
    }



    /**
     * 判断当前格子在来向上是否存在强制邻居，这是 JPS 跳点成立的核心条件。
     * @param mygrid 当前寻路格子
     * @param node 当前检查格子
     * @param dx 来向 x
     * @param dy 来向 y
     */
    private hasJpsForcedNeighbor(mygrid: GridNode[][], node: GridNode, dx: number, dy: number): boolean {
        if (dx !== 0 && dy !== 0) {
            return (!this.isJpsWalkable(mygrid, node.x - dx, node.y) && this.isJpsWalkable(mygrid, node.x - dx, node.y + dy))
                || (!this.isJpsWalkable(mygrid, node.x, node.y - dy) && this.isJpsWalkable(mygrid, node.x + dx, node.y - dy));
        }

        if (dx !== 0) {
            return (!this.isJpsWalkable(mygrid, node.x, node.y + 1) && this.isJpsWalkable(mygrid, node.x + dx, node.y + 1))
                || (!this.isJpsWalkable(mygrid, node.x, node.y - 1) && this.isJpsWalkable(mygrid, node.x + dx, node.y - 1));
        }

        if (dy !== 0) {
            return (!this.isJpsWalkable(mygrid, node.x + 1, node.y) && this.isJpsWalkable(mygrid, node.x + 1, node.y + dy))
                || (!this.isJpsWalkable(mygrid, node.x - 1, node.y) && this.isJpsWalkable(mygrid, node.x - 1, node.y + dy));
        }

        return false;
    }



    /**
     * 按 F 值插入开放列表，保持数组头部始终是当前最优候选点。
     * @param openList JPS 开放列表
     * @param node 待插入格子
     * @param context 当前搜索上下文
     */
    private insertJpsOpenNode(openList: GridNode[], node: GridNode, context: SearchContext) {
        let index = 0;
        while (index < openList.length && context.f[openList[index].index] <= context.f[node.index]) {
            index++;
        }
        openList.splice(index, 0, node);
    }



    /**
     * 计算一个跳跃段的移动成本，沿用原 A* 的正向/斜向成本配置，避免移动表现变形。
     * @param startNode 当前跳点
     * @param endNode 下一个跳点
     * @param dir JPS 方向索引
     */
    private getJpsSegmentCost(startNode: GridNode, endNode: GridNode, dir: number): number {
        const stepCount = Math.max(Math.abs(endNode.x - startNode.x), Math.abs(endNode.y - startNode.y));
        const moveCost = (AStarPathFinder.JPS_DIR_X[dir] !== 0 && AStarPathFinder.JPS_DIR_Y[dir] !== 0) ? this.xiefxcb : this.zhengfxcb;
        return stepCount * moveCost;
    }



    /**
     * 只在目标格子可走时加入搜索方向，保持旧逻辑允许斜向贴角通过的行为。
     * @param mygrid 当前寻路格子
     * @param directions 复用的方向数组
     * @param x 当前格子 x
     * @param y 当前格子 y
     * @param dx 方向 x
     * @param dy 方向 y
     */
    private addJpsDirectionIfWalkable(mygrid: GridNode[][], directions: number[], x: number, y: number, dx: number, dy: number) {
        if (dx === 0 && dy === 0) {
            return;
        }

        if (!this.isJpsWalkable(mygrid, x + dx, y + dy)) {
            return;
        }

        this.addJpsDirectionByDelta(directions, dx, dy);
    }



    /**
     * 将方向偏移转换为方向索引并去重，避免强制邻居和自然邻居重复展开。
     * @param directions 复用的方向数组
     * @param dx 方向 x
     * @param dy 方向 y
     */
    private addJpsDirectionByDelta(directions: number[], dx: number, dy: number) {
        const dir = this.getJpsDirectionIndex(dx, dy);
        if (dir < 0 || directions.indexOf(dir) >= 0) {
            return;
        }

        directions.push(dir);
    }



    /**
     * 把 -1/0/1 的方向偏移映射到 JPS 方向索引。
     * @param dx 方向 x
     * @param dy 方向 y
     */
    private getJpsDirectionIndex(dx: number, dy: number): number {
        if (dx === 0 && dy === -1) return 0;
        if (dx === 1 && dy === -1) return 1;
        if (dx === 1 && dy === 0) return 2;
        if (dx === 1 && dy === 1) return 3;
        if (dx === 0 && dy === 1) return 4;
        if (dx === -1 && dy === 1) return 5;
        if (dx === -1 && dy === 0) return 6;
        if (dx === -1 && dy === -1) return 7;
        return -1;
    }



    /**
     * 判断指定格子是否可走，出界统一视为阻挡，供 JPS 强制邻居判断使用。
     * @param mygrid 当前寻路格子
     * @param x 格子 x
     * @param y 格子 y
     */
    private isJpsWalkable(mygrid: GridNode[][], x: number, y: number): boolean {
        const node = this.getNeighborNode(mygrid, x, y);
        return !!node && node.isWalkable;
    }



    /**
     * 根据格子索引取节点，避免 JPS 回溯时依赖全局 flatGrid 导致多格子源不一致。
     * @param mygrid 当前寻路格子
     * @param index 格子索引
     */
    private getNodeByIndex(mygrid: GridNode[][], index: number): GridNode | null {
        if (this.gridCols <= 0 || index < 0) {
            return null;
        }

        const y = Math.floor(index / this.gridCols);
        const x = index - y * this.gridCols;
        return this.getNeighborNode(mygrid, x, y);
    }



    /**
     * 把任意跨度压缩成单步方向，父节点到跳点之间可能跨越多个格子。
     * @param value 坐标差值
     */
    private normalizeJpsStep(value: number): number {
        if (value > 0) return 1;
        if (value < 0) return -1;
        return 0;
    }



    jisuanPath_Draw(huabi: Graphics, startPos: Vec3, endPos: Vec3) {



        huabi.clear();



        this.clearGeiziData(this.getGeziData());



        let mygrid: GridNode[][] = this.getGeziData();



        // 坐标转换



        const startNode = this.getNodeAtPosition(startPos, mygrid);



        const endNode = this.getNodeAtPosition(endPos, mygrid);







        if (!startNode || !endNode || !endNode.isWalkable) {



            return;



        };



        let whpos = AStarPathFinder.self.gridToWorld(startNode);



        MyPathData.self.drawLimitRect(huabi, whpos.x, whpos.y, this.gridSize, this.gridSize, "#C2FF00", 10, true);



        whpos = AStarPathFinder.self.gridToWorld(endNode);



        MyPathData.self.drawLimitRect(huabi, whpos.x, whpos.y, this.gridSize, this.gridSize, "#0000FF", 10, true);



        const jpsDrawPaths = this.jisuanJpsPathByNode(mygrid, startNode, endNode);
        for (let index = 0; index < jpsDrawPaths.length; index++) {
            const pathNode = this.getNodeAtPosition(jpsDrawPaths[index], mygrid);
            if (pathNode == startNode || pathNode == endNode) {
                continue;
            }

            MyPathData.self.drawLimitRect(huabi, jpsDrawPaths[index].x, jpsDrawPaths[index].y, this.gridSize, this.gridSize, "#00FF00", 10, true);
        }
        return;

        /*
         * 旧 A* 调试展开逻辑已由上面的 JPS 路径绘制替代，暂留注释便于对照回滚。



        const openList: GridNode[] = [startNode];



        const closedList: GridNode[] = [];







        let x_val = endNode.x - startNode.x;



        let y_val = endNode.y - startNode.y;







        let jsnum = 0;



        const hhtime: number = 0.001;







        this.DG_Find(openList, startNode, endNode, closedList, x_val, y_val, huabi, mygrid, jsnum, hhtime);



        // while (openList.length > 0) {



        //     setTimeout(() => {



        //         let currentNode = openList[0];



        //         let currentIndex = 0;



        //         for (let i = 1; i < openList.length; i++) {



        //             if (openList[i].f < currentNode.f) {



        //                 currentNode = openList[i];



        //                 currentIndex = i;



        //             }



        //         }



        //         // 到达终点



        //         if (currentNode.x == endNode.x && currentNode.y == endNode.y) {



        //             openList.length = 0;



        //         }







        //         // 移动节点



        //         openList.splice(currentIndex, 1);



        //         closedList.push(currentNode);







        //         // 检查8个方向（含斜向）







        //         let _AStarPathCB = (dx: number, dy: number, neighbor: GridNode) => {



        //             // 斜向移动成本计算



        //             const moveCost = (dx != 0 && dy != 0) ? this.xiefxcb : this.zhengfxcb;







        //             const gCost = currentNode.g + moveCost;







        //             if (!this.isInOpenList(neighbor, openList) || gCost < neighbor.g) {



        //                 neighbor.g = gCost;



        //                 neighbor.h = this.heuristic(neighbor, endNode);



        //                 neighbor.parent = currentNode;



        //                 if (!this.isInOpenList(neighbor, openList)) {



        //                     openList.push(neighbor);



        //                 }



        //             }



        //         }







        //         let _xhjl: number = 0;



        //         if (x_val < 0) {



        //             if (y_val < 0) {



        //                 for (let dx = -1; dx <= 1; dx++) {



        //                     for (let dy = -1; dy <= 1; dy++) {



        //                         if (dx == 0 && dy == 0) continue;



        //                         const t_hang = currentNode.y + dy;



        //                         const t_lie = currentNode.x + dx;



        //                         // //console.log("t_hang,:" + t_hang + ",t_lie:" + t_lie);



        //                         if (t_hang > mygrid.length - 1 || t_hang < 0) {



        //                             continue;



        //                         }



        //                         if (t_lie > mygrid[t_hang].length - 1 || t_lie < 0) {



        //                             continue;



        //                         }



        //                         // //console.log("z_hang,:" + (mygrid.length - 1) + ",z_lie:" + (mygrid[t_hang].length - 1));



        //                         const neighbor = mygrid[currentNode.y + dy][currentNode.x + dx]//new Node(currentNode.x + dx, currentNode.y + dy);



        //                         if (!neighbor && !neighbor.isWalkable || this.isInClosedList(neighbor, closedList)) {



        //                             continue;



        //                         }







        //                         // setTimeout(() => {



        //                         whpos = AStarPathFinder.self.gridToWorld(neighbor);



        //                         MyPathData.self.drawLimitRect(huabi, whpos.x, whpos.y, this.gridSize, this.gridSize, "#14FF00", 10, true);



        //                         _AStarPathCB(dx, dy, neighbor)



        //                         // }, _xhjl * hhtime);



        //                         // _xhjl++;



        //                     }



        //                 }



        //             } else {



        //                 for (let dx = -1; dx <= 1; dx++) {



        //                     for (let dy = 1; dy >= -1; dy--) {



        //                         if (dx == 0 && dy == 0) continue;



        //                         const t_hang = currentNode.y + dy;



        //                         const t_lie = currentNode.x + dx;



        //                         // //console.log("t_hang,:" + t_hang + ",t_lie:" + t_lie);



        //                         if (t_hang > mygrid.length - 1 || t_hang < 0) {



        //                             continue;



        //                         }



        //                         if (t_lie > mygrid[t_hang].length - 1 || t_lie < 0) {



        //                             continue;



        //                         }



        //                         // //console.log("z_hang,:" + (mygrid.length - 1) + ",z_lie:" + (mygrid[t_hang].length - 1));



        //                         const neighbor = mygrid[currentNode.y + dy][currentNode.x + dx]//new Node(currentNode.x + dx, currentNode.y + dy);



        //                         if (!neighbor && !neighbor.isWalkable || this.isInClosedList(neighbor, closedList)) {



        //                             continue;



        //                         }



        //                         // setTimeout(() => {



        //                         whpos = AStarPathFinder.self.gridToWorld(neighbor);



        //                         MyPathData.self.drawLimitRect(huabi, whpos.x, whpos.y, this.gridSize, this.gridSize, "#14FF00", 10, true);



        //                         _AStarPathCB(dx, dy, neighbor)



        //                         // }, _xhjl * hhtime);



        //                         // _xhjl++;



        //                     }



        //                 }



        //             }







        //         } else {



        //             if (y_val < 0) {



        //                 for (let dx = 1; dx >= -1; dx--) {



        //                     for (let dy = -1; dy <= 1; dy++) {



        //                         if (dx == 0 && dy == 0) continue;



        //                         const t_hang = currentNode.y + dy;



        //                         const t_lie = currentNode.x + dx;



        //                         // //console.log("t_hang,:" + t_hang + ",t_lie:" + t_lie);



        //                         if (t_hang > mygrid.length - 1 || t_hang < 0) {



        //                             continue;



        //                         }



        //                         if (t_lie > mygrid[t_hang].length - 1 || t_lie < 0) {



        //                             continue;



        //                         }



        //                         // //console.log("z_hang,:" + (mygrid.length - 1) + ",z_lie:" + (mygrid[t_hang].length - 1));



        //                         const neighbor = mygrid[currentNode.y + dy][currentNode.x + dx]//new Node(currentNode.x + dx, currentNode.y + dy);



        //                         if (!neighbor && !neighbor.isWalkable || this.isInClosedList(neighbor, closedList)) {



        //                             continue;



        //                         }



        //                         // setTimeout(() => {



        //                         whpos = AStarPathFinder.self.gridToWorld(neighbor);



        //                         MyPathData.self.drawLimitRect(huabi, whpos.x, whpos.y, this.gridSize, this.gridSize, "#14FF00", 10, true);



        //                         _AStarPathCB(dx, dy, neighbor)



        //                         // }, _xhjl * hhtime);



        //                         // _xhjl++;



        //                     }



        //                 }



        //             } else {



        //                 for (let dx = 1; dx >= -1; dx--) {



        //                     for (let dy = 1; dy >= -1; dy--) {



        //                         if (dx == 0 && dy == 0) continue;



        //                         const t_hang = currentNode.y + dy;



        //                         const t_lie = currentNode.x + dx;



        //                         // //console.log("t_hang,:" + t_hang + ",t_lie:" + t_lie);



        //                         if (t_hang > mygrid.length - 1 || t_hang < 0) {



        //                             continue;



        //                         }



        //                         if (t_lie > mygrid[t_hang].length - 1 || t_lie < 0) {



        //                             continue;



        //                         }



        //                         // //console.log("z_hang,:" + (mygrid.length - 1) + ",z_lie:" + (mygrid[t_hang].length - 1));



        //                         const neighbor = mygrid[currentNode.y + dy][currentNode.x + dx]//new Node(currentNode.x + dx, currentNode.y + dy);



        //                         if (!neighbor && !neighbor.isWalkable || this.isInClosedList(neighbor, closedList)) {



        //                             continue;



        //                         }



        //                         // setTimeout(() => {



        //                         whpos = AStarPathFinder.self.gridToWorld(neighbor);



        //                         MyPathData.self.drawLimitRect(huabi, whpos.x, whpos.y, this.gridSize, this.gridSize, "#14FF00", 10, true);



        //                         _AStarPathCB(dx, dy, neighbor)



        //                         // }, _xhjl * hhtime);



        //                         // _xhjl++;



        //                     }



        //                 }



        //             }



        //         }



        //     }, jsnum * hhtime);



        //     jsnum++;



        // }



        */

    }







    DG_Find(openList: GridNode[], startNode: GridNode, endNode: GridNode, closedList: GridNode[], x_val: number, y_val: number, huabi: Graphics, mygrid: GridNode[][], jsnum: number, hhtime: number) {

        const jpsDrawPaths = this.jisuanJpsPathByNode(mygrid, startNode, endNode);
        for (let index = 0; index < jpsDrawPaths.length; index++) {
            const pathNode = this.getNodeAtPosition(jpsDrawPaths[index], mygrid);
            if (pathNode == startNode || pathNode == endNode) {
                continue;
            }

            MyPathData.self.drawLimitRect(huabi, jpsDrawPaths[index].x, jpsDrawPaths[index].y, this.gridSize, this.gridSize, "#00FF00", 10, true);
        }
        return;

        /*
         * 旧 A* 递归调试展开逻辑已由上面的 JPS 路径绘制替代，暂留注释便于对照回滚。



        setTimeout(() => {



            if (openList.length > 0) {



                let currentNode = openList[0];



                let currentIndex = 0;



                for (let i = 1; i < openList.length; i++) {



                    if (openList[i].f < currentNode.f) {



                        currentNode = openList[i];



                        currentIndex = i;



                    }



                }



                // 到达终点



                if (currentNode.x == endNode.x && currentNode.y == endNode.y) {



                    // openList.length = 0;



                    let paths = this.generatePath(currentNode);



                    for (let index = 0; index < paths.length; index++) {



                        let _curdata = this.getNodeAtPosition(paths[index], mygrid);



                        if (_curdata == startNode || _curdata == endNode) {



                            continue;



                        }



                        setTimeout(() => {



                            MyPathData.self.drawLimitRect(huabi, paths[index].x, paths[index].y, this.gridSize, this.gridSize, "#00FF00", 10, true);



                        }, index * hhtime);



                    }



                    return;



                }







                // 移动节点



                openList.splice(currentIndex, 1);



                closedList.push(currentNode);







                // 检查8个方向（含斜向）







                let _AStarPathCB = (dx: number, dy: number, neighbor: GridNode) => {



                    // 斜向移动成本计算



                    const moveCost = this.zhengfxcb;







                    const gCost = currentNode.g + moveCost;







                    if (!this.isInOpenList(neighbor, openList) || gCost < neighbor.g) {



                        neighbor.g = gCost;



                        neighbor.h = this.heuristic(neighbor, endNode);



                        neighbor.f = neighbor.g + neighbor.h;



                        neighbor.parent = currentNode;



                        if (!this.isInOpenList(neighbor, openList)) {



                            openList.push(neighbor);



                        }



                    }



                }







                if (x_val < 0) {



                    if (y_val < 0) {



                        for (let dx = -1; dx <= 1; dx++) {



                            for (let dy = -1; dy <= 1; dy++) {



                                if (dx == 0 && dy == 0) continue;



                                // //console.log("z_hang,:" + (mygrid.length - 1) + ",z_lie:" + (mygrid[t_hang].length - 1));



                                const neighbor = mygrid[currentNode.y + dy][currentNode.x + dx]//new Node(currentNode.x + dx, currentNode.y + dy);



                                if (!neighbor.isWalkable || this.isInClosedList(neighbor, closedList)) {



                                    continue;



                                }



                                _AStarPathCB(dx, dy, neighbor)



                            }



                        }



                    } else {



                        for (let dx = -1; dx <= 1; dx++) {



                            for (let dy = 1; dy >= -1; dy--) {



                                if (dx == 0 && dy == 0) continue;



                                // //console.log("z_hang,:" + (mygrid.length - 1) + ",z_lie:" + (mygrid[t_hang].length - 1));



                                const neighbor = mygrid[currentNode.y + dy][currentNode.x + dx]//new Node(currentNode.x + dx, currentNode.y + dy);



                                if (!neighbor.isWalkable || this.isInClosedList(neighbor, closedList)) {



                                    continue;



                                }



                                _AStarPathCB(dx, dy, neighbor)



                            }



                        }



                    }







                } else {



                    if (y_val < 0) {



                        for (let dx = 1; dx >= -1; dx--) {



                            for (let dy = -1; dy <= 1; dy++) {



                                if (dx == 0 && dy == 0) continue;



                                // //console.log("z_hang,:" + (mygrid.length - 1) + ",z_lie:" + (mygrid[t_hang].length - 1));



                                const neighbor = mygrid[currentNode.y + dy][currentNode.x + dx]//new Node(currentNode.x + dx, currentNode.y + dy);



                                if (!neighbor.isWalkable || this.isInClosedList(neighbor, closedList)) {



                                    continue;



                                }



                                _AStarPathCB(dx, dy, neighbor)



                            }



                        }



                    } else {



                        for (let dx = 1; dx >= -1; dx--) {



                            for (let dy = 1; dy >= -1; dy--) {



                                if (dx == 0 && dy == 0) continue;



                                // //console.log("z_hang,:" + (mygrid.length - 1) + ",z_lie:" + (mygrid[t_hang].length - 1));



                                const neighbor = mygrid[currentNode.y + dy][currentNode.x + dx]//new Node(currentNode.x + dx, currentNode.y + dy);



                                if (!neighbor.isWalkable || this.isInClosedList(neighbor, closedList)) {



                                    continue;



                                }



                                _AStarPathCB(dx, dy, neighbor)



                            }



                        }



                    }



                }







                for (let i = 0; i < openList.length; i++) {



                    let _curdata = openList[i];



                    if (_curdata == startNode || _curdata == endNode) {



                        continue;



                    }



                    let whpos = AStarPathFinder.self.gridToWorld(_curdata);



                    MyPathData.self.drawLimitRect(huabi, whpos.x, whpos.y, this.gridSize, this.gridSize, "#000000", 10, true);



                }







                for (let i = 0; i < closedList.length; i++) {



                    let _curdata = closedList[i];



                    if (_curdata == startNode || _curdata == endNode) {



                        continue;



                    }



                    let whpos = AStarPathFinder.self.gridToWorld(_curdata);



                    MyPathData.self.drawLimitRect(huabi, whpos.x, whpos.y, this.gridSize, this.gridSize, "#B1B1B1", 10, true);



                }







                if (openList.length > 0) {



                    jsnum++;



                    this.DG_Find(openList, startNode, endNode, closedList, x_val, y_val, huabi, mygrid, jsnum, hhtime);



                }



            }



        }, jsnum * hhtime);

        */







    }







    /**



    * 分层搜索 - 最实用的方法



    */



    public jisuanZhongDian(unwalkablePos: Vec3): Vec3 {



        let mygrid: GridNode[][] = this.getGeziData();



        let closestPos: Vec3 = v3(Math.floor(unwalkablePos.x), Math.floor(unwalkablePos.y));



        const startNode = this.getNodeAtPosition(closestPos, mygrid);



        if (!startNode) {



            return closestPos;



        }



        if (startNode.isWalkable) {



            return closestPos;



        }







        let fcgrid = this.findNearestWalkable(startNode.x, startNode.y);



        if (!fcgrid) {



            return closestPos;



        }







        return this.gridToWorld(fcgrid);



    }







    /**



     * 获取格子对应坐标



     * @param currentNode 



     * @returns 



     */



    gridToWorld(currentNode: GridNode): Vec3 {



        let _pos = this.jisuandianPos(currentNode.x, currentNode.y)



        return v3(_pos.x, _pos.y);



    }







    /**



    * BFS搜索主方法



    * @param startX 起始点X坐标



   * @param startY 起始点Y坐标



   * @returns 最近的可移动点



   */



    public findNearestWalkable(startX: number, startY: number): GridNode | null {



        let mygrid: GridNode[][] = this.getGeziData();



        const startNode = mygrid[startY]?.[startX];



        if (!startNode) {



            return null;



        }







        const queue: GridNode[] = [];



        const context = this.acquireSearchContext();



        this.beginSearchContext(context);



        this.touchSearchNode(context, startNode.index);



        context.distance[startNode.index] = 0;



        context.visited[startNode.index] = 1;



        queue.push(startNode);



        const directions = [



            { dx: 1, dy: 0 },



            { dx: -1, dy: 0 },



            { dx: 0, dy: 1 },



            { dx: 0, dy: -1 },



            { dx: 1, dy: 1 },



            { dx: 1, dy: -1 },



            { dx: -1, dy: 1 },



            { dx: -1, dy: -1 },



        ];







        try {



            while (queue.length > 0) {



                const currentNode = queue.shift()!;







                for (const dir of directions) {



                    const newX = currentNode.x + dir.dx;



                    const newY = currentNode.y + dir.dy;



                    const neighbor = this.getNeighborNode(mygrid, newX, newY);



                    if (!neighbor) {



                        continue;



                    }







                    this.touchSearchNode(context, neighbor.index);



                    if (context.visited[neighbor.index]) {



                        continue;



                    }







                    context.visited[neighbor.index] = 1;



                    context.parent[neighbor.index] = currentNode.index;







                    if (neighbor.isWalkable) {



                        context.distance[neighbor.index] = Math.sqrt(



                            Math.pow(newX - startX, 2) + Math.pow(newY - startY, 2)



                        );



                        return neighbor;



                    }







                    queue.push(neighbor);



                }



            }



        } finally {



            this.releaseSearchContext(context);



        }







        return null;



    }







    private isValidPosition(x: number, y: number): boolean {



        return y >= 0 && y < this.grid.length && x >= 0 && x < this.grid[0].length;



    }







    /**



     * 获取从起点到目标点的路径



     */



    public getPath(targetNode: GridNode): GridNode[] {



        const path: GridNode[] = [];



        let current: GridNode | null = targetNode;







        while (current !== null) {



            path.unshift(current);



            current = current.parent;



        }







        return path;



    }







    /**



     * 获取传递位置对应的格子位置



     * @param pos 



     * @param mygrid 



     * @returns 



     */



    getNodeAtPosition(pos: Vec3, mygrid: GridNode[][]): GridNode | null {



        if (mygrid.length === 0) return null;







        const x = Math.floor((pos.x - this.myminX) / this.gridSize);//Math.floor((pos.x - this.myminX) / this.gridSize);



        const y = -Math.floor((pos.y + this.myminY) / this.gridSize) - 1;







        // ////console.log(`转换的值，x:${x},y:${y},pos:${pos}`);







        if (x >= 0 && x < mygrid[0].length && y >= 0 && y < mygrid.length) {



            return mygrid[y][x];



        }



        return null;



    }







    /**



     * 获取记录的所有路径



     * @param endNode 



     * @returns 



     */



    generatePath(endNode: GridNode): Vec3[] {



        const path: Vec3[] = [];



        let currentNode: GridNode | undefined = endNode;







        while (currentNode) {



            let _pos = this.jisuandianPos(currentNode.x, currentNode.y)



            path.unshift(v3(_pos.x, _pos.y));



            currentNode = currentNode.parent;



        }







        return path;



    }







    /**



     * 计算占位格子的中心位置



     * @param x 



     * @param y 



     * @returns 



     */



    private generatePathFromContext(endIndex: number, context: SearchContext, mygrid: GridNode[][] = this.grid): Vec3[] {



        const jumpNodes: GridNode[] = [];



        let currentIndex = endIndex;







        while (currentIndex >= 0) {



            const currentNode = this.getNodeByIndex(mygrid, currentIndex) || this.flatGrid[currentIndex];



            if (!currentNode) {



                break;



            }



            jumpNodes.unshift(currentNode);



            currentIndex = context.parent[currentIndex];



        }







        const path: Vec3[] = [];



        for (let i = 0; i < jumpNodes.length; i++) {



            const currentNode = jumpNodes[i];



            if (i === 0) {



                const startPos = this.jisuandianPos(currentNode.x, currentNode.y);



                path.push(v3(startPos.x, startPos.y));



                continue;



            }



            const prevNode = jumpNodes[i - 1];



            const dx = this.normalizeJpsStep(currentNode.x - prevNode.x);



            const dy = this.normalizeJpsStep(currentNode.y - prevNode.y);



            if (dx === 0 && dy === 0) {



                continue;



            }



            let gridX = prevNode.x + dx;



            let gridY = prevNode.y + dy;



            /*
             * JPS 回溯得到的是跳点。这里展开成逐格路径点，保证角色移动、末段水平长度等旧表现不变。
             */
            while (gridX !== currentNode.x || gridY !== currentNode.y) {



                const segmentPos = this.jisuandianPos(gridX, gridY);



                path.push(v3(segmentPos.x, segmentPos.y));



                gridX += dx;



                gridY += dy;



            }



            const currentPos = this.jisuandianPos(currentNode.x, currentNode.y);



            path.push(v3(currentPos.x, currentPos.y));



        }



        return path;



    }







    private createSearchContext(nodeCount: number): SearchContext {



        return {



            stamp: new Int32Array(nodeCount),



            g: new Float32Array(nodeCount),



            h: new Float32Array(nodeCount),



            f: new Float32Array(nodeCount),



            parent: new Int32Array(nodeCount),



            distance: new Float32Array(nodeCount),



            visited: new Uint8Array(nodeCount),



            opened: new Uint8Array(nodeCount),



            closed: new Uint8Array(nodeCount),



            currentStamp: 0,



            inUse: false,



        };



    }







    private acquireSearchContext(): SearchContext {



        const nodeCount = this.flatGrid.length;



        if (nodeCount <= 0) {



            return this.createSearchContext(0);



        }







        for (let i = 0; i < this.searchContextPool.length; i++) {



            const context = this.searchContextPool[i];



            if (!context.inUse && context.stamp.length === nodeCount) {



                context.inUse = true;



                return context;



            }



        }







        const context = this.createSearchContext(nodeCount);



        context.inUse = true;



        this.searchContextPool.push(context);



        return context;



    }







    private releaseSearchContext(context: SearchContext) {



        context.inUse = false;



    }







    private beginSearchContext(context: SearchContext) {



        context.currentStamp++;



        if (context.currentStamp <= 0) {



            context.stamp.fill(0);



            context.currentStamp = 1;



        }



    }







    private touchSearchNode(context: SearchContext, index: number) {



        if (index < 0 || index >= context.stamp.length) {



            return;



        }



        if (context.stamp[index] === context.currentStamp) {



            return;



        }



        context.stamp[index] = context.currentStamp;



        context.g[index] = 0;



        context.h[index] = 0;



        context.f[index] = 0;



        context.parent[index] = -1;



        context.distance[index] = 0;



        context.visited[index] = 0;



        context.opened[index] = 0;



        context.closed[index] = 0;



    }







    private getNeighborNode(mygrid: GridNode[][], x: number, y: number): GridNode | null {



        if (y < 0 || y >= mygrid.length) {



            return null;



        }



        if (x < 0 || x >= mygrid[y].length) {



            return null;



        }



        return mygrid[y][x];



    }







    private jisuandianPos(x: number, y: number): Vec2 {



        const worldX = this.myminX + x * this.gridSize + this.gridSize / 2;



        const worldY = -(this.myminY + (y * this.gridSize + this.gridSize / 2));



        return v2(worldX, worldY)



    }







    isInClosedList(node: GridNode, closedList: GridNode[]): boolean {



        return closedList.some(n => n.x === node.x && n.y === node.y);



    }







    isInOpenList(node: GridNode, openList: GridNode[]): boolean {



        return openList.some(n => n.x === node.x && n.y === node.y);



    }







    private clearGeiziData(grid: GridNode[][]) {



        for (let i = 0; i < grid.length; i++) {



            for (let k = 0; k < grid[i].length; k++) {



                grid[i][k].f = 0;



                grid[i][k].g = 0;



                grid[i][k].h = 0;



                grid[i][k].parent = null;



                grid[i][k].distance = 0;



                grid[i][k].visited = false;



            }



        }



    }



}



