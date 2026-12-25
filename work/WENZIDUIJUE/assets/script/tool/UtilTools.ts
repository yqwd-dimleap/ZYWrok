import { BigNumber } from "bignumber.js";
import { Vec3, v3, Tween, tween, UIOpacity, misc, ScrollView, UITransform, Sprite, Layers, Node } from "cc";


/**
 * 常用数学计算
 */
export class UtilMath {
    /**
     * @method 随机整数 
     * @param {number} min 随机最小值 随机数包含最小值
     * @param {number} max 随机最大值 不包含
     * @return {number}
     */
    randomInt(min: number, max: number): number {
        return Math.round(Math.random() * (max - min) + min);
    }

    /**
     * @method 随机数
     * @param {number} min 最小随机数 包含
     * @param {number} max 最大随机数
     * @return {number}
     */
    randomNumber(min: number, max: number): number {
        return min + (max - min) * Math.random();
    }

    /**
    * @param {number} number  20 返回 -20 - +20
    * @return {number}   返回一个正负number范围值
    */
    randomBetween(number) {
        return number - this.randomNumber(0, number * 2);
    }





    /**
      * 产生随机数
      * 结果：x>=param1 && x<param2
      */
    public static randRange(param1: number, param2: number): number {
        let loc: number = Math.random() * (param2 - param1) + param1;
        return loc;
    }

    /**
     * 产生随机数
     * 结果：x>=param1 && x<=param2
     */
    public static randRangeInt(param1: number, param2: number): number {
        let loc: number = Math.random() * (param2 - param1 + 1) + param1;
        return Math.floor(loc);
    }

    /**
     * 从数组中产生随机数[-1,1,2]
     * 结果：-1/1/2中的一个
     */
    public static randRangeArray<T>(arr: Array<T>): T {
        if (arr.length == 0)
            return null;
        let loc: T = arr[UtilMath.randRangeInt(0, arr.length - 1)];
        return loc;
    }


    /**
     * 随机打乱数组，返回数组
     * @param arr s
     * @returns 
     */

    public static randRangeArrays<T>(arr: Array<T>): Array<T> {

        let i = arr.length;

        if (i == 0)
            return arr;

        while (i) {
            let j = Math.floor(Math.random() * i--);
            [arr[j], arr[i]] = [arr[i], arr[j]];
        }

        return arr;
    }

    /**
     * 随机权重算法(知道权重占比范围)
     * @param qzwaiwei 权重占比范围
     * @returns 
     */
    public static randQuanZhongVal(qzwaiwei: number[]): number {
        let zhongid = 0;
        let suijival = UtilMath.randRange(0, 1);
        // //console.log("随机的值:" + suijival);
        for (let i = 0; i < qzwaiwei.length; i++) {
            let min = i > 0 ? qzwaiwei[i - 1] : 0;
            let max = qzwaiwei[i];
            // //console.log("权重id:" + i + ",范围:" + min + "~" + max);

            if (suijival > min && suijival <= max) {
                zhongid = i;
                break;
            }
        }
        return zhongid;
    }

    /**
     * 获取权重范围
     * @param qzlist 权重数据
     * @returns 
     */
    public static getQuanZhongFanWeiVal(qzlist: number[]): { list: number[]; list2: number[] } {
        let totalnum = 0;   //总权重值
        let qzzbval: number[] = [];  //权重范围
        let qzfanweival: number[] = [];  //权重范围
        for (let i = 0; i < qzlist.length; i++) {
            if (qzlist[i] <= 0) {
                continue;
            }
            totalnum += qzlist[i];
        }

        // 计算每个item的实际权重比例
        let posval = 0;
        for (let i = 0; i < qzlist.length; i++) {
            let zbval = qzlist[i] / totalnum;
            qzzbval.push(zbval);
            qzfanweival.push(posval + zbval);
            posval += zbval;
        }

        return { list: qzzbval, list2: qzfanweival };
    }

    // 
    // function shuffle(arr) {
    //     var i = arr.length, t, j;
    //     while (i) {
    //       j = Math.floor(Math.random() * i--);
    //       t = arr[i];
    //       arr[i] = arr[j];
    //       arr[j] = t;
    //     }
    //   }



    /**
     * @method 正弦函数
     * @param {number} angle 角度
     * @return {number}
     */
    sin(angle: number): number {
        return Math.sin(angle * Math.PI / 180);
    }

    /**
     *@method 余弦值 
     * @param {number} angle  角度
     * @return {number}
     */
    cos(angle: number): number {
        return Math.cos(angle * Math.PI / 180);
    }

    /**
     * @method 正切函数
     * @param {number} angle 角度
     * @return {number} 
     */
    tan(angle: number): number {
        return Math.tan(angle * Math.PI / 180);
    }

    /**
     * @method 角度转弧度
     * @param {number} angle 
     * @return {number}
     */
    angle2Radian(angle: number): number {
        return angle * Math.PI / 180;
    }

    /**
     * @method 弧度转角度
     * @param {number} radian
     * @return {number}
     */
    radian2Angle(radian: number): number {
        return radian * 180 / Math.PI;
    }

    /**  
     * @method 获取两个坐标间的角度 
     * @parama {} start: 起始点 
     * @parama {} end: 终点
    */
    angle(start: { x: number, y: number }, end: { x: number, y: number }) {
        return Math.atan2(end.y - start.y, end.x - start.x) * 180 / Math.PI;
    }

    angle1(startX: number, startY: number, endX: number, endY: number) {
        return Math.atan2(endY - startY, endX - startX) * 180 / Math.PI;
    }

    /**
     * @method 随机半径为r的圆周上
     * @param {number} r 圆的半径
     * @return {}
     */
    randomCircle(r: number): { x: number, y: number } {
        let radian = this.angle2Radian(Math.random() * 360);
        let x = r * Math.cos(radian);
        let y = r * Math.sin(radian);
        return {
            x,
            y
        };
    }

    /**
     * @method 生成一个随机种子
     * @param {number} seed
     * @return {number}
     */
    private rnd(seed) {
        seed = (seed * 9301 + 49297) % 233280; //为何使用这三个数?
        return seed / (233280.0);
    }

    /**
     * @method 通过一个随机种子生成一个随机数
     * @param {number} num 随机数的控制范围
     * @param {number} seed 随机种子 
     * @return {number}
     */
    seedRandom(num: number, seed?: number) {
        if (!seed) {
            let today = new Date();
            seed = today.getTime();
        }
        return Math.ceil(this.rnd(seed) * num);
    }

    /**
     *  产生指定范围不重复的随机数
     *  参数一: 最小值    int
     *  参数二: 最大值    int
     *  参数三: 随机数量  int
     *  返回值: 结果数组  Array
    **/
    static getRandNumForRange(least, max, num): Array<number> {
        // 检查传值是否合法
        if (num > max - least) [];
        // 产生指定范围的所有数值
        let numList: Array<number> = [], numRandList: Array<number> = [], randId;
        for (let index = least; index <= max; index++)
            numList.push(index);

        // 产生记录次数
        for (let index = 0; index < num; index++) {
            randId = Math.floor(Math.random() * numList.length);    // 随机一个数组ID
            numRandList.push(numList[randId]);  // 获取这个值
            numList.splice(randId, 1);  // 删除这个成员 防止下次再次生成
        }

        return numRandList;
    }

    public static Clamp(value: number, min: number, max: number): number {
        var tempValue: number = 0;
        if (value < min) {
            tempValue = min;
        }
        else if (value > max) {
            tempValue = max;
        }
        else {
            tempValue = value;
        }
        return tempValue;
    }

    /**
 * 概率显示
 * @param showgailv 显示概率 0-100 
 * @returns 是否显示 真为显示
 */
    public gailvshow(showgailv: number): boolean {
        let suijival = UtilMath.randRangeInt(1, 99);
        return suijival <= showgailv;  //出现
    }

    /**
    * 概率显示
    * @param showgailv 显示概率 0-1000 
    * @returns 是否显示 真为显示
    */
    public gailvshow_qian(showgailv: number): boolean {
        let suijival = UtilMath.randRangeInt(1, 999);
        return suijival <= showgailv;  //出现
    }

    /**
     * 获取对应的百分比值
     * @param curnum 当前值
     * @param total 最大值
     * @returns 
     */
    public bfbval(curnum: number, total: number): number {
        let bfb = Math.floor((curnum / total) * 100)
        return bfb;  //出现
    }

    /**
     * 获取对应的百分比值；按指定精度截断小数，不执行四舍五入。
     * @param bfb 0.05 即 5%
     * @param xiaoshu 截断后保留的小数位，默认两位
     * @returns 截断后的百分数值
     */
    public bfbval2(bfb: number, xiaoshu: number = 2): number {
        const rawDigits = Math.floor(Number(xiaoshu));
        const digits = isFinite(rawDigits) && rawDigits >= 0 ? rawDigits : 2;
        return BigNumber(bfb).multipliedBy(100).decimalPlaces(digits, BigNumber.ROUND_DOWN).toNumber();
    }

    /**
     * 获取对应的百分比值；按指定精度截断小数，执行四舍五入。
     * @param bfb 0.05 即 5%
     * @param xiaoshu 截断后保留的小数位，默认两位
     * @returns 截断后的百分数值
     */
    public bfbval3(bfb: number, xiaoshu: number = 2): number {
        return Number((bfb * 100).toFixed(xiaoshu));  //出现
    }

    /**
     * 获取对应百分比小数点
     * @param bfb 5% 及 0.05;
     */
    public getBfbVal(bfb: number, xiaoshu: number = 2): number {
        return Number((bfb / 100).toFixed(xiaoshu))
    }

    /**
     * 获取对应百分比小数点
     * @param curnum 当前值
     * @param total 最大值
     */
    public getBfbXiaoshu(curnum: number, total: number, xiaoshu: number = 2): number {
        if (xiaoshu <= 0) {
            return Number(curnum / total);
        } else {
            return Number((curnum / total).toFixed(xiaoshu))
        }
    }

    /**
     * 获取对应百分比小数点
     * @param curnum 当前值
     * @param total 最大值
     */
    public getBfbXiaoshu_big(curnum, total, xiaoshu: number = 2) {
        return BigNumber((curnum.dividedBy(total).toFixed(xiaoshu)))
    }

    /**
     * 保留对应小数点
     * @param curnum 当前值
     * @param total 最大值
     */
    public baoliuXiaoshuDian(curnum: number, total: number, xiaoshu: number = 2): number {
        return Number(((curnum / total)).toFixed(xiaoshu))
    }


    /**
     * 求取两点之间的距离
     * @param begpos 
     * @param endpos 
     * @returns 
     */
    public getLiangDainJuli(begpos: Vec3, endpos: Vec3): number {
        let dx = endpos.x - begpos.x;
        let dy = endpos.y - begpos.x;
        let juli = Math.sqrt(dx * dx + dy * dy);
        return juli;
    }

    /**
     * 获取节点世界坐标对应的本地坐标
     * @param node 节点
     * @param woldpos 需要转换的世界坐标
     */
    public getNodeWoldPosNodePos(node: Node, woldpos: Vec3) {
        let nodepos: Vec3 = v3(0, 0, 0);
        node.inverseTransformPoint(nodepos, woldpos);
        return nodepos
    }

    /**
     * 获取节点本地坐标对应的世界坐标
     * @param node 节点
     * @param nodepos 需要转换的本地坐标
     */
    public getNodeNodePosWoldPos(node: Node, nodepos: Vec3) {
        let woldpos: Vec3 = v3(0, 0, 0);
        node.inverseTransformPoint(woldpos, nodepos);
        return woldpos
    }

    private seed = "1234567890abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
    /**
     * 获取随机字符
     * @param len 字符长度
     * @returns 
     */
    public getsuijizifu(len: number): string {
        let str = "";
        let zifulen = this.seed.length - 1;
        for (let i = 0; i < len; i++) {
            let zfid = this.randomInt(0, zifulen);
            let zf = this.seed.substring(zfid, zfid + 1);
            str += zf;
        }
        return str;
    }

    /**
     * 缓动动画——抛物线
     */
    public tween_paowuxian(node: Node, middlePos: Vec3, destPos: Vec3, cb: Function = null) {
        if (node.isValid) {
            Tween.stopAllByTarget(node.position);
            let startPos = node.position //起点，抛物线开始的坐标
            //计算贝塞尔曲线坐标函数
            let twoBezier = (t: number, p1: Vec3, cp: Vec3, p2: Vec3) => {
                if (!node) {
                    return;
                }
                let x = (1 - t) * (1 - t) * p1.x + 2 * t * (1 - t) * cp.x + t * t * p2.x;
                let y = (1 - t) * (1 - t) * p1.y + 2 * t * (1 - t) * cp.y + t * t * p2.y;
                return new Vec3(x, y, 0);
            };
            let tweenDuration: number = 0.4;
            tween(node.position)
                .to(tweenDuration, destPos, {
                    onUpdate: (target: Vec3, ratio: number) => {
                        if (node.isValid) {
                            node.position = twoBezier(ratio, startPos, middlePos, destPos);
                        }
                    }
                }).delay(0.5).call(() => { cb && cb() }).start();
        }

    }

    /**
     * 缓动动画——滚动数值
     * @param curval 当前值
     * @param totalval 需要滚动的终点值
     * @param time 动画时间
     * @param cb 滚动时，数值回调函数
     * @param overcb 动画结束回调
     */
    public tween_gundongshuzhi(curval: InstanceType<typeof BigNumber>, totalval: InstanceType<typeof BigNumber>, time: number, cb: (value: InstanceType<typeof BigNumber>) => void, overcb?: () => void, obj2: { num: number } = null) {
        if (obj2 == null) {
            obj2 = { num: curval.toNumber() };
        }

        Tween.stopAllByTarget(obj2);
        tween(obj2).to(time, { num: totalval.toNumber() }, {
            progress: (start, end, current, t) => {
                let shownum = Math.ceil(start + (end - start) * t);
                cb && cb(BigNumber(shownum));
                return shownum
            }
        }).call(() => {
            overcb && overcb();
        }).start();
    }

    /**
     * 缓动动画——闪烁
     * @param node 
     * @param cb 
     */
    public tween_sansuo(node: Node, totalTime: number, cb: Function = null) {
        let time = (totalTime / 2) / 2;
        node.active = true;
        Tween.stopAllByTarget(node.getComponent(UIOpacity));
        let actio = tween(node.getComponent(UIOpacity)).to(time, { opacity: 0 }).to(time, { opacity: 255 })
        tween(node.getComponent(UIOpacity)).repeat(2, actio).call(() => {
            node.active = false;
            cb && cb();
        }).start();
    }

    /**
     * 缓动旋转
     * @param node 
     * @param cb 
     */
    public tween_xuanzhuan(node: Node, totalTime: number) {
        node.active = true;
        Tween.stopAllByTarget(node);
        tween(node).to(totalTime, { angle: 360 }).call(() => {
            node.angle = 1
        }).union().repeatForever().start();
    }


    /**
     * 求取两点之间的角度
     * @param begpos 起始点的世界坐标
     * @param endpos 最终点的世界坐标
     * @returns 
     */
    public getLiangDainJiaoDu(begpos: Vec3, endpos: Vec3): number {
        let endVec = endpos.subtract(begpos);    //求取起点指向终点向量
        // let comVec = new Vec3(-1, 0,0);      //计算夹角的参考方向,这里选择X轴反方向 
        let fudu = Math.atan2(endVec.x, endVec.y)//Vec3.angle(begpos,endpos)    //计算带方向的夹角弧度值（这里是顺时针为负值）
        let jiaodu = Math.floor(misc.radiansToDegrees(fudu));
        return -jiaodu;
    }

    /**
     * 获取进度条百分比长度(多端进度条处理)
     * @param jdtvals 分段进度条长度
     * @param totalval 分段总值
     * @param curval 当前值
     */
    public getJDTbfb_W_DuoDuan(jdtvals: number[], totalval: number[], curval: number): number {
        let _curjdid = 0;   //当前进度id
        if (curval > totalval[totalval.length - 1]) { //超过最大按最大算
            curval = totalval[totalval.length - 1];
        }

        for (let i = 0; i < totalval.length; i++) {
            if (curval <= totalval[i]) {
                _curjdid = i;
                break;
            }
        }
        let _newtotal = totalval[_curjdid]; //比较的总值
        let _newcurval = curval;    //比较的当前值
        let _newjdtval = jdtvals[_curjdid]; //显示进度条总值

        if (_curjdid > 0) {
            _newtotal = totalval[_curjdid] - totalval[_curjdid - 1];
            _newcurval = curval - totalval[_curjdid - 1];
            _newjdtval = jdtvals[_curjdid] - jdtvals[_curjdid - 1];
        }
        let _bfb = this.getBfbVal(this.bfbval(_newcurval, _newtotal), 2);
        let _jdtval = _bfb * _newjdtval;
        if (_jdtval > _newjdtval) {
            _jdtval = _newjdtval
        } else if (_jdtval < 0) {
            _jdtval = 0;
        }
        if (_curjdid > 0) {
            for (let i = 0; i < jdtvals.length; i++) {
                if (i == _curjdid - 1) {
                    _jdtval += jdtvals[i];
                    break;
                }
            }
        }
        return _jdtval;
    }


    /**
     * 获取转换后的数值
     * @param curval 当前拥有值
     * @param bl 转换比列（1:1）
     * @returns 0拥有的值 1转换值
     */
    public getZhuanHuaVal(curval: number, bl: string): number[] {
        let _bls = bl.split(":");
        let _bl1 = Number(_bls[0]);
        let _bl2 = Number(_bls[1]);

        if (_bl1 == 0 || _bl2 == 0) {
            console.error("错误，转换比例为0，转换当前值:" + curval + ",转换比例:" + bl);
            return [0, 0];
        } else {
            let _curval = Math.floor(curval / _bl1);
            let _zhval = _curval * _bl2;
            return [_curval * _bl1, _zhval];
        }
    }

    /**
     * 获取移动坐标距离总长度
     * @param pos 坐标数组
     * @returns 
     */
    public getMovePosLength(pos: Vec3[]): number {
        let juli = 0;
        if (pos.length > 1) {
            for (let i = 0; i < pos.length - 1; i++) {
                let lastpos = pos[i];
                let nextpos = pos[i + 1];
                juli += this.getLiangDainJuli(lastpos, nextpos);
            }
        }
        return juli;
    }

    /**
     * 获取进度条百分比显示
     */
    public getJDT_BFBShow(curval, totalval, totalval_w: number): number {
        let t_lva = Math.floor(this.getBfbXiaoshu_big(curval, totalval).toNumber() * totalval_w)
        if (t_lva >= totalval_w) {
            t_lva = totalval_w;
        }
        return t_lva;
    }
}

/**
 * 常用字符串
 */
export class UtilString {
    /**
     * @method 截取名字
     * @param {String} str 被截取字符串
     * @param {number} n 截取字节长度
     * @return {String} 截取后的字符串
    */
    cutName(str: string, n: number = 10, isDot: boolean = true): string {
        const r = /[^\x00-\xff]/g;
        if (str.replace(r, 'mm').length <= n) { return str; }
        const m = Math.floor(n / 2);
        for (let i = m; i < str.length; i++) {
            if (str.substr(0, i).replace(r, 'mm').length >= n) {
                return str.substr(0, i) + (isDot ? '...' : "");
            }
        }
        return str;
    };

    /**
     * @method numInsertComma 给数字插入逗号
     * @param {number} num 待转化的数值
     * @return {String} 返回转化后的字符串
    */
    numInsertComma(num: number): string {
        const str = num.toString();
        const len = str.length;
        if (len <= 4) {
            return str;
        }
        const r = len % 3;
        return r > 0 ? str.slice(0, r) + ',' + str.slice(r, len).match(/\d{3}/g).join(',') : str.slice(r, len).match(/\d{3}/g).join(',');
    };

    /**
     * @method dropRepeat 去除重复的字符
     * @param str 待去除的字符串
     * @return {String} 返回去除后的字符串
    */
    dropRepeat(str: string): string {
        var result = [];
        var hash = {};
        for (var i = 0, elem; i < str.length; i++) {
            elem = str[i];
            if (!hash[elem]) {
                hash[elem] = true;
                result = result + elem;
            }
        }
        return result.toString();
    }


    /**
     * 判断是否包含中文
     * @param str
     * @return {Boolean}
    */
    isChinese(str: string): boolean {
        var reg = /^([u4E00-u9FA5]|[uFE30-uFFA0])*$/;
        if (reg.test(str)) {
            return false;
        }
        return true;
    }

    str2Code(str: String): String {
        let outStr = "";
        for (let i = 0; i < str.length; i++) {
            outStr += str[i] + "=" + str.charCodeAt(i) + "\n";
        }

        return outStr;
    }

    /**
    * 字符串是否为空白 空白的定义如下： <br>
    * 1、为null <br>
    * 2、为不可见字符（如空格）<br>
    * 3、""<br>
    *
    * @param str 被检测的字符串
    * @return boolean 是否为空
    */
    isBlank(str): boolean {
        if (str == null || this.trim(str) == "") {
            return true;
        }
        return false;
    }
    /**
     * 字符串是否为非空白 空白的定义如下： <br>
     * 1、不为null <br>
     * 2、不为不可见字符（如空格）<br>
     * 3、不为""<br>
     *
     * @param str 被检测的字符串
     * @return boolean 是否为非空
     */
    isNotBlank(str) {
        // == 代表相同,=== 代表严格相同,https://www.cnblogs.com/nelson-hu/p/7922731.html
        return false === this.isBlank(str);
    }
    /**
     * 字符串是否为空，空的定义如下:<br>
     * 1、为null <br>
     * 2、为""<br>
     *
     * @param str 被检测的字符串
     * @return boolean 是否为空
     */
    isEmpty(str) {
        if (str == null || str == "") {
            return true;
        }
        return false;
    }
    /**
     * 字符串是否为非空白 空白的定义如下： <br>
     * 1、不为null <br>
     * 2、不为""<br>
     *
     * @param str 被检测的字符串
     * @return boolean 是否为非空
     */
    isNotEmpty(str) {
        return !this.isEmpty(str);
    }
    /**
     * 空对象转字符串
     *
     * @param str 被检查的字符串
     * @return 原字符串或者空串
     */
    nullToStr(str) {
        if (this.isEmpty(str)) {
            return "";
        }
        return str;
    }
    /**
     * 空格截取
     *
     * @param str 截取的字符串
     * @return 截取后的字符串
     */
    trim(str) {
        if (str == null) {
            return "";
        }
        return str.toString().replace(/(^\s*)|(\s*$)|\r|\n/g, "");
    }

    /**
     * 比较两个字符串（大小写敏感）
     *
     * @param str 字符串
     * @param that 比较的字符串
     * @return boolean
     */
    equals(str, that) {
        return str == that;
    }
    /**
     * 比较两个字符串（大小写不敏感）
     *
     * @param str 字符串
     * @param that 比较的字符串
     * @return boolean
     */
    equalsIgnoreCase(str, that) {
        return String(str).toUpperCase() === String(that).toUpperCase();
    }
    /**
     * 将字符串按指定字符分割
     *
     * @param str 字符串
     * @param sep 比较的字符串
     * @param maxLen 最大长度
     * @return 分割后的数组
     */
    split(str, sep, maxLen) {
        if (this.isEmpty(str)) {
            return null;
        }
        var value = String(str).split(sep);
        return maxLen ? value.slice(0, maxLen - 1) : value;
    }
    /**
     * 字符串格式化(%s )
     *
     * @param str 字符串
     * @return 格式化后的字符串
     */
    sprintf(str) {
        var args = arguments, flag = true, i = 1;
        str = str.replace(/%s/g, function () {
            var arg = args[i++];
            if (typeof arg === 'undefined') {
                flag = false;
                return '';
            }
            return arg;
        });
        return flag ? str : '';
    }
    /**
     * 判断字符串是否是以start开头
     *
     * @param str 字符串
     * @param start 开始的字符串
     * @return boolean
     */
    startWith(str, start) {
        var reg = new RegExp("^" + start);
        return reg.test(str);
    }
    /**
     * 判断字符串是否是以end结尾
     *
     * @param str 字符串
     * @param end 结尾的字符串
     * @return boolean
     */
    endWith(str, end) {
        var reg = new RegExp(end + "$");
        return reg.test(str);
    }

    private digit = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
    private times = ['', '十', '百', '千', '万'];
    /**
     * 获取等级文案
     * @param val 
     * @returns 
     */
    levelStr(num: number): string {
        num = Math.floor(num);
        var chinese = "";
        var digits = Math.floor(Math.log10(num)) + 1;

        if (digits >= 9) {
            var quotient = Math.floor(num / Math.pow(10, 8));
            var remainder = num % Math.pow(10, 8);
            var remainderDigits = Math.floor(Math.log10(remainder)) + 1;
            return this.levelStr(quotient) + '亿' + (remainderDigits < 8 ? "零" : "") + (remainder > 0 ? this.levelStr(remainder) : "");
        }
        //10000 0000
        if (digits == 1) return this.digit[num];
        if (digits == 2) {
            var quotient = Math.floor(num / 10);
            var remainder = num % 10;
            if (quotient > 1) {
                chinese = this.digit[quotient];
            }
            chinese = chinese + this.times[1];
            if (remainder > 0) {
                chinese = chinese + this.digit[remainder];
            }
            return chinese;
        }
        if (digits > 5) {
            var quotient = num / Math.pow(10, 4);
            var remainder = num % Math.pow(10, 4);
            var remainderDigits = Math.floor(Math.log10(remainder)) + 1;
            return this.levelStr(quotient) + '万' + (remainderDigits < 4 ? "零" : "") + (remainder > 0 ? this.levelStr(remainder) : "");
        }
        for (var index = digits; index >= 1; index--) {
            var number = Math.floor(num / Math.pow(10, index - 1) % 10);
            if (number > 0) {
                chinese = chinese + this.digit[number] + this.times[index - 1];
            }
            else {
                if (index > 1) {
                    var nextNumber = Math.floor(num / Math.pow(10, index - 2) % 10);
                    if (nextNumber > 0 && index > 1) {
                        chinese = chinese + this.digit[number];
                    }
                }

            }
        }
        return chinese;
    }

    /**
    * 中文数字单位（4位一级）
    */
    private chineseUnit = [``, `万`, `亿`, `兆`, `京`, `垓`, `秭`, `穰`, `沟`, `涧`, `正`, `载`, `极`, `恒河沙`, `阿僧祇`, `那由他`, `不可思议`, `无量大数`]
    private chineseUnit2 = [``, `w`, `y`, `z`, `j`, `垓`, `秭`, `穰`, `沟`, `涧`, `正`, `载`, `极`, `恒河沙`, `阿僧祇`, `那由他`, `不可思议`, `无量大数`]

    /**
     * 格式化中文单位的数字字符串
     * @param num 数字
     * @param fixed 精确单位
     * @param type 显示类型
     * @param danwei 超出单位，则按数字+文字表示
     * @returns 
     */
    public getBigNumberShow(num, fixed: number = 2, type: number = 1, danwei: string = "10000", isquling: boolean = false) {

        let str = '0'
        let str2 = '';
        let showstrdata = type == 1 ? this.chineseUnit : this.chineseUnit2;

        if (num.toString() == '0') return str
        let _jdznum = num.absoluteValue();
        if (_jdznum.comparedTo(danwei) < 0) {
            str = num.toString().indexOf('.') < 0 ? num.toString() : num.toFixed(fixed).toString();
        } else if (_jdznum.comparedTo("1e+8") < 0) {
            str = (num.div("10000").toFixed(fixed, BigNumber.ROUND_DOWN)).toString()
            str2 = showstrdata[1];
        } else if (_jdznum.comparedTo("1e+12") < 0) {
            str = (num.div("1e+8")).toFixed(fixed, BigNumber.ROUND_DOWN).toString()
            str2 = showstrdata[2];
        } else if (_jdznum.comparedTo("1e+16") < 0) {
            str = (num.div("1e+12")).toFixed(fixed, BigNumber.ROUND_DOWN).toString()
            str2 = showstrdata[3];
        } else if (_jdznum.comparedTo("1e+20") < 0) {
            str = (num.div("1e+16")).toFixed(fixed, BigNumber.ROUND_DOWN).toString()
            str2 = showstrdata[4];
        } else if (_jdznum.comparedTo("1e+24") < 0) {
            str = (num.div("1e+20")).toFixed(fixed, BigNumber.ROUND_DOWN).toString()
            str2 = showstrdata[5];
        } else if (_jdznum.comparedTo("1e+28") < 0) {
            str = (num.div("1e+24")).toFixed(fixed, BigNumber.ROUND_DOWN).toString()
            str2 = showstrdata[6];
        } else if (_jdznum.comparedTo("1e+32") < 0) {
            str = (num.div("1e+28")).toFixed(fixed, BigNumber.ROUND_DOWN).toString()
            str2 = showstrdata[7];
        } else if (_jdznum.comparedTo("1e+36") < 0) {
            str = (num.div("1e+32")).toFixed(fixed, BigNumber.ROUND_DOWN).toString()
            str2 = showstrdata[8];
        } else if (_jdznum.comparedTo("1e+40") < 0) {
            str = (num.div("1e+36")).toFixed(fixed, BigNumber.ROUND_DOWN).toString()
            str2 = showstrdata[9];
        } else if (_jdznum.comparedTo("1e+44") < 0) {
            str = (num.div("1e+40")).toFixed(fixed, BigNumber.ROUND_DOWN).toString()
            str2 = showstrdata[10];
        } else if (_jdznum.comparedTo("1e+48") < 0) {
            str = (num.div("1e+44")).toFixed(fixed, BigNumber.ROUND_DOWN).toString()
            str2 = showstrdata[11];
        } else if (_jdznum.comparedTo("1e+52") < 0) {
            str = (num.div("1e+48")).toFixed(fixed, BigNumber.ROUND_DOWN).toString()
            str2 = showstrdata[12];
        } else if (_jdznum.comparedTo("1e+56") < 0) {
            str = (num.div("1e+52")).toFixed(fixed, BigNumber.ROUND_DOWN).toString()
            str2 = showstrdata[13];
        } else if (_jdznum.comparedTo("1e+60") < 0) {
            str = (num.div("1e+56")).toFixed(fixed, BigNumber.ROUND_DOWN).toString()
            str2 = showstrdata[14];
        } else if (_jdznum.comparedTo("1e+64") < 0) {
            str = (num.div("1e+60")).toFixed(fixed, BigNumber.ROUND_DOWN).toString()
            str2 = "l"
        } else if (_jdznum.comparedTo("1e+68") < 0) {
            str = (num.div("1e+64")).toFixed(fixed, BigNumber.ROUND_DOWN).toString()
            str2 = "m"
        } else if (_jdznum.comparedTo("1e+72") < 0) {
            str = (num.div("1e+68")).toFixed(fixed, BigNumber.ROUND_DOWN).toString()
            str2 = "n"
        } else if (_jdznum.comparedTo("1e+76") < 0) {
            str = (num.div("1e+72")).toFixed(fixed, BigNumber.ROUND_DOWN).toString()
            str2 = "o"
        } else if (_jdznum.comparedTo("1e+80") < 0) {
            str = (num.div("1e+76")).toFixed(fixed, BigNumber.ROUND_DOWN).toString()
            str2 = "p"
        } else if (_jdznum.comparedTo("1e+84") < 0) {
            str = (num.div("1e+80")).toFixed(fixed, BigNumber.ROUND_DOWN).toString()
            str2 = "q"
        } else if (_jdznum.comparedTo("1e+88") < 0) {
            str = (num.div("1e+84")).toFixed(fixed, BigNumber.ROUND_DOWN).toString()
            str2 = "r"
        } else if (_jdznum.comparedTo("1e+92") < 0) {
            str = (num.div("1e+88")).toFixed(fixed, BigNumber.ROUND_DOWN).toString()
            str2 = "s"
        } else if (_jdznum.comparedTo("1e+96") < 0) {
            str = (num.div("1e+92")).toFixed(fixed, BigNumber.ROUND_DOWN).toString()
            str2 = "t"
        } else if (_jdznum.comparedTo("1e+100") < 0) {
            str = (num.div("1e+96")).toFixed(fixed, BigNumber.ROUND_DOWN).toString() + "u"
        } else if (_jdznum.comparedTo("1e+104") < 0) {
            str = (num.div("1e+100")).toFixed(fixed, BigNumber.ROUND_DOWN).toString() + "v"
        } else if (_jdznum.comparedTo("1e+108") < 0) {
            str = (num.div("1e+104")).toFixed(fixed, BigNumber.ROUND_DOWN).toString() + "w"
        } else if (_jdznum.comparedTo("1e+112") < 0) {
            str = (num.div("1e+108")).toFixed(fixed, BigNumber.ROUND_DOWN).toString() + "x"
        } else if (_jdznum.comparedTo("1e+116") < 0) {
            str = (num.div("1e+112")).toFixed(fixed, BigNumber.ROUND_DOWN).toString() + "y"
        } else if (_jdznum.comparedTo("1e+120") < 0) {
            str = (num.div("1e+116")).toFixed(fixed, BigNumber.ROUND_DOWN).toString() + "z"
        } else if (_jdznum.comparedTo("1e+124") < 0) {
            str = (num.div("1e+120")).toFixed(fixed, BigNumber.ROUND_DOWN).toString() + "aa"
        } else if (_jdznum.comparedTo("1e+128") < 0) {
            str = (num.div("1e+124")).toFixed(fixed, BigNumber.ROUND_DOWN).toString() + "bb"
        } else if (_jdznum.comparedTo("1e+132") < 0) {
            str = (num.div("1e+128")).toFixed(fixed, BigNumber.ROUND_DOWN).toString() + "cc"
        } else if (_jdznum.comparedTo("1e+136") < 0) {
            str = (num.div("1e+132")).toFixed(fixed, BigNumber.ROUND_DOWN).toString() + "dd"
        } else if (_jdznum.comparedTo("1e+140") < 0) {
            str = (num.div("1e+136")).toFixed(fixed, BigNumber.ROUND_DOWN).toString() + "ee"
        } else if (_jdznum.comparedTo("1e+144") < 0) {
            str = (num.div("1e+140")).toFixed(fixed, BigNumber.ROUND_DOWN).toString() + "ff"
        } else if (_jdznum.comparedTo("1e+148") < 0) {
            str = (num.div("1e+144")).toFixed(fixed, BigNumber.ROUND_DOWN).toString() + "gg"
        } else if (_jdznum.comparedTo("1e+152") < 0) {
            str = (num.div("1e+148")).toFixed(fixed, BigNumber.ROUND_DOWN).toString() + "hh"
        } else if (_jdznum.comparedTo("1e+156") < 0) {
            str = (num.div("1e+152")).toFixed(fixed, BigNumber.ROUND_DOWN).toString() + "ii"
        } else if (_jdznum.comparedTo("1e+160") < 0) {
            str = (num.div("1e+156")).toFixed(fixed, BigNumber.ROUND_DOWN).toString() + "jj"
        } else if (_jdznum.comparedTo("1e+164") < 0) {
            str = (num.div("1e+160")).toFixed(fixed, BigNumber.ROUND_DOWN).toString() + "kk"
        } else if (_jdznum.comparedTo("1e+168") < 0) {
            str = (num.div("1e+164")).toFixed(fixed, BigNumber.ROUND_DOWN).toString() + "ll"
        } else if (_jdznum.comparedTo("1e+172") < 0) {
            str = (num.div("1e+168")).toFixed(fixed, BigNumber.ROUND_DOWN).toString() + "mm"
        } else if (_jdznum.comparedTo("1e+176") < 0) {
            str = (num.div("1e+172")).toFixed(fixed, BigNumber.ROUND_DOWN).toString() + "nn"
        } else if (_jdznum.comparedTo("1e+180") < 0) {
            str = (num.div("1e+176")).toFixed(fixed, BigNumber.ROUND_DOWN).toString() + "oo"
        } else if (_jdznum.comparedTo("1e+184") < 0) {
            str = (num.div("1e+180")).toFixed(fixed, BigNumber.ROUND_DOWN).toString() + "pp"
        } else if (_jdznum.comparedTo("1e+188") < 0) {
            str = (num.div("1e+184")).toFixed(fixed, BigNumber.ROUND_DOWN).toString() + "qq"
        } else if (_jdznum.comparedTo("1e+192") < 0) {
            str = (num.div("1e+188")).toFixed(fixed, BigNumber.ROUND_DOWN).toString() + "rr"
        } else if (_jdznum.comparedTo("1e+196") < 0) {
            str = (num.div("1e+192")).toFixed(fixed, BigNumber.ROUND_DOWN).toString() + "ss"
        } else if (_jdznum.comparedTo("1e+200") < 0) {
            str = (num.div("1e+196")).toFixed(fixed, BigNumber.ROUND_DOWN).toString() + "tt"
        } else if (_jdznum.comparedTo("1e+204") < 0) {
            str = (num.div("1e+200")).toFixed(fixed, BigNumber.ROUND_DOWN).toString() + "uu"
        } else if (_jdznum.comparedTo("1e+208") < 0) {
            str = (num.div("1e+204")).toFixed(fixed, BigNumber.ROUND_DOWN).toString() + "vv"
        } else if (_jdznum.comparedTo("1e+212") < 0) {
            str = (num.div("1e+208")).toFixed(fixed, BigNumber.ROUND_DOWN).toString() + "ww"
        } else if (_jdznum.comparedTo("1e+216") < 0) {
            str = (num.div("1e+212")).toFixed(fixed, BigNumber.ROUND_DOWN).toString() + "xx"
        } else if (_jdznum.comparedTo("1e+220") < 0) {
            str = (num.div("1e+216")).toFixed(fixed, BigNumber.ROUND_DOWN).toString() + "yy"
        } else if (_jdznum.comparedTo("1e+224") < 0) {
            str = (num.div("1e+220")).toFixed(fixed, BigNumber.ROUND_DOWN).toString() + "zz"
        } else {
            str = "超过范围";
        }
        if (isquling) {
            if (str.indexOf('.') >= 0) { //有小数点
                while (str[str.length - 1] == "0") {
                    str = str.slice(0, -1);
                    if (str[str.length - 1] == ".") { //如果全是0，到小数后，退出
                        str = str.slice(0, -1);
                        break;
                    }
                }
            }
        }
        return str + str2;
        // let t_num = Number(num);
        // if (t_num && t_num >= 10000) {
        //     fixed = 2;
        // }
        // ////解析原始数字字符串
        // let result = ``;//定义结果
        // let unit = "";//单位
        // let left, right = "";
        // let numStr = num + ``;
        // let arr = numStr.split(".");
        // left = arr[0];//整数部分
        // if (arr.length > 1) right = arr[1];//小数部分
        // let index = Math.floor((left.length - 1) / unitLen);

        // if (units.length == 0) units = this.chineseUnit;

        // ////是否指定了单位
        // if (fixedUnit != "") {
        //     //重新计算单位index
        //     let idx = units.indexOf(fixedUnit);
        //     if (limitUnit) {//无论是否超出指定单位固定使用指定的单位
        //         if (idx >= 0)
        //             index = idx;
        //     } else {//否则只有超出指定单位后才使用指定单位
        //         if (idx >= 0 && index > idx)
        //             index = idx;
        //     }
        // }
        // //计算整数位数
        // let intCount = left.length - unitLen * index;
        // if (limitLen > 0) {//如果限制了多少位以下不使用单位，则重新计算单位索引和整数位位数
        //     index = 0;
        //     if (left.length <= limitLen) {
        //         intCount = left.length;
        //     } else {
        //         let l = left.length;
        //         while (l > limitLen) {
        //             index++;
        //             l = l - unitLen;
        //         }
        //         intCount = left.length - unitLen * index;
        //     }
        // }

        // //计算总位数
        // let count = intCount + fixed;

        // if (intCount > 0) {//如果整数位数>0,则正常计算
        //     for (let i = 0; i < count; i++) {
        //         if (i < left.length) result += left[i];
        //         if (i == intCount - 1 && fixed > 0)
        //             result += `.`;
        //         if (i >= left.length) {
        //             let s = "0";
        //             if (i - intCount < right.length) s = right[i - intCount];
        //             result += s;
        //         }
        //     }
        // } else {//否则根据单位得出的整数位数补0
        //     let absCount = Math.abs(intCount);
        //     count = index * unitLen;
        //     result = `0.`;
        //     for (let i = 0; i < count; i++) {
        //         let s = "0";
        //         if (i >= absCount) {
        //             if (i - absCount < left.length)
        //                 s = left[i - absCount];
        //             else if (i - absCount - left.length < right.length)
        //                 s = right[i - absCount - left.length];
        //         }
        //         result += s;
        //     }
        // }

        // ////限定了按位数使用分隔符
        // if (char != "") {
        //     arr = result.split(".");
        //     left = arr[0];//整数部分
        //     right = "";
        //     if (arr.length > 1) right = arr[1];//小数部分
        //     result = "";
        //     let yushu = left.length % charLen;
        //     for (let i = 0; i < left.length; i++) {
        //         result += left[i];
        //         if ((i == yushu - 1 || ((i + 1) - yushu) % charLen == 0) && i != left.length - 1)
        //             result += char;
        //     }
        //     if (right.length > 0) result += ".";
        //     for (let i = 0; i < right.length; i++) {
        //         result += right[i];
        //         if (i != 0 && (i + 1) % charLen == 0 && i != right.length - 1)
        //             result += char;
        //     }
        // }

        // //得到单位
        // if (index < units.length)
        //     unit = units[index];

        // result += unit;
        // return result;
    }

    /**
     * 判断版本号
     * @param mybbh 本地版本号
     * @param fyqbbh 服务器版本号
     * @returns 
     */
    panduanbaibenhao(mybbh: string, fyqbbh: string): boolean {
        let oldArr = mybbh.split('.') // 旧版本号数组
        let newArr = fyqbbh.split('.') // 新版本号数组
        let maxL = newArr.length //新版本号数组长度
        if (oldArr.length < maxL) { // 为了能正常的进行比较 如果上一个版本长度小于当前版本设置的长度，则给上一个版本的数组追加一个值为0的字符串
            oldArr.push("0");
        }
        // 将数组一一进行比较
        let index = 0, diff = 0;
        while (index < maxL) {
            diff = parseInt(newArr[index]) > parseInt(oldArr[index]) ? 1 : (parseInt(newArr[index]) == parseInt(oldArr[index]) ? 0 : -1);
            if (diff != 0) { break; }
            index++;
        }
        if (diff > 0) {  // 旧 < 新
            return true;
        } else {
            return false;
        }
    }

    /**
     * 获取字符串长度
     * @param str 
     */
    getstrLen(str: string): number {
        var len = 0;
        for (var i = 0; i < str.length; i++) {
            var c = str.charCodeAt(i);
            //单字节加1 
            if ((c >= 0x0001 && c <= 0x007e) || (0xff60 <= c && c <= 0xff9f)) {
                len++;
            }
            else {
                len += 2;
            }
        }
        return len;
    }

    /**
     * 获取字符串对应长度解锁
     * @param str 
     * @param showlen 
     * @returns 
     */
    getStrLen_jiequ(str: string, showlen: number): string {
        var len = 0;
        let showstr: string = "";
        for (var i = 0; i < str.length; i++) {
            var c = str.charCodeAt(i);
            let zj = str[i];
            //单字节加1 
            if ((c >= 0x0001 && c <= 0x007e) || (0xff60 <= c && c <= 0xff9f)) {
                len++;
            }
            else {
                len += 2;
            }
            if (len < showlen) {
                showstr += zj;
            } else {
                showstr += "..."
                break;
            }
        }
        return showstr;
    }

    /**
     * 获取富文本截取正常文字数组
     * @param str 
     * @returns 
     */
    getRichTextStrList(str: string): string[] {
        let lists = str.replace(/<.+?\/?>/g, '').split('');
        return lists;
    }

    /**
     * 获取富文本截取正常文字
     * @param str 
     * @returns 
     */
    getRichTextStr(str: string): string {
        let list = this.getRichTextStrList(str);
        let t_str = "";
        for (let i = 0; i < list.length; i++) {
            t_str += list[i];
        }
        return t_str;
    }

    /**
     * 字符串是否中文
     * @param str 
     * @returns 
     */
    getstrZhongWen(str: string) {
        let pattern = new RegExp("[\u4E00-\u9FA5]+");
        if (pattern.test(str)) {
            return true;
        } else {
            return false;
        }
    }

    /**
     * 字符串是否英文
     * @param str 
     * @returns 
     */
    getstrYingwen(str: string) {
        var pattern = new RegExp("[A-Za-z]+");
        if (pattern.test(str)) {
            return true;
        } else {
            return false;
        }
    }

    /**
     * 字符串是否数字
     * @param str 
     * @returns 
     */
    getstrNumber(str: string) {
        var pattern = new RegExp("[0-9]+");
        if (pattern.test(str)) {
            return true;
        } else {
            return false;
        }
    }

    /**
     * 字符串是否数字(云子正版)
     * @param str 
     * @returns 
     */
    getstrNumber_yunzi(str: string) {
        return !isNaN(parseFloat(str)) && isFinite(Number(str));
    }

    /**
     * 去空格
     *
     * @param str 截取的字符串
     * @return 截取后的字符串
     */
    qukongge(str: string): string {
        if (str == null) {
            return "";
        }
        return str.replace(/\s+/g, "");
    }

    /**
     * 去换行
     * @param str 截取的字符串
     * @return 截取后的字符串
     */
    quhuanhang(str: string): string {
        str = str.replace(/<\/?.+?>/g, "");
        str = str.replace(/[\r\n]/g, "");
        return str;
    }

    /**
     * 获取位面文案显示
     */
    getweimianStr(vals: string[]) {
        let str = "";
        let tmdata: string[] = vals;

        for (let i = 0; i < tmdata.length; i++) {
            let fh = "";
            if (i > 0) {
                if (tmdata.length == 2) {
                    fh = ""
                } else {
                    fh = "..."
                }
            } else {
                if (tmdata.length == 1) {
                    fh = ""
                } else {
                    fh = ","
                }
            }
            str += `${(tmdata[i])}${fh}`;
            if (i == 1) {
                break;
            }
        }
        return str;
    }

}

/**
 * 常用时间
 */
export class UtilTime {
    /**
     * @method 将数字时间转为格式化时间
     * @param t   待转化的时间
     * @param isHour true-> 00:59:59, false-> 59:59
     */
    // timeToStamp(t: number, isHour: boolean = true): string {
    //     let hour = Math.floor(t / 3600);
    //     let shour = hour < 10 ? ("0" + hour) : ("" + hour);
    //     let min = Math.floor((t % 3600) / 60);
    //     let smin = min < 10 ? ("0" + min) : ("" + min);
    //     let sec = Math.floor(t % 60);
    //     let ssec = sec < 10 ? ("0" + sec) : ("" + sec);
    //     if (hour <= 0) {
    //         return (isHour ? shour + ":" : "") + smin + ":" + ssec;
    //     }
    //     return shour + ":" + smin + ":" + ssec;
    // }
    timeToStamp(t: number, isHour: boolean = true): string {
        let day = Math.floor(t / (24 * 3600));
        let hour = Math.floor((t % (24 * 3600)) / 3600);
        let min = Math.ceil((t % 3600) / 60);
        if (min == 60) {
            min = 0;
            hour++;
        }
        if (hour == 24) {
            hour = 0;
            day++;
        }
        if (day >= 1) {
            return `${day}天${hour}小时`;
        } else {
            return `${hour}小时${min}分`;
        }

    }

    timeToStampDay(t: number): string {
        let day = Math.floor(t / (24 * 3600));
        let hour = Math.floor((t % (24 * 3600)) / 3600);
        let shour = hour < 10 ? ("0" + hour) : ("" + hour);
        let min = Math.floor((t % 3600) / 60);
        let smin = min < 10 ? ("0" + min) : ("" + min);
        let sec = Math.floor(t % 60);
        let ssec = sec < 10 ? ("0" + sec) : ("" + sec);
        let stamp: String = "";
        if (day > 0) {
            stamp += day + "天 ";
        }
        return stamp + shour + ":" + smin + ":" + ssec;
    }

    timeToStampDay2(t: number): string {
        const { day, hour, min } = this.normalizeDayHourMinuteCeil(t);
        if (day >= 1) {
            return `${day}天${hour}小时`;
        }
        return `${hour}小时${min}分`;
    }

    formatTimeToHHMMSS(t: number): string {
        const { day, hour, min } = this.normalizeDayHourMinuteCeil(t);
        if (day >= 1) {
            return `${day}天${hour}小时`;
        }
        return `${hour}小时${min}分`;
    }

    /**
     * 将秒数拆成天/时/分；分钟对不足 1 分钟部分向上取整，并处理 60 分进位到小时、24 时进位到天。
     */
    private normalizeDayHourMinuteCeil(t: number): { day: number; hour: number; min: number } {
        let day = Math.floor(t / (24 * 3600));
        let rem = t % (24 * 3600);
        let hour = Math.floor(rem / 3600);
        let min = Math.ceil((rem % 3600) / 60);
        if (min >= 60) {
            hour += 1;
            min = 0;
        }
        if (hour >= 24) {
            day += Math.floor(hour / 24);
            hour = hour % 24;
        }
        return { day, hour, min };
    }

    timeToStampDay3(t: number): string {
        let day = Math.floor(t / (24 * 3600));
        let hour = Math.floor((t % (24 * 3600)) / 3600);
        let min = Math.floor((t % 3600) / 60);
        let sec = Math.floor(t % 60);
        let stamp: string = "";
        if (day > 0) {
            stamp += day + "天";
        }
        if (hour > 0) {
            stamp += hour + "时";
        }
        if (min > 0) {
            stamp += min + "分";
        }
        if (sec > 0) {
            stamp += sec + "秒";
        }
        return stamp;
    }

    /**
     * @method 计算两个日期时间相隔的天数 2019-09-10 23:59:00 - 2019-09-11 00:00:00 隔一天 
     * @param {number} oldUTC 
     * @param {number} newUTC 
    */
    dayDiff(oldUTC: number, newUTC: number): number {
        var old = new Date(oldUTC);
        var now = new Date(newUTC);

        return this.dayDiff2(old, now)
    }

    /**
     * @method 计算两个日期时间相隔的天数 2019-09-10 23:59:00 - 2019-09-11 00:00:00 隔一天 
     * @param {Date} date1 
     * @param {Date} date2 
    */
    dayDiff2(date1: Date, date2: Date): number {
        var month1 = date1.getMonth() + 1;
        var day1 = date1.getDate();
        var year1 = date1.getFullYear();

        var month2 = date2.getMonth() + 1;
        var day2 = date2.getDate();
        var year2 = date2.getFullYear();

        var dif = ((Date.parse(month2 + '/' + day2 + '/' + year2) - Date.parse(month1 + '/' + day1 + '/' + year1)) / 86400000);
        if (dif < 0) {
            return -1;
        }

        return parseInt(dif.toString());
    }

    /**
     * @method 简单获取两个时间间隔天数。不按日期计算
     * @param {number} oldUTCTime    
     * @param {number} newUTCTime 
    */
    timeDayDiff(oldUTCTime: number, newUTCTime: number): number {
        /*获取之间的天数*/
        var getd = Math.floor((newUTCTime - oldUTCTime) / (3600 * 24 * 1000));
        if (getd < 0) {
            return;
        }
        return getd;
    }

    /**
     * @method 计算经过一段时间后倒计时还剩多少时间
     * @param {number} oldTime 上一个恢复时间
     * @param {number} intervalTime 需要恢复的时间间隔
    */
    surplusTime(oldTime: number, intervalTime: number): number {
        let curTime = new Date().getTime();
        let goTime = (curTime - oldTime) / 1000;
        let ltime = intervalTime - goTime;
        return ltime;
    }

    /**
     * @method 返回之前一个函数到当前时间的间隔秒数
     * @param {number} oldtime 之前的时间
    */
    intervalNowTime(oldtime: number | Date): number {
        let curTime = new Date().getTime();
        let oldtimeUTC = 0;
        if (oldtime instanceof Date) {
            oldtimeUTC = oldtime.getTime();
        } else {
            oldtimeUTC = oldtime;
        }
        return (curTime - oldtimeUTC) / 1000;
    }

    rnd(seed) {
        seed = (seed * 9301 + 49297) % 233280; //为何使用这三个数?
        return seed / (233280.0);
    }

    seedRandom(rand: number, seed?: number) {
        if (!seed) {
            let today = new Date();
            seed = today.getTime();
        }
        return Math.ceil(this.rnd(seed) * rand);
    }

    /**
      * 判定两个时间是否是同一天
      * @param timestamp1 
      * @param timestamp2 
      * @returns 
      */
    public isSameDate(timestamp1: number, timestamp2: number): boolean {
        let date1 = new Date(timestamp1);
        let date2 = new Date(timestamp2);
        return date1.getFullYear() == date2.getFullYear()
            && date1.getMonth() == date2.getMonth()
            && date1.getDate() == date2.getDate();
    }

    /**
     * 获取以后的天数
     * @param num 天数
     *  @param bool 按照秒计算还是天计算
     */
    getYIhouTime(num: number = 1, bool = true): number {
        if (num <= 0) {
            return 0
        } else {
            let timeval = 0;
            if (bool) {
                timeval = 24 * 60 * 60 * 1000 * num;
            } else {
                timeval = 1000 * num;
            }
            let remainTime = new Date(new Date().toLocaleDateString()).getTime() + timeval//(+new Date((new Date().toLocaleString().split(' ')[0]) + ' 00:00:00')) + timeval;
            return remainTime;
        }
    }

    /**
     * 获取本周当前天数
     */
    getTimeDay(): number {
        let curtime = new Date(Date.now());
        let zhou = curtime.getDay();
        if (zhou == 0) {
            zhou = 7;
        }
        let xc = 7 - zhou + 1;
        return xc;
    }

    logCurTime(): string {
        let _now = Date.now();
        return this.timeToStr(_now);
    }

    timeToStr(time: number) {
        let date = new Date(time);
        var year = date.getFullYear(); // 获取年份
        var month = (date.getMonth() + 1).toString().padStart(2, '0'); // 获取月份并补零
        var day = date.getDate().toString().padStart(2, '0'); // 获取日期并补零
        return year.toString() + month + day + "_" + date.getHours().toString().padStart(2, '0') + ":" + date.getMinutes().toString().padStart(2, '0') + ":" + date.getSeconds().toString().padStart(2, '0') + ":" + date.getMilliseconds();;
    }

    timeToStr2(time: number): string {
        let date = new Date(time);
        var year = date.getFullYear(); // 获取年份
        var month = (date.getMonth() + 1).toString().padStart(2, '0'); // 获取月份并补零
        var day = date.getDate().toString().padStart(2, '0'); // 获取日期并补零
        return `${year.toString()}/${month}/${day}`;
    }

    /**
     * 获取对应剩余时间显示
     */
    getshenyuTimeShow(time: number): string {
        let nowtime = Date.now();
        let xcval = this.dayDiff(nowtime, time);
        if (xcval < 1) {
            let xctime = Math.floor(((time - nowtime) / 1000) / 3600);
            if (xctime < 1) {
                xctime = 1
            }
            return `剩余${xctime}小时`;
        } else {
            return `剩余${xcval}天`;
        }
    }

    timeToStampDay_Day(t: number): string {
        let _data = this.timeToStampDay_Day2(t);
        return _data[0] + _data[1];
    }

    timeToStampDay_Day2(t: number): string[] {
        let day = Math.floor(t / (24 * 3600));
        let hour = Math.floor((t % (24 * 3600)) / 3600);
        let shour = "" + hour;
        let min = Math.floor((t % 3600) / 60);
        let smin = ("" + min);
        let stamp: string[] = [];
        if (day > 0) {
            stamp.push(`${day}天`);
        } else {
            if (hour > 0) {
                stamp.push(`${hour}小时`);
            } else {
                stamp.push(`${min}分钟`);
            }
            /*else if (min > 0) {
                stamp = smin + "分钟";
            } else {
                stamp = "1分钟";
            }*/
        }
        return stamp;
    }

    /**
     * 获取申请时间显示
     * @param time 
     */
    public getShenQingTimeShow(time: number): string {
        let curtime = Date.now();
        let cytime = time * 1000;
        let xcday = UtilTool.Time.dayDiff(cytime, curtime);
        let _showdata = "";
        // if (xcday >= 30) {
        //     _showdata = "一个月前"
        // } else 
        if (xcday >= 3) {
            _showdata = "3天前"
        } else if (xcday >= 1) {
            _showdata = "1天前"
        } else {  //今天
            let date = new Date(cytime);
            _showdata = date.getHours().toString().padStart(2, '0') + ":" + date.getMinutes().toString().padStart(2, '0')
        }
        return _showdata;
    }

    /**
     * 获取当前时间某个时间点
     * @param _hours 
     * @param _minutes 
     * @param _seconds 
     */
    public getCurTimeMoGeTime(_hours: number = -1, _minutes: number = -1, _seconds: number = -1): number {
        let now: Date = new Date();
        let year = now.getFullYear();
        let month = now.getMonth(); // 注意月份是从0开始的，所以10月是9
        let day = now.getDay();
        let hours = _hours < 0 ? now.getHours() : _hours;
        let minutes = _minutes < 0 ? now.getMinutes() : _minutes;
        let seconds = _seconds < 0 ? now.getSeconds() : _seconds;
        let targetDate: Date = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes, seconds);

        let diff = targetDate.getTime() - now.getTime();
        const hoursDiff = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutesDiff = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const secondsDiff = Math.floor((diff % (1000 * 60)) / 1000);

        return hoursDiff * 60 * 60 + minutesDiff * 60 + secondsDiff;
    }

    /**
     * 获取当前时间某个时间点
     * @param _hours 
     * @param _minutes 
     * @param _seconds 
     */
    public getCurTimeMoGeTime2(_year: number = -1, _month: number = -1, _day: number = -1, _hours: number = -1, _minutes: number = -1, _seconds: number = -1): number {
        let now: Date = new Date();
        let year = _year < 0 ? now.getFullYear() : _year;
        let month = _month < 0 ? now.getMonth() : _month; // 注意月份是从0开始的，所以10月是9
        let day = _day < 0 ? now.getMonth() : _day;
        let hours = _hours < 0 ? now.getHours() : _hours;
        let minutes = _minutes < 0 ? now.getMinutes() : _minutes;
        let seconds = _seconds < 0 ? now.getSeconds() : _seconds;
        let targetDate: Date = new Date(year, month, now.getDate(), hours, minutes, seconds);

        let diff = targetDate.getTime() - now.getTime();
        const hoursDiff = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutesDiff = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const secondsDiff = Math.floor((diff % (1000 * 60)) / 1000);

        return hoursDiff * 60 * 60 + minutesDiff * 60 + secondsDiff;
    }
}

/**
 * 常用数组
 */
export class UtilArray {
    /**
     * @method 数组遍历
     * @param arr  数组
     * @param fun 遍历函数
     */
    map<T>(arr: T[], fun?: (value: T, index: number) => void) {
        if (arr != null) {
            for (let i = 0; i < arr.length; i++) {
                fun && fun(arr[i], i);
            }
        }
    }

    /**
     * @method 打乱数组
     * @param {Array} arr 数组
    */
    randomArray<T>(arr: T[]) {
        if (arr === null) return;
        let r = [-1, 0, 1];
        arr.sort(function (a, b) {
            let idx = Math.round(Math.random() * 2 + 0)
            return r[idx];
        });
    }

    // 移除数组内满足条件的项目
    remove<T>(arr: T[], fun?: (value: T) => boolean) {
        if (arr === null) return;
        let index = 0;
        for (let value of arr) {
            if (fun && fun(value)) {
                arr.splice(index, 1);
            }
            index++;
        }
    }

    /**
     * @method 删除重复的元素
     * @param arr 
     * @param compareFun 重复对比函数
    */
    unique<T>(arr: T[], compareFun?: (a: T, b: T) => boolean): boolean {
        const compare = compareFun || function (a: T, b: T) {
            if (a == b) {
                return true;
            }
            return false;
        };

        for (var i = 0; i < arr.length; i++) {
            for (var j = i + 1; j < arr.length; j++) {
                if (compare(arr[i], arr[j])) {
                    arr.splice(j, 1);
                    j--;
                }
            }
        }
        return true;
    }

    /**
     * 分裂二维数组
     * @param list 
     * @param val 
     */
    fenlieerweiList<T>(list: T[], val: number = 1): T[][] {
        let newlist: T[][] = [];
        let index = -1;
        for (let i = 0; i < list.length; i++) {
            if (i % val == 0) {
                index++;
                newlist[index] = [];
            }
            newlist[index].push(list[i]);
        }
        return newlist;
    }

    // /**
    //  * 分裂二维数组(获取对应显示的数据)
    //  * @param list 
    //  * @param val 
    //  */
    // fenlieerweiList_showitemlist(list: unknown[], val: number, _gaodu: number): TongMengRoleItemData[] {
    //     let _data = [];
    //     if (val == 1) {
    //         _data = list;
    //     } else {
    //         _data = this.fenlieerweiList(list, val);
    //     }

    //     let _itemdata = [];
    //     for (let i = 0; i < _data.length; i++) {
    //         let _newdata: TongMengRoleItemData = {
    //             id: i,
    //             dataid: _data[i],
    //             gaodu: _gaodu
    //         }
    //         _itemdata.push(_newdata);
    //     }
    //     return _itemdata;
    // }

    /**
     * 获取对应得塔形数据
     * @param list 
     * @param taxinglist 
     */
    getTaXingList<T>(list: T[], taxinglist: number[]): T[][] {
        let itemdata = [];
        let _list = [];
        let addid = 0;
        let showid = 0;
        for (let i = 0; i < list.length; i++) {
            _list.push(list[i]);
            addid++;
            let bjdata = taxinglist[showid];
            if (addid >= bjdata) {
                itemdata.push(_list);
                addid = 0
                _list = [];
                if (showid < taxinglist.length - 1) {
                    showid++;
                }
            } else if (i == list.length - 1) {
                itemdata.push(_list);
            }
        }
        return itemdata;
    }
}

/**
 * 常用对象
 */
export class UtilObject {
    // 合并对象
    merge(obj: Object, src: Object) {
        if (!obj || !src) return;
        for (const key in src) {
            if ({}.hasOwnProperty.call(src, key)) {
                obj[key] = src[key];
            }
        }
    }

    /**
    * @method cloneDeep 深拷贝
    * @param obj
    */
    cloneDeep(obj) {
        let copy;

        // Handle the 3 simple types, and null or undefined
        if (null == obj || "object" != typeof obj) return obj;

        // Handle Date
        if (obj instanceof Date) {
            copy = new Date();
            copy.setTime(obj.getTime());
            return copy;
        }

        // Handle Array
        if (obj instanceof Array) {
            copy = [];
            for (let i = 0, len = obj.length; i < len; i++) {
                copy[i] = this.cloneDeep(obj[i]);
            }
            return copy;
        }

        // Handle Object
        if (obj instanceof Object) {
            copy = {};
            for (let attr in obj) {
                if (obj.hasOwnProperty(attr)) copy[attr] = this.cloneDeep(obj[attr]);
            }
            return copy;
        }

        throw new Error("Unable to copy obj! Its type isn't supported.");
    }

    /**
     * 拷贝对象
     * @return {object}  newObj  拷贝后新对象  
    */
    copyObject(obj) {
        if (obj === null) return null
        if (typeof obj !== 'object') return obj;
        if (obj.constructor === Date) return new Date(obj);
        if (obj.constructor === RegExp) return new RegExp(obj);
        var newObj = new obj.constructor();  //保持继承链
        for (var key in obj) {
            if (obj.hasOwnProperty(key)) {   //不遍历其原型链上的属性
                var val = obj[key];
                newObj[key] = typeof val === 'object' ? arguments.callee(val) : val; // 使用arguments.callee解除与函数名的耦合
            }
        }
        return newObj;
    }

    /**
     * //拷贝简单对象
     * @param {object}  srcObj  源对象
     * @param {object}  desObj  目标对象 
     * 
     * @return {object} desObj 拷贝后新对象
    */
    copyObject2(srcObj, desObj) {
        var desObj = desObj || {}; //最初的时候给它一个初始值=它自己或者是一个json
        for (var name in srcObj) {
            if (typeof srcObj[name] === "object") { //先判断一下obj[name]是不是一个对象
                desObj[name] = (srcObj[name].constructor === Array) ? [] : {}; //我们让要复制的对象的name项=数组或者是json
                this.copyObject2(srcObj[name], desObj[name]); //然后来无限调用函数自己 递归思想
            } else {
                desObj[name] = srcObj[name];  //如果不是对象，直接等于即可，不会发生引用。
            }
        }
        return desObj; //然后在把复制好的对象给return出去
    }

    /**
     * 原生继承
     * 用法
     * 父类 father
     * function father(){}
     * father.prototype = {run: function(){}}
     * father.prototype.construct = father;
     * son(子类) 继承father
     * let son = objecth.extends(father);
    */
    extend(Child, Parent) {
        var F = function () { };
        F.prototype = Parent.prototype;
        Child.prototype = new F();
        Child.prototype.constructor = Child;
        Child.uber = Parent.prototype;
    }

    deepClone(obj, hash = new WeakMap()) {
        if (obj === null) return null;
        if (typeof obj !== 'object') return obj;
        if (hash.has(obj)) return hash.get(obj);

        let handler = {
            get(target, prop, receiver) {
                if (prop in target) {
                    return Reflect.get(target, prop, receiver);
                } else if (typeof prop === 'symbol' && prop in Object.getOwnPropertySymbols(target)) {
                    return Reflect.get(target, prop, receiver);
                }
                let cloneObj = new target.constructor();
                hash.set(target, cloneObj);
                return this.deepClone(target[prop], hash);
            }
        };

        let cloneObj = new Proxy(obj, handler);
        return cloneObj;
    }

    // inherit = function(function () {
    //     var F = function () { };
    //     return function (Child, Parent) {
    //         F.prototype = Parent.prototype;
    //         Child.prototype = new F();
    //         Child.prototype.constructor = Child;
    //         Child.uber = Parent.prototype;
    //     };
    // }
    // )();

    /**
     * 动画_摇晃
     */
    tweenAni_yaohuang(node: Node) {
        let time: number = 0.1;
        let jiaodu: number = 30;
        let quan: number = 5;
        let yctime: number = 5;
        tween(node).to(time, { angle: jiaodu }).to(time, { angle: -jiaodu }).union().repeat(quan).to(time, { angle: 0 }).delay(yctime).union().repeatForever().start();
    }

    /**
     * 动画_浮动
     */
    tweenAni_fudong(node: Node, initY: number, time: number, gaodu: number) {
        let pos_y = initY
        tween(node).to(time, { position: v3(node.position.x, pos_y + gaodu) }, { easing: "linear" }).to(time, { position: v3(node.position.x, pos_y - gaodu) }, { easing: "linear" }).union().repeatForever().start();
    }

    /**
     * 动画_大小
     */
    tweenAni_daxiao(node: Node, overcb: Function = null) {
        let time: number = 0.25;
        let big = v3(1.2, 1.2, 0);
        tween(node).to(time, { scale: big }).to(time, { scale: Vec3.ONE }).union().call(() => {
            overcb && overcb();
        }).start();
    }

    /**
     * 获取枚举整形列表
     * @param enumlist 
     * @param tclist 排除的列表
     */
    getEnumNumberList(enumlist: Record<string, string | number>, tclist: number[] = []): number[] {
        let types: number[] = [];
        let tg: boolean = false;
        for (const key in enumlist) {
            let val = Number(enumlist[key]);
            tg = false;
            for (let i = 0; i < tclist.length; i++) {
                if (val == tclist[i]) {
                    tg = true;
                    break;
                }
            }
            if (tg) {
                continue;
            }
            if (!Number.isNaN(val)) {
                types.push(val);
            }
        }
        return types;
    }

    /**对象,深拷贝（支持云哥正版） */
    S_copyObject<T>(data: T): T {
        return JSON.parse(JSON.stringify(data)) as T;
    }

    /**对象,浅拷贝（支持云哥正版） */
    Q_copyObject<T extends object>(data: T): T {
        return { ...data }
    }

    /**
     * scorllView指定id滚动到对应位置
     * @param view 滚动器
     * @param id 指定id
     * @param time 规定时间
     * @param one_val 一个节点的高度（宽度）
     * @param jg_val 两个节点间的间隔
     * @param showtype 计算显示类型（0包含显示区域大小 1显示区域的一半，2不需要计算显示区域）
     * @param isshu 是否垂直滚动
     * @param isfx 是否反向
     */
    scrollViewToindex(view: ScrollView, id: number, time: number, one_val: number, jg_val: number, showtype: number = 0, isshu: boolean = true, isfx: boolean = false) {
        let nodeNum = view.content.children.length;
        let one_H: number = one_val;
        let jg_H: number = jg_val;
        let show_H: number = view.view.height / 2;
        if (!isshu) {
            show_H = view.view.width / 2;
        }
        let type_H = showtype == 0 ? show_H * 2 : showtype == 1 ? show_H : 0;

        let zong_H: number = one_H * nodeNum + (nodeNum - 1) * jg_H - type_H;
        let pos_H = id * one_H - show_H + (id - 1) * jg_H;

        let bfb = UtilTool.Math.getBfbXiaoshu(pos_H, zong_H, 0)

        if (bfb < 0) {
            bfb = 0
        } else if (bfb > 1) {
            bfb = 1
        }
        if (isfx) {
            bfb = 1 - bfb;
        }
        // console.log("云子，id:" + id + ",nodeNum:" + nodeNum + ",show_H：" + show_H + ",zong_H:" + zong_H + ",one_H:" + one_H + ",pos_H:" + pos_H + ",bfb:" + bfb);
        if (isshu) {
            view.scrollToPercentVertical(bfb, time);
        } else {
            view.scrollToPercentHorizontal(bfb, time, true);
        }
    }
}


/**
 * 定时器
 */
export class UtilSchedule {
    private _onceList = {};
    private _intervalList = {};

    once(cb, interval) {
        let id = setTimeout(cb, interval);
        this._onceList[id] = id;
        return id;
    }

    stopOnce(id) {
        clearTimeout(id);
    }

    stopAllOnce() {
        for (let key in this._onceList) {
            this._onceList[key] && clearTimeout(this._onceList[key]);
        }
    }

    interval(cb, interval) {
        let id = setInterval(cb, interval);
        this._intervalList[id] = id;
        return id;
    }

    stopInterval(id) {
        for (let key in this._intervalList) {
            if (this._intervalList[key]) {
                clearInterval(this._intervalList[key]);
            }
        }
        this._intervalList = {};
    }

    stopAllInterval() {
        for (let key in this._intervalList) {
            clearInterval(this._intervalList[key]);
        }
        this._intervalList = {};
    }

    /**
     * 异步定时处理
     * @param cb 房里里面需要有个处理回调
     * @returns 
     */
    async playYiBuCallBack(cb: Function) {
        return new Promise((resolve, reject) => {
            cb(() => {
                resolve(null);
            });
        })
    }
}

// new  构造函数来模拟一个类

// 初始化的[0, 0, 0, 0, 0, 0, 9] --> 9 000 000 000 000 000 000 // [0, 999]
function _adjust_bit_value(bit_array) {
    for (var i = 0; i < bit_array.length; i++) {
        while (bit_array[i] >= 1000) {
            bit_array[i] -= 1000;
            if (i + 1 >= bit_array.length) {
                this.value_set.push(0);
            }
            bit_array[i + 1] = bit_array[i + 1] + 1;
        }
    }
}

function large_number(value_array) {
    this.value_set = value_array;
    _adjust_bit_value(this.value_set);
}

// 当前的对对象 + rhs 赋值给当前这个对下岗
large_number.prototype.large_add = function (rhs) {
    while (this.value_set.length < rhs.value_set.length) {
        this.value_set.push(0);
    }

    for (var i = 0; i < rhs.value_set.length; i++) {
        this.value_set[i] = this.value_set[i] + rhs.value_set[i];
    }

    _adjust_bit_value(this.value_set);
}

function _format_num(num) {
    if (num < 10) {
        return "00" + num;
    }
    else if (num < 100) {
        return "0" + num;
    }
    else {
        return "" + num;
    }
}

large_number.prototype.format_string = function () {
    var str_num = "" + this.value_set[this.value_set.length - 1];
    for (var i = this.value_set.length - 2; i >= 0; i--) {
        str_num = str_num + " " + _format_num(this.value_set[i])
    }

    return str_num
}

// test
/*var num1 = new large_number([0, 0, 0, 0, 0, 0, 9]);
var num2 = new large_number([0, 0, 0, 0, 0, 0, 8]);
num1.large_add(num2);
var num_str = num1.format_string();
//console.log(num_str);*/
// end

const UtilTool = {
    Math: new UtilMath(),
    String: new UtilString(),
    Time: new UtilTime(),
    Array: new UtilArray(),
    Object: new UtilObject(),
    Schedule: new UtilSchedule(),
    LargeNum: large_number
};
export default UtilTool;
