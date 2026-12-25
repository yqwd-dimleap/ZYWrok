import { _decorator, Graphics, UITransform, Node, Vec3, v3, Color, EventTarget } from 'cc';
import BaseModel from 'db://assets/script/Base/BaseModel';

import { BattleMsgType, PawnMsgType } from './GameMsgEnum';
import { PawnAttackType, PawnCampType, PawnModel, PawnZType, UnitState } from './PawnModel';

const { ccclass } = _decorator;

/** 碰撞解重叠的圆形体（对齐 FormationDepenetration.Body） */
export interface CollisionBody {
  x: number;
  y: number;
  radius: number;
  layer: number;
  moved: boolean;
  unit: MyPawn;
}

/** 场地墙（对齐 FormationDepenetration.Walls） */
export interface CollisionWalls {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

/** 卡牌效果广播数据结构（预留动画演出） */
export interface CardEffectPlayed {
  camp: number;
  effectType: number;
  card: { type: number; num: number; level: number; effectType: number };
}

/** 排布器定义（对齐原版 ArrangerDefinition） */
export interface ArrangerDefinition {
  /** 每排列数配置（行索引 → 该排列数，不足用 columnCount 抵底） */
  rows: number[];
  /** 每排列数默认值（当 rows 长度不足时抵底） */
  columnCount: number;
  /** 行距 */
  rowDistance: number;
  /** 列距 */
  columnDistance: number;
  /** 原点X/Y */
  originX: number;
  originY: number;
  /** 旋转角度（度，默认0） */
  rotationDegrees: number;
}

/** 排布结果 */
export interface ArrangementPlan {
  /** 按最终生成顺序排列的全部单位 */
  placements: MyPawn[];
  /** 正式槽位单位 */
  slotted: MyPawn[];
  /** 超出当前阵型容量的单位 */
  overflow: MyPawn[];
  /** 本次刚创建、尚无视图的单位 */
  newUnits: MyPawn[];
  /** 本次需要移动到新位置的已有单位 */
  movedUnits: MyPawn[];
}

/** 阵型中的固定站位 */
export interface ArrangementSlot {
  type: number;
  rowIndex: number;
  colIndex: number;
}

/** 阵型调整时单位槽位的移动记录 */
export interface FormationMove {
  type: number;
  fromRowIndex: number;
  fromColIndex: number;
  toRowIndex: number;
  toColIndex: number;
}

/** 阵型调整中的单个时序步骤 */
export interface FormationStep {
  slot: ArrangementSlot | null;
  move: FormationMove | null;
}

/** 一次阵型调整按执行顺序产生的新站位和移动记录 */
export interface FormationMutation {
  steps: FormationStep[];
}

/** 单方阵营的累计兵力与状态 */
export interface SquadData {
  unitCount: Record<number, number>;
  unitLevel: Record<number, number>;
  /** 兵种 PawnZType -> target_hero_id（创建单元时用于显示正确贴图） */
  targetHeroIds: Record<number, number>;
  units: MyPawn[];
  lastPick: { type: number; num: number; }[];
  typeSeq: Record<number, number>;
  /** 排索引 -> 列槽位，值为兵种；-1 表示空位 */
  formationRows: number[][];
}

/** 战斗单位 */
export interface MyPawn {
  camp: number;
  type: number;
  /** 对应随机卡 target_hero_id（兵种 id） */
  targetHeroId: number;
  level: number;
  hpMax: number;
  hp: number;
  atk: number;
  attackType: PawnAttackType;
  remoteBulletId: string;
  atkRange: number;
  moveSpeed: number;
  /** 攻击间隔（秒） */
  atkInterval: number;
  /** 整批 placement 中的逐个生成/移动顺序 */
  spawnGroupIndex: number;
  /** 本次生成计划所在排索引 */
  spawnRowIndex: number;
  /** 当前阵型排索引 */
  formationRowIndex: number;
  /** 当前阵型列索引 */
  formationColIndex: number;
  /** 新单位本次动画的起始位置 */
  spawnFrom: Vec3;
  /** 体积碰撞半径（像素） */
  radius: number;
  /** 物理层（预留：地面=1，可扩展飞行层） */
  collisionLayer: number;
  pos: Vec3;
  alive: boolean;
  state: UnitState;
  view: Node | null;
  target: MyPawn | null;
  atkCd: number;
  viewKey: string;
}

/** 统一测试绘制开关：战斗格子、子弹范围和单位碰撞范围。 */
export const IsCeshi = false;
export const GameGridSize = 50;
/** 单排战斗单元数量上限（DraftShowdown 实测：11） */
export let MAX_UNITS_PER_ROW = 11;
/** 最大排数（DraftShowdown 实测：10） */
export let MAX_ROWS = 10;
/** 碰撞解重叠最大迭代轮数（对齐 FormationDepenetration.MaxPasses） */
const OVERLAP_MAX_PASSES = 32;
/** 完全重合时的固定分离方向（确定性，避免 lockstep 抖动） */
const COINCIDENT_NORMALS: { x: number; y: number; }[] = [
  { x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }, { x: 0, y: -1 },
  { x: 0.70710678, y: 0.70710678 }, { x: -0.70710678, y: 0.70710678 },
  { x: -0.70710678, y: -0.70710678 }, { x: 0.70710678, y: -0.70710678 },
];

/** 选牌卡效果类型（对齐 DraftCardEffectType） */
export const DraftEffectType = {
  Spawn: 0,
  Upgrade: 1,
  Multiplier: 2,
  Merge: 3,
  MultiplyUpgrade: 4,
} as const;

export const PawnConfig: Record<number, { name: string; hp: number; atk: number; attackType: PawnAttackType; remoteBulletId: string; atkRange: number; moveSpeed: number; atkInterval: number; radius: number; img: string; spinename: string }> = {
  [PawnZType.dao]: { name: '刀兵', hp: 110, atk: 15, attackType: PawnAttackType.melee, remoteBulletId: '', atkRange: 10, moveSpeed: 0.5, atkInterval: 1.0, radius: 20, img: 'bing_0', spinename: 'B_zu' },
  [PawnZType.dunpai]: { name: '盾兵', hp: 300, atk: 23, attackType: PawnAttackType.melee, remoteBulletId: '', atkRange: 10, moveSpeed: 0.5, atkInterval: 1.4, radius: 20, img: 'bing_1', spinename: 'B_dun' },
  [PawnZType.qi]: { name: '骑兵', hp: 220, atk: 28, attackType: PawnAttackType.melee, remoteBulletId: '', atkRange: 10, moveSpeed: 0.8, atkInterval: 1.0, radius: 20, img: 'bing_2', spinename: 'B_qi' },
  [PawnZType.gong]: { name: '弓兵', hp: 70, atk: 31, attackType: PawnAttackType.remote, remoteBulletId: 'B_gong_tx', atkRange: 350, moveSpeed: 0.2, atkInterval: 1.2, radius: 20, img: 'bing_3', spinename: 'B_gong' },
  [PawnZType.cike]: { name: '刺客', hp: 150, atk: 30, attackType: PawnAttackType.melee, remoteBulletId: '', atkRange: 10, moveSpeed: 0.6, atkInterval: 0.9, radius: 20, img: 'bing_4', spinename: 'B_cike' },
};
/** 前排优先/生成优先级：骑兵 > 盾兵 > 刀兵 >  刺客 > 弓兵 */
export const AheadPriority: number[] = [PawnZType.qi,PawnZType.dunpai, PawnZType.dao, PawnZType.cike, PawnZType.gong];

/** 部署顺序适配：当前项目暂用前后排优先级的逆序；原版具体配置数值尚未取得。 */
const DEPLOYMENT_ORDER_BY_TYPE: Record<number, number> = {
  [PawnZType.gong]: 1,
  [PawnZType.cike]: 2,
  [PawnZType.dao]: 3,
  [PawnZType.dunpai]: 4,
  [PawnZType.qi]: 5,
};

/** 第 1-7 局每局可选卡牌次数 */
export const ROUND_PICK_COUNT: number[] = [3, 2, 3, 4, 3, 4, 2];
/** 对战双方初始血量（每输一局扣 1 血，扣完则整场比赛结束） */
export const BATTLE_MAX_HP = 4;
/** 每次选卡展示的候选牌数量 */
export const DRAFT_OFFER_SIZE = 3;

/** 敌方延迟选择时间范围（秒）：xz_time_min ~ xz_time_max */
export const xz_time_min = 2;
export const xz_time_max = 5;

/** 战斗单元生成缩放动画时长（秒） */
export const XZ_SPAWN_ANIM_TIME = 0.5;
/** 战斗单元依次生成的间隔（秒） */
export const XZ_SPAWN_GAP = 0.02;

/** 战斗单元拒排（重排）平移缓动时长（秒） */
export const XZ_MOVE_ANIM_TIME = 0.3;

/**通用特效路径名称 */
export const ZD_Effect_Url = {
  siwang : "si_tongyong",
}

@ccclass('GameModel')
export class GameModel extends BaseModel {
  constructor() { super(); }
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

  /** PawnZType → target_hero_id（1=dao/2=dunpai/3=gong/4=qi；刺客等 map 到 0 由调用方兜底） */
  public static zTypeToTargetHero(type: number): number {
    switch (type) {
      case PawnZType.dao: return 1;
      case PawnZType.dunpai: return 2;
      case PawnZType.gong: return 3;
      case PawnZType.qi: return 4;
      default: return type;
    }
  }


  public createSquadData(): SquadData {
    return { unitCount: {}, unitLevel: {}, targetHeroIds: {}, units: [], lastPick: [], typeSeq: {}, formationRows: [] };
  }

  /** 清理本局选择与生成数据（保留比分和血量用于结算展示） */
  public clearMatchSelectData(): void {
    this.squadMy = this.createSquadData();
    this.squadEn = this.createSquadData();
    this.canChoose = false;
    this.firstPickDone = false;
    this.lastDeployOverflow = 0;
  }

  /** 单兵种可容纳总量 */
  public getUnitCapacity(): number {
    return MAX_UNITS_PER_ROW * MAX_ROWS;
  }

  public createPawn(camp: number, type: number, level: number, pos: Vec3, targetHeroId?: number): MyPawn {
    const sd = camp === PawnCampType.my ? this.squadMy : this.squadEn;
    const tHeroId = targetHeroId !== undefined ? targetHeroId : (sd && sd.targetHeroIds[type] !== undefined ? sd.targetHeroIds[type] : type);
    const cfg = PawnConfig[type];
    const hpMax = cfg.hp + level * 10;
    return {
      camp, type, level,
      targetHeroId: tHeroId,
      hpMax, hp: hpMax,
      atk: cfg.atk + level * 5,
      attackType: cfg.attackType,
      remoteBulletId: cfg.remoteBulletId,
      atkRange: cfg.atkRange,
      moveSpeed: cfg.moveSpeed,
      atkInterval: cfg.atkInterval,
      radius: cfg.radius,
      collisionLayer: 1,
      pos: pos.clone(),
      alive: true,
      state: UnitState.Idle,
      view: null,
      target: null,
      spawnGroupIndex: 0,
      spawnRowIndex: 0,
      formationRowIndex: 0,
      formationColIndex: 0,
      spawnFrom: pos.clone(),
      atkCd: Math.random() * 0.2,
      viewKey: "",
    };
  }

  public totalgrid: { x: number; y: number; iscreator: boolean; }[][] = [];
  public mapWidth = 0;
  public mapHeight = 0;
  public curRound = 1;
  public myWin = 0;
  public enWin = 0;
  /**我方剩余血量（= BATTLE_MAX_HP - enWin），血量扣完则游戏结束 */
  public myHp = 0;
  /**敌方剩余血量（= BATTLE_MAX_HP - myWin） */
  public enHp = 0;
  public playing = false;
  public canChoose = false;
  public firstPickDone = false;
  public lastDeployOverflow = 0;
  public squadMy: SquadData = this.createSquadData();
  public squadEn: SquadData = this.createSquadData();
  public event = new EventTarget();

  /**自己是否使用了天官赐福 */
  public ismyCFTGCF:boolean = false;
  /**敌方是否使用了天官赐福 */
  public isdfCFTGCF:boolean = false;

  public drawGridOnNode(huabi: Graphics, size = GameGridSize) {
    const uiTransform = huabi ? huabi.node.parent.getComponent(UITransform) : null;
    if (!uiTransform) {
      console.error('测试格子绘画，画笔或画笔父节点不存在');
      return;
    }
    this.mapWidth = uiTransform.width;
    this.mapHeight = uiTransform.height;
    this.totalgrid.length = 0;
    const width = uiTransform.width;
    const height = uiTransform.height;
    if (IsCeshi && huabi) {
      huabi.clear();
      huabi.lineWidth = 2;
      huabi.strokeColor = Color.GRAY;
    }
    const startX = -width / 2;
    const startY = height / 2;
    let drawnColumnCount = 0;
    let drawnRowCount = 0;
    for (let y = 0; y < height; y += size) {
      const row: { x: number; y: number; iscreator: boolean; }[] = [];
      for (let x = 0; x < width; x += size) {
        const currentX = startX + x;
        const currentY = startY - y - size;
        row.push({ x: currentX + size / 2, y: currentY + size / 2, iscreator: false });
        if (IsCeshi && huabi) { huabi.rect(currentX, currentY, size, size); huabi.stroke(); }
      }
      drawnColumnCount = row.length;
      drawnRowCount++;
      this.totalgrid.push(row);
    }
    MAX_UNITS_PER_ROW = drawnColumnCount;
    MAX_ROWS = drawnRowCount;
    console.log('[drawGridOnNode] 格子数量', MAX_UNITS_PER_ROW, MAX_ROWS);
  }

  public clearRoundUnits() {
    this.squadMy.units.length = 0;
    this.squadEn.units.length = 0;
  }

  public initRound() {
    this.clearRoundUnits();
    this.playing = false;
    this.canChoose = false;
    this.firstPickDone = false;
    this.event.emit(BattleMsgType.roundInit);
  }

  public onRoundEnd(winCamp: number): boolean {
    if (winCamp === PawnCampType.my) {
      this.myWin++;
      this.enHp = Math.max(0, this.enHp - 1);
    } else {
      this.enWin++;
      this.myHp = Math.max(0, this.myHp - 1);
    }
    this.playing = false;
    this.event.emit(BattleMsgType.roundEnd, winCamp);
    return this.myWin >= 4 || this.enWin >= 4;
  }

  public getLevel(camp: number, type: number): number {
    const sd = camp === PawnCampType.my ? this.squadMy : this.squadEn;
    return sd.unitLevel[type] || 0;
  }

  /** 随机生成一张卡（兵种+数量 1-3） */
  public genCard(camp: number): { type: number; num: number; level: number } {
    const sd = camp === PawnCampType.my ? this.squadMy : this.squadEn;
    const usedTypes = Object.keys(sd.unitCount).filter(k => sd.unitCount[+k] > 0).map(Number);
    let cand: number[];
    if (usedTypes.length >= 4) cand = usedTypes.slice();
    else cand = AheadPriority.slice();
    const type = cand[Math.floor(Math.random() * cand.length)];
    const num = 1 + Math.floor(Math.random() * 3);
    return { type, num, level: this.getLevel(camp, type) };
  }

  /** 累加兵种数量（超过容量时封顶并升 1 级） */
  public applyPick(camp: number, card: { type: number; num: number; level: number }) {
    const sd = camp === PawnCampType.my ? this.squadMy : this.squadEn;
    const cap = this.getUnitCapacity();
    const cur = sd.unitCount[card.type] || 0;
    if (cur + card.num > cap) {
      sd.unitCount[card.type] = cap;
      sd.unitLevel[card.type] = (sd.unitLevel[card.type] || 0) + 1;
    } else {
      sd.unitCount[card.type] = cur + card.num;
    }
    sd.lastPick.push({ type: card.type, num: card.num });
  }

  /**
   * 选牌即时生效入口（对齐 DraftCardEffect.PlayEffect）。
   * 当前实现 spawn / upgrade 即时生效；multiplier / merge / multiplyUpgrade 预留广播。
   * @param camp 选择方
   * @param card 卡数据（含 effectType）
   */
  public playCardEffect(camp: number, card: { type: number; num: number; level: number; effectType: number; targetHeroId?: number; hpPct?: number; atkPct?: number }) {
    const sd = camp === PawnCampType.my ? this.squadMy : this.squadEn;
    // 记录该兵种的 target_hero_id，供创建战斗单元时显示正确的兵种贴图
    if (card.targetHeroId !== undefined) {
      sd.targetHeroIds[card.type] = card.targetHeroId;
    }
    if (card.effectType === DraftEffectType.Upgrade) {
      // 强化：生命+X%、攻击+X%（百分比来自 RougeConfig 解析，本处以 +50%/+25% 为默认基数，
      // 实际数值由调用方在 card 上以 num 高字节/额外字段传入；此处先用标准强化）
      this.applyPick(camp, card);
      this.upgradeUnitTypeImmediate(camp, card.type, card.hpPct || 0, card.atkPct || 0);
    } else if (card.effectType === DraftEffectType.Spawn) {
      this.spawnUnitsImmediate(camp, card.type, card.num, card.level);
    } else if (card.effectType === DraftEffectType.Multiplier) {
      // 数量乘 X：unitCount[type] *= num（factor）
      this.multiplyUnitsImmediate(camp, card.type, card.num);
    } else {
      // Merge / MultiplyUpgrade 预留
      this.applyPick(camp, card);
    }
    // 预留动画演出入口
    const data: CardEffectPlayed = { camp, effectType: card.effectType, card };
    this.event.emit(BattleMsgType.effectPlayed, data);
  }

  /** 即时生成指定数量：写入持久阵型并同时下发新生成与整排移动。 */
  public spawnUnitsImmediate(
    camp: number,
    type: number,
    num: number,
    level: number,
  ): MyPawn[] {
    const sd = camp === PawnCampType.my ? this.squadMy : this.squadEn;
    if (num <= 0) return [];
    sd.unitCount[type] = (sd.unitCount[type] || 0) + num;
    if (level > (sd.unitLevel[type] || 0)) sd.unitLevel[type] = level;
    const arranger = this.defaultArranger(this.mapWidth, this.mapHeight, GameGridSize);
    return this.addAndApplyFormation(camp, type, num, arranger);
  }

  /** 数量乘 X：生成差额单位并直接写入持久阵型。 */
  public multiplyUnitsImmediate(
    camp: number,
    type: number,
    factor: number,
  ): void {
    const sd = camp === PawnCampType.my ? this.squadMy : this.squadEn;
    if (factor <= 0) return;
    const cur = sd.unitCount[type] || 0;
    const next = cur === 0 ? factor : cur * factor;
    const cap = this.getUnitCapacity();
    sd.unitCount[type] = next;
    if (next > cap && (sd.unitLevel[type] || 0) < Math.floor(next / cap)) {
      sd.unitLevel[type] = Math.floor(next / cap);
    }
    if (next <= cur) return;
    const arranger = this.defaultArranger(this.mapWidth, this.mapHeight, GameGridSize);
    this.addAndApplyFormation(camp, type, next - cur, arranger);
  }

  /** 即时升级某兵种：等级+1，并按传入的 hpPct/atkPct 做百分比强化（默认 0/0） */
  public upgradeUnitTypeImmediate(camp: number, type: number, hpPct: number = 0, atkPct: number = 0): void {
    const sd = camp === PawnCampType.my ? this.squadMy : this.squadEn;
    const level = sd.unitLevel[type] || 0;
    for (const u of sd.units) {
      if (!u.alive || u.type !== type) continue;
      const cfg = PawnConfig[type];
      u.level = level;
      // 基础属性 = 兵种基础 + 等级成长；强化卡再叠加百分比
      u.hpMax = Math.floor((cfg.hp + level * 10) * (1 + hpPct / 100));
      u.atk = Math.floor((cfg.atk + level * 5) * (1 + atkPct / 100));
      u.hp = u.hpMax;
      if (u.view) {
        u.view.emit(PawnMsgType.hp, u);
        u.view.emit(PawnMsgType.upgraded, u);
      }
    }
  }

  /** 读取排布器某排的固定槽位容量。 */
  private getRowCapacity(arranger: ArrangerDefinition, rowIndex: number): number {
    const configured = arranger.rows[rowIndex] !== undefined ? arranger.rows[rowIndex] : arranger.columnCount;
    return Math.max(0, Math.min(MAX_UNITS_PER_ROW, configured));
  }

  /** 排布器实际可用的排数。 */
  private getArrangerRowCount(arranger: ArrangerDefinition): number {
    return arranger.rows.length > 0 ? arranger.rows.length : (arranger.columnCount > 0 ? 1 : 0);
  }

  /** 建立或补齐持久阵型数据。 */
  private ensureFormationRows(sd: SquadData, arranger: ArrangerDefinition): void {
    const rowCount = this.getArrangerRowCount(arranger);
    while (sd.formationRows.length < rowCount) {
      const capacity = this.getRowCapacity(arranger, sd.formationRows.length);
      sd.formationRows.push(Array.from({ length: capacity }, () => -1));
    }
    for (let rowIndex = 0; rowIndex < rowCount; rowIndex++) {
      const capacity = this.getRowCapacity(arranger, rowIndex);
      const row = sd.formationRows[rowIndex];
      while (row.length < capacity) row.push(-1);
      if (row.length > capacity) row.length = capacity;
    }
    if (sd.formationRows.length > rowCount) sd.formationRows.length = rowCount;
  }

  /** 排内生成顺序：从中心向左右成对展开，先左后右。 */
  private getRowFillOrder(capacity: number): number[] {
    const order: number[] = [];
    if (capacity <= 0) return order;
    if (capacity === 1) return [0];

    const center = Math.floor(capacity / 2);
    if (capacity % 2 === 1) {
      order.push(center);
      for (let offset = 1; center - offset >= 0; offset++) {
        order.push(center - offset);
        order.push(center + offset);
      }
      return order;
    }

    let left = center - 1;
    let right = center;
    while (left >= 0 && right < capacity) {
      order.push(left);
      order.push(right);
      left--;
      right++;
    }
    return order;
  }

  /** 从最外侧向内部的站位顺序，用于满排抽走左右单位。 */
  private getRowOuterOrder(capacity: number): number[] {
    const order: number[] = [];
    const pairs = Math.floor(capacity / 2);
    for (let offset = 0; offset < pairs; offset++) {
      order.push(offset);
      order.push(capacity - 1 - offset);
    }
    if (capacity % 2 === 1) order.push(Math.floor(capacity / 2));
    return order;
  }

  /** 同一排内两两一组，左右两个位置共用同一个动画组。 */
  private getSpawnGroupIndex(capacity: number, colIndex: number): number {
    const order = this.getRowFillOrder(capacity);
    const index = order.indexOf(colIndex);
    if (index < 0) return 0;
    return capacity % 2 === 1 ? Math.floor((index + 1) / 2) : Math.floor(index / 2);
  }

  private rowOccupiedCount(sd: SquadData, rowIndex: number): number {
    const row = sd.formationRows[rowIndex];
    if (row === undefined) return 0;
    let count = 0;
    for (const type of row) {
      if (type !== -1) count++;
    }
    return count;
  }

  private getRowType(sd: SquadData, rowIndex: number): number {
    const row = sd.formationRows[rowIndex];
    if (row === undefined) return -1;
    for (const type of row) {
      if (type !== -1) return type;
    }
    return -1;
  }

  private findEmptyRow(sd: SquadData, start: number, end: number, step: number): number {
    for (let rowIndex = start; rowIndex !== end; rowIndex += step) {
      if (this.rowOccupiedCount(sd, rowIndex) === 0) return rowIndex;
    }
    return -1;
  }

  /** 整排移动并记录每个阵型单位的起点、终点。 */
  private moveFormationRow(sd: SquadData, fromRow: number, toRow: number, mutation: FormationMutation): void {
    const from = sd.formationRows[fromRow];
    const to = sd.formationRows[toRow];
    if (from === undefined || to === undefined) return;
    for (let colIndex = 0; colIndex < from.length; colIndex++) {
      const type = from[colIndex];
      if (type === -1) continue;
      to[colIndex] = type;
      from[colIndex] = -1;
      mutation.steps.push({
        slot: null,
        move: {
          type,
          fromRowIndex: fromRow,
          fromColIndex: colIndex,
          toRowIndex: toRow,
          toColIndex: colIndex,
        },
      });
    }
  }

  /** 为不同兵种腾出插入排：优先使用后方空排，后方已满时再向地图中心腾排。 */
  private openDifferentTypeInsertionRow(sd: SquadData, boundaryRow: number, mutation: FormationMutation): number {
    if (this.rowOccupiedCount(sd, boundaryRow) === 0) return boundaryRow;
    const rowCount = sd.formationRows.length;
    const rearGap = this.findEmptyRow(sd, boundaryRow - 1, -1, -1);
    if (rearGap >= 0) {
      for (let row = rearGap; row < boundaryRow - 1; row++) {
        this.moveFormationRow(sd, row + 1, row, mutation);
      }
      return boundaryRow - 1;
    }
    const frontGap = this.findEmptyRow(sd, boundaryRow + 1, rowCount, 1);
    if (frontGap >= 0) {
      for (let row = frontGap; row > boundaryRow; row--) {
        this.moveFormationRow(sd, row - 1, row, mutation);
      }
      return boundaryRow;
    }
    return -1;
  }

  /** 不同兵种按部署优先级寻找应插入的排。 */
  private findTypeInsertionRow(sd: SquadData, type: number): number {
    const rowCount = sd.formationRows.length;
    if (rowCount === 0) return 0;
    const desiredOrder = DEPLOYMENT_ORDER_BY_TYPE[type];
    let lastOccupied = -1;
    for (let rowIndex = 0; rowIndex < rowCount; rowIndex++) {
      const rowType = this.getRowType(sd, rowIndex);
      if (rowType === -1) continue;
      lastOccupied = rowIndex;
      if (DEPLOYMENT_ORDER_BY_TYPE[rowType] > desiredOrder) {
        const rearCandidate = rowIndex - 1;
        if (rearCandidate >= 0 && this.rowOccupiedCount(sd, rearCandidate) === 0) return rearCandidate;
        return rowIndex;
      }
    }
    return lastOccupied < 0 ? 1 : Math.min(lastOccupied + 1, rowCount - 1);
  }

  /** 在目标排补入指定兵种，并记录新站位。 */
  private fillFormationRow(sd: SquadData, rowIndex: number, type: number, count: number, mutation: FormationMutation): number {
    const row = sd.formationRows[rowIndex];
    if (row === undefined) return 0;
    let filled = 0;
    for (const colIndex of this.getRowFillOrder(row.length)) {
      if (row[colIndex] !== -1) continue;
      row[colIndex] = type;
      mutation.steps.push({
        slot: { type, rowIndex, colIndex },
        move: null,
      });
      filled++;
      if (filled >= count) break;
    }
    return filled;
  }

  /** 同兵种满排时向中心方向扩排；后方有空排时只后移当前排并补新站位。 */
  private expandSameTypeRow(sd: SquadData, sameRows: number[], mutation: FormationMutation): number {
    const sourceRow = sameRows[sameRows.length - 1];
    const rowCount = sd.formationRows.length;
    const targetRow = sourceRow + 1;
    if (targetRow >= rowCount) return -1;
    if (this.rowOccupiedCount(sd, targetRow) > 0) {
      const frontGap = this.findEmptyRow(sd, targetRow + 1, rowCount, 1);
      if (frontGap >= 0) {
        for (let row = frontGap; row > targetRow; row--) {
          this.moveFormationRow(sd, row - 1, row, mutation);
        }
      } else {
        const rearGap = this.findEmptyRow(sd, sourceRow - 1, -1, -1);
        if (rearGap < 0) return -1;
        for (let row = rearGap; row < sourceRow; row++) {
          this.moveFormationRow(sd, row + 1, row, mutation);
        }
        return sourceRow;
      }
    }
    const source = sd.formationRows[sourceRow];
    const target = sd.formationRows[targetRow];
    const sourceCols: number[] = [];
    for (const colIndex of this.getRowOuterOrder(source.length)) {
      if (source[colIndex] === -1) continue;
      sourceCols.push(colIndex);
      if (sourceCols.length === 2) break;
    }
    const targetCols = this.getRowFillOrder(target.length).filter(col => target[col] === -1).slice(0, sourceCols.length);
    const moveCount = Math.min(sourceCols.length, targetCols.length);
    for (let i = 0; i < moveCount; i++) {
      const fromCol = sourceCols[i];
      const toCol = targetCols[i];
      const type = source[fromCol];
      source[fromCol] = -1;
      target[toCol] = type;
      mutation.steps.push({
        slot: null,
        move: {
          type,
          fromRowIndex: sourceRow,
          fromColIndex: fromCol,
          toRowIndex: targetRow,
          toColIndex: toCol,
        },
      });
    }
    return moveCount > 0 ? sourceRow : -1;
  }

  /** 把新增兵力写入阵型，返回新增站位和已有单位移动记录。 */
  private addFormationUnits(sd: SquadData, type: number, count: number, arranger: ArrangerDefinition): FormationMutation {
    this.ensureFormationRows(sd, arranger);
    const mutation: FormationMutation = { steps: [] };
    let remaining = count;
    while (remaining > 0) {
      const sameRows: number[] = [];
      for (let rowIndex = 0; rowIndex < sd.formationRows.length; rowIndex++) {
        if (this.getRowType(sd, rowIndex) === type) sameRows.push(rowIndex);
      }
      let targetRow = -1;
      if (sameRows.length > 0) {
        targetRow = sameRows.find(rowIndex => this.rowOccupiedCount(sd, rowIndex) < sd.formationRows[rowIndex].length) ?? -1;
        if (targetRow < 0) targetRow = this.expandSameTypeRow(sd, sameRows, mutation);
      } else {
        targetRow = this.findTypeInsertionRow(sd, type);
        if (this.rowOccupiedCount(sd, targetRow) > 0) {
          targetRow = this.openDifferentTypeInsertionRow(sd, targetRow, mutation);
        }
      }
      if (targetRow < 0) break;
      const filled = this.fillFormationRow(sd, targetRow, type, remaining, mutation);
      if (filled <= 0) break;
      remaining -= filled;
    }
    return mutation;
  }

  private getCampArranger(camp: number, arranger: ArrangerDefinition): ArrangerDefinition {
    const originY = camp === PawnCampType.my ? arranger.originY : -arranger.originY;
    const rowDistance = camp === PawnCampType.my ? arranger.rowDistance : -arranger.rowDistance;
    return { ...arranger, originY, rowDistance };
  }

  private nextViewKey(sd: SquadData, camp: number, type: number): string {
    const next = (sd.typeSeq[type] || 0) + 1;
    sd.typeSeq[type] = next;
    return camp + ':' + type + ':' + next;
  }

  private applyFormationMutation(camp: number, sd: SquadData, mutation: FormationMutation, arranger: ArrangerDefinition): MyPawn[] {
    const effectiveArranger = this.getCampArranger(camp, arranger);
    const oldUnits = sd.units.filter(unit => unit.alive);
    const unitsBySlot = new Map<string, MyPawn>();
    for (const unit of oldUnits) {
      unitsBySlot.set([unit.formationRowIndex, unit.formationColIndex, unit.type].join(String.fromCharCode(58)), unit);
    }

    const newUnitsBySlot = new Map<string, number>();
    const plannedNewUnits = new Map<number, ArrangementSlot>();
    const movedFrom = new Map<MyPawn, Vec3>();
    const unitFinalSlots = new Map<MyPawn, ArrangementSlot>();
    let nextNewUnitId = 0;

    // 按实际执行顺序重放阵型步骤，区分已有单位、新单位以及它们的最终槽位。
    for (const step of mutation.steps) {
      if (step.slot !== null) {
        const newUnitId = nextNewUnitId++;
        const slot = step.slot;
        newUnitsBySlot.set([slot.rowIndex, slot.colIndex, slot.type].join(String.fromCharCode(58)), newUnitId);
        plannedNewUnits.set(newUnitId, { type: slot.type, rowIndex: slot.rowIndex, colIndex: slot.colIndex });
        continue;
      }

      const move = step.move;
      if (move === null) continue;
      const fromKey = [move.fromRowIndex, move.fromColIndex, move.type].join(String.fromCharCode(58));
      const toKey = [move.toRowIndex, move.toColIndex, move.type].join(String.fromCharCode(58));
      const newUnitId = newUnitsBySlot.get(fromKey);
      if (newUnitId !== undefined) {
        newUnitsBySlot.delete(fromKey);
        newUnitsBySlot.set(toKey, newUnitId);
        plannedNewUnits.set(newUnitId, { type: move.type, rowIndex: move.toRowIndex, colIndex: move.toColIndex });
        continue;
      }

      const unit = unitsBySlot.get(fromKey);
      if (unit === undefined) continue;
      unitsBySlot.delete(fromKey);
      unitsBySlot.set(toKey, unit);
      if (!movedFrom.has(unit)) movedFrom.set(unit, unit.pos.clone());
      unitFinalSlots.set(unit, { type: unit.type, rowIndex: move.toRowIndex, colIndex: move.toColIndex });
    }

    const newSlots = Array.from(plannedNewUnits.values()).sort((left, right) => {
      if (left.rowIndex !== right.rowIndex) return left.rowIndex - right.rowIndex;
      return left.colIndex - right.colIndex;
    });
    const newUnits: MyPawn[] = [];
    for (const slot of newSlots) {
      const pos = this.arrangerGetPosition(effectiveArranger, slot.rowIndex, slot.colIndex);
      const pawn = this.createPawn(camp, slot.type, this.getLevel(camp, slot.type), pos);
      pawn.formationRowIndex = slot.rowIndex;
      pawn.formationColIndex = slot.colIndex;
      pawn.spawnRowIndex = slot.rowIndex;
      pawn.spawnFrom = pos.clone();
      pawn.spawnGroupIndex = this.getSpawnGroupIndex(this.getRowCapacity(arranger, slot.rowIndex), slot.colIndex);
      pawn.viewKey = this.nextViewKey(sd, camp, slot.type);
      newUnits.push(pawn);
    }

    const movedUnits: MyPawn[] = [];
    for (const [unit, slot] of unitFinalSlots) {
      if (unit.formationRowIndex === slot.rowIndex && unit.formationColIndex === slot.colIndex) continue;
      const to = this.arrangerGetPosition(effectiveArranger, slot.rowIndex, slot.colIndex);
      unit.formationRowIndex = slot.rowIndex;
      unit.formationColIndex = slot.colIndex;
      unit.spawnRowIndex = slot.rowIndex;
      unit.spawnGroupIndex = this.getSpawnGroupIndex(this.getRowCapacity(arranger, slot.rowIndex), slot.colIndex);
      unit.pos.set(to.x, to.y, 0);
      movedUnits.push(unit);
    }

    sd.units = oldUnits.concat(newUnits);
    sd.units.sort((left, right) => {
      const leftOrder = DEPLOYMENT_ORDER_BY_TYPE[left.type];
      const rightOrder = DEPLOYMENT_ORDER_BY_TYPE[right.type];
      if (leftOrder !== rightOrder) return leftOrder - rightOrder;
      if (left.formationRowIndex !== right.formationRowIndex) return left.formationRowIndex - right.formationRowIndex;
      return left.formationColIndex - right.formationColIndex;
    });
    for (const pawn of newUnits) {
      this.event.emit(BattleMsgType.pawnSpawned, pawn, camp, pawn.spawnGroupIndex);
    }
    for (const pawn of movedUnits) {
      this.event.emit(BattleMsgType.pawnRearranged, pawn, movedFrom.get(pawn)!, pawn.pos.clone(), camp, pawn.spawnGroupIndex);
    }
    this.lastDeployOverflow = 0;
    return newUnits;
  }

  private addAndApplyFormation(camp: number, type: number, count: number, arranger: ArrangerDefinition): MyPawn[] {
    const sd = camp === PawnCampType.my ? this.squadMy : this.squadEn;
    const mutation = this.addFormationUnits(sd, type, count, arranger);
    return this.applyFormationMutation(camp, sd, mutation, arranger);
  }

  /** 下一轮直接从持久化阵型恢复全部单位，不重新计算兵种占排。 */
  public planArrangement(sd: SquadData, camp: number, arranger: ArrangerDefinition): ArrangementPlan {
    this.ensureFormationRows(sd, arranger);
    const occupied = sd.formationRows.some(row => row.some(type => type !== -1));
    if (!occupied) {
      const types = Object.keys(sd.unitCount).filter(key => (sd.unitCount[+key] || 0) > 0).map(Number);
      types.sort((left, right) => DEPLOYMENT_ORDER_BY_TYPE[left] - DEPLOYMENT_ORDER_BY_TYPE[right]);
      for (const type of types) this.addFormationUnits(sd, type, sd.unitCount[type], arranger);
    }
    const plan: ArrangementPlan = {
      placements: [],
      slotted: [],
      overflow: [],
      newUnits: [],
      movedUnits: [],
    };
    const effectiveArranger = this.getCampArranger(camp, arranger);
    for (let rowIndex = 0; rowIndex < sd.formationRows.length; rowIndex++) {
      const row = sd.formationRows[rowIndex];
      for (const colIndex of this.getRowFillOrder(row.length)) {
        const type = row[colIndex];
        if (type === -1) continue;
        const pos = this.arrangerGetPosition(effectiveArranger, rowIndex, colIndex);
        const pawn = this.createPawn(camp, type, this.getLevel(camp, type), pos);
        pawn.formationRowIndex = rowIndex;
        pawn.formationColIndex = colIndex;
        pawn.spawnRowIndex = rowIndex;
        pawn.spawnFrom = pos.clone();
        pawn.spawnGroupIndex = this.getSpawnGroupIndex(row.length, colIndex);
        pawn.viewKey = this.nextViewKey(sd, camp, type);
        plan.slotted.push(pawn);
      }
    }
    plan.placements = plan.slotted;
    this.lastDeployOverflow = 0;
    return plan;
  }

  /** 按排布器固定槽位计算坐标，列距不随本排实际数量变化。 */
  private arrangerGetPosition(arr: ArrangerDefinition, rowIndex: number, colIndex: number): Vec3 {
    const cols = this.getRowCapacity(arr, rowIndex);
    const half = (cols - 1) / 2;
    const x0 = arr.originX + (colIndex - half) * arr.columnDistance;
    const y0 = arr.originY + arr.rowDistance * rowIndex;
    const rad = (arr.rotationDegrees * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    return v3(x0 * cos - y0 * sin, x0 * sin + y0 * cos, 0);
  }

  /** 构建默认排布器：每方 8 排，rowIndex=0 为最后排，rowIndex=1 为首次生成排。 */
  public defaultArranger(width: number, height: number, gridSize: number = GameGridSize): ArrangerDefinition {
    const columnCount = Math.max(1, Math.ceil(width / gridSize));
    const gridRows = Math.max(2, Math.ceil(height / gridSize));
    const rowsPerCamp = Math.max(1, Math.min(MAX_ROWS, Math.floor(gridRows / 2)));
    const rows: number[] = [];
    for (let i = 0; i < rowsPerCamp; i++) rows.push(columnCount);
    return {
      rows,
      columnCount,
      rowDistance: gridSize,
      columnDistance: gridSize,
      originX: 0,
      originY: -((gridRows - 1) * gridSize) / 2,
      rotationDegrees: 0,
    };
  }

  public deploy(sd: SquadData, camp: number): MyPawn[] {
    const arranger = this.defaultArranger(this.mapWidth, this.mapHeight, GameGridSize);
    const plan = this.planArrangement(sd, camp, arranger);
    sd.units = plan.placements;
    this.lastDeployOverflow = plan.overflow.length;
    return plan.placements;
  }

  public countAlive(units: MyPawn[]): number {
    let n = 0;
    for (const u of units) { if (u.alive) n++; }
    return n;
  }

  // ==================== 体积碰撞（对齐原版） ====================

  /** 层是否碰撞（默认同层碰撞；预留飞行层逻辑） */
  public layersCollide(layerA: number, layerB: number): boolean {
    return layerA === layerB;
  }

  /** 收集双方所有存活单元的碰撞体 */
  private collectCollisionBodies(): CollisionBody[] {
    const bodies: CollisionBody[] = [];
    const add = (units: MyPawn[]) => {
      for (const u of units) {
        if (!u.alive) continue;
        bodies.push({ x: u.pos.x, y: u.pos.y, radius: u.radius, layer: u.collisionLayer, moved: false, unit: u });
      }
    };
    add(this.squadMy.units);
    add(this.squadEn.units);
    return bodies;
  }

  /** 场地墙（含单位半径），返回 null 表示不限制 */
  private arenaWalls(): CollisionWalls | null {
    if (!this.mapWidth || !this.mapHeight) return null;
    return { xMin: -this.mapWidth / 2, xMax: this.mapWidth / 2, yMin: -this.mapHeight / 2, yMax: this.mapHeight / 2 };
  }

  /** 把圆心钳制在墙内（考虑半径） */
  private keepInside(body: CollisionBody, walls: CollisionWalls): void {
    body.x = Math.max(walls.xMin + body.radius, Math.min(walls.xMax - body.radius, body.x));
    body.y = Math.max(walls.yMin + body.radius, Math.min(walls.yMax - body.radius, body.y));
  }

  /**
   * 圆-圆解重叠（对齐 FormationDepenetration.Resolve）：
   * 按半径对半推开、完全重合用固定方向、每轮做墙体约束、最多 32 轮。
   */
  public resolveOverlaps(bodies: CollisionBody[], walls: CollisionWalls | null): void {
    if (!bodies || bodies.length < 2) return;
    let pass = 0;
    let anyMoved = true;
    const count = bodies.length;
    while (anyMoved && pass < OVERLAP_MAX_PASSES) {
      anyMoved = false;
      for (let i = 0; i < count; i++) {
        const a = bodies[i];
        if (!a.unit.alive) continue;
        for (let j = i + 1; j < count; j++) {
          const b = bodies[j];
          if (!b.unit.alive) continue;
          if (!this.layersCollide(a.layer, b.layer)) continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dSq = dx * dx + dy * dy;
          const minDist = a.radius + b.radius;
          if (dSq >= minDist * minDist) continue;
          let nx: number, ny: number;
          const d = Math.sqrt(dSq);
          if (d <= 0.000001) {
            // 完全重合：取确定性方向（按双方在数组中的相对位置轮流）
            const n = COINCIDENT_NORMALS[(i + j) % COINCIDENT_NORMALS.length];
            nx = n.x; ny = n.y;
            a.x -= nx * 0.5; a.y -= ny * 0.5;
            b.x += nx * 0.5; b.y += ny * 0.5;
          } else {
            nx = dx / d; ny = dy / d;
            const overlap = minDist - d;
            const half = overlap / 2;
            a.x -= nx * half; a.y -= ny * half;
            b.x += nx * half; b.y += ny * half;
          }
          a.moved = true; b.moved = true;
          anyMoved = true;
        }
      }
      if (walls) {
        for (const body of bodies) {
          if (body.moved) this.keepInside(body, walls);
          body.moved = false;
        }
      } else {
        for (const body of bodies) body.moved = false;
      }
      pass++;
    }
    // 写回实际单位坐标
    for (const body of bodies) {
      if (body.unit.pos.x !== body.x || body.unit.pos.y !== body.y) {
        body.unit.pos.set(body.x, body.y, 0);
      }
    }
  }

  /** 对整个战场做一次碰撞解重叠（部署后 / 每帧移动后调用） */
  public settleField(): void {
    const bodies = this.collectCollisionBodies();
    this.resolveOverlaps(bodies, this.arenaWalls());
  }

  // ==================== 战斗循环 ====================

  /** 每帧推进战斗：双方交替行动，一方全灭立即结束本局 */
  public battleUpdate(dt: number): void {
    if (!this.playing) return;
    const pawnModel = PawnModel.Self();
    const allies = this.squadMy.units;
    const enemies = this.squadEn.units;
    const maxLen = Math.max(allies.length, enemies.length);
    for (let i = 0; i < maxLen; i++) {
      if (!this.playing) break;
      const a = allies[i];
      if (a && a.alive) {
        pawnModel.stepPawn(a, enemies, dt, this.mapWidth, this.mapHeight);
        if (this.countAlive(enemies) === 0) { this.onRoundEnd(PawnCampType.my); break; }
      }
      if (!this.playing) break;
      const e = enemies[i];
      if (e && e.alive) {
        pawnModel.stepPawn(e, allies, dt, this.mapWidth, this.mapHeight);
        if (this.countAlive(allies) === 0) { this.onRoundEnd(PawnCampType.diren); break; }
      }
    }
    // 移动后统一解重叠（敌我双方、地面层），再同步视图
    this.settleField();
    pawnModel.syncPawnViews(allies);
    pawnModel.syncPawnViews(enemies);
    this.checkRoundEnd();
  }

  /** 判定是否一方全灭，结束本局 */
  public checkRoundEnd(): void {
    if (!this.playing) return;
    if (this.countAlive(this.squadEn.units) === 0) {
      this.onRoundEnd(PawnCampType.my);
      return;
    }
    if (this.countAlive(this.squadMy.units) === 0) {
      this.onRoundEnd(PawnCampType.diren);
    }
  }
}
