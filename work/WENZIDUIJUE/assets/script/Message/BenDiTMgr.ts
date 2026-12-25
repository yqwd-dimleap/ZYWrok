import DataBase from "../Base/DataBase";


const keys = "QYWD_WZDJ_ZY";
export default class BenDiTMgr extends DataBase {
    // 单例
    private static _instance: BenDiTMgr;
    public static get instance() {
        if (!this._instance) {
            this._instance = new BenDiTMgr(keys);
            // this._instance.decode()
        }
        return this._instance;
    }
    /**今天日期 */
    public Data: number = 0;
    /**音乐是否开启 2是1否 */
    private musicid: number = 2;
    /**音效是否开启 2是1否 */
    private effectid: number = 2;
    
    /**音乐大小 */
    private musicid_size: number = 1;
    /**音效大小 */
    private effectid_size: number = 1;

    clear() {

    }

    clearData() {
        BenDiTMgr._instance = null;
    }

    setmusic(id: number) {
        this.musicid = id;
        this.save();
    }

    getmusic(): number {
        return this.musicid;
    }

    seteffect(id: number) {
        this.effectid = id;
        this.save();
    }

    geteffect(): number {
        return this.effectid;
    }

    setmusic_size(id: number) {
        this.musicid_size = id;
        this.save();
    }

    getmusic_size(): number {
        return this.musicid_size;
    }

    seteffect_size(id: number) {
        this.effectid_size = id;
        this.save();
    }

    geteffect_size(): number {
        return this.effectid_size;
    }
}
