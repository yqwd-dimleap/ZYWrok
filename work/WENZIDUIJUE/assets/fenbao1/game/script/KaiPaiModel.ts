import { _decorator, SpriteFrame } from 'cc';
import BaseModel from 'db://assets/script/Base/BaseModel';
import { PawnCampType, PawnModel, PawnZType } from './PawnModel';
import { GameModel, DRAFT_OFFER_SIZE, DraftEffectType } from './GameModel';
import { LoginData, LoginJsonData } from 'db://assets/login/script/LoginData';
import ResMgr, { BundleType } from 'db://assets/script/Message/ResMgr';

const { ccclass } = _decorator;


/** skill_Effect 属性类型 */
export enum SkillEffectAttrType {
  Num = 'num',
  Hp = 'hp',
  Attack = 'attack',
}

/** 选卡界面超时时间（秒） */
export const CARD_TIMEOUT_SECONDS = 60;

/** skill_Effect 单个效果项 */
export interface SkillEffectItem {
  attr: SkillEffectAttrType;
  op: '+' | '-' | '*' | '/';
  value: number;
}

/** 卡牌核心逻辑 */
@ccclass('KaiPaiModel')
export class KaiPaiModel extends BaseModel {
  constructor() { super(); }

  /**随机池（敌人） */
  private randomPool_DF: number[] = [];
  /**随机池（自己） */
  private randomPool_My: number[] = [];
  /**已选择卡牌统计（敌人）：target_hero_id -> 已选次数 */
  private haveCard_DF: Record<number, number> = {};
  /**已选择卡牌统计（自己）：target_hero_id -> 已选次数 */
  private haveCard_My: Record<number, number> = {};
  /**随机卡牌数据 */
  private RandomCardData: Record<number, RandomCardData> = {};

  /**剩余抽取次数（敌） */
  private cardCount_DF: Record<number, number> = {};
  /**剩余抽取次数（我） */
  private cardCount_My: Record<number, number> = {};
  /**本轮已抽取rogue_id（防重复）（敌） */
  private pickedRound_DF: number[] = [];
  /**本轮已抽取rogue_id（防重复）（我） */
  private pickedRound_My: number[] = [];
  /**最近3张候选完整数据（敌） */
  private lastOffers_DF: RandomCardData[] = [];
  /**最近3张候选完整数据（我） */
  private lastOffers_My: RandomCardData[] = [];

  /**初始化数据 */
  public initData() {
    if (Object.keys(this.RandomCardData).length <= 0) {
      const _randomcarddata = LoginData.Self.GetJsonData<RandomCardData[]>(LoginJsonData.rouge);
      if (!_randomcarddata) return;
      for (let i = 0; i < _randomcarddata.length; i++) {
        const _data = _randomcarddata[i];
        this.RandomCardData[_data.rogue_id] = _data;
      }
    }
  }

  /** 清理本局抽取与选择数据（保留静态卡牌配置） */
  public clearMatchPickData(): void {
    this.randomPool_DF = [];
    this.randomPool_My = [];
    this.haveCard_DF = {};
    this.haveCard_My = {};
    this.cardCount_DF = {};
    this.cardCount_My = {};
    this.pickedRound_DF = [];
    this.pickedRound_My = [];
    this.lastOffers_DF = [];
    this.lastOffers_My = [];
  }

  /**
   * 解析 skill_Effect：格式 "属性 op 数值"，多个效果用 | 分隔。
   * 例：num+5、num*2、hp*0.5|attack*0.25
   * 属性：num=数量 / hp=生命 / attack=攻击；op：+ - * /；数值：数量为整数，hp/attack 为倍数（0.5=50%）
   */
  public parseSkillEffect(skill_Effect: string): SkillEffectItem[] {
    if (!skill_Effect) return [];
    const items: SkillEffectItem[] = [];
    const segs = skill_Effect.split('|');
    for (const seg of segs) {
      const m = seg.match(/^([A-Za-z]+)([+\-*\/])(\d+(?:\.\d+)?)$/);
      if (!m) { console.error('非法 skill_Effect 段: ' + seg); continue; }
      const attr = m[1] as SkillEffectAttrType;
      const op = m[2] as SkillEffectItem['op'];
      const value = parseFloat(m[3]);
      items.push({ attr, op, value });
    }
    return items;
  }

  /** 构建随机池：按需求 3 的条件筛选 RandomCardData 中 rogue_id */
  public addRandomPool(camp: number): number[] {
    const pool = camp === PawnCampType.my ? this.randomPool_My : this.randomPool_DF;
    const have = (camp === PawnCampType.my ? this.haveCard_My : this.haveCard_DF);
    const cnt = camp === PawnCampType.my ? this.cardCount_My : this.cardCount_DF;
    const squad = camp === PawnCampType.my ? GameModel.Self().squadMy : GameModel.Self().squadEn;
    const totalUnitCount = Object.values(squad.unitCount).reduce((sum, count) => sum + count, 0);
    pool.length = 0;
    const ids = Object.keys(this.RandomCardData).map(Number);
    for (const id of ids) {
      const d = this.RandomCardData[id];
      if (!d) continue;
      // max_num 大于 0 时，当前阵营总人口超过上限则排除该卡牌
      if (d.max_num > 0 && totalUnitCount > d.max_num) continue;
      // (2) min_count <= 已选同 target_hero_id 数量
      if (d.min_count > (have[d.target_hero_id] || 0)) continue;
      // (3) prereq_unit==1 -> 必须已选该兵种
      if (d.prereq_unit === 1 && !(have[d.target_hero_id] > 0)) continue;
      // (4) card_count 用尽(<=0) 不进池，但不移除
      const remain = cnt[id] !== undefined ? cnt[id] : d.card_count;
      if (remain <= 0) continue;
      pool.push(id);
    }
    return pool;
  }

  /** 按权重抽一个候选 rogue_id（候选去重用本轮局部 used；按 weight；不记录抽取、不扣次数） */
  private weightedPick(camp: number, used: number[], pickIndex: number): number {
    const pool = camp === PawnCampType.my ? this.randomPool_My : this.randomPool_DF;
    const open = pool.filter(id => used.indexOf(id) < 0);
    if (!open.length) return -1;
    let total = 0;
    for (const id of open) total += (this.RandomCardData[id] ? this.RandomCardData[id].weight : 0);
    const campName = camp === PawnCampType.my ? '我方' : '敌方';
    const probabilityPoolLog = open.map(id => {
      const weight = this.RandomCardData[id] ? this.RandomCardData[id].weight : 0;
      const probability = total > 0 ? weight / total * 100 : 0;
      return id + '(权重' + weight + ', 概率' + probability.toFixed(2) + '%)';
    }).join(', ');
    console.log('[选择卡牌] ' + campName + ' 第' + pickIndex + '次抽取池: ' + probabilityPoolLog + ', 总权重' + total);
    if (total <= 0) return open[0];
    let r = Math.random() * total;
    for (const id of open) {
      r -= (this.RandomCardData[id] ? this.RandomCardData[id].weight : 0);
      if (r < 0) return id;
    }
    return open[open.length - 1];
  }

  /** 获取随机候选 rogue_id 数组（每次选卡 DRAFT_OFFER_SIZE 张，权重+候选去重；不记录抽取、不扣次数） */
  public getRandomCardIds(camp: number, count = DRAFT_OFFER_SIZE): number[] {
    this.addRandomPool(camp);
    const last = camp === PawnCampType.my ? this.lastOffers_My : this.lastOffers_DF;
    const cnt = camp === PawnCampType.my ? this.cardCount_My : this.cardCount_DF;
    const campName = camp === PawnCampType.my ? '我方' : '敌方';
    last.length = 0;
    // 日志：建池后打印随机池数据（id + 剩余抽取次数）
    const pool = camp === PawnCampType.my ? this.randomPool_My : this.randomPool_DF;
    const poolLog = pool.length > 0
      ? pool.map(id => {
        const remain = cnt[id] !== undefined ? cnt[id] : (this.RandomCardData[id] ? this.RandomCardData[id].card_count : 0);
        return id + '(余' + remain + ')';
      }).join(', ')
      : '空';
    console.log('[选择卡牌] ' + campName + ' 随机池: ' + poolLog);
    const ids: number[] = [];
    const used: number[] = []; // 本轮候选去重（只影响展示，不记录抽取）
    for (let i = 0; i < count; i++) {
      const id = this.weightedPick(camp, used, i + 1);
      if (id < 0) break;
      used.push(id);
      const d = this.RandomCardData[id];
      ids.push(id);
      if (d) last.push(d);
      // 日志：打印随机展示的候选 id（仅展示，不扣次数）
      console.log('[选择卡牌] ' + campName + ' 候选id: ' + id + ' (权重' + (d ? d.weight : 0) + ')');
    }
    // 日志：打印剩余随机池（保留仍在池中且未作为候选展示的 id 及剩余次数）
    const remainPool = pool.filter(x => used.indexOf(x) < 0);
    const remainLog = remainPool.length > 0
      ? remainPool.map(id => {
        const remain = cnt[id] !== undefined ? cnt[id] : (this.RandomCardData[id] ? this.RandomCardData[id].card_count : 0);
        return id + '(余' + remain + ')';
      }).join(', ')
      : '空';
    console.log('[选择卡牌] ' + campName + ' 剩余随机池: ' + remainLog);
    return ids;
  }

  /** 候选 rogue_id/数据 -> 界面 CardData */
  private toCardData(camp: number, d: RandomCardData): CardData {
    const gm = GameModel.Self();
    const sd = camp === PawnCampType.my ? gm.squadMy : gm.squadEn;
    const effects = this.parseSkillEffect(d.skill_Effect);
    const isUpgrade = d.rogue_type === 2;
    const numItem = effects.find(e => e.attr === SkillEffectAttrType.Num);
    const hpItem = effects.find(e => e.attr === SkillEffectAttrType.Hp);
    const atkItem = effects.find(e => e.attr === SkillEffectAttrType.Attack);
    // 数额卡：num+5 / num*2 → effectType 区分 Spawn / Multiplier
    let effectType: (typeof DraftEffectType)[keyof typeof DraftEffectType] = DraftEffectType.Spawn;
    if (isUpgrade) effectType = DraftEffectType.Upgrade;
    else if (numItem && numItem.op === '*') effectType = DraftEffectType.Multiplier;
    // 兵种按 PawnZType 索引（排布/属性），保留原始 target_hero_id 供显示映射
    const zType = KaiPaiModel.targetHeroToZType(d.target_hero_id);
    const level = isUpgrade ? (sd.unitLevel[zType] || 0) + 1 : (sd.unitLevel[zType] || 0);
    return {
      type: zType,
      rogueId: d.rogue_id,
      targetHeroId: d.target_hero_id,
      num: numItem ? numItem.value : 0,
      level,
      effectType,
      isUpgrade,
      blessing: d.blessing === 2,
      hpPct: hpItem ? hpItem.value * 100 : 0,
      atkPct: atkItem ? atkItem.value * 100 : 0,
    };
  }

  /** 生成一局的一张卡（走权重随机池抽 1 张） */
  public genOne(camp: number): CardData | null {
    const ids = this.getRandomCardIds(camp, 1);
    if (!ids.length) return null;
    return this.toCardData(camp, this.RandomCardData[ids[0]]);
  }

  /** 生成一批候选卡（每次选卡展示 DRAFT_OFFER_SIZE 张） */
  public genOffer(camp: number, count = DRAFT_OFFER_SIZE): CardData[] {
    const ids = this.getRandomCardIds(camp, count);
    return ids.map(id => this.toCardData(camp, this.RandomCardData[id]));
  }

  /** 选中一张卡后刷新已选统计（haveCard_XX）：按 target_hero_id 累计次数 */
  public addhaveRandomCardData(camp: number, d: RandomCardData): void {
    const have = (camp === PawnCampType.my ? this.haveCard_My : this.haveCard_DF);
    have[d.target_hero_id] = (have[d.target_hero_id] || 0) + 1;
  }

  /** 获取该阵营本轮 3 个候选完整数据（供界面/逻辑使用） */
  public getRandomOffer(camp: number): RandomCardData[] {
    return (camp === PawnCampType.my ? this.lastOffers_My : this.lastOffers_DF).slice();
  }

  /** 玩家选中一张卡：刷新已选统计 + 走即时生效入口 */
  public pick(camp: number, card: CardData) {
    // 优先按 rogueId 精确回调目标卡（需求1：用 id 取 RandomCardData）；无则按 target_hero_id 回退
    let d: RandomCardData = null;
    if (card.rogueId !== undefined && card.rogueId !== null) {
      d = this.RandomCardData[card.rogueId] || null;
    }
    if (!d) {
      d = Object.values(this.RandomCardData).find(x => x && x.target_hero_id === card.targetHeroId) || null;
    }
    const targetHero = d ? d.target_hero_id : (card.targetHeroId !== undefined ? card.targetHeroId : card.type);
    const have = (camp === PawnCampType.my ? this.haveCard_My : this.haveCard_DF);
    have[targetHero] = (have[targetHero] || 0) + 1;
    // 真正抽取：记录选中的 rogue_id 并扣 1 次剩余次数（候选展示不扣次数）
    if (card.rogueId !== undefined && card.rogueId !== null) {
      const picked = camp === PawnCampType.my ? this.pickedRound_My : this.pickedRound_DF;
      const cnt = camp === PawnCampType.my ? this.cardCount_My : this.cardCount_DF;
      if (picked.indexOf(card.rogueId) < 0) picked.push(card.rogueId);
      const before = cnt[card.rogueId] !== undefined ? cnt[card.rogueId] : (d ? d.card_count : 1);
      cnt[card.rogueId] = before - 1;
    }
    GameModel.Self().playCardEffect(camp, { type: card.type, num: card.num, level: card.level, effectType: card.effectType, targetHeroId: card.targetHeroId });
  }

  /** 获取兵种显示名 */
  public typeName(type: number): string {
    const data = PawnModel.Self().getPawnHeroDataData(type);
    return data ? data.name : '';
  }
  /** 获取兵种图标 */
  public typeImg(type: number): string {
    const data = PawnModel.Self().getPawnHeroDataData(type);
    return data ? data.img : '';
  }

  /** target_hero_id（1=刀/2=盾/3=弓/4=骑）→ PawnZType（dao=0/dunpai=1/qi=2/gong=3） */
  public static targetHeroToZType(targetHeroId: number): number {
    switch (targetHeroId) {
      case 1: return PawnZType.dao;
      case 2: return PawnZType.dunpai;
      case 3: return PawnZType.gong;
      case 4: return PawnZType.qi;
      default: return targetHeroId;
    }
  }

  /** 根据 rogue_id 取卡数据并转为 CardData（供点击回按 id 走完整链路，需求1） */
  public getCardDataById(camp: number, rogueId: number): CardData | null {
    const d = this.RandomCardData[rogueId];
    if (!d) return null;
    return this.toCardData(camp, d);
  }

  /**
   * 获取对应随机卡牌数据
   * @param id 卡牌下标
   */
  public getRandomCardData(id: number): RandomCardData {
    return this.RandomCardData[id];
  }

  /**
   * 获取选择卡牌品阶对应的背景图
   * @param tier 品阶
   * @param cb 加载完成回调
   */
  public getXZCardBGImage(tier: number, cb: (spr: SpriteFrame) => void): void {
    ResMgr.fenbaoLoad_Image('game/image/card/xzkpbg' + tier, (issuess: boolean, sp: SpriteFrame) => {
      if (issuess) {
        cb && cb(sp);
      }
    }, BundleType.fenbao1);
  }

  /**
   * 获取选择卡牌品阶对应的背景图
   * @param tier 品阶
   * @param cb 加载完成回调
   */
  public getXZCardIconImage(tier: number, cb: (spr: SpriteFrame) => void): void {
    ResMgr.fenbaoLoad_Image('game/image/card/xbjb' + tier, (issuess: boolean, sp: SpriteFrame) => {
      if (issuess) {
        cb && cb(sp);
      }
    }, BundleType.fenbao1);
  }

  /**
   * 获取选择卡牌数量描述（根据 skill_Effect 生成）
   * 例：num+5 → +5；num*2 → *2；hp*0.5|attack*0.25 → hp*50%|attack*25%
   */
  public getXZCardNumDes(data: RandomCardData): string {
    const effects = this.parseSkillEffect(data.skill_Effect);
    return effects.map(it => {
      if (it.attr === SkillEffectAttrType.Num) {
        return it.op + it.value;
      }
      // hp/attack：数值为倍数（0.5=50%）→ 换算为百分比
      const pct = Math.round(it.value * 100);
      return it.attr + it.op + pct + '%';
    }).join('|');
  }

}
export interface CardData {
  /** 兵种类型（PawnZType，排布/属性索引用） */
  type: number;
  /** 对应随机卡 rogue_id */
  rogueId: number;
  /** 对应随机卡 target_hero_id（原表：1=刀/2=盾/3=弓/4=骑） */
  targetHeroId: number;
  num: number;
  level: number;
  /** 卡效果类型（对齐 DraftCardEffectType）：Spawn=0 / Upgrade=1 / Multiplier=2 ... */
  effectType: number;
  /** 该卡是否为升级卡 */
  isUpgrade: boolean;
  /** 是否为天官赐福卡 */
  blessing: boolean;
  /** 强化：生命增加百分比（%）（解析自 skill_Effect） */
  hpPct?: number;
  /** 强化：攻击增加百分比（%）（解析自 skill_Effect） */
  atkPct?: number;
}

/** 选卡面板打开数据 */
export interface XZKaipaiPanelData {
  /** 本次候选卡 */
  cards: CardData[];
  /** 本次是否为天官赐福选卡阶段 */
  isBlessingPick: boolean;
}

/**
 * 随机卡牌数据
 */
export interface RandomCardData {
  /**对应id */
  rogue_id: number;
  /**对应类型（1=数量，2=强化） */
  rogue_type: number;
  /**效果名称 */
  skill_name: string;
  /**效果数据（如 num+5 / num*2 / hp*0.5|attack*0.25） */
  skill_Effect: string;
  /**效果描述 */
  skill_desc: string;
  /**目标兵种 */
  target_hero_id: number;
  /**品级 */
  tier: number;
  /**卡牌数量(如果为0则不出现随机池中) */
  card_count: number;
  /**抽取权重 */
  weight: number;
  /**是否会出现天官赐福（1否2是） */
  blessing: number;
  /**出现在随机池已选择兵种次数条件 */
  min_count: number;
  /**出现在随机池是否需要达到兵种选择（0否1是） */
  prereq_unit: number;
  /**最大数量（总人口数量达到时，该卡牌不会再出现） */
  max_num: number;
}