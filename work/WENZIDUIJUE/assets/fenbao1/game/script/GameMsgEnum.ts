/**游戏内派发消息 */
export const GameMsgType = {
  /**打开选择开牌界面 */
  openUIXZkaipai: "openUIXZkaipai",
  /**点击选择卡牌item */
  clickxzkaipaiitem : "clickxzkaipaiitem",
  /**点击天官赐福广告免费 */
  clickCFTGCFAd: "clickCFTGCFAd",
  /**打开对局结算界面 */
  openUIBattleOver: "openUIBattleOver",
  /**每局结算界面动画结束关闭 */
  closeUIBattleOver: "closeUIBattleOver"
}

/** 战斗单位节点消息 */
export const PawnMsgType = {
  /** 血量变化 */
  hp: 'hp',
  /** 受击 */
  hit: 'hit',
  /** 死亡 */
  dead: 'dead',
  /** 升级 */
  upgraded: 'upgraded',
} as const;

/** 战斗流程消息 */
export const BattleMsgType = {
  /** 回合初始化 */
  roundInit: 'round-init',
  /** 回合结束 */
  roundEnd: 'round-end',
  /** 卡牌效果播放 */
  effectPlayed: 'effect-played',
  /** 战斗单位重排 */
  pawnRearranged: 'pawn-rearranged',
  /** 战斗单位生成 */
  pawnSpawned: 'pawn-spawned',
} as const;

export class GameMsgEnum {
  private static _self: GameMsgEnum = null;
  public static get Self(): GameMsgEnum {
    if (GameMsgEnum._self == null) GameMsgEnum._self = new GameMsgEnum();
    return GameMsgEnum._self;
  }
  
}