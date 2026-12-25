import { _decorator } from 'cc';
import BaseModel from 'db://assets/script/Base/BaseModel';
export class PiPeiModel extends BaseModel {
    /**名称列表 */
    private nameList: string[] = [
        "张伟",
        "王芳",
        "李娜",
        "刘洋",
        "陈静",
        "杨帆",
        "赵磊",
        "黄敏",
        "周杰",
        "吴雨"
    ];

    /**
     * 获取名称
     * @param index 1-10
     * @returns 对应名称
     */
    public getName(index: number): string {
        return this.nameList[index - 1];
    }
}