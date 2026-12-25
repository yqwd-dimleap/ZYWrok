
export default class BaseModel {
    private static _self: Map<Function, BaseModel> = new Map();
    public static Self<T extends BaseModel>(this: new () => T): T {
        const ctor = this as unknown as Function;
        
        if (!BaseModel._self.has(ctor)) {
            // new this() 会根据调用者动态创建 GameModel 或 UserModel 等
            const instance = new this();
            BaseModel._self.set(ctor, instance);
        }
        
        return BaseModel._self.get(ctor) as T;
    }
}


