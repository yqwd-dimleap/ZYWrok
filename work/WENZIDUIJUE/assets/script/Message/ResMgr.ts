import { Asset, AssetManager, assetManager, AudioClip, Camera, director, dragonBones, find, game, ImageAsset, isValid, JsonAsset, Material, Node, Prefab, Rect, RenderTexture, resources, sp, Sprite, SpriteAtlas, SpriteFrame, TextAsset, Texture2D, TiledMap, TiledMapAsset, UITransform } from "cc";
/**分包加载类型 */
export enum BundleType {
    /**登录（主体为登录模块） */
    Login = "login",
    /**分包1(主体为大厅模块) */
    fenbao1 = "fenbao1",
    /**分包2 （主体为游戏内模块）*/
    fenbao2 = "fenbao2",
    /**分包3 */
    fenbao3 = "fenbao3",
    /**分包4 */
    fenbao4 = "fenbao4",
}

export default class ResMgr {

    // static curPre_hall: string[] = [];
    // static curPre_yc: string[] = [];
    // static curPreObj_yc: string[] = [];
    // static curPreObj_remote: string[] = [];
    // static curPre_tongyong: string[] = [];
    // static curPre_fenbao7: string[] = [];
    // static bendipro: string[] = [];
    /**当前加载的分包列表 */
    static curFBlist: BundleData[] = [];

    /**初始化数据 */
    public static initData() {
        ResMgr.curFBlist = [];
    }
    /**
     * 获取分包路径
     * @param key 
     * @returns 
     */
    private static getBundleData(key: string): AssetManager.Bundle | null {
        let _data: AssetManager.Bundle | null = null;
        for (let i = 0; i < ResMgr.curFBlist.length; i++) {
            if (ResMgr.curFBlist[i].key == key) {
                _data = ResMgr.curFBlist[i].bundle;
                continue;
            }
        }
        return _data;
    }

    /**
     * 添加分包路径
     * @param key 
     * @param bundle 
     */
    private static addBundleData(key: string, bundle: AssetManager.Bundle) {
        if (ResMgr.curFBlist.indexOf({ key, bundle }) < 0) {
            ResMgr.curFBlist.push({ key, bundle });
        }
    }

    /**
    * 加载预制体
    * @param url 
    * @param callback 
    */
    public static loadPrefab(url: string, callback: Function) {
        resources.load(url, Prefab, function (err, prefab) {
            if (!err) {
                if (callback != null) {
                    callback(true, prefab);
                }
            } else {
                if (callback != null) {
                    callback(false, null);
                }
            }
        });
    }

    /**
    * 加载json文本
    * @param url 
    * @param callback 
    */
    public static loadJson(url: string, callback: Function) {
        resources.load(url, JsonAsset, function (err, json) {
            if (!err) {
                if (callback != null) {
                    callback(true, json);
                }
            } else {
                if (callback != null) {
                    callback(false, json);
                }
            }
        });
    }

    /**
    * 加载json文本
    * @param url 
    * @param callback 
    */
    public static loadText(url: string, callback: Function) {
        resources.load(url, TextAsset, function (err, json) {
            // //////console.log('ERR',err)
            if (!err) {
                if (callback != null) {
                    callback(true, json);
                }
            } else {
                if (callback != null) {
                    callback(false, json);
                }
            }
        });
    }

    static captureNode: Node = null;

    /**
     * 截图
     * @param targetNode  截图目标节点，如果为null则表示截全屏
     * @returns 返回截屏图片的node
     */
    static screenShot(targetNode: Node = null) {
        //获取当前场景Camera
        let camera = director.getScene().getComponentInChildren(Camera);
        //创建新的texture
        let texture = new RenderTexture();
        texture.initialize({ width: game.canvas.width, height: game.canvas.height });
        //创建新的spriteFrame
        let spriteFrame = new SpriteFrame();
        if (targetNode == null) {
            spriteFrame.texture = texture;
        } else {
            let tf = targetNode.getComponent(UITransform);
            let nodeX = game.canvas.width / 2 + targetNode.position.x - tf.width / 2;
            let nodeY = game.canvas.height / 2 + targetNode.position.y - tf.height / 2;
            let nodeWidth = tf.width;
            let nodeHeight = tf.height;
            //只显示node部分的图片
            spriteFrame.rect = new Rect(nodeX, nodeY, nodeWidth, nodeHeight);
            spriteFrame.texture = texture;
        }
        //创建新的node
        if (!this.captureNode) {
            this.captureNode = new Node();
            this.captureNode.addComponent(Sprite);
        }
        let sprite = this.captureNode.getComponent(Sprite);

        sprite.spriteFrame = spriteFrame;
        //截图是反的，这里将截图scaleY取反，这样就是正的了
        //sprite.node.scaleY = -1;
        //手动渲染camera
        //camera.camera.clearColor = 0xffffffff;
        camera.targetTexture = texture;
        camera.camera.update();
        camera.targetTexture = null;

        return this.captureNode;
    }

    /**
     * 加载spine
     * @param url 
     * @param skt 
     * @param callback 
     */
    public static loadSpine(url: string, skt: sp.Skeleton, callback?: Function) {
        resources.load(url, sp.SkeletonData, function (err, spData) {
            if (!err) {
                if (skt != null) {
                    skt.skeletonData = spData;
                }
                if (callback != null) {
                    callback(true, spData);
                }
            } else {
                if (callback != null) {
                    callback(false, spData);
                }
                //////console.log("骨骼动画加载失败:", err);
            }
        });
    }

    /**
    * 加载dragon
    * @param url 
    * @param skt 
    * @param callback 
    */
    public static loadDragon(url: string, skt: dragonBones.ArmatureDisplay, callback?: Function) {
        resources.load(url, dragonBones.DragonBonesAsset, function (err, spData) {
            if (!err) {
                if (skt != null) {
                    skt.dragonAsset = spData;
                }
                if (callback != null) {
                    callback(spData);
                }
            }
        });
    }

    /**
     * 动态加载龙骨
     * @param animationDisplay  龙骨组件
     * @param path              龙骨地址
     * @param armatureName      Armature名称
     * @param newAnimation      Animation名称
     * @param completeCallback  动画播放完毕的回调
     * @param playTimes         播放次数 -1是根据龙骨文件 0五险循环 >0是播放次数
     * @param callback 
     */
    public static loadDragonBones(animationDisplay: dragonBones.ArmatureDisplay, path, newAnimation, completeCallback, playTimes = 1, callback?: Function) {  //动态加载龙骨
        resources.loadDir(path, function (err, assets) {
            if (err || assets.length <= 0) return;
            assets.forEach(asset => {
                if (asset instanceof dragonBones.DragonBonesAsset) {
                    animationDisplay.dragonAsset = asset;
                }
                if (asset instanceof dragonBones.DragonBonesAtlasAsset) {
                    animationDisplay.dragonAtlasAsset = asset;
                }
            });
            animationDisplay.armatureName = ''
            animationDisplay.armatureName = 'Armature';
            animationDisplay.playAnimation(newAnimation, playTimes);
            // if (completeCallback) animationDisplay.addEventListener(dragonBones.EventObject.COMPLETE, completeCallback);
            if (callback != null) {
                callback();
            }
        })
    }


    public static getSpineAttachment(skinName: string, callback?: Function) {
        if (!callback) {
            return;
        }
        // resources.load('spine/hero/sp_wuqi', sp.SkeletonData, function (err, spData) {
        //     if (!err) {
        //         let skeletonData = spData.getRuntimeData();
        //         let slotIndex = skeletonData.findSlotIndex('knife1');
        //         let skin = skeletonData.findSkin(skinName);
        //         let atta = skin.getAttachment(slotIndex, 'knife1');
        //         callback(atta);
        //     }
        // });
    }
    /**
     * 加载图集中的图片
     * @param url 
     * @param sub 
     * @param sp 
     * @param callback 
     */
    public static loadSpriteFrame(url: string, sub: string, sp: Sprite, callback?: Function) {
        const cachedAtlas = ResMgr.getCache<SpriteAtlas>(url);
        if (cachedAtlas) {
            var sf = cachedAtlas.getSpriteFrame(sub);
            sp.spriteFrame = sf;
            if (callback) {
                callback(sp.spriteFrame);
            }
        } else {
            resources.load(url, SpriteAtlas, function (err, atlas) {
                if (err || !sp || !sp.isValid) return;
                if (atlas) {
                    var sf = atlas.getSpriteFrame(sub);
                    if (sf) {
                        sp.spriteFrame = sf;
                        if (callback) {
                            callback(sp.spriteFrame);
                        }
                    }
                }
            }.bind(this));
        }
    }

    /**
     * 加载图片
     * @param url 
     * @param sp 
     * @param callback 
     */
    public static loadImage(url: string, sp: Sprite, callback?: Function) {
        resources.load(url + "/spriteFrame", SpriteFrame, function (err, lsp) {
            if (err || !lsp || !sp || !sp.isValid) return;
            sp.spriteFrame = lsp;
            if (callback) {
                callback(sp.spriteFrame);
            }
        }.bind(this));
    }

    /**
     * 加载图片
     * @param url 
     * @param sp 
     * @param callback 
     */
    public static loadImageArr(url: string, node: Node) {
        resources.load(url, SpriteFrame, function (err, lsp) {
            if (err || !lsp || !node) return;
            node.children.forEach(element => {
                element.getComponent(Sprite).spriteFrame = lsp;
            });
        }.bind(this));
    }

    /**
     * 加载Texture
     * @param url 
     * @param sp 
     * @param callback 
     */
    public static loadTexture(url: string, sp: SpriteFrame, callback?: (texture: Texture2D) => void) {
        resources.load(url, Texture2D, function (err, texture) {
            if (err || !texture || !sp || !sp.isValid) return;
            sp.texture = texture;
            if (callback) {
                callback(texture);
            }
        }.bind(this));
    }

    public static loadRes(url: string, completeCallback: (error: Error | null, resource: Asset) => void) {
        resources.load(url, completeCallback);
    }

    // public static fenbaoloadTypeRes(url: string, type: typeof Asset, completeCallback?: (isSuccess: boolean, resource: Asset) => void): void {
    //     let fenbaoUrl = ResMgr.getFenbaoName(url);
    //     let fenbaoUrl1 = ResMgr.getFenbaoScriptName(url);

    //     // if (fenbaoUrl1 == '' || assetManager.bundles.get(fenbaoUrl1)) {
    //     this.fenbaoLoad_new(url, type, fenbaoUrl, completeCallback);
    //     // } else {
    //     //     this.fenbaoLoadBundle(fenbaoUrl1, (issuccess, res) => {
    //     //         if (issuccess) {
    //     //             this.fenbaoLoad_new(url, type, fenbaoUrl, completeCallback);
    //     //         }
    //     //     });
    //     // }

    // }

    public static loadTypeRes(url: string, type: typeof Asset, completeCallback?: (error: Error | null, resource: Asset) => void): void {
        resources.load(url, type, completeCallback);
    }

    public static loadResArray(url: string[], progressCallback: (completedCount: number, totalCount: number, item: unknown) => void, completeCallback: ((error: Error | null, resource: Asset[]) => void) | null): void {
        resources.load(url, progressCallback, completeCallback);
    }


    public static loadResArrayTypes(assets: string[], progressCallback: (completedCount: number, totalCount: number, item: unknown) => void, completeCallback: ((error: Error | null, resource: Asset[]) => void) | null): void {
        assetManager.loadAny(assets, { bundle: 'resources' }, progressCallback, completeCallback);
    }


    // public static getRes(url: string, type?: Function): Asset | null {
    //     return loader.getRes(url, type);
    // }

    public static preloadResArray(url: string[], type: Array<typeof Asset>, completeCallback: (() => void) | null) {
        resources.load(url[0], type[0], () => {
            let u = url.indexOf(url[0]);
            url.splice(u, 1);
            let t = type.indexOf(type[0]);
            type.splice(t, 1);
            if (type.length > 1 && url.length > 1) {
                ResMgr.preloadResArray(url, type, completeCallback);
            } else {
                completeCallback();
            }
        });
    }

    private static _cache: Map<string, Asset> = new Map<string, Asset>();
    /**
     * 缓存资源，不释放，持有Asset引用
     * @param url 
     * @param type 
     */
    public static cacheRes(url: string, type: typeof Asset) {
        this.loadTypeRes(url, type, function (err, res) {
            if (err) return;
            this._cache.set(url, res);
        }.bind(this));
    }
    public static addCache(url: string, res: Asset) {
        this._cache.set(url, res);
    }
    public static getCache<T extends Asset>(url: string): T | undefined {
        return this._cache.get(url) as T | undefined;
    }

    public static loadAssetsArray(urlArray: string[], progressCallback: (completedCount: number, totalCount: number, item: unknown) => void, completeCallback: ((error: Error | null, resource: Asset[]) => void) | null): void {
        assetManager.loadAny(urlArray, { bundle: 'resources' }, progressCallback, completeCallback);
    }

    /**
     * 加载分包路径(传递对应的分包路径)
     * @param bunname 分包的bundle 
     * @param cb 成功回调
     */
    public static fenbaoLoadBundle(bunname: string, cb?: Function) {
        assetManager.loadBundle(bunname, (err, res) => {
            if (err) {
                cb && cb(false, null);
                console.error("分包路径加载失败,bunname", bunname, err);
            } else {
                ResMgr.addBundleData(bunname, res);
                cb && cb(true, res);
                console.log("分包路径加载成功,bunname:", bunname);
            };
        });
    }



    /**
     * 分包加载资源
     * @param url 资源路径 
     * @param type 资源类型
     * @param bunname 分包路径
     * @param cb 成功回调
     */
    public static async fenbaoLoad(url: string, type: typeof Asset, bunname: string, cb?: Function): Promise<Asset | null> {
        return new Promise<Asset | null>((resolve) => {
            const data = ResMgr.getBundleData(bunname);
            let _fun = (_data: AssetManager.Bundle) => {
                _data.load(url, type, (err, res) => {
                    if (err) {
                        console.error("分包加载失败,url:" + url + "错误信息:", err);
                        cb && cb(false, null);
                        resolve(null);
                    } else {
                        console.log("分包加载成功,url:" + url);
                        cb && cb(true, res);
                        resolve(res);
                    };
                });
            }
            if (data) {
                _fun(data);
            } else {
                ResMgr.fenbaoLoadBundle(bunname, (issuccess, res) => {
                    if (!issuccess) {
                        cb && cb(false, null);
                        resolve(null);
                    } else {
                        _fun(res);
                    }
                });
            }
        });
    }

    /**
     * 分包加载资源
     * @param url 资源路径 
     * @param type 资源类型
     * @param bunname 分包路径
     * @param cb 成功回调
     */
    public static async fenbaoPreLoad(url: string, type: typeof Asset, bunname: string, cb?: Function): Promise<Asset | null> {
        return new Promise<Asset | null>((resolve) => {
            const data = ResMgr.getBundleData(bunname);
            let _fun = (_data: AssetManager.Bundle) => {
                _data.preload(url, type, (err, res) => {
                    if (err) {
                        console.error("分包预加载失败,url:" + url + "错误信息:", err);
                        cb && cb(false, null);
                        resolve(null);
                    } else {
                        console.log("分包预加载成功,url:" + url);
                        cb && cb(true, res);
                        resolve(null);
                    };
                });
            }
            if (data) {
                _fun(data);
            } else {
                ResMgr.fenbaoLoadBundle(bunname, (issuccess, res) => {
                    if (!issuccess) {
                        cb && cb(false, null);
                        resolve(null);
                    } else {
                        _fun(res);
                    }
                });
            }
        });
    }

    /**
     * 分包释放资源
     * @param url 资源路径 
     * @param type 资源类型
     * @param bunname 分包路径
     * @param cb 成功回调
     */
    public static fenbaorelease(url: string, type: typeof Asset, bunname: string) {
        const data = ResMgr.getBundleData(bunname);
        if (data) {
            data.release(url, type);
        } else {
            console.error("分包释放失败，未加载bunname:", bunname, "url:", url);
        }
    }

    /**
     * 分包加载文件夹
     * @param url 文件夹路径
     * @param type 加载类型
     * @param bunname 路径地址
     * @param cb 成功回调
     */
    public static fenbaoLoadDir(url: string, type: typeof Asset, bunname: string, cb?: Function) {
        const data = ResMgr.getBundleData(bunname);
        let _fun = (_data: AssetManager.Bundle) => {
            _data.loadDir(url, type, (err, res) => {
                if (err) {
                    console.error("分包加载文件夹失败,url:" + url + "错误信息:", err);
                    cb && cb(false, null);
                } else {
                    console.log("分包加载文件夹成功,url:" + url);
                    cb && cb(true, res);
                };
            });
        }
        if (data) {
            _fun(data);
        } else {
            ResMgr.fenbaoLoadBundle(bunname, (issuccess, res) => {
                if (!issuccess) {
                    cb && cb(false, null);
                } else {
                    _fun(res);
                }
            });
        }
    }


    /**
     * 分包预加载文件夹
     * @param url 文件夹路径
     * @param type 加载类型
     * @param bunname 路径地址
     * @param cb 成功回调
     */
    public static fenbaopreLoadDir(url: string, type: typeof Asset, bunname: string, cb: Function) {
        const data = ResMgr.getBundleData(bunname);
        let _fun = (_data: AssetManager.Bundle) => {
            _data.preloadDir(url, type, (err, res) => {
                if (err) {
                    console.error("分包预加载文件夹失败,url:" + url + "错误信息:", err);
                    cb && cb(false, null);
                } else {
                    console.log("分包预加载文件夹成功,url:" + url);
                    cb && cb(true, res);
                };
            });
        }
        if (data) {
            _fun(data);
        } else {
            ResMgr.fenbaoLoadBundle(bunname, (issuccess, res) => {
                if (!issuccess) {
                    cb && cb(false, null);
                } else {
                    _fun(res);
                }
            });
        }
    }

    /**
     * 分包加载预制体
     * @param url 
     * @param callback 
     */
    public static fenbaoLoad_Prefab(url: string, callback: (success: boolean, prefab: Node | null) => void, bundlesname: string) {
        this.fenbaoLoad(url, Prefab, bundlesname, (issuccess, prefab) => {
            const prefabAsset = issuccess ? prefab as Prefab : null;
            callback(issuccess, prefabAsset ? prefabAsset.data : null);
        });
    }

    /**
    * 分包预加载预制体
    * @param url 
    * @param callback 
    */
    public static async fenbaoPreLoad_Prefab(url: string, callback: Function, bundlesname: string) {
        await this.fenbaoPreLoad(url, Prefab, bundlesname, (issuccess, prefab) => {
            callback && callback(issuccess, prefab);
        });
    }

    /**
    * 分包释放预制体
    * @param url 
    * @param callback 
    */
    public static fenbaorelease_Prefab(url: string, bundlesname: string) {
        this.fenbaorelease(url, Prefab, bundlesname);
    }

    /**
     * 分包加载图片
     * @param url 
     * @param callback 
     * @param bundlesname 
     */
    public static fenbaoLoad_Image(url: string, callback: Function, bundlesname: string) {
        this.fenbaoLoad(url + "/spriteFrame", SpriteFrame, bundlesname, (issuccess, img) => {
            callback && callback(issuccess, img);
        });
    }

    /**
     * 分包预加载图片
     * @param url 
     * @param callback 
     * @param bundlesname 
     */
    public static fenbaoPreLoad_Image(url: string, callback: Function, bundlesname: string) {
        this.fenbaoPreLoad(url + "/spriteFrame", SpriteFrame, bundlesname, (issuccess, img) => {
            callback && callback(issuccess, img);
        });
    }

    /**
     * 分包释放图片
     * @param url 
     * @param bundlesname 
     */
    public static fenbaorelease_Image(url: string, bundlesname: string) {
        this.fenbaorelease(url + "/spriteFrame", SpriteFrame, bundlesname);
    }

    /**
     * 分包加载材质
     * @param url 
     * @param callback 
     * @param bundlesname 
     */
    public static fenbaoLoad_Material(url: string, callback: Function, bundlesname: string) {
        this.fenbaoLoad(url, Material, bundlesname, (issuccess, mat) => {
            callback && callback(issuccess, mat);
        });
    }

    /**
     * 分包预加载材质
     * @param url 
     * @param callback 
     * @param bundlesname 
     */
    public static fenbaoPreLoad_Material(url: string, callback: Function, bundlesname: string) {
        this.fenbaoPreLoad(url, Material, bundlesname, (issuccess, mat) => {
            callback && callback(issuccess, mat);
        });
    }

    /**
     * 分包释放材质
     * @param url 
     * @param bundlesname 
     */
    public static fenbaorelease_Material(url: string, bundlesname: string) {
        this.fenbaorelease(url, Material, bundlesname);
    }

    /**
     * 分包加载图集
     * @param url 
     * @param callback 
     * @param bundlesname 
     */
    public static fenbaoLoad_SpriteAtlas(url: string, callback: Function, bundlesname: string) {
        this.fenbaoLoad(url, SpriteAtlas, bundlesname, (issuccess, atlas) => {
            callback && callback(issuccess, atlas);
        });
    }

    /**
     * 分包预加载图集
     * @param url 
     * @param callback 
     * @param bundlesname 
     */
    public static fenbaoPreLoad_SpriteAtlas(url: string, callback: Function, bundlesname: string) {
        this.fenbaoPreLoad(url, SpriteAtlas, bundlesname, (issuccess, atlas) => {
            callback && callback(issuccess, atlas);
        });
    }

    /**
     * 分包释放图集
     * @param url 
     * @param bundlesname 
     */
    public static fenbaorelease_SpriteAtlas(url: string, bundlesname: string) {
        this.fenbaorelease(url, SpriteAtlas, bundlesname);
    }

    /**
     * 分包加载地图
     * @param url 
     * @param callback 
     * @param bundlesname 
     */
    public static fenbaoLoad_Map(url: string, callback: Function, bundlesname: string) {
        this.fenbaoLoad(url, TiledMapAsset, bundlesname, (issuccess, map) => {
            callback && callback(issuccess, map);
        });
    }

    /**
     * 分包预加载地图
     * @param url 
     * @param callback 
     * @param bundlesname 
     */
    public static fenbaoPreLoad_Map(url: string, callback: Function, bundlesname: string) {
        this.fenbaoPreLoad(url, TiledMapAsset, bundlesname, (issuccess, map) => {
            callback && callback(issuccess, map);
        });
    }

    /**
     * 分包释放地图
     * @param url 
     * @param bundlesname 
     */
    public static fenbaorelease_Map(url: string, bundlesname: string) {
        this.fenbaorelease(url, TiledMapAsset, bundlesname);
    }

    /**
     * 分包加载Json数据
     * @param url 
     * @param callback 
     * @param bundlesname 
     */
    public static async fenbaoLoad_Json(url: string, callback: Function, bundlesname: string) {
        await this.fenbaoLoad(url, JsonAsset, bundlesname, (issuccess, json) => {
            callback && callback(issuccess, json);
        });
    }

    /**
     * 分包预加载Json数据
     * @param url 
     * @param callback 
     * @param bundlesname 
     */
    public static fenbaoPreLoad_Json(url: string, callback: Function, bundlesname: string) {
        this.fenbaoPreLoad(url, JsonAsset, bundlesname, (issuccess, json) => {
            callback && callback(issuccess, json);
        });
    }

    /**
     * 分包释放Json数据
     * @param url 
     * @param bundlesname 
     */
    public static fenbaorelease_Json(url: string, bundlesname: string) {
        this.fenbaorelease(url, JsonAsset, bundlesname);
    }

    /**
     * 分包加载Text数据
     * @param url 
     * @param callback 
     * @param bundlesname 
     */
    public static fenbaoLoad_Text(url: string, callback: Function, bundlesname: string) {
        this.fenbaoLoad(url, TextAsset, bundlesname, (issuccess, txt) => {
            callback && callback(issuccess, txt);
        });
    }

    /**
     * 分包预加载Text数据
     * @param url 
     * @param callback 
     * @param bundlesname 
     */
    public static fenbaoPreLoad_Text(url: string, callback: Function, bundlesname: string) {
        this.fenbaoPreLoad(url, TextAsset, bundlesname, (issuccess, txt) => {
            callback && callback(issuccess, txt);
        });
    }

    /**
     * 分包释放Text数据
     * @param url 
     * @param bundlesname 
     */
    public static fenbaorelease_Text(url: string, bundlesname: string) {
        this.fenbaorelease(url, TextAsset, bundlesname);
    }

    /**
     * 分包加载Spine骨骼动画
     * @param url 
     * @param callback 
     * @param bundlesname 
     */
    public static fenbaoLoad_Spine(url: string, callback: Function, bundlesname: string) {
        this.fenbaoLoad(url, sp.SkeletonData, bundlesname, (issuccess, data) => {
            callback && callback(issuccess, data);
        });
    }

    /**
     * 分包预加载Spine骨骼动画
     * @param url 
     * @param callback 
     * @param bundlesname 
     */
    public static fenbaoPreLoad_Spine(url: string, callback: Function, bundlesname: string) {
        this.fenbaoPreLoad(url, sp.SkeletonData, bundlesname, (issuccess, data) => {
            callback && callback(issuccess, data);
        });
    }

    /**
     * 分包释放Spine骨骼动画
     * @param url 
     * @param bundlesname 
     */
    public static fenbaorelease_Spine(url: string, bundlesname: string) {
        this.fenbaorelease(url, sp.SkeletonData, bundlesname);
    }

    /**
     * 分包加载音頻数据
     * @param url 
     * @param callback 
     * @param bundlesname 
     */
    public static async fenbaoLoad_Sound(url: string, callback: Function, bundlesname: string) {
        await this.fenbaoLoad(url, AudioClip, bundlesname, (issuccess, json) => {
            callback && callback(issuccess, json);
        });
    }

    /**
     * 分包预加载音頻数据
     * @param url 
     * @param callback 
     * @param bundlesname 
     */
    public static fenbaoPreLoad_Sound(url: string, callback: Function, bundlesname: string) {
        this.fenbaoPreLoad(url, AudioClip, bundlesname, (issuccess, json) => {
            callback && callback(issuccess, json);
        });
    }

    /**
     * 分包释放音頻数据
     * @param url 
     * @param bundlesname 
     */
    public static fenbaorelease_Sound(url: string, bundlesname: string) {
        this.fenbaorelease(url, JsonAsset, bundlesname);
    }

    /**
     * 分包加载图片
     * @param url 
     * @param sp 
     * @param callback 
     */
    public static async fenbaoLoadImage(url: string, sp: Sprite, bundname: string, callback?: Function) {
        new Promise<Asset>((resolve, reject) => {
            const cachedFrame = ResMgr.getCache<SpriteFrame>(url);
            if (cachedFrame) {
                var sf = cachedFrame;
                if (sp && "spriteFrame" in sp && sp.isValid) {
                    sp.spriteFrame = sf;
                }
                callback && callback(sf)
                resolve(sf);
                // callback && callback(sf)
            } else {
                this.fenbaoLoad(url + "/spriteFrame", SpriteFrame, bundname, (lsp) => {
                    // if(issuccess){
                    if (sp && "spriteFrame" in sp && sp.isValid) {
                        sp.spriteFrame = lsp;
                        ResMgr.addCache(url, lsp);
                    }
                    callback && callback(lsp)
                    // }
                    resolve(lsp);

                })
            }
        })
    }

    /**
     * 分包加载图片(icon)
     * @param url 
     * @param sp 
     * @param callback 
     */
    public static fenbaoLoadIcon(url: string, sp: Sprite, callback?: Function, bundname: string = BundleType.fenbao1) {
        this.fenbaoLoad('image/icon/' + url + "/spriteFrame", SpriteFrame, bundname, (lsp) => {
            if (sp && "spriteFrame" in sp && sp.isValid) {
                sp.spriteFrame = lsp;
            }
            callback && callback(lsp)
        })
    }


    /**
     * 分包加载材质
     * @param url 图片路径
     * @param callback 回调处理
     * @param bundname 分包路径
     */
    public static fenbaoLoadMaterial(url: string, callback: Function, bundname: string = BundleType.fenbao1) {
        this.fenbaoLoad(url, Material, bundname, (lsp) => {
            // //console.log('材质成功', lsp)
            callback && callback(lsp)
        })
    }

    /**
     * 分包加载图集
     * @param url 
     * @param sp 
     * @param callback 
     */
    public static fenbaoLoadSpriteAtlas(url: string, key: string, callback?: Function, bundname: string = BundleType.fenbao2) {
        this.fenbaoLoad(url, SpriteAtlas, bundname, (lsp: SpriteAtlas) => {
            callback && callback(lsp ? lsp.getSpriteFrame(key) : null);
        })
    }


    /**
    * 分包加载地图
    * @param url 
    * @param callback 
    */
    public static fenbaoLoadMap(url: string, callback: Function, bundlesname: string) {
        this.fenbaoLoad(url, TiledMapAsset, bundlesname, (map) => {
            callback && callback(map);
        });
    }
    public static fenbaoLoadMap2(url: string, callback: Function, bundlesname: string) {
        this.fenbaoPreLoad(url, TiledMapAsset, bundlesname, (map) => {
            callback && callback(map);
        });
    }
    /**
     * 释放地图
     * @param url 
     * @param bundlesname 
     */
    public static releaseMap(url: string, bundlesname: string) {
        this.fenbaorelease(url, TiledMapAsset, bundlesname);
    }

    private static time = 0;
    private static loadCallBack(data, url, callback) {
        ResMgr.time = Date.now();
        data.load(url, (err, res) => {
            if (err) {
                //console.log("分包加载失败,url:" + url + "错误信息:", err);
                // cb && cb(res);
            } else {
                // //console.log("云子，加载成功:" + (Date.now() - ResMgr.time));
                ResMgr.time = Date.now();
                // callback && callback(res);
                // //console.log("分包加载成功,url:" + url);
                // resolve(res);
                const depends = assetManager.dependUtil;
                // //console.log("云子，当前依赖关系:", depends);

                assetManager.loadAny(depends, () => {
                    // //console.log("云子，最终加载成功:" + (Date.now() - ResMgr.time));
                    callback && callback(res);
                })
            };
        });
    }

    /**
    * 加载json文本
    * @param url 
    * @param callback 
    */
    public static fenbaoLoadJson(url: string, callback: Function) {
        this.fenbaoLoad(url, JsonAsset, BundleType.fenbao1, (json) => {
            callback && callback(json);
        });
    }

    /**
    * 加载txt文本
    * @param url 
    * @param callback 
    */
    public static fenbaoLoadText(url: string, callback: Function) {
        this.fenbaoLoad(url, TextAsset, BundleType.fenbao1, (json) => {
            callback && callback(json);
        });
    }

    /**
     * 分包加载加载spine
     * @param url 
     * @param skt 
     * @param callback 
     */
    public static fenbaoLoadSpine(url: string, skt: sp.Skeleton, callback?: Function, bundname: string = BundleType.fenbao4) {
        this.fenbaoLoad("spine/" + url, sp.SkeletonData, bundname, (spData) => {
            if (skt && skt.node && "skeletonData" in skt) {
                skt.skeletonData = spData;
            }
            callback && callback(spData);
        });
    }

    /**
     * 资源列表
     */
    private static RemoteAsset: Map<string, SpriteFrame> = new Map<string, SpriteFrame>()
    /**
     * 远程加载图片（如头像）
     * @param url 远程图片地址
     * @param cb 回调方法（回调参数 是否加载成功，资源数据）
     */
    public static longRangeLoadIamge(url: string, cb: Function, ext = `.png`) {
        if (this.RemoteAsset.has(url)) {
            cb && cb(this.RemoteAsset.get(url))
            return
        }

        assetManager.loadRemote(url, { ext: ext }, (err, asset: ImageAsset) => {
            if (err) {
                ////console.log("加载图片资源出错 :" + JSON.stringify(err));
                cb && cb(null);
                return;
            }
            let spriteFrame = new SpriteFrame()
            let texture = new Texture2D()
            texture.image = asset
            spriteFrame.texture = texture
            asset && this.RemoteAsset.set(url, spriteFrame)
            cb && cb(spriteFrame);
        })
    }

    /**
     * 清楚缓存
     */
    public static clearCache() {
        assetManager.cacheManager.clearCache()
    }
}

/**分包数据结构体 */
interface BundleData {
    key: string;
    bundle: AssetManager.Bundle;
}
