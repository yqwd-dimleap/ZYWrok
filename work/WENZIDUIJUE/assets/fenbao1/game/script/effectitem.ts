import { _decorator, Component, find, sp } from 'cc';
import ResMgr, { BundleType } from 'db://assets/script/Message/ResMgr';

const { ccclass } = _decorator;
const EFFECT_ANIMATION_NAME = 'animation';
const EFFECT_SPINE_PATH = 'game/spine/tongyong/';
const EFFECT_SPINE_RELEASE_PATH = 'tongyong/';

@ccclass('effectitem')
export class effectitem extends Component {
  /** 通用特效骨骼 */
  private effectSkeleton: sp.Skeleton = null!;
  private playSerial = 0;
  private loadedEffectName = '';
  private finishedCallback: (() => void) | null = null;

  protected onLoad(): void {
    this.effectSkeleton = find('f_lg/effect', this.node)!.getComponent(sp.Skeleton)!;
  }

  protected onDestroy(): void {
    this.resetEffect();
  }

  /** 加载并播放一次通用特效，播放结束后通知调用方回收。 */
  public play(effectName: string, callback: () => void): void {
    this.resetEffect();
    const serial = ++this.playSerial;
    this.finishedCallback = callback;
    const resourcePath = EFFECT_SPINE_PATH + effectName;
    ResMgr.fenbaoLoad_Spine(resourcePath, (success: boolean, data: sp.SkeletonData) => {
      if (serial !== this.playSerial || !this.node.isValid || !this.effectSkeleton.isValid) {
        if (success) ResMgr.fenbaorelease_Spine(EFFECT_SPINE_RELEASE_PATH + effectName, BundleType.fenbao1);
        return;
      }
      if (!success || !data) {
        console.error('[effectitem] Spine 加载失败: ' + effectName);
        this.finish(serial);
        return;
      }
      this.loadedEffectName = effectName;
      this.effectSkeleton.skeletonData = data;
      const entry = this.effectSkeleton.setAnimation(0, EFFECT_ANIMATION_NAME, false);
      if (!entry) {
        console.error('[effectitem] 动画不存在: ' + EFFECT_ANIMATION_NAME);
        this.finish(serial);
        return;
      }
      this.effectSkeleton.setTrackCompleteListener(entry, () => this.finish(serial));
    }, BundleType.fenbao1);
  }

  /** 清理动画、完成监听与 Spine 资源引用。 */
  public resetEffect(): void {
    ++this.playSerial;
    this.finishedCallback = null;
    if (this.effectSkeleton && this.effectSkeleton.isValid) {
      this.effectSkeleton.clearTracks();
      this.effectSkeleton.skeletonData = null;
    }
    if (this.loadedEffectName) {
      ResMgr.fenbaorelease_Spine(EFFECT_SPINE_RELEASE_PATH + this.loadedEffectName, BundleType.fenbao1);
      this.loadedEffectName = '';
    }
  }

  private finish(serial: number): void {
    if (serial !== this.playSerial) return;
    const callback = this.finishedCallback;
    this.resetEffect();
    if (callback) callback();
  }
}