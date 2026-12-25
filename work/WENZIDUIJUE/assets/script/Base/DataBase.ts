import { sys } from "cc";

export default class DataBase {
    private _saveKey: string;
    private _delaytime: number = 0;
    public saveDelay: number = 5000;
    constructor(saveKey: string) {
        this._saveKey = saveKey;
        console.log("当前本地保存的的key:" + this._saveKey);

    }


    setsaveKey(saveKey: string) {
        this._saveKey = saveKey;
        console.log("当前本地保存的的key:" + this._saveKey);
    }

    /**
     * 读取数据
     */
    public decode(json?) {
        if (!json) json = sys.localStorage.getItem(this._saveKey);
        if (json) {
            json = JSON.parse(json)
            for (var key in json) {
                this[key] = json[key];
            }
        };
    }

    /**
     * 获取本地数据
     */
    public getCode(): string {
        let json = sys.localStorage.getItem(this._saveKey);
        if (!json) {
            json = "";
        }
        return json;
    }

    public get te(): number {
        return 1;
    }


    /**
     * 转化
     */
    public encode(): Record<string, unknown> {
        var data: Record<string, unknown> = {};

        var user = JSON.parse(JSON.stringify(this)) as Record<string, unknown>;
        for (var key in user) {
            if (key == "_saveKey" || key == "saveDelay" || key == "_delaytime" || key == "instance" || key == "yjyaoqing") continue;
            data[key] = user[key];
        }
        return data;
    }

    /**
     * 延时保存
     */
    public delaySave() {
        if (this._delaytime == 0) {
            this._delaytime = setTimeout(this.save.bind(this), this.saveDelay);
        }
    }

    // private jltime: number = 0;
    // private cdtime: number = 500;

    /**
     * 保存
     */
    public save() {
        this._delaytime = 0;
        let data = this.encode();
        sys.localStorage.setItem(this._saveKey, JSON.stringify(data));
    }

    public shangbaoFuData() {
        // let data = this.encode();
        // this.jltime = Date.now();
        // Global.http.savePlayerInfo(data, (data) => {
        //     // //console.log('庶几乎',data)
        //     Global.timesTamp = Math.abs(data.sTime - Math.floor((new Date().getTime()) / 1000))
        // });
    }

    /**
     * 全部清除
     */
    public clear() {
        sys.localStorage.clear()
    }

    /**
     * 清除一个
     */
    public removeItem() {
        sys.localStorage.removeItem(this._saveKey)
    }
}