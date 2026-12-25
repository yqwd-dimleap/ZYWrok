//*********************
// create by 流云
// time: 2022年2月15日
// desc: 音频管理器
//*********************

import { _decorator, Node, AudioSource, AudioClip, game, Game, assetManager, director, Asset, AssetManager, sys, url, log, isValid } from 'cc';

import UtilTool from '../tool/UtilTools';
import { Sound } from './UIEnum';
import ResMgr, { BundleType } from './ResMgr';
import BenDiTMgr from './BenDiTMgr';

/**
 * 音频管理器
 */
export class SoundManager {



    static Ins = new SoundManager();

    private _node: Node = null;

    private _music: AudioSource = null;
    private _effect: AudioSource[] = [];

    private _game_id = "default_game";
    private _bundle = "";
    private _path = "";
    private _curent_music = "";
    /**是否暂停 */
    private _isPause = false;

    MusicVolume = 1;
    EffectVolume = 1;
    MuteMusic = false;
    /**音效是否播放 */
    MuteEffect = false;


    private _clip_map: Map<string, AudioRecord> = new Map<string, AudioRecord>();
    private audio_map: Map<string, AudioSource> = new Map<string, AudioSource>();
    /**循环音效播放版本号，用于阻止异步加载回来后播放已经被停止的旧脚步声 */
    private loop_effect_version_map: Map<string, number> = new Map<string, number>();
    /**全部循环音效停止版本号，用于后台切换、切地图等场景统一废弃等待中的循环音效 */
    private loop_effect_all_version: number = 0;

    init({
        gameid = "default_game",
        bundle = "resources",
        path = "",
        music_volume = 1,
        effect_volume = 1,
        mute_music = false,
        mute_effect = false
    }) {
        this._game_id = gameid;
        this._bundle = bundle;
        this._path = path;
        this.MusicVolume = music_volume;
        this.EffectVolume = effect_volume;
        this.getStatus_size();
        this.getStatus();
        this.ensureSoundNode();
        this._music = this.ensureMusicSource();
        // game.on(Game.EVENT_HIDE, this.onHide, this);
        // game.on(Game.EVENT_SHOW, this.onShow, this);
        this._node.off(AudioSource.EventType.ENDED, this.onAudioEnded, this);
        this._node.on(AudioSource.EventType.ENDED, this.onAudioEnded, this);
    }

    /**
 * 确保音频挂载节点有效。
 * 重新进入子游戏时，旧的持久节点可能已被销毁，但成员变量仍保留旧引用。
 */
    private ensureSoundNode(): void {
        if (this._node && isValid(this._node)) {
            return;
        }

        // 旧节点失效后，挂在旧节点上的音频组件也不能继续复用。
        this._node = null;
        this._music = null;
        this._effect.length = 0;
        this.audio_map.clear();

        this._node = new Node("soundNode");
        director.addPersistRootNode(this._node);
    }

    /**
     * 确保背景音乐 AudioSource 可用，避免重复 addComponent 或复用失效组件。
     */
    private ensureMusicSource(): AudioSource {
        this.ensureSoundNode();

        if (this._music && isValid(this._music)) {
            return this._music;
        }

        this._music = this._node.getComponent(AudioSource);

        if (!this._music) {
            this._music = this._node.addComponent(AudioSource);
        }

        this._music.playOnAwake = false;
        return this._music;
    }

    onHide() {
        this.pause();
    }

    onShow() {
        this.resume();
    }

    /**
     * 暂停
     */
    pause() {
        this._isPause = true;
        if (this._music.playing) this._music.stop();
        // for (let i = 0; i < this._effect.length; i++) {
        //     this._effect[i].stop();
        // }
    }

    /**
     * 恢复
     */
    resume() {
        this._isPause = false;
        this.updateStatus();
    }

    updateStatus() {
        this._music.volume = this.MusicVolume;//this._isPause || this.MuteMusic ? 0 : this.MusicVolume;
        for (let i = 0; i < this._effect.length; i++) {
            this._effect[i].volume = this.EffectVolume;//this._isPause || this.MuteEffect ? 0 : this.EffectVolume;
        }
        // if (this._music) {
        //     this._music.play();
        // }
    }

    /**
     * 从本地存储获取音频设置状态
     */
    getStatus() {
        // let temp = sys.localStorage.getItem(`${this._game_id}_music_volume`);
        // if (temp) this.MusicVolume = Number(temp);
        // temp = sys.localStorage.getItem(`${this._game_id}_music_mute`);
        // if (temp) this.MuteMusic = Boolean(temp);
        // temp = sys.localStorage.getItem(`${this._game_id}_effect_volume`);
        // if (temp) this.EffectVolume = Number(temp);
        // temp = sys.localStorage.getItem(`${this._game_id}_effect_mute`);
        // if (temp) this.MuteEffect = Boolean(temp);
        this.MuteMusic = BenDiTMgr.instance.getmusic() == 2;

        this.MuteEffect = BenDiTMgr.instance.geteffect() == 2;
    }

    /**
     * 从本地存储获取音频设置状态
     */
    getStatus_size() {
        this.MusicVolume = BenDiTMgr.instance.getmusic_size();
        this.EffectVolume = BenDiTMgr.instance.geteffect_size();
    }

    setbendiData(ismusic: boolean, data: number) {
        if (ismusic) {
            BenDiTMgr.instance.setmusic(data);
        } else {
            BenDiTMgr.instance.seteffect(data);
        }
    }

    getbendiData(ismusic: boolean): number {
        if (ismusic) {
            return BenDiTMgr.instance.getmusic();
        } else {
            return BenDiTMgr.instance.geteffect();
        }
    }

    setbendiData_size(ismusic: boolean, data: number) {
        if (ismusic) {
            BenDiTMgr.instance.setmusic_size(data);
        } else {
            BenDiTMgr.instance.seteffect_size(data);
        }
    }

    getbendiData_size(ismusic: boolean): number {
        if (ismusic) {
            return BenDiTMgr.instance.getmusic_size();
        } else {
            return BenDiTMgr.instance.geteffect_size();
        }
    }

    /**
     * 保存音频设置到持久化存储
     */
    saveStatus() {
        // sys.localStorage.setItem(`${this._game_id}_music_volume`, this.MusicVolume + ``);
        // sys.localStorage.setItem(`${this._game_id}_music_mute`, this.MuteMusic + ``);
        // sys.localStorage.setItem(`${this._game_id}_effect_volume`, this.EffectVolume + ``);
        // sys.localStorage.setItem(`${this._game_id}_effect_mute`, this.MuteEffect + ``);
    }

    /**
     * 释放所有允许释放的音频资源
     */
    release() {
        this._clip_map.forEach((v, k) => {
            if (v.isRelease && v.clip) {
                v.clip.decRef();
                v.clip = null;
            }
        })
    }

    /**
    * 播放音乐
    * @param param
    * @returns 
    */
    async playMusic({ name, path = ``, bundle = ``, loop = true, isRelease = false, onEnd = null }) {
        if (name != SoundManager.Ins._curent_music) {

        } else {
            if (SoundManager.Ins._music && SoundManager.Ins._music.playing) return;
        }
        if (SoundManager.Ins._isPause || !SoundManager.Ins.MuteMusic) return;
        SoundManager.Ins._curent_music = name;
        let a: AudioRecord = await SoundManager.Ins.getClip(bundle, path, name, isRelease);
        SoundManager.Ins._music.clip = a.clip;
        SoundManager.Ins._music.loop = loop;
        SoundManager.Ins._music.volume = SoundManager.Ins.MusicVolume;
        SoundManager.Ins._music.play();
    }

    stopMusic() {
        this._curent_music = "";
        if (this._music) {
            this._music.stop();
        }
    }

    stopLoopEffect(name: string) {
        this.loop_effect_version_map.set(name, (this.loop_effect_version_map.get(name) || 0) + 1);
        if (this.audio_map.has(name)) {
            let audio = this.audio_map.get(name);
            audio && audio.stop();
            this.audio_map.delete(name);
        }
        // console.error('停止')
    }


    stopAllLoopEffect() {
        this.loop_effect_all_version++;
        this.audio_map.forEach((audio, key) => {
            audio && audio.stop();
        })
        this.audio_map.clear();
    }


    /**
     * 播放循环音效
     * @param param
     */
    async playLoopEffect({ name, path = ``, bundle = ``, map = '', loop = true, isRelease = true }) {
        if (SoundManager.Ins._isPause || !SoundManager.Ins.MuteEffect) return;
        let key = map + name;
        if (this.audio_map.has(key)) {
            //console.error('音效存在名字重复了')
            return
        }
        let version = (this.loop_effect_version_map.get(key) || 0) + 1;
        let allVersion = this.loop_effect_all_version;
        this.loop_effect_version_map.set(key, version);
        let a: AudioRecord = await SoundManager.Ins.getClip(bundle, path, name, isRelease);
        // 切地图或切后台期间可能已经停掉脚步声，资源异步回来后不能再补播旧请求。
        if (this.loop_effect_all_version != allVersion || this.loop_effect_version_map.get(key) != version) return;
        if (SoundManager.Ins._isPause || !SoundManager.Ins.MuteEffect || this.audio_map.has(key)) return;
        let effComp = SoundManager.Ins.getEffectComp();
        effComp.volume = SoundManager.Ins.EffectVolume;
        effComp.clip = a.clip;
        effComp.loop = loop;
        effComp.play();
        this.audio_map.set(key, effComp)
        // console.error('播放')
    }

    /**
   * 播放音效
   * @param param
   */
    async playEffect({ name, path = ``, bundle = ``, loop = false, isRelease = true, onEnd = null }) {
        if (SoundManager.Ins._isPause || !SoundManager.Ins.MuteEffect) return;
        let a: AudioRecord = await SoundManager.Ins.getClip(bundle, path, name, isRelease);
        if (!a || !a.clip || !isValid(a.clip)) {
            console.warn(`[SoundManager] playEffect 音频无效，取消播放: ${name}`);
            return null;
        }
        let effComp = SoundManager.Ins.getEffectComp();
        // effComp.volume = SoundManager.Ins.EffectVolume;
        // effComp.clip = a.clip;
        // effComp.loop = loop;
        if (onEnd) effComp["onSoundEnd"] = onEnd;
        effComp.playOneShot(a.clip, SoundManager.Ins.EffectVolume);
        console.log('播放音效', name + ",time:" + UtilTool.Time.logCurTime());
        // effComp.play();
        return a;
    }

    /**
     * 播放可暂停的音效
     */
    async playEffectCanStop({ name, path = ``, bundle = ``, loop = false, isRelease = true, onEnd = null }) {
        if (SoundManager.Ins._isPause || !SoundManager.Ins.MuteEffect) return;
        let a: AudioRecord = await SoundManager.Ins.getClip(bundle, path, name, isRelease);
        let effComp = SoundManager.Ins.getEffectComp();
        effComp.volume = SoundManager.Ins.EffectVolume;
        effComp.clip = a.clip;
        effComp.loop = loop;
        if (onEnd) effComp["onSoundEnd"] = onEnd;
        effComp.play();
        return [a, effComp];
    }



    stopEffect() {
        for (let i = 0; i < this._effect.length; i++) {
            this._effect[i].stop();
        }
    }

    /**
    * 播放点击音效
    */
    playClick() {
        this.playEffect({ name: Sound.btn });
    }

    /**
     * 当音效播放结束
     * @param e 
     */
    onAudioEnded(e) {
        if (e["onSoundEnd"]) {
            e.onSoundEnd();
            e.onSoundEnd = null;
        }
    }

    private async getClip(bundle, path, audioName, isRelease) {
        let b = bundle == `` ? this._bundle : bundle;
        let p = path == `` ? this._path : path;
        let k = `${audioName}`;
        let a: AudioRecord = this._clip_map.get(k);
        if (!a) {
            a = new AudioRecord();
            this._clip_map.set(k, a);
        }
        a.bundle = b;
        a.path = p;
        a.name = audioName;
        a.key = k;
        a.isRelease = isRelease;
        // 音频可能被释放过，不能只判断是否为 null，还要判断资源是否有效。
        if (!a.clip || !isValid(a.clip)) {
            a.clip = await this.loadClip(b, audioName) as AudioClip;
        }

        if (!a.clip || !isValid(a.clip)) {
            console.warn(`[SoundManager] 音频资源无效，取消播放: name=${audioName}, bundle=${b}`);
            return null;
        }
        return a;
    }

    private async loadClip(bundleName, assetPath) {
        // let bundle = assetManager.getBundle(bundleName);
        // if (!bundle) bundle = await this.loadBundle(bundleName);
        let res = await this.loadRes(assetPath, bundleName);
        return res;
    }

    // private async loadBundle(bundleName) {
    //     return new Promise<AssetManager.Bundle>((resolve, reject) => {
    //         assetManager.loadBundle(bundleName, (err, bundle) => {
    //             if (err) {
    //                 //console.log(`加载Bundle：${bundleName}错误`, err);
    //             } else {
    //                 resolve(bundle);
    //             }
    //         })
    //     })
    // }

    private async loadRes(assetPath, bundleName) {
        return new Promise<Asset>((resolve) => {
            const cache = ResMgr.getCache(assetPath) as AudioClip;

            // ResMgr 缓存里可能残留已经释放的 AudioClip，不能直接复用。
            if (cache && isValid(cache)) {
                resolve(cache);
                return;
            }

            let str = BundleType.fenbao1//bundleName == "" ? BundleType.fenbao1 : bundleName;

            ResMgr.fenbaoLoad_Sound(assetPath, (issuess: boolean, clip: AudioClip) => {
                if (issuess) {
                    if (!clip || !isValid(clip)) {
                        console.warn(`[SoundManager] 音频加载失败或已失效: path=${assetPath}, bundle=${str}`);
                        resolve(null);
                        return;
                    }

                    // 这里直接覆盖缓存，避免旧的失效 clip 留在 ResMgr 中。
                    ResMgr.addCache(assetPath, clip);
                    resolve(clip);
                }else{
                    resolve(null)
                }
            }, str)
        });
    }


    getEffectComp(): AudioSource {
        this.ensureSoundNode();

        // 清理已经失效的音效组件，避免复用旧节点上的组件。
        this._effect = this._effect.filter((item) => item && isValid(item));

        let temp: AudioSource = null;

        for (let i = 0; i < this._effect.length; i++) {
            let c = this._effect[i];
            if (!c.playing) {
                temp = c;
                break;
            }
        }

        if (!temp) {
            let c = this._node.addComponent(AudioSource);
            c.playOnAwake = false;
            this._effect.push(c);
            temp = c;
        }

        return temp;
    }
}

class AudioRecord {
    bundle: string = ``;
    path: string = ``;
    name: string = ``;
    key: string = ``;
    clip: AudioClip = null;
    isRelease: boolean = true;
}
