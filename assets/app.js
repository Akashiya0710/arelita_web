(function () {
  "use strict";

  const DATA = window.ARELITA_DATA || { characters: [], lore: [], stories: [], attributeCategories: [] };
  const characters = DATA.characters || [];
  const loreDocs = DATA.lore || [];
  const stories = DATA.stories || [];
  const attributeCategories = toArray(DATA.attributeCategories);

  function toArray(val) {
    if (!val) return [];
    return Array.isArray(val) ? val : [val];
  }

  // Canonical World-Setting Races (現存 12 族 + 已消失 9 族 + 不明種族)
  const CANONICAL_RACES = [
    // 現存 12 族
    "人類", "惡魔", "天使", "墮天使", "元素族", "獸人族",
    "龍族", "亡靈族", "不死族", "血魔族", "妖精族", "幻想種",
    // 已消失 9 族
    "吸血鬼", "妖怪", "妖魔", "精靈", "史萊姆妖",
    "巨人族", "矮人族", "哥布林族", "影魔族",
    // 獨立拆分不明種族
    "不明種族"
  ];

  function extractCharacterRaces(rawRace) {
    const s = String(rawRace || "").trim();
    if (!s || s === "不明" || s === "未知" || s === "?") {
      return ["不明種族"];
    }
    const matched = new Set();
    if (/人類|人族/.test(s)) matched.add("人類");
    if (/墮天使/.test(s)) matched.add("墮天使");
    if (/(^|[^墮])天使/.test(s)) matched.add("天使");
    if (/惡魔/.test(s)) matched.add("惡魔");
    if (/元素|水族|火族|草族|光族|暗族|風族/.test(s)) matched.add("元素族");
    if (/獸人/.test(s)) matched.add("獸人族");
    if (/龍/.test(s)) matched.add("龍族");
    if (/亡靈/.test(s)) matched.add("亡靈族");
    if (/不死/.test(s)) matched.add("不死族");
    if (/血魔/.test(s)) matched.add("血魔族");
    if (/妖精/.test(s)) matched.add("妖精族");
    if (/幻想種/.test(s)) matched.add("幻想種");
    if (/吸血鬼|吸血種/.test(s)) matched.add("吸血鬼");
    if (/妖怪|妖狐|鬼族/.test(s)) matched.add("妖怪");
    if (/妖魔/.test(s)) matched.add("妖魔");
    if (/精靈/.test(s)) matched.add("精靈");
    if (/史萊姆/.test(s)) matched.add("史萊姆妖");
    if (/巨人/.test(s)) matched.add("巨人族");
    if (/矮人/.test(s)) matched.add("矮人族");
    if (/哥布林/.test(s)) matched.add("哥布林族");
    if (/影魔/.test(s)) matched.add("影魔族");
    if (/不明|未知|機械生命體|虛空種族|靈族/.test(s)) matched.add("不明種族");

    if (matched.size === 0) {
      matched.add("不明種族");
    }
    return CANONICAL_RACES.filter((r) => matched.has(r));
  }

  function parseAttributeTokens(rawAttr) {
    const s = String(rawAttr || "").trim();
    if (!s) return [];
    return s
      .split(/[,、，\n\s]+/)
      .map((t) => t.trim())
      .filter(Boolean);
  }

  characters.forEach((c) => {
    c.identities = toArray(c.identities);
    c.abilities = toArray(c.abilities);
    c.profile = c.profile || {};
    c.subFaction = c.subFaction || "";
    c.power = c.power || "";
    c.story = c.story || "";
    c.raceCategories = extractCharacterRaces(c.profile["種族"]);
    c.attrTokens = parseAttributeTokens(c.profile["屬性"]);
  });

  loreDocs.forEach((d) => {
    d.blocks = toArray(d.blocks);
  });

  stories.forEach((s) => {
    s.paragraphs = toArray(s.paragraphs);
  });

  // Build Attribute Lookup Map across all 17 Categories
  const attributeLookupMap = new Map();
  let totalAttributeItemsCount = 0;
  attributeCategories.forEach((cat) => {
    cat.items = toArray(cat.items);
    cat.items.forEach((item) => {
      totalAttributeItemsCount++;
      attributeLookupMap.set(item.name, item);
      // Support slash-separated aliases like "破壞 / 毀滅"
      if (item.name.includes("/")) {
        item.name.split("/").forEach((part) => {
          const clean = part.trim();
          if (clean && !attributeLookupMap.has(clean)) {
            attributeLookupMap.set(clean, item);
          }
        });
      }
    });
  });
  // Explicit common aliases (e.g. 黑神之火 -> 黑神之炎, 海 -> 海洋)
  if (attributeLookupMap.has("黑神之炎") && !attributeLookupMap.has("黑神之火")) {
    attributeLookupMap.set("黑神之火", attributeLookupMap.get("黑神之炎"));
  }
  if (attributeLookupMap.has("海洋") && !attributeLookupMap.has("海")) {
    attributeLookupMap.set("海", attributeLookupMap.get("海洋"));
  }

  function findAttributeRecord(attrToken) {
    const clean = String(attrToken || "").trim();
    if (!clean) return null;
    if (attributeLookupMap.has(clean)) return attributeLookupMap.get(clean);
    if (clean.includes("/")) {
      for (const p of clean.split("/")) {
        const sub = p.trim();
        if (attributeLookupMap.has(sub)) return attributeLookupMap.get(sub);
      }
    }
    return null;
  }

  // Attribute Individual Visual & Color-Block Design System (155 種屬性個別配色、漸層、金邊與裝飾紋章)
  const ATTRIBUTE_VISUAL_SPECS = {
    // 一、火屬性（17 種）
    "火": { style: "background:#b91c1c;border-color:#f87171;color:#fff7ed;" },
    "炎": { style: "background:linear-gradient(135deg,#c2410c,#dc2626);border-color:#fb923c;color:#fff7ed;" },
    "爆炎": { style: "background:linear-gradient(135deg,#9a3412,#dc2626 58%,#6b21a8);border-color:#facc15;color:#fef9c3;box-shadow:0 0 8px rgba(250,204,21,0.28);", icon: "💥", isSupreme: true },
    "薪火": { style: "background:linear-gradient(135deg,#78350f,#ea580c);border-color:#fde047;color:#fef9c3;", icon: "🔥" },
    "紅蓮": { style: "background:linear-gradient(135deg,#881337,#e11d48 55%,#d97706);border-color:#fde047;color:#fef08a;box-shadow:0 0 9px rgba(251,191,36,0.32);", icon: "🪷", isSupreme: true },
    "黑神之炎": { style: "background:linear-gradient(135deg,#18181b 0%,#27272a 58%,#450a0a 100%);border-color:#ff4500;color:#ff9e7d;box-shadow:0 0 10px rgba(255,69,0,0.35);", icon: "✦", isSupreme: true },
    "黑神之火": { style: "background:linear-gradient(135deg,#18181b 0%,#27272a 58%,#450a0a 100%);border-color:#ff4500;color:#ff9e7d;box-shadow:0 0 10px rgba(255,69,0,0.35);", icon: "✦", isSupreme: true },
    "煉獄": { style: "background:linear-gradient(135deg,#450a0a,#991b1b 55%,#ea580c);border-color:#fb923c;color:#ffedd5;box-shadow:0 0 8px rgba(234,88,12,0.3);", icon: "🔥", isSupreme: true },
    "地獄火": { style: "background:linear-gradient(135deg,#1f0812,#7f1d1d 60%,#c2410c);border-color:#ef4444;color:#fecaca;", icon: "💀" },
    "靜默影焰": { style: "background:linear-gradient(135deg,#0f172a,#1e1b4b 55%,#7c2d12);border-color:#fb923c;color:#fed7aa;box-shadow:0 0 8px rgba(251,146,60,0.26);", icon: "🌑", isSupreme: true },
    "蒼炎": { style: "background:linear-gradient(135deg,#0c4a6e,#1d4ed8 55%,#0284c7);border-color:#38bdf8;color:#e0f2fe;box-shadow:0 0 8px rgba(56,189,248,0.3);", icon: "💠", isSupreme: true },
    "紫火": { style: "background:linear-gradient(135deg,#3b0764,#6b21a8 55%,#9d174d);border-color:#e879f9;color:#f5d0fe;" },
    "銀火": { style: "background:linear-gradient(135deg,#334155,#64748b 50%,#c2410c);border-color:#e2e8f0;color:#f8fafc;" },
    "月炎": { style: "background:linear-gradient(135deg,#1e1b4b,#4338ca 50%,#c2410c);border-color:#fde047;color:#fef9c3;", icon: "🌙" },
    "聖火": { style: "background:linear-gradient(135deg,#92400e,#ea580c 50%,#ca8a04);border-color:#fef08a;color:#fefce8;box-shadow:0 0 8px rgba(254,240,138,0.3);", icon: "✨", isSupreme: true },
    "岩漿": { style: "background:linear-gradient(135deg,#451a03,#9a3412 55%,#dc2626);border-color:#f97316;color:#ffedd5;" },
    "灰燼": { style: "background:linear-gradient(135deg,#27272a,#52525b 60%,#7c2d12);border-color:#fb923c;color:#e4e4e7;" },
    "神龍之炎": { style: "background:linear-gradient(135deg,#7f1d1d 0%,#c2410c 52%,#b45309 100%);border-color:#fde047;color:#fef08a;box-shadow:0 0 10px rgba(253,224,71,0.38);", icon: "🐉", isSupreme: true },

    // 二、水與冰雪屬性
    "水": { style: "background:#1d4ed8;border-color:#60a5fa;color:#eff6ff;" },
    "海洋": { style: "background:linear-gradient(135deg,#0c4a6e,#1e3a8a 58%,#0369a1);border-color:#38bdf8;color:#e0f2fe;", icon: "🌊" },
    "源水": { style: "background:linear-gradient(135deg,#082f49 0%,#1d4ed8 52%,#0d9488 100%);border-color:#fde047;color:#fef9c3;box-shadow:0 0 10px rgba(253,224,71,0.36);", icon: "👑", isSupreme: true },
    "月水": { style: "background:linear-gradient(135deg,#1e1b4b,#1d4ed8 55%,#0284c7);border-color:#fef08a;color:#e0f2fe;", icon: "🌙" },
    "霧": { style: "background:linear-gradient(135deg,#1e293b,#0f766e);border-color:#99f6e4;color:#ccfbf1;" },
    "冰": { style: "background:#0e7490;border-color:#38bdf8;color:#ecfeff;" },
    "雪": { style: "background:#0369a1;border-color:#bae6fd;color:#f0f9ff;" },
    "冰雪": { style: "background:linear-gradient(135deg,#0e7490,#1d4ed8);border-color:#7dd3fc;color:#e0f2fe;", icon: "❄️" },
    "霜": { style: "background:#155e75;border-color:#a5f3fc;color:#ecfeff;" },
    "銀雪": { style: "background:linear-gradient(135deg,#334155,#0891b2);border-color:#e2e8f0;color:#f8fafc;" },
    "冰晶": { style: "background:linear-gradient(135deg,#0891b2,#2563eb);border-color:#cffafe;color:#ecfeff;", icon: "💎" },
    "冰楔": { style: "background:linear-gradient(135deg,#164e63,#0284c7);border-color:#67e8f9;color:#cffafe;" },
    "凍魂寒霜": { style: "background:linear-gradient(135deg,#0f172a,#0e7490 55%,#581c87);border-color:#67e8f9;color:#cffafe;box-shadow:0 0 8px rgba(103,232,249,0.28);", icon: "❄️", isSupreme: true },
    "邪冰": { style: "background:linear-gradient(135deg,#1e1b38,#0e7490);border-color:#c084fc;color:#e9d5ff;" },
    "神龍之水": { style: "background:linear-gradient(135deg,#1e3a8a 0%,#0284c7 52%,#0d9488 100%);border-color:#fde047;color:#fef08a;box-shadow:0 0 10px rgba(253,224,71,0.38);", icon: "🐉", isSupreme: true },

    // 三、風與空氣屬性（6 種）
    "風": { style: "background:#047857;border-color:#34d399;color:#ecfdf5;" },
    "空氣": { style: "background:linear-gradient(135deg,#0f766e,#0284c7);border-color:#99f6e4;color:#f0fdfa;" },
    "嵐": { style: "background:linear-gradient(135deg,#064e3b,#047857 55%,#0f766e);border-color:#6ee7b7;color:#d1fae5;", icon: "🌪️" },
    "天氣": { style: "background:linear-gradient(135deg,#0369a1,#059669 55%,#ca8a04);border-color:#fde047;color:#fef9c3;", icon: "⛅", isSupreme: true },
    "妖翠": { style: "background:linear-gradient(135deg,#064e3b,#10b981 55%,#6b21a8);border-color:#a7f3d0;color:#ecfdf5;box-shadow:0 0 8px rgba(16,185,129,0.3);", icon: "🦊", isSupreme: true },
    "神龍之風": { style: "background:linear-gradient(135deg,#064e3b 0%,#059669 52%,#0d9488 100%);border-color:#fde047;color:#fef08a;box-shadow:0 0 10px rgba(253,224,71,0.38);", icon: "🐉", isSupreme: true },

    // 四、雷電屬性（7 種）
    "雷": { style: "background:linear-gradient(135deg,#072540 0%,#0369a1 42%,#0284c7 70%,#ca8a04 90%,#facc15 100%);border-color:#facc15;color:#fefce8;box-shadow:0 0 9px rgba(250,204,21,0.5),0 0 4px rgba(56,189,248,0.45);", icon: "⚡" },
    "紫電": { style: "background:linear-gradient(135deg,#4c1d95,#7e22ce 55%,#a21caf);border-color:#e879f9;color:#fae8ff;", icon: "⚡" },
    "白雷": { style: "background:linear-gradient(135deg,#475569,#ca8a04 55%,#eab308);border-color:#ffffff;color:#fefce8;box-shadow:0 0 8px rgba(254,240,138,0.32);", icon: "⚡", isSupreme: true },
    "銀雷": { style: "background:linear-gradient(135deg,#334155,#6d28d9);border-color:#e2e8f0;color:#f8fafc;" },
    "灰黯之雷": { style: "background:linear-gradient(135deg,#18181b,#3f3f46 55%,#4c1d95);border-color:#a855f7;color:#e9d5ff;", icon: "⚡" },
    "滅邪神雷": { style: "background:linear-gradient(135deg,#4c1d95 0%,#854d0e 55%,#b45309 100%);border-color:#fde047;color:#fef08a;box-shadow:0 0 10px rgba(253,224,71,0.36);", icon: "⚡", isSupreme: true },
    "神龍狂雷": { style: "background:linear-gradient(135deg,#3b0764 0%,#6d28d9 52%,#b45309 100%);border-color:#fde047;color:#fef08a;box-shadow:0 0 10px rgba(253,224,71,0.38);", icon: "🐉", isSupreme: true },

    // 五、土石、金屬與礦物屬性（12 種）
    "土": { style: "background:#78350f;border-color:#d97706;color:#fef3c7;" },
    "大地": { style: "background:linear-gradient(135deg,#451a03,#78350f 55%,#3f6212);border-color:#f59e0b;color:#fef3c7;", icon: "⛰️" },
    "岩石": { style: "background:#57534e;border-color:#a8a29e;color:#f5f5f4;" },
    "沙": { style: "background:linear-gradient(135deg,#78350f,#a16207);border-color:#fcd34d;color:#fef9c3;" },
    "鋼": { style: "background:#334155;border-color:#94a3b8;color:#f8fafc;" },
    "金屬": { style: "background:linear-gradient(135deg,#1e293b,#475569);border-color:#cbd5e1;color:#f8fafc;" },
    "水銀": { style: "background:linear-gradient(135deg,#475569,#94a3b8 50%,#e2e8f0);border-color:#ffffff;color:#0f172a;box-shadow:0 0 8px rgba(255,255,255,0.4);", icon: "⚗️" },
    "世界金屬": { style: "background:linear-gradient(135deg,#064e3b 0%,#334155 50%,#78350f 100%);border-color:#fde047;color:#fef08a;box-shadow:0 0 10px rgba(253,224,71,0.36);", icon: "🛡️", isSupreme: true },
    "水晶": { style: "background:linear-gradient(135deg,#0e7490,#6d28d9 55%,#be185d);border-color:#f0abfc;color:#fdf4ff;", icon: "💎" },
    "黃金": { style: "background:linear-gradient(135deg,#713f12,#ca8a04 55%,#eab308);border-color:#fef08a;color:#fefce8;box-shadow:0 0 8px rgba(250,204,21,0.3);", icon: "✦", isSupreme: true },
    "白銀": { style: "background:linear-gradient(135deg,#334155,#64748b);border-color:#f8fafc;color:#ffffff;", icon: "✦" },
    "建築": { style: "background:linear-gradient(135deg,#334155,#57534e 55%,#78350f);border-color:#cbd5e1;color:#f8fafc;", icon: "🏛️" },
    "鹽": { style: "background:linear-gradient(135deg,#334155 0%,#475569 50%,#64748b 100%);border-color:#f8fafc;color:#ffffff;box-shadow:0 0 7px rgba(248,250,252,0.32);", icon: "🧂" },

    // 六、草木、植物與自然花卉屬性（10 種）
    "草": { style: "background:#166534;border-color:#4ade80;color:#f0fdf4;" },
    "木": { style: "background:#3f6212;border-color:#84cc16;color:#f7fee7;" },
    "樹": { style: "background:linear-gradient(135deg,#14532d,#3f6212 60%,#78350f);border-color:#4ade80;color:#dcfce7;", icon: "🌳" },
    "植物": { style: "background:linear-gradient(135deg,#065f46,#15803d);border-color:#6ee7b7;color:#ecfdf5;" },
    "葉": { style: "background:#15803d;border-color:#86efac;color:#f0fdf4;" },
    "神花": { style: "background:linear-gradient(135deg,#831843 0%,#be185d 50%,#ca8a04 100%);border-color:#fde047;color:#fef08a;box-shadow:0 0 10px rgba(253,224,71,0.38);", icon: "🌺", isSupreme: true },
    "白玫瑰": { style: "background:linear-gradient(135deg,#334155,#0f766e);border-color:#f8fafc;color:#f8fafc;", icon: "🤍" },
    "紫羅蘭": { style: "background:linear-gradient(135deg,#4c1d95,#86198f);border-color:#e879f9;color:#fae8ff;", icon: "💜" },
    "櫻": { style: "background:linear-gradient(135deg,#831843,#db2777);border-color:#fbcfe8;color:#fdf2f8;", icon: "🌸" },
    "銀草": { style: "background:linear-gradient(135deg,#14532d,#475569);border-color:#e2e8f0;color:#f1f5f9;" },

    // 七、光芒與神聖屬性（8 種）
    "光": { style: "background:#a16207;border-color:#fde047;color:#fefce8;" },
    "聖": { style: "background:linear-gradient(135deg,#854d0e,#ca8a04 55%,#b45309);border-color:#fef9c3;color:#fefce8;box-shadow:0 0 9px rgba(254,240,138,0.34);", icon: "✝️", isSupreme: true },
    "純白": { style: "background:linear-gradient(135deg,#475569,#64748b 50%,#a16207);border-color:#ffffff;color:#ffffff;box-shadow:0 0 9px rgba(255,255,255,0.35);", icon: "✦", isSupreme: true },
    "白": { style: "background:#475569;border-color:#e2e8f0;color:#f8fafc;" },
    "黎明": { style: "background:linear-gradient(135deg,#1e1b4b,#9a3412 55%,#ca8a04);border-color:#fde047;color:#fef9c3;", icon: "🌅", isSupreme: true },
    "晨光": { style: "background:linear-gradient(135deg,#0369a1,#ca8a04);border-color:#fef08a;color:#fefce8;" },
    "極光": { style: "background:linear-gradient(135deg,#047857 0%,#0284c7 45%,#7c3aed 100%);border-color:#a7f3d0;color:#ecfdf5;box-shadow:0 0 9px rgba(167,243,208,0.38);", icon: "✨", isSupreme: true },
    "境界": { style: "background:linear-gradient(135deg,#312e81,#854d0e);border-color:#fde047;color:#fef9c3;", icon: "❖", isSupreme: true },

    // 八、天體星空與日月屬性（9 種）
    "天空": { style: "background:linear-gradient(135deg,#0369a1,#2563eb);border-color:#7dd3fc;color:#e0f2fe;" },
    "天體": { style: "background:linear-gradient(135deg,#1e1b4b,#4c1d95 55%,#78350f);border-color:#c084fc;color:#f3e8ff;", icon: "🪐" },
    "太陽": { style: "background:linear-gradient(135deg,#991b1b 0%,#ea580c 50%,#ca8a04 100%);border-color:#fef08a;color:#fefce8;box-shadow:0 0 10px rgba(254,240,138,0.38);", icon: "☀️", isSupreme: true },
    "月": { style: "background:linear-gradient(135deg,#1e1b4b,#312e81);border-color:#fef08a;color:#fef9c3;", icon: "🌙" },
    "星": { style: "background:linear-gradient(135deg,#1e1b4b,#1d4ed8);border-color:#93c5fd;color:#eff6ff;", icon: "⭐" },
    "星穹": { style: "background:linear-gradient(135deg,#0f172a,#312e81 55%,#581c87);border-color:#a5b4fc;color:#e0e7ff;", icon: "🌌", isSupreme: true },
    "行星": { style: "background:linear-gradient(135deg,#1e1b4b,#3b0764 55%,#0369a1);border-color:#a855f7;color:#f3e8ff;box-shadow:0 0 8px rgba(168,85,247,0.3);", icon: "🪐", isSupreme: true },
    "重力": { style: "background:linear-gradient(135deg,#0f172a 0%,#312e81 48%,#7e22ce 100%);border-color:#c084fc;color:#f3e8ff;box-shadow:0 0 9px rgba(192,132,252,0.38);", icon: "🪐", isSupreme: true },
    "銀河": { style: "background:linear-gradient(135deg,#090d16 0%,#312e81 35%,#7e22ce 70%,#0284c7 100%);border-color:#fde047;color:#fef08a;box-shadow:0 0 11px rgba(253,224,71,0.4);", icon: "🌌", isSupreme: true },
    "陰": { style: "background:linear-gradient(135deg,#0f172a,#334155);border-color:#94a3b8;color:#e2e8f0;" },

    // 九、暗影與幽冥屬性（8 種）
    "暗": { style: "background:#1f1235;border-color:#9333ea;color:#f3e8ff;" },
    "影": { style: "background:#18181b;border-color:#7e22ce;color:#e9d5ff;" },
    "夜": { style: "background:linear-gradient(135deg,#090d16,#1e1b4b);border-color:#6366f1;color:#e0e7ff;" },
    "晚霞": { style: "background:linear-gradient(135deg,#3b0764,#9f1239 55%,#c2410c);border-color:#fb7185;color:#ffe4e6;" },
    "冥": { style: "background:linear-gradient(135deg,#090d16,#134e4a 55%,#3b0764);border-color:#2dd4bf;color:#ccfbf1;", icon: "👻" },
    "黑泥": { style: "background:linear-gradient(135deg,#09090b,#27272a 55%,#3b0764);border-color:#a855f7;color:#e9d5ff;" },
    "霸王之暗": { style: "background:linear-gradient(135deg,#16072c 0%,#3b0764 52%,#1a0633 100%);border-color:#fbbf24;color:#fef08a;box-shadow:0 0 11px rgba(251,191,36,0.45),inset 0 0 8px rgba(168,85,247,0.45);", icon: "👑", isSupreme: true },
    "原罪之暗": { style: "background:linear-gradient(135deg,#09030e 0%,#4c0519 55%,#2e1065 100%);border-color:#f43f5e;color:#fda4af;box-shadow:0 0 10px rgba(244,63,94,0.4);", icon: "❖", isSupreme: true },

    // 十、深淵與淵蝕屬性（9 種）
    "深淵": { style: "background:linear-gradient(135deg,#090414,#2e1065);border-color:#e11d48;color:#fda4af;" },
    "至淵": { style: "background:linear-gradient(135deg,#05020a,#3b0764 55%,#881337);border-color:#f43f5e;color:#fecdd3;box-shadow:0 0 9px rgba(244,63,94,0.35);", icon: "🕳️", isSupreme: true },
    "始源深淵": { style: "background:linear-gradient(135deg,#030106 0%,#4c0519 48%,#3b0764 100%);border-color:#fde047;color:#fef08a;box-shadow:0 0 11px rgba(253,224,71,0.42),inset 0 0 8px rgba(225,29,72,0.45);", icon: "👑", isSupreme: true },
    "空洞": { style: "background:linear-gradient(135deg,#000000,#18181b 60%,#311042);border-color:#e879f9;color:#f5d0fe;", icon: "◎", isSupreme: true },
    "淵蝕-火": { style: "background:linear-gradient(135deg,#14051e,#7f1d1d 60%,#c2410c);border-color:#fb7185;color:#ffe4e6;", icon: "🕳️" },
    "淵蝕-冰": { style: "background:linear-gradient(135deg,#14051e,#164e63 60%,#0891b2);border-color:#38bdf8;color:#e0f2fe;", icon: "🕳️" },
    "淵蝕-雷": { style: "background:linear-gradient(135deg,#14051e,#4c1d95 60%,#7e22ce);border-color:#c084fc;color:#f3e8ff;", icon: "🕳️" },
    "淵蝕-光": { style: "background:linear-gradient(135deg,#14051e,#475569 55%,#854d0e);border-color:#fde047;color:#fef9c3;", icon: "🕳️" },
    "淵蝕-血": { style: "background:linear-gradient(135deg,#14051e,#4c0519 55%,#991b1b);border-color:#f43f5e;color:#fecdd3;", icon: "🕳️" },

    // 十一、血腥與肉體屬性（5 種）
    "血": { style: "background:#7f1d1d;border-color:#ef4444;color:#fef2f2;" },
    "猩紅": { style: "background:linear-gradient(135deg,#450a0a,#991b1b 55%,#be123c);border-color:#fb7185;color:#ffe4e6;", icon: "🩸", isSupreme: true },
    "原初之血": { style: "background:linear-gradient(135deg,#2a040d 0%,#881337 52%,#450a0a 100%);border-color:#fde047;color:#fef08a;box-shadow:0 0 11px rgba(253,224,71,0.4);", icon: "👑", isSupreme: true },
    "肉體": { style: "background:#7c2d12;border-color:#fb923c;color:#ffedd5;" },
    "髮": { style: "background:linear-gradient(135deg,#18181b 0%,#27272a 50%,#3f3f46 100%);border-color:#d4d4d8;color:#f4f4f5;box-shadow:0 0 8px rgba(212,212,216,0.35);", icon: "✦" },

    // 十二、戰鬥相關屬性（7 種）
    "力量": { style: "background:linear-gradient(135deg,#7c2d12,#b45309);border-color:#facc15;color:#fef9c3;" },
    "武": { style: "background:linear-gradient(135deg,#451a03,#9a3412 55%,#991b1b);border-color:#fbbf24;color:#fef3c7;", icon: "🥋" },
    "守護": { style: "background:linear-gradient(135deg,#1e3a8a,#065f46);border-color:#fde047;color:#fef9c3;", icon: "🛡️" },
    "劍": { style: "background:linear-gradient(135deg,#1e293b,#0284c7 55%,#475569);border-color:#f8fafc;color:#f0f9ff;", icon: "⚔️" },
    "銳利": { style: "background:linear-gradient(135deg,#1e293b,#991b1b);border-color:#f8fafc;color:#ffe4e6;", icon: "⚔️" },
    "狂": { style: "background:linear-gradient(135deg,#18181b,#991b1b 60%,#c2410c);border-color:#ef4444;color:#fecaca;", icon: "🔥" },
    "掠奪": { style: "background:linear-gradient(135deg,#18181b 0%,#881337 55%,#4c1d95 100%);border-color:#fbbf24;color:#fef08a;box-shadow:0 0 9px rgba(251,191,36,0.34);", icon: "⛓️", isSupreme: true },

    // 十三、時空法則屬性（4 種）
    "時間": { style: "background:linear-gradient(135deg,#134e4a,#0f766e 55%,#78350f);border-color:#fde047;color:#fef9c3;box-shadow:0 0 8px rgba(253,224,71,0.3);", icon: "⏳", isSupreme: true },
    "空間": { style: "background:linear-gradient(135deg,#0f172a,#1e1b4b 50%,#0e7490);border-color:#38bdf8;color:#e0f2fe;box-shadow:0 0 8px rgba(56,189,248,0.3);", icon: "💠", isSupreme: true },
    "時空": { style: "background:linear-gradient(135deg,#0f172a 0%,#0f766e 45%,#4c1d95 100%);border-color:#fde047;color:#fef08a;box-shadow:0 0 11px rgba(253,224,71,0.42);", icon: "✦", isSupreme: true },

    // 十四、精神、靈魂、感知、幻象與心智（14 種）
    "精神": { style: "background:#581c87;border-color:#e879f9;color:#fae8ff;" },
    "靈魂": { style: "background:linear-gradient(135deg,#1e1b4b,#0f766e 55%,#581c87);border-color:#5eead4;color:#ccfbf1;", icon: "🔮", isSupreme: true },
    "魂": { style: "background:#3b0764;border-color:#c084fc;color:#f3e8ff;" },
    "認知": { style: "background:linear-gradient(135deg,#312e81,#701a75);border-color:#f472b6;color:#fce7f3;", icon: "👁️", isSupreme: true },
    "母": { style: "background:linear-gradient(135deg,#065f46,#b45309 55%,#be185d);border-color:#fde047;color:#fef08a;box-shadow:0 0 10px rgba(253,224,71,0.35);", icon: "👑", isSupreme: true },
    "音": { style: "background:#1e3a8a;border-color:#38bdf8;color:#e0f2fe;" },
    "音樂": { style: "background:linear-gradient(135deg,#4c1d95,#be185d);border-color:#f9a8d4;color:#fdf2f8;", icon: "🎵" },
    "色彩": { style: "background:linear-gradient(135deg,#991b1b 0%,#854d0e 35%,#065f46 68%,#1e3a8a 100%);border-color:#fde047;color:#fefce8;", icon: "🎨" },
    "言靈": { style: "background:linear-gradient(135deg,#311042,#78350f);border-color:#fde047;color:#fef08a;box-shadow:0 0 8px rgba(253,224,71,0.3);", icon: "📜", isSupreme: true },
    "咒": { style: "background:linear-gradient(135deg,#18181b,#4c0519 60%,#3b0764);border-color:#f43f5e;color:#fecdd3;" },
    "慾望": { style: "background:linear-gradient(135deg,#4c0519,#831843 55%,#581c87);border-color:#f472b6;color:#fce7f3;" },
    "幻": { style: "background:linear-gradient(135deg,#1e1b4b,#581c87 50%,#0f766e);border-color:#e879f9;color:#fae8ff;box-shadow:0 0 8px rgba(232,121,249,0.3);", icon: "🦋", isSupreme: true },
    "恐懼": { style: "background:linear-gradient(135deg,#09090b,#3b0764 60%,#450a0a);border-color:#ef4444;color:#fecaca;" },
    "忠義": { style: "background:linear-gradient(135deg,#7f1d1d,#9a3412);border-color:#fde047;color:#fef3c7;" },
    "王": { style: "background:linear-gradient(135deg,#2e1065 0%,#78350f 52%,#991b1b 100%);border-color:#fde047;color:#fef08a;box-shadow:0 0 11px rgba(253,224,71,0.45);", icon: "👑", isSupreme: true },
    "夢": { style: "background:linear-gradient(135deg,#1e1b4b,#3b0764 55%,#0f766e);border-color:#c084fc;color:#f3e8ff;", icon: "🌙" },

    // 十五、粉碎、破壞毀滅與戰爭（4 種）
    "粉碎": { style: "background:linear-gradient(135deg,#3b0714,#7f1d1d);border-color:#fb7185;color:#ffe4e6;" },
    "破壞": { style: "background:linear-gradient(135deg,#18181b,#7f1d1d 55%,#4c0519);border-color:#f43f5e;color:#fecdd3;", icon: "💥", isSupreme: true },
    "毀滅": { style: "background:linear-gradient(135deg,#18181b,#7f1d1d 55%,#4c0519);border-color:#f43f5e;color:#fecdd3;", icon: "💥", isSupreme: true },
    "破壞 / 毀滅": { style: "background:linear-gradient(135deg,#18181b,#7f1d1d 55%,#4c0519);border-color:#f43f5e;color:#fecdd3;", icon: "💥", isSupreme: true },
    "滅世": { style: "background:linear-gradient(135deg,#09040a 0%,#7f1d1d 48%,#4c1d95 100%);border-color:#fde047;color:#fef08a;box-shadow:0 0 11px rgba(253,224,71,0.42),inset 0 0 8px rgba(239,68,68,0.45);", icon: "☄️", isSupreme: true },
    "戰爭": { style: "background:linear-gradient(135deg,#450a0a,#7c2d12 55%,#78350f);border-color:#fbbf24;color:#fef08a;box-shadow:0 0 8px rgba(251,191,36,0.3);", icon: "⚔️", isSupreme: true },

    // 十六、毒素、腐蝕、瘟疫與死毒凋零（4 種）
    "毒": { style: "background:linear-gradient(135deg,#2e1065,#14532d);border-color:#a3e635;color:#ecfccb;" },
    "腐蝕": { style: "background:linear-gradient(135deg,#14532d,#3f6212 55%,#3b0764);border-color:#bef264;color:#f7fee7;" },
    "瘟疫": { style: "background:linear-gradient(135deg,#1f2937,#365314 55%,#4c1d95);border-color:#84cc16;color:#ecfccb;", icon: "☣️", isSupreme: true },
    "神龍腐化": { style: "background:linear-gradient(135deg,#1a062b 0%,#365314 52%,#4c0519 100%);border-color:#fde047;color:#fef08a;box-shadow:0 0 10px rgba(253,224,71,0.38);", icon: "🐉", isSupreme: true },

    // 十七、特殊屬性、法則概念與始源（15 種）
    "自然": { style: "background:linear-gradient(135deg,#064e3b 0%,#047857 50%,#a16207 100%);border-color:#fde047;color:#fef08a;box-shadow:0 0 10px rgba(253,224,71,0.38);", icon: "🌿", isSupreme: true },
    "生命": { style: "background:linear-gradient(135deg,#065f46,#10b981 50%,#ca8a04);border-color:#fef08a;color:#fefce8;", icon: "🌱", isSupreme: true },
    "死": { style: "background:linear-gradient(135deg,#09090b 0%,#18181b 55%,#3b0764 100%);border-color:#e11d48;color:#fda4af;box-shadow:0 0 9px rgba(225,29,72,0.35);", icon: "💀", isSupreme: true },
    "真實": { style: "background:linear-gradient(135deg,#0f172a 0%,#1e3a8a 38%,#38bdf8 72%,#ffffff 100%);border-color:#e0f2fe;color:#ffffff;box-shadow:0 0 12px rgba(186,230,253,0.55);", icon: "✦", isSupreme: true },
    "理": { style: "background:linear-gradient(135deg,#1e1b4b 0%,#1d4ed8 50%,#78350f 100%);border-color:#fde047;color:#fef08a;box-shadow:0 0 9px rgba(253,224,71,0.34);", icon: "❖", isSupreme: true },
    "真實/理": { style: "background:linear-gradient(135deg,#0f172a 0%,#1e40af 40%,#38bdf8 75%,#ffffff 100%);border-color:#bae6fd;color:#ffffff;box-shadow:0 0 12px rgba(186,230,253,0.55);", icon: "✦", isSupreme: true },
    "創生": { style: "background:linear-gradient(135deg,#064e3b 0%,#0284c7 48%,#ca8a04 100%);border-color:#fef08a;color:#fefce8;box-shadow:0 0 10px rgba(254,240,138,0.38);", icon: "✨", isSupreme: true },
    "邪": { style: "background:linear-gradient(135deg,#09090b,#4c0519 55%,#3b0764);border-color:#e11d48;color:#fda4af;" },
    "災厄": { style: "background:linear-gradient(135deg,#18181b 0%,#7f1d1d 52%,#3b0764 100%);border-color:#f97316;color:#fed7aa;box-shadow:0 0 9px rgba(249,115,22,0.34);", icon: "☄️", isSupreme: true },
    "暴食": { style: "background:linear-gradient(135deg,#1a062b 0%,#4c0519 55%,#14532d 100%);border-color:#fbbf24;color:#fef08a;box-shadow:0 0 9px rgba(251,191,36,0.34);", icon: "❖", isSupreme: true },
    "召喚": { style: "background:linear-gradient(135deg,#1e1b4b,#4c1d95 55%,#0f766e);border-color:#a78bfa;color:#ede9fe;", icon: "✡️" },
    "混沌": { style: "background:linear-gradient(135deg,#09090b 0%,#4c1d95 45%,#a16207 100%);border-color:#fde047;color:#fef08a;box-shadow:0 0 10px rgba(253,224,71,0.36);", icon: "☯️", isSupreme: true },
    "量子": { style: "background:linear-gradient(135deg,#090d16 0%,#0284c7 48%,#7e22ce 100%);border-color:#67e8f9;color:#ecfeff;box-shadow:0 0 9px rgba(103,232,249,0.34);", icon: "⚛️", isSupreme: true },
    "虛空": { style: "background:linear-gradient(135deg,#030108 0%,#1e1b4b 50%,#581c87 100%);border-color:#c084fc;color:#f3e8ff;box-shadow:0 0 9px rgba(192,132,252,0.34);", icon: "🌌", isSupreme: true },
    "無限": { style: "background:linear-gradient(135deg,#1e1b4b 0%,#7e22ce 38%,#0284c7 72%,#ca8a04 100%);border-color:#fef08a;color:#fefce8;box-shadow:0 0 11px rgba(254,240,138,0.45);", icon: "∞", isSupreme: true },
    "萬物": { style: "background:linear-gradient(135deg,#064e3b 0%,#1e3a8a 35%,#581c87 68%,#b45309 100%);border-color:#fef08a;color:#fefce8;box-shadow:0 0 11px rgba(254,240,138,0.45);", icon: "👑", isSupreme: true },
    "墨": { style: "background:linear-gradient(135deg,#09090b 0%,#18181b 50%,#27272a 100%);border-color:#a1a1aa;color:#f4f4f5;box-shadow:0 0 9px rgba(161,161,170,0.38);", icon: "🖋️", isSupreme: true },
    "藥": { style: "background:linear-gradient(135deg,#064e3b 0%,#15803d 55%,#0f766e 100%);border-color:#86efac;color:#ecfdf5;box-shadow:0 0 8px rgba(134,239,172,0.32);", icon: "🌿" },
    "普通": { style: "background:linear-gradient(135deg,#334155,#475569);border-color:#cbd5e1;color:#f8fafc;" }
  };

  function getAttributeVisual(attrName) {
    const name = String(attrName || "").trim();
    if (ATTRIBUTE_VISUAL_SPECS[name]) {
      return ATTRIBUTE_VISUAL_SPECS[name];
    }
    if (/火|炎|焰/.test(name)) return { style: "background:linear-gradient(135deg,#9a3412,#dc2626);border-color:#ef4444;color:#fff7ed;" };
    if (/冰|雪|霜/.test(name)) return { style: "background:linear-gradient(135deg,#155e75,#0284c7);border-color:#38bdf8;color:#ecfeff;" };
    if (/水|海/.test(name)) return { style: "background:linear-gradient(135deg,#1e3a8a,#2563eb);border-color:#60a5fa;color:#eff6ff;" };
    if (/風|嵐|氣/.test(name)) return { style: "background:linear-gradient(135deg,#065f46,#059669);border-color:#34d399;color:#ecfdf5;" };
    if (/雷|電/.test(name)) return { style: "background:linear-gradient(135deg,#072540 0%,#0284c7 65%,#eab308 100%);border-color:#facc15;color:#fefce8;box-shadow:0 0 8px rgba(250,204,21,0.5),0 0 4px rgba(56,189,248,0.4);", icon: "⚡" };
    if (/光|聖/.test(name)) return { style: "background:linear-gradient(135deg,#854d0e,#ca8a04);border-color:#fde047;color:#fefce8;" };
    if (/暗|影|冥|夜/.test(name)) return { style: "background:linear-gradient(135deg,#18122b,#3b0764);border-color:#9333ea;color:#f3e8ff;" };
    if (/血/.test(name)) return { style: "background:linear-gradient(135deg,#450a0a,#991b1b);border-color:#ef4444;color:#fef2f2;" };
    return { style: "background:#334155;border-color:#94a3b8;color:#f1f5f9;" };
  }

  function getAttributeBadgeStyle(attrName) {
    return getAttributeVisual(attrName).style;
  }

  function renderAttributeBadgeInner(attrName) {
    return `<span>${esc(attrName)}</span>`;
  }

  function renderAttributeBadgesHtml(rawAttrStr, compact = false) {
    const tokens = parseAttributeTokens(rawAttrStr);
    if (tokens.length === 0) return `<span class="meta-val">無</span>`;
    return `<div class="attr-badges-wrap ${compact ? "compact" : ""}">
      ${tokens
        .map((t) => {
          const v = getAttributeVisual(t);
          const rec = findAttributeRecord(t);
          const titleHint = rec
            ? `點擊查看「${rec.name}」屬性介紹（${rec.categoryTitle}）`
            : `點擊前往全屬性圖鑑檢視「${t}」`;
          return `<button type="button" class="attr-color-badge ${compact ? "sm" : ""} ${v.isSupreme ? "is-supreme" : ""}" style="${v.style}" data-jump-attr="${esc(t)}" title="${esc(titleHint)}">${renderAttributeBadgeInner(t)}</button>`;
        })
        .join("")}
    </div>`;
  }

  // Application State
  const state = {
    theme: "pgr",
    pgrPalette: localStorage.getItem("arelita_pgr_palette") || "blue",
    activeTab: "home",
    renderedTabs: new Set(["home"]),
    mobileDefaultCollapsedApplied: false,
    selectedRealm: "",
    selectedFaction: "",
    selectedSubFaction: "",
    filterHasImage: false,
    filterPowerTier: "",
    filterRace: "",
    searchQuery: "",
    viewMode: "showcase", // 'showcase' | 'grid'
    selectedLoreMode: "doc", // 'doc' | 'org' | 'org-overview'
    selectedLoreOrg: "",
    selectedLoreId: loreDocs.length > 0 ? loreDocs[0].id : "",
    selectedStoryId: stories.length > 0 ? stories[0].id : "",
    // Attribute Handbook State
    selectedAttrCatId: "", // '' = all 17 categories
    selectedAttrName: "",
    attrSearchQuery: "",
    expandedStories: new Set(),
    // Collapsible Sidebar Tree State
    expandedRealms: new Set(["現界"]),
    expandedFactions: new Set(),
    expandedSubGroups: new Set(),
    expandedLoreCats: new Set(["主要設定", "組織與國家設定", "其他設定"]),
    collapsedMainGroups: new Set(),
    // Gallery Categorized State
    galleryRealm: "",
    galleryFaction: "",
    gallerySubFaction: "",
    galleryExpandedRealms: new Set(["現界", "其他"]),
    galleryExpandedFactions: new Set(),
    galleryExpandedSubGroups: new Set(),
    collapsedGalleryGroups: new Set(),
    expandedStorySeries: new Set(["魔風傳記—銀狼復仇篇", "入秋初盛綻，秋去罈留香", "外傳"])
  };

  function esc(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatAbilityText(text) {
    let safe = esc(text);
    // Support markdown style ~~text~~ or word-extracted struck-through text
    safe = safe.replace(/~~([^~]+)~~/g, '<del class="strikethrough-text">$1</del>');
    // Support inline or multi-line -技能或武器名- so each item starts on a clean line (支援較長之古言靈詠唱咒句)
    safe = safe.replace(/(^|\n|[。！？）)\s])\s*-([^-\n]{1,120})-/g, (match, prefix, name) => {
      const br = prefix === "" || prefix === "\n" ? prefix : `${prefix}\n`;
      return `${br}<span class="skill-subname">❖ ${name.trim()}</span>`;
    });
    safe = safe.replace(/「“([^”]+)”」/g, '<span class="skill-subname">「$1」</span>');
    return safe;
  }

  function getAbilityStyleClass(type) {
    if (type === "武器") return "type-weapon";
    if (["神權", "神權(偽)", "神言", "神器", "眷屬權能", "賢者之賜"].includes(type)) return "type-divine";
    if (["古言靈術", "虛能", "魔眼", "九紋龍印", "深淵能力", "深淵賜福", "繼承能力"].includes(type)) return "type-ancient";
    if (["最高等術式", "共鳴", "世界共鳴", "亞雷利塔光環"].includes(type)) return "type-supreme";
    return "";
  }

  function formatCharacterDisplayName(name) {
    if (!name) return "";
    let safe = esc(name);
    return safe.replace(/~~([^~]+)~~/g, '<del class="strikethrough-text">$1</del>');
  }

  function getCharacterPlainName(name) {
    return String(name || "").replace(/~~([^~]+)~~/g, "$1").trim();
  }

  function formatStoryHtml(storyText) {
    if (!storyText) return '<span style="color:var(--text-muted)">（尚無背景故事紀錄）</span>';
    const blocks = String(storyText).split(/—{4,}|-{3,}/);
    return blocks
      .map((part) => {
        const trimmed = part.trim();
        if (!trimmed) return "";
        let safe = esc(trimmed);
        safe = safe.replace(/~~([^~]+)~~/g, '<del class="strikethrough-text">$1</del>');
        return `<div>${safe}</div>`;
      })
      .filter(Boolean)
      .join('<hr class="story-divider" />');
  }

  const REALM_ORDER = ["現界", "魔界", "天界", "其他"];
  const FACTION_ORDER = [
    "魔風聯邦",
    "極真圃",
    "影風之巔",
    "寂靜之音",
    "銀狼傭兵公會",
    "世界賢者館",
    "東方滅魔館",
    "亞雷利塔魔法之根協會",
    "月星民國",
    "日天聯邦",
    "卡姆利亞獸人聯邦",
    "新世生命教",
    "天災",
    "凱撒家族",
    "天界",
    "神明",
    "傳奇",
    "流浪者",
    "邪神"
  ];
  const SUBFACTION_ORDER = [
    "最高層",
    "冥府神傑",
    "獨立特級",
    "魔風軍團",
    "魔風軍團 / 雷霆殿",
    "魔風軍團 / 紅蓮組",
    "魔風軍團 / 戰龍",
    "魔風軍團 / 潔白協奏",
    "魔風軍團 / 夜妖",
    "魔風軍團 / 墮天光輝",
    "魔風軍團 / 血魔之影",
    "魔風軍團 / 陰暗幽鬼",
    "SECT「特殊事件對策組」",
    "獄炎監察部隊",
    "魔風審判庭",
    "公安局"
  ];

  function sortFactions(a, b) {
    const ia = FACTION_ORDER.indexOf(a);
    const ib = FACTION_ORDER.indexOf(b);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.localeCompare(b, "zh-Hant");
  }

  function sortSubFactions(a, b) {
    const ia = SUBFACTION_ORDER.indexOf(a);
    const ib = SUBFACTION_ORDER.indexOf(b);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.localeCompare(b, "zh-Hant");
  }

  // ==================== INITIALIZE FILTERS & COUNTS ====================
  function initHeaderAndFilters() {
    const withImages = characters.filter((c) => c.image);
    const hasImgBadge = document.getElementById("hasImageCountBadge");
    if (hasImgBadge) hasImgBadge.textContent = withImages.length;

    // 現象級移到最上面
    const tierOrder = [
      "現象級", "終世級", "降臨級", "神座級",
      "神王", "古神", "神明", "準神", "魔王",
      "英雄", "龍獸", "天罰", "猛鬼", "精靈", "魔導", "騎士", "魔獸", "猛獸", "凡人"
    ];
    const powerSelect = document.getElementById("filterPowerTier");
    tierOrder.forEach((tier) => {
      const count = characters.filter((c) => c.power.includes(tier)).length;
      if (count > 0) {
        const opt = document.createElement("option");
        opt.value = tier;
        opt.textContent = `${tier} (${count})`;
        powerSelect.appendChild(opt);
      }
    });

    // 以世界觀標準種族分類（支援雙種族以上角色於各該種族皆可檢索，並將不明種族獨立拆分）
    const raceSelect = document.getElementById("filterRace");
    CANONICAL_RACES.forEach((race) => {
      const count = characters.filter((c) => c.raceCategories && c.raceCategories.includes(race)).length;
      if (count > 0) {
        const opt = document.createElement("option");
        opt.value = race;
        opt.textContent = `${race} (${count})`;
        opt.title = `${race} (${count})`;
        raceSelect.appendChild(opt);
      }
    });
  }

  // ==================== BUILD COLLAPSIBLE FACTION SIDEBAR TREE ====================
  const TACTICAL_ICON_SVGS = {
    all: `<svg class="tactical-tree-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><polygon points="8,1.5 14.5,8 8,14.5 1.5,8"/><circle cx="8" cy="8" r="2.2" fill="currentColor" stroke="none"/></svg>`,
    realmAll: `<svg class="tactical-tree-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="2" width="5" height="5"/><rect x="9" y="2" width="5" height="5"/><rect x="2" y="9" width="5" height="5"/><rect x="9" y="9" width="5" height="5"/></svg>`,
    faction: `<svg class="tactical-tree-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><polygon points="8,1.5 13.8,4.8 13.8,11.2 8,14.5 2.2,11.2 2.2,4.8"/><polygon points="8,5 10.6,6.5 10.6,9.5 8,11 5.4,9.5 5.4,6.5" fill="currentColor" stroke="none"/></svg>`,
    subGroup: `<svg class="tactical-tree-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 3l5 5-5 5M9 3l5 5-5 5"/></svg>`,
    subLeaf: `<svg class="tactical-tree-svg is-leaf" viewBox="0 0 16 16" fill="none"><polygon points="8,4.2 11.8,8 8,11.8 4.2,8" fill="currentColor"/></svg>`,
    imgBadge: `<svg class="tactical-img-svg" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="1.5" y="2.5" width="11" height="9"/><circle cx="5" cy="5.8" r="1.1" fill="currentColor" stroke="none"/><path d="M2.5 10l3.2-3 2.4 2.2 1.8-1.6 2.1 2.4"/></svg>`,
    sectorBanner: `<svg class="tactical-sector-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><polygon points="8,1.5 14.5,8 8,14.5 1.5,8"/><line x1="8" y1="5" x2="8" y2="11"/><line x1="5" y1="8" x2="11" y2="8"/></svg>`
  };

  function renderFactionTree() {
    const container = document.getElementById("factionTreeContainer");
    const isAllActive = !state.selectedRealm && !state.selectedFaction && !state.selectedSubFaction;
    const totalWithImg = characters.filter((c) => c.image).length;

    let html = `
      <div class="tree-quick-actions">
        <button class="tree-action-btn" id="btnExpandAllTree" title="展開所有目錄層級"><span class="tact-act-sym">＋</span> 全部展開</button>
        <button class="tree-action-btn" id="btnCollapseAllTree" title="收合所有目錄層級"><span class="tact-act-sym">－</span> 全部折疊</button>
      </div>

      <div style="margin-bottom:0.5rem;">
        <button class="tree-item ${isAllActive ? "active" : ""}" data-select-realm="" data-select-faction="" data-select-sub="">
          <span class="tree-item-label">${TACTICAL_ICON_SVGS.all}<span>全部陣營角色</span></span>
          <span class="tree-item-badges">
            <span class="tree-img-dot" title="含 ${totalWithImg} 張形象圖">${TACTICAL_ICON_SVGS.imgBadge}${totalWithImg}</span>
            <span class="tree-count">${characters.length}</span>
          </span>
        </button>
      </div>
    `;

    REALM_ORDER.forEach((realm) => {
      const realmChars = characters.filter((c) => c.realm === realm);
      if (realmChars.length === 0) return;

      const isRealmOpen = state.expandedRealms.has(realm);
      const isRealmActive = state.selectedRealm === realm && !state.selectedFaction;
      const factions = Array.from(new Set(realmChars.map((c) => c.faction))).sort(sortFactions);

      html += `
        <div class="tree-realm-group">
          <button class="tree-realm-header-btn ${isRealmOpen ? "expanded" : ""}" data-toggle-realm="${esc(realm)}">
            <span class="tree-realm-left">
              <span class="tree-chevron ${isRealmOpen ? "open" : ""}">▶</span>
              <span>【${esc(realm)}】勢力陣營</span>
            </span>
            <span class="tree-count">${realmChars.length}</span>
          </button>

          <div class="tree-children-box ${isRealmOpen ? "" : "collapsed"}">
            <div class="tree-row">
              <span class="tree-expand-spacer"></span>
              <button class="tree-item ${isRealmActive ? "active" : ""}" data-select-realm="${esc(realm)}" data-select-faction="" data-select-sub="">
                <span class="tree-item-label">${TACTICAL_ICON_SVGS.realmAll}<span>${esc(realm)}全部 (${realmChars.length})</span></span>
              </button>
            </div>
      `;

      factions.forEach((faction) => {
        const facKey = `${realm}::${faction}`;
        const facChars = realmChars.filter((c) => c.faction === faction);
        const facImgs = facChars.filter((c) => c.image).length;
        const isFacActive =
          state.selectedRealm === realm &&
          state.selectedFaction === faction &&
          !state.selectedSubFaction;

        const rawSubs = Array.from(
          new Set(facChars.map((c) => c.subFaction).filter(Boolean))
        ).sort(sortSubFactions);

        const hasSubs = rawSubs.length > 0;
        const isFacOpen = state.expandedFactions.has(facKey);

        html += `
          <div class="tree-row">
            ${
              hasSubs
                ? `<button class="tree-expand-btn" data-toggle-faction="${esc(facKey)}" title="${isFacOpen ? "收合子分類" : "展開子分類"}">
                    <span class="tree-chevron ${isFacOpen ? "open" : ""}">▶</span>
                  </button>`
                : `<span class="tree-expand-spacer"></span>`
            }
            <button class="tree-item ${isFacActive ? "active" : ""}" data-select-realm="${esc(realm)}" data-select-faction="${esc(faction)}" data-select-sub="" data-auto-toggle-faction="${hasSubs ? esc(facKey) : ""}">
              <span class="tree-item-label">${TACTICAL_ICON_SVGS.faction}<span>${esc(faction)}</span></span>
              <span class="tree-item-badges">
                ${facImgs > 0 ? `<span class="tree-img-dot" title="含 ${facImgs} 張形象圖">${TACTICAL_ICON_SVGS.imgBadge}${facImgs}</span>` : ""}
                <span class="tree-count">${facChars.length}</span>
              </span>
            </button>
          </div>
        `;

        if (hasSubs) {
          // Group nested 2-level subFactions like "魔風軍團 / 夜妖" under a collapsible "魔風軍團" node
          const topSubOrder = [];
          const topSubMap = new Map();

          rawSubs.forEach((sub) => {
            if (sub.includes(" / ")) {
              const [parentSub, childSub] = sub.split(" / ");
              if (!topSubMap.has(parentSub)) {
                topSubMap.set(parentSub, { children: [], directExists: false });
                topSubOrder.push(parentSub);
              }
              topSubMap.get(parentSub).children.push({ full: sub, label: childSub });
            } else {
              if (!topSubMap.has(sub)) {
                topSubMap.set(sub, { children: [], directExists: true });
                topSubOrder.push(sub);
              } else {
                topSubMap.get(sub).directExists = true;
              }
            }
          });

          topSubOrder.sort(sortSubFactions);

          html += `<div class="tree-sub-children ${isFacOpen ? "" : "collapsed"}">`;

          topSubOrder.forEach((topSub) => {
            const info = topSubMap.get(topSub);
            if (info.children.length > 0) {
              // Collapsible sub-group (e.g., 魔風軍團 with 8 divisions, or 法則神 with 十死神)
              const subGroupKey = `${facKey}::${topSub}`;
              const isSubGroupOpen = state.expandedSubGroups.has(subGroupKey);
              const groupChars = facChars.filter(
                (c) => c.subFaction === topSub || c.subFaction.startsWith(topSub + " / ")
              );
              const groupImgs = groupChars.filter((c) => c.image).length;
              const isGroupActive =
                state.selectedRealm === realm &&
                state.selectedFaction === faction &&
                state.selectedSubFaction === topSub;

              html += `
                <div class="tree-row">
                  <button class="tree-expand-btn" data-toggle-subgroup="${esc(subGroupKey)}" title="${isSubGroupOpen ? "收合部隊" : "展開部隊"}">
                    <span class="tree-chevron ${isSubGroupOpen ? "open" : ""}">▶</span>
                  </button>
                  <button class="tree-item tree-item-sub ${isGroupActive ? "active" : ""}" data-select-realm="${esc(realm)}" data-select-faction="${esc(faction)}" data-select-sub="${esc(topSub)}" data-auto-toggle-subgroup="${esc(subGroupKey)}">
                    <span class="tree-item-label">${TACTICAL_ICON_SVGS.subGroup}<span>${esc(topSub)}</span></span>
                    <span class="tree-item-badges">
                      ${groupImgs > 0 ? `<span class="tree-img-dot">${TACTICAL_ICON_SVGS.imgBadge}${groupImgs}</span>` : ""}
                      <span class="tree-count">${groupChars.length}</span>
                    </span>
                  </button>
                </div>
                <div class="tree-sub-children ${isSubGroupOpen ? "" : "collapsed"}">
              `;

              info.children.forEach((ch) => {
                const chChars = facChars.filter((c) => c.subFaction === ch.full);
                const chImgs = chChars.filter((c) => c.image).length;
                const isChActive =
                  state.selectedRealm === realm &&
                  state.selectedFaction === faction &&
                  state.selectedSubFaction === ch.full;

                html += `
                  <div class="tree-row">
                    <span class="tree-expand-spacer"></span>
                    <button class="tree-item tree-item-sub ${isChActive ? "active" : ""}" data-select-realm="${esc(realm)}" data-select-faction="${esc(faction)}" data-select-sub="${esc(ch.full)}">
                      <span class="tree-item-label">${TACTICAL_ICON_SVGS.subLeaf}<span>${esc(ch.label)}</span></span>
                      <span class="tree-item-badges">
                        ${chImgs > 0 ? `<span class="tree-img-dot">${TACTICAL_ICON_SVGS.imgBadge}${chImgs}</span>` : ""}
                        <span class="tree-count">${chChars.length}</span>
                      </span>
                    </button>
                  </div>
                `;
              });

              html += `</div>`;
            } else {
              // Leaf sub-faction (e.g., 最高層, 冥府神傑, 獨立特級, 龍神, etc.)
              const subChars = facChars.filter((c) => c.subFaction === topSub);
              const subImgs = subChars.filter((c) => c.image).length;
              const isSubActive =
                state.selectedRealm === realm &&
                state.selectedFaction === faction &&
                state.selectedSubFaction === topSub;

              html += `
                <div class="tree-row">
                  <span class="tree-expand-spacer"></span>
                  <button class="tree-item tree-item-sub ${isSubActive ? "active" : ""}" data-select-realm="${esc(realm)}" data-select-faction="${esc(faction)}" data-select-sub="${esc(topSub)}">
                    <span class="tree-item-label">${TACTICAL_ICON_SVGS.subLeaf}<span>${esc(topSub)}</span></span>
                    <span class="tree-item-badges">
                      ${subImgs > 0 ? `<span class="tree-img-dot">${TACTICAL_ICON_SVGS.imgBadge}${subImgs}</span>` : ""}
                      <span class="tree-count">${subChars.length}</span>
                    </span>
                  </button>
                </div>
              `;
            }
          });

          html += `</div>`;
        }
      });

      html += `
          </div>
        </div>
      `;
    });

    const prevScrollTop = container.scrollTop;
    container.innerHTML = html;
    container.scrollTop = prevScrollTop;

    // Bind Expand All / Collapse All
    const btnExpandAll = document.getElementById("btnExpandAllTree");
    const btnCollapseAll = document.getElementById("btnCollapseAllTree");
    if (btnExpandAll) {
      btnExpandAll.addEventListener("click", () => {
        REALM_ORDER.forEach((r) => state.expandedRealms.add(r));
        characters.forEach((c) => {
          if (c.subFaction) {
            const fk = `${c.realm}::${c.faction}`;
            state.expandedFactions.add(fk);
            if (c.subFaction.includes(" / ")) {
              const parentSub = c.subFaction.split(" / ")[0];
              state.expandedSubGroups.add(`${fk}::${parentSub}`);
            }
          }
        });
        renderFactionTree();
      });
    }
    if (btnCollapseAll) {
      btnCollapseAll.addEventListener("click", () => {
        state.expandedRealms.clear();
        state.expandedFactions.clear();
        state.expandedSubGroups.clear();
        renderFactionTree();
      });
    }

    // Bind Realm header toggle
    container.querySelectorAll("[data-toggle-realm]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = btn.getAttribute("data-toggle-realm");
        if (state.expandedRealms.has(r)) {
          state.expandedRealms.delete(r);
        } else {
          state.expandedRealms.add(r);
        }
        renderFactionTree();
      });
    });

    // Bind Faction arrow toggle
    container.querySelectorAll("[data-toggle-faction]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const fk = btn.getAttribute("data-toggle-faction");
        if (state.expandedFactions.has(fk)) {
          state.expandedFactions.delete(fk);
        } else {
          state.expandedFactions.add(fk);
        }
        renderFactionTree();
      });
    });

    // Bind SubGroup arrow toggle
    container.querySelectorAll("[data-toggle-subgroup]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const sgk = btn.getAttribute("data-toggle-subgroup");
        if (state.expandedSubGroups.has(sgk)) {
          state.expandedSubGroups.delete(sgk);
        } else {
          state.expandedSubGroups.add(sgk);
        }
        renderFactionTree();
      });
    });

    // Bind Selection items
    container.querySelectorAll("[data-select-realm]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = btn.getAttribute("data-select-realm") || "";
        const f = btn.getAttribute("data-select-faction") || "";
        const s = btn.getAttribute("data-select-sub") || "";
        const autoFac = btn.getAttribute("data-auto-toggle-faction") || "";
        const autoSub = btn.getAttribute("data-auto-toggle-subgroup") || "";

        // If clicking the already-selected parent faction/subgroup, toggle its collapse state; otherwise ensure it's open
        if (autoFac) {
          if (state.selectedRealm === r && state.selectedFaction === f && !state.selectedSubFaction) {
            if (state.expandedFactions.has(autoFac)) state.expandedFactions.delete(autoFac);
            else state.expandedFactions.add(autoFac);
          } else {
            state.expandedFactions.add(autoFac);
          }
        }
        if (autoSub) {
          if (state.selectedRealm === r && state.selectedFaction === f && state.selectedSubFaction === s) {
            if (state.expandedSubGroups.has(autoSub)) state.expandedSubGroups.delete(autoSub);
            else state.expandedSubGroups.add(autoSub);
          } else {
            state.expandedSubGroups.add(autoSub);
          }
        }

        state.selectedRealm = r;
        state.selectedFaction = f;
        state.selectedSubFaction = s;
        renderFactionTree();
        renderCharacters();
      });
    });
  }

  // ==================== FILTER & RENDER CHARACTERS ====================
  function getFilteredCharacters() {
    const q = state.searchQuery.trim().toLowerCase();
    return characters.filter((c) => {
      if (state.selectedRealm && c.realm !== state.selectedRealm) return false;
      if (state.selectedFaction && c.faction !== state.selectedFaction) return false;
      if (state.selectedSubFaction) {
        const exactMatch = c.subFaction === state.selectedSubFaction;
        const prefixMatch = c.subFaction.startsWith(state.selectedSubFaction + " / ");
        if (!exactMatch && !prefixMatch) return false;
      }
      if (state.filterHasImage && !c.image) return false;
      if (state.filterPowerTier && !c.power.includes(state.filterPowerTier)) return false;
      if (state.filterRace && (!c.raceCategories || !c.raceCategories.includes(state.filterRace))) return false;

      if (q) {
        const hay = [
          c.name,
          c.fileName,
          c.realm,
          c.faction,
          c.subFaction,
          c.power,
          c.identities.join(" "),
          Object.values(c.profile).join(" "),
          c.abilities.map((a) => `${a.type} ${a.content}`).join(" "),
          c.story
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function getPortraitUrl(imgPath) {
    if (!imgPath) return "";
    const mapped = String(imgPath).replace(/^亞雷利塔角色形象[\/\\]/, "assets/portraits/");
    return /(雷風|烈火|久我_道真|柔_芸|盧克斯|矢野_海翔|鹿苑寺_照寺|雷格納_尼達羅斯|淺野_歆音|倷德|巴哈姆特)/.test(mapped) ? `${mapped}?v=20261205` : mapped;
  }

  function renderCharacterShowcaseCard(c, isModal = false) {
    const hasImg = Boolean(c.image);
    const portraitSrc = getPortraitUrl(c.image);
    const epithet = c.profile["稱號"] || "";
    const isStoryExpanded = isModal || state.expandedStories.has(c.id);

    const metaFields = [
      ["種族", c.profile["種族"]],
      ["性別", c.profile["性別"]],
      ["屬性", c.profile["屬性"]],
      ["善惡", c.profile["善惡"]],
      ["年齡", c.profile["年齡"]],
      ["生日", c.profile["生日"]],
      ["身高", c.profile["身高"]],
      ["體重", c.profile["體重"]],
      ["所屬群體", c.profile["群體"], true]
    ].filter(([, val]) => val && String(val).trim() !== "");

    // 將「武器」移至下方與加護、神器等相同的能力區域，traitFields 僅保留外表、個性、喜歡、討厭
    const traitFields = [
      ["外表", c.profile["外表"]],
      ["個性", c.profile["個性"]],
      ["喜歡", c.profile["喜歡"]],
      ["討厭", c.profile["討厭"]]
    ].filter(([, val]) => val && String(val).trim() !== "");

    const displayAbilities = [];
    const weaponVal = (c.profile["武器"] || "").trim();
    if (weaponVal) {
      displayAbilities.push({ type: "武器", content: weaponVal });
    }
    c.abilities.forEach((ab) => displayAbilities.push(ab));

    const serialIdx = characters.indexOf(c) + 1;
    const serialCode = `ARL-${String(serialIdx > 0 ? serialIdx : 1).padStart(3, "0")}`;

    const META_EN_MAP = {
      "種族": "RACE // 種族",
      "性別": "GENDER // 性別",
      "屬性": "ELEMENT // 屬性",
      "善惡": "ALIGNMENT // 善惡",
      "年齡": "AGE // 年齡",
      "生日": "BIRTH // 生日",
      "身高": "HEIGHT // 身高",
      "體重": "WEIGHT // 體重",
      "所屬群體": "AFFILIATION // 所屬群體"
    };

    const TRAIT_EN_MAP = {
      "外表": ["APPEARANCE", "◈"],
      "個性": ["PERSONALITY", "❖"],
      "喜歡": ["PREFERENCE +", "▲"],
      "討厭": ["AVERSION -", "▼"]
    };

    const ABILITY_EN_MAP = {
      "武器": "TACTICAL ARMAMENT // 專屬武裝",
      "神權": "DIVINE AUTHORITY // 神權法則",
      "神權(偽)": "PSEUDO-DIVINITY // 偽神權法則",
      "古言靈術": "ANCIENT KOTODAMA // 古言靈術",
      "言靈": "KOTODAMA // 言靈術式",
      "神器": "SACRED RELIC // 神器武裝",
      "魔器": "DEMONIC RELIC // 魔器武裝",
      "加護": "DIVINE BLESSING // 神明加護",
      "賜福": "CELESTIAL GRACE // 賜福",
      "深淵賜福": "ABYSSAL GRACE // 深淵賜福",
      "賢者之賜": "SAGE BESTOWAL // 賢者之賜",
      "繼承能力": "INHERITED ART // 繼承能力",
      "極惡秘術": "SUPREME MALEFIC // 極惡秘術",
      "原初魔法": "PRIMORDIAL MAGIC // 原初魔法",
      "固有能力": "INNATE ABILITY // 固有能力",
      "特殊體質": "SPECIAL PHYSIQUE // 特殊體質"
    };

    return `
      <article class="char-showcase-card ${hasImg ? "has-portrait" : ""}" id="card-${esc(c.id)}">
        <div class="pgr-card-bracket tl" aria-hidden="true"></div>
        <div class="pgr-card-bracket tr" aria-hidden="true"></div>
        <div class="pgr-card-bracket bl" aria-hidden="true"></div>
        <div class="pgr-card-bracket br" aria-hidden="true"></div>
        <div class="card-graphic-watermark" aria-hidden="true">${esc(serialCode)}</div>
        <div class="char-main-body">
          <div class="char-header-row">
            <div class="char-title-block">
              <div class="char-dossier-kicker">
                <span class="dossier-live-dot"></span>
                <span class="dossier-serial-chip">${esc(serialCode)}</span>
                <span class="dossier-kicker-text">CONSTRUCT DOSSIER // ${esc(c.realm)} ARCHIVE</span>
              </div>
              <div class="char-name-line">
                <h4 class="char-name">${formatCharacterDisplayName(c.name)}</h4>
                ${epithet ? `<span class="char-epithet"><span class="ep-prefix">TITLE //</span> ${formatCharacterDisplayName(epithet)}</span>` : ""}
              </div>
              <div class="char-faction-path">
                <span class="badge-realm">${esc(c.realm)}</span>
                <span class="fac-path-node">${esc(c.faction)}</span>
                ${c.subFaction ? `<span class="fac-path-sep">///</span><span class="fac-path-sub">${esc(c.subFaction)}</span>` : ""}
              </div>
            </div>
            <div class="char-header-right-badges">
              ${c.power ? `<div class="badge-power" title="世界樹強度分級"><span class="bp-kicker">CLASS //</span> ⚡ 強度：${esc(c.power)}</div>` : ""}
              <a href="compare.html?left=${encodeURIComponent(c.id)}" target="_blank" rel="noopener" class="btn-compare-char" title="於新分頁將此角色加入能力對比">⚖️ 能力對比 ↗</a>
              <a href="relations.html?char=${encodeURIComponent(c.name)}" target="_blank" rel="noopener" class="btn-compare-char btn-rel-char" title="於新分頁檢視此角色的人際關係星圖">🧬 關係圖譜 ↗</a>
            </div>
          </div>

          ${
            c.identities.length > 0
              ? `<div class="char-identities">
                  <span class="identities-kicker">IDENTITIES //</span>
                  ${c.identities.map((id) => `<span class="identity-pill"><span class="id-dot">◆</span>${esc(id)}</span>`).join("")}
                </div>`
              : ""
          }

          ${
            metaFields.length > 0
              ? `<div class="char-meta-panel">
                  <div class="pgr-subpanel-header">
                    <span class="subpanel-bar"></span>
                    <span class="subpanel-title">BIOMETRIC &amp; ELEMENTAL TELEMETRY // 基礎檔案與屬性矩陣</span>
                    <span class="subpanel-line"></span>
                  </div>
                  <div class="char-meta-grid">
                    ${metaFields
                      .map(
                        ([label, val, wide]) => `
                      <div class="meta-cell ${wide ? "wide" : ""} ${label === "屬性" ? "meta-cell-attr" : ""}">
                        <span class="meta-label">${esc(META_EN_MAP[label] || label)}</span>
                        ${
                          label === "屬性"
                            ? renderAttributeBadgesHtml(val, false)
                            : `<span class="meta-val">${esc(val)}</span>`
                        }
                      </div>
                    `
                      )
                      .join("")}
                  </div>
                </div>`
              : ""
          }

          ${
            traitFields.length > 0
              ? `<div class="char-traits-panel">
                  <div class="pgr-subpanel-header">
                    <span class="subpanel-bar"></span>
                    <span class="subpanel-title">PSYCHOLOGICAL &amp; VISUAL PROFILE // 外表特徵與性格傾向</span>
                    <span class="subpanel-line"></span>
                  </div>
                  <div class="char-traits-box">
                    ${traitFields
                      .map(([label, val]) => {
                        const [enTag, icon] = TRAIT_EN_MAP[label] || ["PROFILE", "◈"];
                        return `
                      <div class="trait-item" data-trait-type="${esc(label)}">
                        <div class="trait-item-head">
                          <span class="trait-icon">${icon}</span>
                          <strong>${esc(label)}</strong>
                          <span class="trait-en-code">${enTag}</span>
                        </div>
                        <div class="trait-item-body">${esc(val)}</div>
                      </div>
                    `;
                      })
                      .join("")}
                  </div>
                </div>`
              : ""
          }

          ${
            displayAbilities.length > 0
              ? `<div class="char-abilities-section">
                  <div class="pgr-subpanel-header">
                    <span class="subpanel-bar"></span>
                    <span class="subpanel-title">COMBAT ARSENAL &amp; AUTHORITIES // 武裝・權能・術式模組 (${displayAbilities.length})</span>
                    <span class="subpanel-line"></span>
                  </div>
                  ${displayAbilities
                    .map(
                      (ab) => `
                    <div class="ability-card ${getAbilityStyleClass(ab.type)}">
                      <div class="ability-type-header">${ab.type === "武器" ? "⚔️" : "✦"} ${esc(ab.type)}</div>
                      <div class="ability-content">${formatAbilityText(ab.content)}</div>
                    </div>
                  `
                    )
                    .join("")}
                </div>`
              : ""
          }

          ${
            c.story
              ? `<div class="char-story-box">
                  <div class="story-toggle-bar">
                    <button class="btn-story-toggle" data-story-char="${esc(c.id)}">
                      ${isStoryExpanded ? "🔼 收合故事背景與相遇過程" : "📖 展開故事背景與相遇過程"}
                    </button>
                    ${
                      !isModal
                        ? `<button class="btn-open-modal" data-modal-char="${esc(c.id)}">🗖 獨立戰術視窗閱覽</button>`
                        : ""
                    }
                  </div>
                  <div class="char-story-content ${isStoryExpanded ? "" : "hidden"}" id="story-box-${esc(c.id)}">
                    ${formatStoryHtml(c.story)}
                  </div>
                </div>`
              : ""
          }
        </div>

        ${
          hasImg
            ? `<aside class="char-portrait-aside">
                <div class="portrait-sticky-box">
                  <div class="portrait-hud-top">
                    <span class="ph-dot"></span>
                    <span>VISUAL RECORD // ${esc(serialCode)}</span>
                  </div>
                  <div class="portrait-img-frame" data-lightbox-src="${esc(c.image)}" data-lightbox-caption="${esc(c.name)}${epithet ? " — " + esc(epithet) : ""}" title="點擊於新分頁開啟立繪細節檢視器">
                    <div class="portrait-corner tl"></div>
                    <div class="portrait-corner tr"></div>
                    <div class="portrait-corner bl"></div>
                    <div class="portrait-corner br"></div>
                    <div class="portrait-scanline" aria-hidden="true"></div>
                    <img src="${esc(portraitSrc)}" alt="${esc(c.name)} 角色形象圖" loading="lazy" decoding="async" />
                    <span class="portrait-zoom-hint">🔍 高解析立繪檢視 ↗</span>
                  </div>
                  <div class="portrait-caption-bar">
                    <strong>${formatCharacterDisplayName(c.name)}</strong>
                    <div>${esc(c.faction)}${c.subFaction ? `・${esc(c.subFaction)}` : ""}</div>
                  </div>
                </div>
              </aside>`
            : ""
        }
      </article>
    `;
  }

  function renderCharacterGridCard(c) {
    const hasImg = Boolean(c.image);
    const portraitSrc = getPortraitUrl(c.image);
    const epithet = c.profile["稱號"] || "";
    const race = c.profile["種族"] || "未知";
    const attr = c.profile["屬性"] || "無";
    const align = c.profile["善惡"] || "未知";
    const serialIdx = characters.indexOf(c) + 1;
    const serialCode = `ARL-${String(serialIdx > 0 ? serialIdx : 1).padStart(3, "0")}`;

    return `
      <div class="char-grid-card ${hasImg ? "has-portrait" : ""}" data-modal-char="${esc(c.id)}">
        <div class="pgr-card-bracket tl" aria-hidden="true"></div>
        <div class="pgr-card-bracket br" aria-hidden="true"></div>
        ${
          hasImg
            ? `<div class="grid-card-thumb">
                <img src="${esc(portraitSrc)}" alt="${esc(c.name)}" loading="lazy" decoding="async" />
                <span class="grid-thumb-tag">ART</span>
              </div>`
            : ""
        }
        <div class="grid-card-info">
          <div class="grid-card-serial-row">
            <span class="grid-serial-code">${esc(serialCode)} // ${esc(c.realm)}</span>
            ${c.power ? `<span class="badge-power grid-power-badge">⚡ ${esc(c.power)}</span>` : ""}
          </div>
          <div class="grid-card-title">
            <span>${formatCharacterDisplayName(c.name)}</span>
          </div>
          ${epithet ? `<div class="grid-card-sub">${formatCharacterDisplayName(epithet)}</div>` : ""}
          <div class="grid-card-meta">
            <span><strong>RACE:</strong> ${esc(race)}</span>
            <span><strong>ALIGN:</strong> ${esc(align)}</span>
          </div>
          <div class="grid-card-attrs" style="margin-top:0.25rem;">
            ${renderAttributeBadgesHtml(attr, true)}
          </div>
          <div style="margin-top:auto;padding-top:0.45rem;display:flex;flex-wrap:wrap;gap:0.25rem;">
            ${c.profile["武器"] ? `<span class="identity-pill" style="font-size:0.7rem;padding:0.06rem 0.44rem;">⚔️ 武器</span>` : ""}
            ${c.abilities
              .slice(0, 4)
              .map((a) => `<span class="identity-pill" style="font-size:0.7rem;padding:0.06rem 0.44rem;">✦ ${esc(a.type)}</span>`)
              .join("")}
            ${hasImg ? `<span class="identity-pill" style="color:var(--accent-gold);border-color:var(--border-gold);font-size:0.7rem;">🖼️ 立繪</span>` : ""}
          </div>
        </div>
      </div>
    `;
  }

  function renderCharacters() {
    const filtered = getFilteredCharacters();
    const container = document.getElementById("characterListContainer");
    container.className = `character-list-container view-${state.viewMode}`;

    const crumbEl = document.getElementById("factionBreadcrumb");
    const descEl = document.getElementById("factionDescription");
    const crumbs = ["全部陣營"];
    if (state.selectedRealm) crumbs.push(state.selectedRealm);
    if (state.selectedFaction) crumbs.push(state.selectedFaction);
    if (state.selectedSubFaction) crumbs.push(state.selectedSubFaction);

    crumbEl.innerHTML = crumbs
      .map((t, idx) =>
        idx === crumbs.length - 1
          ? `<span class="crumb-highlight">${esc(t)}</span>`
          : `<span>${esc(t)}</span>`
      )
      .join('<span class="crumb-sep">/</span>');

    const withImgCount = filtered.filter((c) => c.image).length;
    descEl.textContent = `符合條件共 ${filtered.length} 名角色（其中 ${withImgCount} 名附帶角色立繪形象圖・點擊各陣營橫幅亦可折疊區塊）`;
    const matchedCountEl = document.getElementById("pgrToolbarMatchedCount");
    const imgCountEl = document.getElementById("pgrToolbarImgCount");
    if (matchedCountEl) matchedCountEl.textContent = String(filtered.length);
    if (imgCountEl) imgCountEl.textContent = String(withImgCount);

    if (filtered.length === 0) {
      container.innerHTML = `
        <div style="background:var(--bg-surface);border:1px solid var(--border-subtle);border-radius:var(--radius-lg);padding:3rem;text-align:center;color:var(--text-secondary);">
          <div style="font-size:2rem;margin-bottom:0.5rem;">🔍</div>
          <div>找不到符合篩選條件的角色檔案，請嘗試清除搜尋字詞或切換左側陣營分類。</div>
        </div>
      `;
      return;
    }

    const groupsMap = new Map();
    filtered.forEach((c) => {
      const groupKey = [c.realm, c.faction, c.subFaction].filter(Boolean).join(" › ");
      if (!groupsMap.has(groupKey)) {
        groupsMap.set(groupKey, {
          realm: c.realm,
          faction: c.faction,
          subFaction: c.subFaction,
          label: groupKey,
          items: []
        });
      }
      groupsMap.get(groupKey).items.push(c);
    });

    const sortedGroups = Array.from(groupsMap.values()).sort((a, b) => {
      const ra = REALM_ORDER.indexOf(a.realm);
      const rb = REALM_ORDER.indexOf(b.realm);
      if (ra !== rb) return ra - rb;
      const fa = sortFactions(a.faction, b.faction);
      if (fa !== 0) return fa;
      return sortSubFactions(a.subFaction, b.subFaction);
    });

    const isFilteredView = Boolean(
      state.selectedFaction || state.selectedSubFaction || state.searchQuery || state.filterHasImage || state.filterPowerTier || state.filterRace
    );

    if (
      !state.mobileDefaultCollapsedApplied &&
      !isFilteredView &&
      typeof window !== "undefined" &&
      window.innerWidth <= 1024 &&
      sortedGroups.length > 2
    ) {
      state.mobileDefaultCollapsedApplied = true;
      sortedGroups.forEach((grp, idx) => {
        if (idx >= 2) {
          state.collapsedMainGroups.add(grp.label);
        }
      });
    }

    let html = "";
    sortedGroups.forEach((grp, grpIdx) => {
      const isCollapsed = !isFilteredView && state.collapsedMainGroups.has(grp.label);
      const grpImgCount = grp.items.filter((c) => c.image).length;
      const sectorCode = `SEC-${String(grpIdx + 1).padStart(2, "0")}`;
      const itemsHtml = isCollapsed
        ? ""
        : grp.items
            .map((c) =>
              state.viewMode === "showcase" ? renderCharacterShowcaseCard(c) : renderCharacterGridCard(c)
            )
            .join("");

      html += `
        <section class="faction-section-group">
          <div class="faction-group-banner" data-toggle-main-group="${esc(grp.label)}" title="點擊收合／展開此陣營區塊">
            <div class="fgb-left">
              <span class="tree-chevron ${isCollapsed ? "" : "open"}">▶</span>
              <span class="fgb-sector-chip">${esc(sectorCode)}</span>
              <h3>${TACTICAL_ICON_SVGS.sectorBanner}<span>${esc(grp.label)}</span></h3>
            </div>
            <div class="group-count-tag">
              ${grpImgCount > 0 ? `<span class="fgb-img-pill">${TACTICAL_ICON_SVGS.imgBadge} 立繪 ${grpImgCount}</span>` : ""}
              <span class="fgb-member-pill">UNITS // ${grp.items.length} 名成員</span>
              <span class="fgb-state-pill">${isCollapsed ? "[ 展開 + ]" : "[ 收合 - ]"}</span>
            </div>
          </div>
          <div class="faction-cards-wrap ${isCollapsed ? "collapsed" : ""}">
            ${itemsHtml}
          </div>
        </section>
      `;
    });

    const prevScrollTop = container.scrollTop;
    container.innerHTML = html;
    container.scrollTop = prevScrollTop;

    // Bind main group banner collapse
    container.querySelectorAll("[data-toggle-main-group]").forEach((banner) => {
      banner.addEventListener("click", () => {
        const key = banner.getAttribute("data-toggle-main-group");
        if (state.collapsedMainGroups.has(key)) {
          state.collapsedMainGroups.delete(key);
        } else {
          state.collapsedMainGroups.add(key);
        }
        renderCharacters();
      });
    });

    bindCharacterCardInteractions(container);
  }

  function bindCharacterCardInteractions(rootEl) {
    rootEl.querySelectorAll("[data-story-char]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const charId = btn.getAttribute("data-story-char");
        const box = rootEl.querySelector(`#story-box-${CSS.escape(charId)}`);
        if (!box) return;
        if (state.expandedStories.has(charId)) {
          state.expandedStories.delete(charId);
          box.classList.add("hidden");
          btn.textContent = "📖 展開故事背景與相遇過程";
        } else {
          state.expandedStories.add(charId);
          box.classList.remove("hidden");
          btn.textContent = "🔼 收合故事背景與相遇過程";
        }
      });
    });

    rootEl.querySelectorAll("[data-modal-char]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        const charId = el.getAttribute("data-modal-char");
        openCharacterModal(charId);
      });
    });

    rootEl.querySelectorAll("[data-lightbox-src]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        const src = el.getAttribute("data-lightbox-src");
        const cap = el.getAttribute("data-lightbox-caption") || "";
        openLightbox(src, cap);
      });
    });

    rootEl.querySelectorAll("[data-jump-attr]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const attrToken = btn.getAttribute("data-jump-attr");
        if (!attrToken) return;
        openAttributeDetail(attrToken);
      });
    });
  }

  // ==================== HOME CAROUSEL & PORTAL GUIDE ====================
  function initHomeCarousel() {
    const carouselEl = document.getElementById("homeCarousel");
    if (!carouselEl) return;

    const slides = Array.from(carouselEl.querySelectorAll(".carousel-slide"));
    const dots = Array.from(carouselEl.querySelectorAll(".carousel-dot"));
    const prevBtn = document.getElementById("carouselPrevBtn");
    const nextBtn = document.getElementById("carouselNextBtn");
    const sidePrevCard = document.getElementById("pgrSidePreviewLeft");
    const sideNextCard = document.getElementById("pgrSidePreviewRight");
    const sidePrevImg = document.getElementById("pgrSidePrevImg");
    const sideNextImg = document.getElementById("pgrSideNextImg");
    const sidePrevNum = document.getElementById("pgrSidePrevNum");
    const sideNextNum = document.getElementById("pgrSideNextNum");
    const sidePrevTitle = document.getElementById("pgrSidePrevTitle");
    const sideNextTitle = document.getElementById("pgrSideNextTitle");
    const sidePrevMeta = document.getElementById("pgrSidePrevMeta");
    const sideNextMeta = document.getElementById("pgrSideNextMeta");
    const coordTag = document.getElementById("pgrCarouselCoordTag");
    const laserBar = document.getElementById("carouselLaserBar");
    const fxCanvas = document.getElementById("homeHeroFxCanvas");
    if (slides.length === 0) return;

    let currentIdx = 0;
    let isHovered = false;
    const SLIDE_DURATION_MS = 6200;
    let slideElapsedMs = 0;
    let lastTickTs = performance.now();

    // Theme palettes for the 5 worldview slides
    const SLIDE_FX_PALETTES = {
      worldtree: { primary: "#facc15", secondary: "#00f0ff", glow: "rgba(250, 204, 21, 0.55)", mode: "amber" },
      mofeng:    { primary: "#ff2a32", secondary: "#00f0ff", glow: "rgba(255, 42, 50, 0.55)",  mode: "cyber" },
      dragon:    { primary: "#fbbf24", secondary: "#ef4444", glow: "rgba(245, 158, 11, 0.6)", mode: "dragon" },
      abyss:     { primary: "#f43f5e", secondary: "#c084fc", glow: "rgba(192, 132, 252, 0.55)", mode: "abyss" },
      celestial: { primary: "#38bdf8", secondary: "#fde047", glow: "rgba(56, 189, 248, 0.55)", mode: "star" }
    };

    let activeFxTheme = "worldtree";
    let burstEnergy = 0;
    let pointerNormX = 0;
    let pointerNormY = 0;

    const ZH_NUMS = ["壹", "貳", "叁", "肆", "伍"];

    function getSlideMeta(idx) {
      const sl = slides[(idx + slides.length) % slides.length];
      if (!sl) return { src: "", label: "ARCHIVE", zhLabel: "五界藏書", coord: "EPOCH #12026", fx: "worldtree" };
      const img = sl.querySelector(".carousel-bg-img, img");
      const badge = sl.querySelector(".carousel-badge");
      const parts = badge ? badge.textContent.split("//") : [];
      const rawBadge = parts[0] ? parts[0].trim() : "ARCHIVE";
      const zhBadge = parts[1] ? parts[1].trim() : rawBadge;
      return {
        src: img ? img.getAttribute("src") || "" : "",
        label: rawBadge,
        zhLabel: zhBadge,
        coord: sl.getAttribute("data-coord") || "EPOCH #12026 // REALM SYNC 99.8%",
        fx: sl.getAttribute("data-fx-theme") || "worldtree"
      };
    }

    function updateSidePreviews() {
      const prevIdx = (currentIdx - 1 + slides.length) % slides.length;
      const nextIdx = (currentIdx + 1) % slides.length;
      const curMeta = getSlideMeta(currentIdx);
      const prevMeta = getSlideMeta(prevIdx);
      const nextMeta = getSlideMeta(nextIdx);
      const isAnc = getActiveStyleMode() === "ancient";
      if (sidePrevImg && prevMeta.src) sidePrevImg.src = prevMeta.src;
      if (sideNextImg && nextMeta.src) sideNextImg.src = nextMeta.src;
      if (sidePrevNum) sidePrevNum.textContent = isAnc ? `卷${ZH_NUMS[prevIdx] || prevIdx + 1}` : String(prevIdx + 1).padStart(2, "0");
      if (sideNextNum) sideNextNum.textContent = isAnc ? `卷${ZH_NUMS[nextIdx] || nextIdx + 1}` : String(nextIdx + 1).padStart(2, "0");
      if (sidePrevTitle) sidePrevTitle.textContent = isAnc ? prevMeta.zhLabel : prevMeta.label;
      if (sideNextTitle) sideNextTitle.textContent = isAnc ? nextMeta.zhLabel : nextMeta.label;
      if (sidePrevMeta) {
        sidePrevMeta.textContent = isAnc
          ? `卷帙 ・ 第${ZH_NUMS[prevIdx] || prevIdx + 1}卷 · ${prevMeta.zhLabel}`
          : `SECTOR // 0${prevIdx + 1} · ${prevMeta.label.slice(0, 14)}`;
      }
      if (sideNextMeta) {
        sideNextMeta.textContent = isAnc
          ? `卷帙 ・ 第${ZH_NUMS[nextIdx] || nextIdx + 1}卷 · ${nextMeta.zhLabel}`
          : `SECTOR // 0${nextIdx + 1} · ${nextMeta.label.slice(0, 14)}`;
      }
      if (coordTag) {
        coordTag.textContent = isAnc ? `古神紀至救贖紀 ・ ${curMeta.zhLabel}` : curMeta.coord;
      }
      activeFxTheme = curMeta.fx;
      burstEnergy = 1.0;
    }

    function goToSlide(idx) {
      currentIdx = (idx + slides.length) % slides.length;
      slides.forEach((sl, i) => sl.classList.toggle("active", i === currentIdx));
      dots.forEach((dt, i) => dt.classList.toggle("active", i === currentIdx));
      slideElapsedMs = 0;
      if (laserBar) laserBar.style.transform = "scaleX(0)";
      updateSidePreviews();
    }

    if (prevBtn) {
      prevBtn.addEventListener("click", () => {
        goToSlide(currentIdx - 1);
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        goToSlide(currentIdx + 1);
      });
    }
    if (sidePrevCard) {
      sidePrevCard.addEventListener("click", () => {
        goToSlide(currentIdx - 1);
      });
    }
    if (sideNextCard) {
      sideNextCard.addEventListener("click", () => {
        goToSlide(currentIdx + 1);
      });
    }
    dots.forEach((dot) => {
      dot.addEventListener("click", () => {
        const idx = Number(dot.getAttribute("data-slide-to") || 0);
        goToSlide(idx);
      });
    });

    carouselEl.addEventListener("mouseenter", () => {
      isHovered = true;
    });
    carouselEl.addEventListener("mouseleave", () => {
      isHovered = false;
      pointerNormX = 0;
      pointerNormY = 0;
      carouselEl.style.setProperty("--parallax-x", "0px");
      carouselEl.style.setProperty("--parallax-y", "0px");
    });

    carouselEl.addEventListener("mousemove", (e) => {
      const rect = carouselEl.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerNormX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointerNormY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      const px = (-pointerNormX * 12).toFixed(1);
      const py = (-pointerNormY * 8).toFixed(1);
      carouselEl.style.setProperty("--parallax-x", `${px}px`);
      carouselEl.style.setProperty("--parallax-y", `${py}px`);
    });

    // Bind Realm Gate Resonance Quick-Filter Chips on Home Page
    document.querySelectorAll("[data-home-realm]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetRealm = btn.getAttribute("data-home-realm") || "";
        state.selectedRealm = targetRealm;
        state.selectedFaction = "";
        state.selectedSubFaction = "";
        state.expandedRealms.add(targetRealm);
        switchTab("characters");
        renderFactionTree();
        renderCharacters();
        const rosterSec = document.getElementById("pgrFullRosterSection");
        if (rosterSec) {
          setTimeout(() => rosterSec.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
        }
      });
    });

    // Bind all [data-goto-tab] buttons/cards on Home Page
    document.querySelectorAll("[data-goto-tab]").forEach((el) => {
      el.addEventListener("click", () => {
        const target = el.getAttribute("data-goto-tab");
        if (target) {
          switchTab(target);
          window.scrollTo(0, 0);
        }
      });
    });

    // Live 60FPS Particle & Rune Energy Canvas Engine + Laser Auto-Progress Timer
    const ctx = fxCanvas ? fxCanvas.getContext("2d") : null;
    const particles = [];
    const PARTICLE_COUNT = 44;

    function createParticle(w, h, randomY = true) {
      return {
        x: Math.random() * w,
        y: randomY ? Math.random() * h : h + 12,
        vx: (Math.random() - 0.5) * 0.55,
        vy: -(0.35 + Math.random() * 1.15),
        size: 1.4 + Math.random() * 3.2,
        alpha: 0.25 + Math.random() * 0.65,
        phase: Math.random() * Math.PI * 2,
        isSecondary: Math.random() > 0.5,
        isDiamond: Math.random() > 0.45
      };
    }

    function resizeFxCanvas() {
      if (!fxCanvas) return;
      const rect = fxCanvas.parentElement ? fxCanvas.parentElement.getBoundingClientRect() : { width: 960, height: 495 };
      const w = Math.max(320, Math.round(rect.width || 960));
      const h = Math.max(240, Math.round(rect.height || 495));
      if (fxCanvas.width !== w || fxCanvas.height !== h) {
        fxCanvas.width = w;
        fxCanvas.height = h;
      }
      if (particles.length === 0) {
        for (let i = 0; i < PARTICLE_COUNT; i++) {
          particles.push(createParticle(w, h, true));
        }
      }
    }

    resizeFxCanvas();
    window.addEventListener("resize", resizeFxCanvas);

    function animateHomeStage(nowTs) {
      const dt = Math.min(80, Math.max(0, nowTs - lastTickTs));
      lastTickTs = nowTs;

      if (document.hidden || document.body.classList.contains("intro-active")) {
        requestAnimationFrame(animateHomeStage);
        return;
      }

      if (state.activeTab === "home") {
        if (!isHovered) {
          slideElapsedMs += dt;
          if (laserBar) {
            const ratio = Math.min(1, slideElapsedMs / SLIDE_DURATION_MS);
            laserBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
          }
          if (slideElapsedMs >= SLIDE_DURATION_MS) {
            goToSlide(currentIdx + 1);
          }
        }

        if (ctx && fxCanvas) {
          const w = fxCanvas.width;
          const h = fxCanvas.height;
          ctx.clearRect(0, 0, w, h);

          const isAncientStyle = getActiveStyleMode() === "ancient";
          const pal = isAncientStyle
            ? { primary: "#f7dc9c", secondary: "#ff9d3b", glow: "rgba(229, 185, 98, 0.42)" }
            : (SLIDE_FX_PALETTES[activeFxTheme] || SLIDE_FX_PALETTES.worldtree);
          if (burstEnergy > 0.01) {
            burstEnergy *= 0.92;
            const grad = ctx.createRadialGradient(w * 0.5, h * 0.42, 10, w * 0.5, h * 0.42, w * 0.55);
            grad.addColorStop(0, pal.glow);
            grad.addColorStop(1, "rgba(0,0,0,0)");
            ctx.save();
            ctx.globalAlpha = burstEnergy * 0.45;
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, w, h);
            ctx.restore();
          }

          for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            p.phase += 0.032;
            const speedMul = 1 + burstEnergy * 2.2;
            p.x += (p.vx + Math.sin(p.phase) * 0.22 + pointerNormX * 0.3) * speedMul;
            p.y += p.vy * speedMul;

            if (p.y < -15) {
              p.y = h + 10;
              p.x = Math.random() * w;
            }
            if (p.x < -15) p.x = w + 10;
            if (p.x > w + 15) p.x = -10;

            const pulseAlpha = Math.max(0.08, Math.min(0.92, p.alpha * (0.7 + 0.3 * Math.sin(p.phase))));
            const col = p.isSecondary ? pal.secondary : pal.primary;

            ctx.globalAlpha = pulseAlpha;
            ctx.fillStyle = col;

            if (p.isDiamond) {
              ctx.save();
              ctx.translate(p.x, p.y);
              ctx.rotate(p.phase * 0.5);
              ctx.beginPath();
              ctx.moveTo(0, -p.size * 1.3);
              ctx.lineTo(p.size * 1.3, 0);
              ctx.lineTo(0, p.size * 1.3);
              ctx.lineTo(-p.size * 1.3, 0);
              ctx.closePath();
              ctx.fill();
              ctx.restore();
            } else {
              ctx.beginPath();
              ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          ctx.globalAlpha = 1;
        }
      }

      requestAnimationFrame(animateHomeStage);
    }

    updateSidePreviews();
    requestAnimationFrame(animateHomeStage);
  }

  // ==================== ATTRIBUTE HANDBOOK & ELEMENTAL ENCYCLOPEDIA ====================
  const ATTR_CAT_SVGS = [
    // 01. 火屬性 (Flame Core)
    `<svg class="tactical-tree-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M8 1.5L13 8.5C13 11.8 10.8 14.2 8 14.2C5.2 14.2 3 11.8 3 8.5L8 1.5Z"/><polygon points="8,6.2 10.3,9.6 8,12 5.7,9.6" fill="currentColor" stroke="none"/></svg>`,
    // 02. 水與冰雪 (Cryo Hex Crystal)
    `<svg class="tactical-tree-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><line x1="8" y1="1.5" x2="8" y2="14.5"/><line x1="2.4" y1="4.8" x2="13.6" y2="11.2"/><line x1="13.6" y1="4.8" x2="2.4" y2="11.2"/><polygon points="8,5.2 10.5,6.6 10.5,9.4 8,10.8 5.5,9.4 5.5,6.6"/></svg>`,
    // 03. 風與空氣 (Aero Vortex Wing)
    `<svg class="tactical-tree-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2 5.5H11.5C12.9 5.5 14 4.4 14 3"/><path d="M1.5 8.5H13.5"/><path d="M3 11.5H10.5C11.9 11.5 13 12.6 13 14"/></svg>`,
    // 04. 雷電 (Volt Fulmination)
    `<svg class="tactical-tree-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><polygon points="9.2,1.5 3.5,8.8 7.8,8.8 6.8,14.5 12.5,7.2 8.2,7.2" fill="currentColor" fill-opacity="0.22"/></svg>`,
    // 05. 土石金屬與礦物 (Geo Monolith)
    `<svg class="tactical-tree-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><polygon points="8,1.5 14,5 14,11 8,14.5 2,11 2,5"/><line x1="8" y1="1.5" x2="8" y2="14.5"/><line x1="2" y1="5" x2="14" y2="11"/></svg>`,
    // 06. 草木植物與自然花卉 (Bio Flora Leaf)
    `<svg class="tactical-tree-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M13.5 2.5C7.5 2.5 3 6.5 3 12.5C9 12.5 13.5 8.5 13.5 2.5Z"/><path d="M2.5 13.5L9.5 6.5"/></svg>`,
    // 07. 光芒與神聖 (Luminary Radiance)
    `<svg class="tactical-tree-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M8 1L9.8 6.2L15 8L9.8 9.8L8 15L6.2 9.8L1 8L6.2 6.2L8 1Z"/><circle cx="8" cy="8" r="1.5" fill="currentColor" stroke="none"/></svg>`,
    // 08. 天體星空與日月 (Astral Orbit)
    `<svg class="tactical-tree-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="8" cy="8" r="3.2"/><ellipse cx="8" cy="8" rx="6.8" ry="2.6" transform="rotate(-28 8 8)"/></svg>`,
    // 09. 暗影與幽冥 (Umbra Eclipse)
    `<svg class="tactical-tree-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M10.5 2.2C6.8 2.8 4 5.9 4 9.6C4 11.2 4.5 12.6 5.4 13.8C2.9 12.8 1.2 10.4 1.2 7.5C1.2 3.8 4.2 0.8 7.9 0.8C8.9 0.8 9.8 1.3 10.5 2.2Z"/><polygon points="11.5,5 13.5,8 11.5,11 9.5,8" fill="currentColor" stroke="none"/></svg>`,
    // 10. 深淵與淵蝕 (Abyssal Rift)
    `<svg class="tactical-tree-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><polygon points="8,1 12.5,5.5 14.5,8 12.5,10.5 8,15 3.5,10.5 1.5,8 3.5,5.5"/><polygon points="8,4.2 10.5,8 8,11.8 5.5,8" fill="currentColor" stroke="none"/></svg>`,
    // 11. 血腥與肉體 (Crimson Ichor)
    `<svg class="tactical-tree-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M8 1.8L12.5 8.5C12.5 11.2 10.5 13.8 8 13.8C5.5 13.8 3.5 11.2 3.5 8.5L8 1.8Z"/><line x1="8" y1="5.5" x2="8" y2="10.5"/><line x1="5.8" y1="8" x2="10.2" y2="8"/></svg>`,
    // 12. 戰鬥相關 (Tactical Crossed Blades)
    `<svg class="tactical-tree-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><line x1="2.2" y1="13.8" x2="13.2" y2="2.8"/><polyline points="9.5,2.5 13.5,2.5 13.5,6.5"/><line x1="13.8" y1="13.8" x2="2.8" y2="2.8"/><polyline points="6.5,2.5 2.5,2.5 2.5,6.5"/></svg>`,
    // 13. 時空法則 (Chrono Hourglass)
    `<svg class="tactical-tree-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><polygon points="3.5,2 12.5,2 8,8 12.5,14 3.5,14 8,8"/><line x1="2.2" y1="2" x2="13.8" y2="2"/><line x1="2.2" y1="14" x2="13.8" y2="14"/></svg>`,
    // 14. 精神靈魂感知幻象 (Psyche Mind Eye)
    `<svg class="tactical-tree-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M1.2 8C3.2 4.4 5.6 2.8 8 2.8C10.4 2.8 12.8 4.4 14.8 8C12.8 11.6 10.4 13.2 8 13.2C5.6 13.2 3.2 11.6 1.2 8Z"/><circle cx="8" cy="8" r="2.2" fill="currentColor" stroke="none"/></svg>`,
    // 15. 粉碎破壞毀滅與戰爭 (Destruction Shatter)
    `<svg class="tactical-tree-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><polygon points="8,1 10.2,5.4 15,4.5 11.8,8.5 14.2,13 9.5,11.2 7,15 6.2,10.5 1.5,11.5 4.6,7.8 2,3.5 6.6,5.2"/></svg>`,
    // 16. 毒素腐蝕瘟疫與死毒 (Bio-Hazard)
    `<svg class="tactical-tree-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><polygon points="8,2 13.5,5.2 13.5,10.8 8,14 2.5,10.8 2.5,5.2"/><circle cx="8" cy="8" r="2"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="13.5" y1="10.8" x2="9.7" y2="9"/><line x1="2.5" y1="10.8" x2="6.3" y2="9"/></svg>`,
    // 17. 特殊屬性法則概念與始源 (Primordial Crown / Apex)
    `<svg class="tactical-tree-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><polygon points="2,12.5 3.5,4.5 6.5,8.2 8,2.5 9.5,8.2 12.5,4.5 14,12.5"/><line x1="2" y1="14.2" x2="14" y2="14.2"/></svg>`
  ];

  const LORE_TACTICAL_SVGS = {
    categoryOrg: `<svg class="tactical-tree-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><polygon points="8,1.5 14.2,5 14.2,11 8,14.5 1.8,11 1.8,5"/><circle cx="8" cy="8" r="2.2"/></svg>`,
    globeOverview: `<svg class="tactical-tree-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="8" cy="8" r="6.2"/><ellipse cx="8" cy="8" rx="3" ry="6.2"/><line x1="1.8" y1="8" x2="14.2" y2="8"/></svg>`,
    docBase: `<svg class="tactical-tree-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><polygon points="8,1.5 14,4.8 14,11.2 8,14.5 2,11.2 2,4.8"/><line x1="5" y1="8" x2="11" y2="8"/><line x1="8" y1="5" x2="8" y2="11"/></svg>`,
    docWorldOrg: `<svg class="tactical-tree-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="2" width="5" height="5"/><rect x="9" y="2" width="5" height="5"/><rect x="2" y="9" width="5" height="5"/><polygon points="11.5,9 14,11.5 11.5,14 9,11.5" fill="currentColor" stroke="none"/></svg>`,
    docElements: `<svg class="tactical-tree-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M8 1.2L9.8 6.2L14.8 8L9.8 9.8L8 14.8L6.2 9.8L1.2 8L6.2 6.2L8 1.2Z"/></svg>`,
    docCombat: `<svg class="tactical-tree-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><line x1="2.2" y1="13.8" x2="13.2" y2="2.8"/><polyline points="9.5,2.5 13.5,2.5 13.5,6.5"/><line x1="13.8" y1="13.8" x2="2.8" y2="2.8"/></svg>`,
    orgMofeng: `<svg class="tactical-tree-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><polygon points="8,1.5 14.5,5.5 12,13.8 8,11.2 4,13.8 1.5,5.5"/><polygon points="8,4.8 10.5,8 8,10.2 5.5,8" fill="currentColor" stroke="none"/></svg>`,
    orgDragon: `<svg class="tactical-tree-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><polygon points="8,1 14,4.5 11.5,8 14.5,11.5 8,15 1.5,11.5 4.5,8 2,4.5"/><circle cx="8" cy="8" r="1.8" fill="currentColor" stroke="none"/></svg>`,
    orgTruth: `<svg class="tactical-tree-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><polygon points="8,1.2 10.2,5.8 14.8,8 10.2,10.2 8,14.8 5.8,10.2 1.2,8 5.8,5.8"/><circle cx="8" cy="8" r="1.6" fill="currentColor" stroke="none"/></svg>`,
    storySeries: `<svg class="tactical-tree-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2.5 3H11.5L13.5 5V13.5H2.5V3Z"/><line x1="5" y1="6.5" x2="11" y2="6.5"/><line x1="5" y1="9.5" x2="9.5" y2="9.5"/></svg>`,
    storyChapter: `<svg class="tactical-tree-svg is-leaf" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><polygon points="8,3 13,8 8,13 3,8"/><circle cx="8" cy="8" r="1.6" fill="currentColor" stroke="none"/></svg>`
  };

  function getLoreDocTacticalIcon(doc) {
    if (!doc) return LORE_TACTICAL_SVGS.docBase;
    const t = String(doc.title || "");
    if (t.includes("組織")) return LORE_TACTICAL_SVGS.docWorldOrg;
    if (t.includes("屬性")) return LORE_TACTICAL_SVGS.docElements;
    if (t.includes("虛斬") || t.includes("戰") || t.includes("強")) return LORE_TACTICAL_SVGS.docCombat;
    if (doc.orgName === "魔風聯邦") return LORE_TACTICAL_SVGS.orgMofeng;
    if (doc.orgName === "哈維德恩龍族帝國") return LORE_TACTICAL_SVGS.orgDragon;
    if (doc.orgName === "極真圃") return LORE_TACTICAL_SVGS.orgTruth;
    return LORE_TACTICAL_SVGS.docBase;
  }

  function getCharactersWithAttribute(attrName) {
    const clean = String(attrName || "").trim();
    if (!clean) return [];
    const aliases = new Set([clean]);
    if (clean === "黑神之炎") aliases.add("黑神之火");
    if (clean === "黑神之火") aliases.add("黑神之炎");
    if (clean.includes("/")) {
      clean.split("/").forEach((p) => {
        if (p.trim()) aliases.add(p.trim());
      });
    }
    return characters.filter((c) => {
      if (!c.attrTokens || c.attrTokens.length === 0) return false;
      return c.attrTokens.some((tok) => {
        if (aliases.has(tok)) return true;
        if (tok.includes("/")) {
          return tok.split("/").some((sub) => aliases.has(sub.trim()));
        }
        return false;
      });
    });
  }

  function renderAttributeNav() {
    const navContainer = document.getElementById("attrCategoryNavContainer");
    if (!navContainer) return;

    const isAllActive = !state.selectedAttrCatId;
    let html = `
      <div style="margin-bottom:0.55rem;">
        <button class="tree-item ${isAllActive ? "active" : ""}" data-select-attr-cat="">
          <span class="tree-item-label">${TACTICAL_ICON_SVGS.all}<span>全部 ${attributeCategories.length} 大屬性分類</span></span>
          <span class="tree-count">${totalAttributeItemsCount}</span>
        </button>
      </div>
    `;

    attributeCategories.forEach((cat, idx) => {
      const iconSvg = ATTR_CAT_SVGS[idx] || TACTICAL_ICON_SVGS.subLeaf;
      const isActive = state.selectedAttrCatId === cat.id;
      const shortTitle = cat.title.replace(/（共\s*\d+\s*種）.*$/, "").trim();
      html += `
        <div class="tree-row" style="margin-bottom:0.2rem;">
          <button class="tree-item ${isActive ? "active" : ""}" data-select-attr-cat="${esc(cat.id)}" title="${esc(cat.title)}">
            <span class="tree-item-label">${iconSvg}<span>${esc(shortTitle)}</span></span>
            <span class="tree-count">${cat.items.length}</span>
          </button>
        </div>
      `;
    });

    const prevAttrScrollTop = navContainer.scrollTop;
    navContainer.innerHTML = html;
    navContainer.scrollTop = prevAttrScrollTop;

    navContainer.querySelectorAll("[data-select-attr-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedAttrCatId = btn.getAttribute("data-select-attr-cat") || "";
        renderAttributeNav();
        renderAttributeCatalog();
      });
    });
  }

  function renderAttributeSpotlight() {
    const spotEl = document.getElementById("attrSpotlightContainer");
    if (!spotEl) return;

    if (!state.selectedAttrName) {
      spotEl.classList.add("hidden");
      spotEl.innerHTML = "";
      return;
    }

    const rec = findAttributeRecord(state.selectedAttrName);
    const displayName = rec ? rec.name : state.selectedAttrName;
    const vSpot = getAttributeVisual(displayName);
    const badgeStyle = getAttributeBadgeStyle(displayName);
    const holders = getCharactersWithAttribute(displayName);

    const description =
      rec && rec.description
        ? rec.description
        : "此屬性為角色特定衍生或複合形態，詳見下方持有角色之個人設定與能力說明。";
    const catTitle = rec && rec.categoryTitle ? rec.categoryTitle : "特殊／複合屬性紀錄";

    spotEl.classList.remove("hidden");
    spotEl.innerHTML = `
      <div class="attr-spotlight-card">
        <div class="attr-spot-header">
          <div class="attr-spot-title-wrap">
            <span class="attr-color-badge lg ${vSpot.isSupreme ? "is-supreme" : ""}" style="${badgeStyle}">${renderAttributeBadgeInner(displayName)}</span>
            <div>
              <div class="attr-spot-kicker">SELECTED ATTRIBUTE // ${esc(catTitle)}</div>
              <h3 class="attr-spot-name">【${esc(displayName)}】屬性詳細設定</h3>
            </div>
          </div>
          <button type="button" class="attr-spot-close-btn" id="closeAttrSpotBtn" title="關閉詳細檢視">✕ 關閉</button>
        </div>

        <div class="attr-spot-grid">
          <div class="attr-spot-box wide">
            <span class="meta-label">個別介紹（設定手冊內容）</span>
            <div class="attr-spot-desc">${esc(description)}</div>
          </div>
        </div>

        <div class="attr-spot-holders">
          <div class="attr-holders-title">⚔️ 具備「${esc(displayName)}」屬性的角色（共 ${holders.length} 名，點擊可開啟角色檔案）：</div>
          ${
            holders.length > 0
              ? `<div class="attr-holders-list">
                  ${holders
                    .map(
                      (ch) => `
                    <button type="button" class="attr-holder-chip" data-modal-char="${esc(ch.id)}">
                      <span class="holder-name">${formatCharacterDisplayName(ch.name)}</span>
                      <span class="holder-fac">${esc(ch.faction)}</span>
                    </button>
                  `
                    )
                    .join("")}
                </div>`
              : `<div style="font-size:0.84rem;color:var(--text-muted);">目前尚無登錄直接標記此單一屬性名稱的角色檔案。</div>`
          }
        </div>
      </div>
    `;

    const closeBtn = document.getElementById("closeAttrSpotBtn");
    if (closeBtn) {
      closeBtn.addEventListener("click", () => {
        state.selectedAttrName = "";
        renderAttributeSpotlight();
        renderAttributeCatalog();
      });
    }

    spotEl.querySelectorAll("[data-modal-char]").forEach((btn) => {
      btn.addEventListener("click", () => {
        openCharacterModal(btn.getAttribute("data-modal-char"));
      });
    });
  }

  function renderAttributeCatalog() {
    const container = document.getElementById("attrCatalogContainer");
    if (!container) return;

    const crumbEl = document.getElementById("attrBreadcrumb");
    const descEl = document.getElementById("attrDescription");
    const q = state.attrSearchQuery.trim().toLowerCase();

    const filteredCats = attributeCategories
      .filter((cat) => !state.selectedAttrCatId || cat.id === state.selectedAttrCatId)
      .map((cat) => {
        const items = cat.items.filter((item) => {
          if (!q) return true;
          const hay = `${item.name} ${item.formType} ${item.description} ${cat.title}`.toLowerCase();
          return hay.includes(q);
        });
        return { ...cat, filteredItems: items };
      })
      .filter((cat) => cat.filteredItems.length > 0);

    if (crumbEl) {
      if (state.selectedAttrCatId) {
        const activeCat = attributeCategories.find((c) => c.id === state.selectedAttrCatId);
        crumbEl.textContent = activeCat ? activeCat.title : "全屬性分類";
        if (descEl && activeCat) descEl.textContent = activeCat.description;
      } else {
        crumbEl.textContent = `全部 ${attributeCategories.length} 大屬性分類（共 ${totalAttributeItemsCount} 種）`;
        if (descEl) {
          descEl.textContent =
            "點擊下方任意屬性卡片，即可檢視該屬性的作者設定介紹與持有角色名單";
        }
      }
    }

    if (filteredCats.length === 0) {
      container.innerHTML = `
        <div style="background:var(--bg-surface);border:1px solid var(--border-subtle);border-radius:var(--radius-lg);padding:2.5rem;text-align:center;color:var(--text-secondary);">
          找不到符合「${esc(state.attrSearchQuery)}」的屬性項目。
        </div>
      `;
      return;
    }

    const activeRec = findAttributeRecord(state.selectedAttrName);
    const activeCanonicalName = activeRec ? activeRec.name : state.selectedAttrName;

    let html = "";
    filteredCats.forEach((cat) => {
      const iconSvg = ATTR_CAT_SVGS[(cat.index || 1) - 1] || TACTICAL_ICON_SVGS.subLeaf;
      const cardsHtml = cat.filteredItems
        .map((item) => {
          const vCard = getAttributeVisual(item.name);
          const style = getAttributeBadgeStyle(item.name);
          const holdersCount = getCharactersWithAttribute(item.name).length;
          const isSelected = activeCanonicalName === item.name;
          const descText = item.description || "設定手冊收錄條目";
          return `
            <article class="attr-item-card ${isSelected ? "selected" : ""}" data-select-attr-item="${esc(item.name)}" id="attr-card-${esc(item.name)}" title="${esc(item.name + (item.description ? '：' + item.description : ''))}">
              <div class="attr-card-main">
                <span class="attr-color-badge ${vCard.isSupreme ? "is-supreme" : ""}" style="${style}">${renderAttributeBadgeInner(item.name)}</span>
                <span class="attr-card-desc">${esc(descText)}</span>
              </div>
              <div class="attr-card-meta">
                ${holdersCount > 0 ? `<span class="attr-holder-count" title="${holdersCount} 名角色持有">⚡ ${holdersCount}</span>` : ""}
                <span class="attr-view-arrow">➔</span>
              </div>
            </article>
          `;
        })
        .join("");

      html += `
        <section class="faction-section-group attr-category-section">
          <div class="faction-group-banner" style="cursor:default;">
            <div>
              <h3 style="display:flex;align-items:center;gap:0.5rem;">${iconSvg}<span>${esc(cat.title)}</span></h3>
              ${cat.description ? `<div style="font-size:0.8rem;color:var(--text-secondary);margin-top:0.2rem;">${esc(cat.description)}</div>` : ""}
            </div>
            <span class="group-count-tag">${cat.filteredItems.length} 種屬性</span>
          </div>
          <div class="attr-cards-grid">
            ${cardsHtml}
          </div>
        </section>
      `;
    });

    const prevScrollTop = container.scrollTop;
    container.innerHTML = html;
    container.scrollTop = prevScrollTop;

    container.querySelectorAll("[data-select-attr-item]").forEach((card) => {
      card.addEventListener("click", () => {
        const attrName = card.getAttribute("data-select-attr-item");
        if (!attrName) return;
        state.selectedAttrName = attrName;
        renderAttributeSpotlight();
        renderAttributeCatalog();
        const spotEl = document.getElementById("attrSpotlightContainer");
        if (spotEl) {
          spotEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      });
    });
  }

  function openAttributeDetail(attrToken) {
    closeCharacterModal();
    const rec = findAttributeRecord(attrToken);
    state.selectedAttrName = rec ? rec.name : attrToken;
    state.selectedAttrCatId = rec ? rec.categoryId : "";
    state.attrSearchQuery = "";
    const attrSearchInput = document.getElementById("attrSearchInput");
    if (attrSearchInput) attrSearchInput.value = "";

    switchTab("attributes");
    renderAttributeNav();
    renderAttributeSpotlight();
    renderAttributeCatalog();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ==================== WORLD LORE & SETTINGS RENDERER ====================
  const ORG_META = {
    "魔風聯邦": {
      iconSvg: LORE_TACTICAL_SVGS.orgMofeng,
      en: "MAFENG FEDERATION",
      desc: "亞雷利塔現界強權之一，涵蓋魔風聯邦核心制度、魔風軍團編制與建國歷史脈絡。",
      factionLink: { realm: "現界", faction: "魔風聯邦" }
    },
    "哈維德恩龍族帝國": {
      iconSvg: LORE_TACTICAL_SVGS.orgDragon,
      en: "HAVIDN DRAGON EMPIRE",
      desc: "由龍族統御的古老強盛帝國，記載帝國歷史演進、龍皇傳承與完整軍隊編制體系。",
      factionLink: null
    },
    "極真圃": {
      iconSvg: LORE_TACTICAL_SVGS.orgTruth,
      en: "JIZHEN GARDEN",
      desc: "歷史悠久的神秘組織，收錄自遠古紀元以來的重大事件與時間線紀錄。",
      factionLink: { realm: "現界", faction: "極真圃" }
    }
  };

  function getOrgOrganizations() {
    const orgDocs = loreDocs.filter((d) => d.category === "組織與國家設定" && d.orgName);
    const orgNames = Array.from(new Set(orgDocs.map((d) => d.orgName)));
    return orgNames.map((name) => {
      const docs = orgDocs.filter((d) => d.orgName === name);
      const meta = ORG_META[name] || {
        iconSvg: LORE_TACTICAL_SVGS.categoryOrg,
        en: "ORGANIZATION ARCHIVE",
        desc: `收錄「${name}」相關之國家與組織設定文獻。`,
        factionLink: null
      };
      return {
        name,
        iconSvg: meta.iconSvg,
        en: meta.en,
        desc: meta.desc,
        factionLink: meta.factionLink,
        docs
      };
    });
  }

  function renderLoreNav() {
    const navContainer = document.getElementById("loreNavContainer");
    const categories = Array.from(new Set(loreDocs.map((d) => d.category)));
    const orgList = getOrgOrganizations();

    let html = "";
    categories.forEach((cat) => {
      const docs = loreDocs.filter((d) => d.category === cat);
      const isCatOpen = state.expandedLoreCats.has(cat);

      if (cat === "組織與國家設定") {
        const isOverviewActive = state.selectedLoreMode === "org-overview";
        html += `
          <div class="tree-realm-group">
            <button class="tree-realm-header-btn ${isCatOpen ? "expanded" : ""}" data-toggle-lore-cat="${esc(cat)}">
              <span class="tree-realm-left">
                <span class="tree-chevron ${isCatOpen ? "open" : ""}">▶</span>
                <span>${esc(cat)}（依組織分類）</span>
              </span>
              <span class="tree-count">${orgList.length} 組織</span>
            </button>
            <div class="tree-children-box ${isCatOpen ? "" : "collapsed"}">
              <button class="tree-item ${isOverviewActive ? "active" : ""}" data-lore-org-overview="true">
                <span class="tree-item-label">${LORE_TACTICAL_SVGS.globeOverview}<span>全部國家與組織總覽</span></span>
                <span class="tree-count">${orgList.length}</span>
              </button>
              ${orgList
                .map((org) => {
                  const activeDoc = loreDocs.find((d) => d.id === state.selectedLoreId);
                  const isOrgSelected =
                    (state.selectedLoreMode === "org" && state.selectedLoreOrg === org.name) ||
                    (state.selectedLoreMode === "doc" && activeDoc && activeDoc.orgName === org.name);
                  return `
                    <button class="tree-item ${isOrgSelected ? "active" : ""}" data-lore-org="${esc(org.name)}">
                      <span class="tree-item-label">${org.iconSvg}<span>${esc(org.name)}</span></span>
                      <span class="tree-count">${org.docs.length} 篇</span>
                    </button>
                  `;
                })
                .join("")}
            </div>
          </div>
        `;
      } else {
        html += `
          <div class="tree-realm-group">
            <button class="tree-realm-header-btn ${isCatOpen ? "expanded" : ""}" data-toggle-lore-cat="${esc(cat)}">
              <span class="tree-realm-left">
                <span class="tree-chevron ${isCatOpen ? "open" : ""}">▶</span>
                <span>${esc(cat)}</span>
              </span>
              <span class="tree-count">${docs.length}</span>
            </button>
            <div class="tree-children-box ${isCatOpen ? "" : "collapsed"}">
              ${docs
                .map(
                  (doc) => `
                <button class="tree-item ${state.selectedLoreMode === "doc" && state.selectedLoreId === doc.id ? "active" : ""}" data-lore-id="${esc(doc.id)}">
                  <span class="tree-item-label">${getLoreDocTacticalIcon(doc)}<span>${esc(doc.title)}</span></span>
                </button>
              `
                )
                .join("")}
            </div>
          </div>
        `;
      }
    });

    const prevLoreScrollTop = navContainer.scrollTop;
    navContainer.innerHTML = html;
    navContainer.scrollTop = prevLoreScrollTop;

    navContainer.querySelectorAll("[data-toggle-lore-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cat = btn.getAttribute("data-toggle-lore-cat");
        if (state.expandedLoreCats.has(cat)) state.expandedLoreCats.delete(cat);
        else state.expandedLoreCats.add(cat);
        renderLoreNav();
      });
    });

    navContainer.querySelectorAll("[data-lore-org-overview]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedLoreMode = "org-overview";
        renderLoreNav();
        renderLoreDocument();
      });
    });

    navContainer.querySelectorAll("[data-lore-org]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const orgName = btn.getAttribute("data-lore-org");
        state.selectedLoreMode = "org";
        state.selectedLoreOrg = orgName;
        renderLoreNav();
        renderLoreDocument();
      });
    });

    navContainer.querySelectorAll("[data-lore-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedLoreMode = "doc";
        state.selectedLoreId = btn.getAttribute("data-lore-id");
        renderLoreNav();
        renderLoreDocument();
      });
    });
  }

  function findCharacterByFuzzyName(rawLine) {
    const parts = rawLine.split("-");
    const namePart = (parts.length > 1 ? parts.slice(1).join("-") : rawLine).trim();
    const firstWord = namePart.split(/\s+/)[0];
    if (!firstWord || firstWord.length < 2) return null;

    return (
      characters.find((c) => c.name.replace(/\s+/g, "") === namePart.replace(/\s+/g, "")) ||
      characters.find((c) => c.name.startsWith(firstWord))
    );
  }

  function renderWorldOrganizationsCustom(doc) {
    const rawText = doc.blocks.map((b) => b.text || "").join("\n");
    const matches = Array.from(
      rawText.matchAll(/「([^」]+)」\s*立場：([^\n]+)\n規模：([^\n]+)\n人數：([^\n]+)\n(?:主領導人|領導者)：([^\n]+)\n簡介：\s*([\s\S]*?)(?=「[^」]+」\s*立場：|$)/g)
    );

    if (matches.length === 0) return null;

    return `
      <div class="org-cards-grid">
        ${matches
          .map((m) => {
            const [, name, stance, scale, pop, leader, desc] = m;
            return `
              <div class="org-card">
                <h3>「${esc(name.trim())}」</h3>
                <div class="org-meta-pills">
                  <span class="org-pill">立場：${esc(stance.trim())}</span>
                  <span class="org-pill">規模：${esc(scale.trim())}</span>
                  <span class="org-pill">人數：${esc(pop.trim())}</span>
                  <span class="org-pill" style="color:var(--accent-gold)">領導者：${esc(leader.trim())}</span>
                </div>
                <p class="lore-p" style="margin:0;font-size:0.9rem;">${esc(desc.trim())}</p>
              </div>
            `;
          })
          .join("")}
      </div>
    `;
  }

  function renderStrongestCustom(doc) {
    const rawText = doc.blocks.map((b) => b.text || "").join("\n");
    const sections = rawText.split(/======［([^］]+)］======/);
    if (sections.length < 3) return null;

    let html = "";
    for (let i = 1; i < sections.length; i += 2) {
      const tierName = sections[i];
      const lines = sections[i + 1]
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);

      html += `
        <div class="tier-board">
          <div class="tier-board-header">👑 ［${esc(tierName)}］強者名錄</div>
          <div class="tier-list-grid">
            ${lines
              .map((line) => {
                const matchedChar = findCharacterByFuzzyName(line);
                if (matchedChar) {
                  return `
                    <div class="tier-entry clickable" data-modal-char="${esc(matchedChar.id)}" title="點擊查看 ${esc(matchedChar.name)} 人設檔案">
                      <span>${esc(line)}</span>
                      <span style="font-size:0.75rem;color:var(--accent-gold)">檔案 ↗</span>
                    </div>
                  `;
                }
                return `<div class="tier-entry"><span>${esc(line)}</span></div>`;
              })
              .join("")}
          </div>
        </div>
      `;
    }
    return html;
  }

  function getDocPreviewSummary(doc) {
    const firstParas = doc.blocks
      .filter((b) => b.type === "p" && b.text && b.text.trim() !== doc.title)
      .slice(0, 2)
      .map((b) => b.text.trim())
      .join(" ");
    if (!firstParas) return doc.subtitle || "點擊進入檢視完整設定與表格資料。";
    return firstParas.length > 110 ? firstParas.slice(0, 110) + "…" : firstParas;
  }

  function bindLoreHubInteractions(container) {
    container.querySelectorAll("[data-open-org]").forEach((el) => {
      el.addEventListener("click", () => {
        state.selectedLoreMode = "org";
        state.selectedLoreOrg = el.getAttribute("data-open-org");
        renderLoreNav();
        renderLoreDocument();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });

    container.querySelectorAll("[data-open-org-overview]").forEach((el) => {
      el.addEventListener("click", () => {
        state.selectedLoreMode = "org-overview";
        renderLoreNav();
        renderLoreDocument();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });

    container.querySelectorAll("[data-open-lore-doc]").forEach((el) => {
      el.addEventListener("click", () => {
        state.selectedLoreMode = "doc";
        state.selectedLoreId = el.getAttribute("data-open-lore-doc");
        renderLoreNav();
        renderLoreDocument();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });

    container.querySelectorAll("[data-jump-faction]").forEach((el) => {
      el.addEventListener("click", () => {
        const realm = el.getAttribute("data-jump-realm") || "";
        const faction = el.getAttribute("data-jump-faction") || "";
        state.selectedRealm = realm;
        state.selectedFaction = faction;
        state.selectedSubFaction = "";
        if (realm) state.expandedRealms.add(realm);
        switchTab("characters");
        renderFactionTree();
        renderCharacters();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });
  }

  function renderLoreDocument() {
    const container = document.getElementById("loreContentContainer");
    const orgList = getOrgOrganizations();

    // Mode 1: All Organizations Overview
    if (state.selectedLoreMode === "org-overview") {
      container.innerHTML = `
        <div class="lore-doc-header">
          <div class="lore-doc-cat">ORGANIZATIONS &amp; NATIONS ARCHIVE</div>
          <h2 class="lore-doc-title" style="display:flex;align-items:center;gap:0.55rem;">${LORE_TACTICAL_SVGS.categoryOrg}<span>組織與國家設定總覽</span></h2>
          <div class="lore-doc-subtitle">每個國家與組織皆獨立分類，請點擊下方組織卡片進入該組織專區，再選擇欲閱讀的文獻檔案。</div>
        </div>
        <div class="org-hub-grid">
          ${orgList
            .map(
              (org) => `
            <div class="org-hub-card" data-open-org="${esc(org.name)}">
              <div class="org-hub-card-top">
                <span class="org-hub-icon">${org.iconSvg}</span>
                <span class="org-hub-badge">共 ${org.docs.length} 篇設定文獻</span>
              </div>
              <div style="font-family:var(--font-tech);font-size:0.7rem;letter-spacing:0.14em;color:var(--text-muted);">${esc(org.en)}</div>
              <div class="org-hub-title">${esc(org.name)}</div>
              <div class="org-hub-desc">${esc(org.desc)}</div>
              <div style="margin-top:0.5rem;display:flex;flex-wrap:wrap;gap:0.35rem;">
                ${org.docs
                  .map(
                    (d) =>
                      `<span class="identity-pill" style="font-size:0.75rem;display:inline-flex;align-items:center;gap:0.3rem;">${getLoreDocTacticalIcon(d)}<span>${esc(d.title)}</span></span>`
                  )
                  .join("")}
              </div>
              <div class="org-hub-Enter">點擊進入「${esc(org.name)}」選擇閱讀文獻 ➔</div>
            </div>
          `
            )
            .join("")}
        </div>
      `;
      bindLoreHubInteractions(container);
      return;
    }

    // Mode 2: Specific Organization Hub ("每個組織都單獨一個分類 然後點進去再看要閱讀哪個")
    if (state.selectedLoreMode === "org") {
      const org = orgList.find((o) => o.name === state.selectedLoreOrg) || orgList[0];
      if (!org) return;

      container.innerHTML = `
        <div class="org-switcher-bar">
          <button class="btn-back-org" data-open-org-overview="true">← 返回全部國家與組織總覽</button>
          <div class="org-doc-pills">
            ${orgList
              .map(
                (o) => `
              <button class="org-doc-pill-btn ${o.name === org.name ? "active" : ""}" data-open-org="${esc(o.name)}" style="display:inline-flex;align-items:center;gap:0.38rem;">
                ${o.iconSvg}<span>${esc(o.name)} (${o.docs.length})</span>
              </button>
            `
              )
              .join("")}
          </div>
        </div>

        <div class="lore-doc-header">
          <div class="lore-doc-cat">${esc(org.en)} ・ 組織與國家設定專區</div>
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0.75rem;">
            <h2 class="lore-doc-title" style="display:flex;align-items:center;gap:0.55rem;">${org.iconSvg}<span>${esc(org.name)}</span></h2>
            ${
              org.factionLink
                ? `<button class="btn-story-toggle" data-jump-realm="${esc(org.factionLink.realm)}" data-jump-faction="${esc(org.factionLink.faction)}">
                    前往查看「${esc(org.name)}」陣營角色圖鑑 ↗
                  </button>`
                : ""
            }
          </div>
          <div class="lore-doc-subtitle">${esc(org.desc)}</div>
        </div>

        <div style="margin-bottom:0.9rem;font-weight:700;color:var(--accent-gold);font-size:0.95rem;display:flex;align-items:center;gap:0.5rem;">
          ${TACTICAL_ICON_SVGS.realmAll}<span>請選擇要閱讀的「${esc(org.name)}」文獻（共 ${org.docs.length} 篇）：</span>
        </div>

        <div class="org-hub-grid">
          ${org.docs
            .map((d, idx) => {
              const tableCount = d.blocks.filter((b) => b.type === "table").length;
              const paraCount = d.blocks.filter((b) => b.type === "p").length;
              return `
                <div class="org-doc-selector-card" data-open-lore-doc="${esc(d.id)}">
                  <div class="org-hub-card-top">
                    <span class="org-hub-icon">${getLoreDocTacticalIcon(d)}</span>
                    <span class="org-hub-badge">ARCHIVE #0${idx + 1}</span>
                  </div>
                  <div class="org-doc-selector-title">${esc(d.title)}</div>
                  <div class="org-doc-selector-sub">${esc(d.subtitle)}</div>
                  <p style="color:var(--text-secondary);font-size:0.86rem;line-height:1.65;margin:0.25rem 0 0.5rem;">
                    ${esc(getDocPreviewSummary(d))}
                  </p>
                  <div style="margin-top:auto;padding-top:0.65rem;border-top:1px solid var(--border-subtle);display:flex;align-items:center;justify-content:space-between;font-size:0.78rem;color:var(--text-muted);">
                    <span>${paraCount} 段落${tableCount > 0 ? ` ・ ${tableCount} 表格` : ""}</span>
                    <span style="color:var(--accent-gold);font-weight:700;">開始閱讀 ➔</span>
                  </div>
                </div>
              `;
            })
            .join("")}
        </div>
      `;

      bindLoreHubInteractions(container);
      return;
    }

    // Mode 3: Reading a Specific Document
    const doc = loreDocs.find((d) => d.id === state.selectedLoreId) || loreDocs[0];
    if (!doc) return;

    const tocItems = [];
    let secIdx = 0;
    let bodyHtml = "";

    if (doc.title.includes("世界級組織")) {
      const customOrgs = renderWorldOrganizationsCustom(doc);
      if (customOrgs) bodyHtml = customOrgs;
    } else if (doc.title.includes("亞雷利塔最強者")) {
      const customTier = renderStrongestCustom(doc);
      if (customTier) bodyHtml = customTier;
    }

    if (!bodyHtml) {
      doc.blocks.forEach((block) => {
        if (block.type === "image") {
          bodyHtml += `
            <div class="lore-Diagram-box">
              <img src="${esc(block.src)}" alt="${esc(block.alt)}" data-lightbox-src="${esc(block.src)}" data-lightbox-caption="${esc(block.alt)}" />
              <div style="color:#333;font-size:0.84rem;margin-top:0.5rem;font-weight:600;">▲ ${esc(block.alt)}（點擊放大檢視）</div>
            </div>
          `;
        } else if (block.type === "table") {
          const rows = toArray(block.rows);
          if (rows.length > 0) {
            bodyHtml += `<div class="lore-table-wrap"><table class="lore-table">`;
            rows.forEach((r, rIdx) => {
              const cells = toArray(r);
              const tag = rIdx === 0 ? "th" : "td";
              bodyHtml += `<tr>${cells.map((c) => `<${tag}>${esc(c)}</${tag}>`).join("")}</tr>`;
            });
            bodyHtml += `</table></div>`;
          }
        } else if (block.type === "p") {
          const txt = block.text.trim();
          if (txt === doc.title || txt === "亞雷利塔-基本設定") return;

          if (/^[一二三四五六七八九十]+、/.test(txt) || /^#\d{4}/.test(txt)) {
            secIdx++;
            const anchorId = `lore-sec-${secIdx}`;
            tocItems.push({ id: anchorId, text: txt });
            bodyHtml += `<h3 class="lore-h2" id="${anchorId}">${esc(txt)}</h3>`;
          } else if (/^\d+\.\s+/.test(txt) && txt.length < 40) {
            bodyHtml += `<h4 class="lore-h3">${esc(txt)}</h4>`;
          } else {
            const cleanTxt = txt.replace(/—{4,}/g, "");
            if (cleanTxt.trim()) {
              const formattedPara = esc(cleanTxt.trim()).replace(/~~([^~]+)~~/g, '<del class="strikethrough-text">$1</del>');
              bodyHtml += `<p class="lore-p">${formattedPara}</p>`;
            }
          }
        }
      });
    }

    const tocHtml =
      tocItems.length > 1
        ? `<div class="lore-toc-bar">
            <span class="lore-toc-label">📑 章節快速跳轉：</span>
            ${tocItems
              .map((item) => `<a class="lore-toc-chip" href="#${item.id}">${esc(item.text)}</a>`)
              .join("")}
          </div>`
        : "";

    // If this document belongs to an organization, render the organization navigation bar at the top
    let orgSwitcherHtml = "";
    if (doc.orgName) {
      const parentOrg = orgList.find((o) => o.name === doc.orgName);
      const siblingDocs = parentOrg ? parentOrg.docs : [];
      orgSwitcherHtml = `
        <div class="org-switcher-bar">
          <button class="btn-back-org" data-open-org="${esc(doc.orgName)}">
            ← 返回「${esc(doc.orgName)}」文獻選擇列表
          </button>
          <div class="org-doc-pills">
            ${siblingDocs
              .map(
                (sd) => `
              <button class="org-doc-pill-btn ${sd.id === doc.id ? "active" : ""}" data-open-lore-doc="${esc(sd.id)}" style="display:inline-flex;align-items:center;gap:0.38rem;">
                ${getLoreDocTacticalIcon(sd)}<span>${esc(sd.title)}</span>
              </button>
            `
              )
              .join("")}
          </div>
        </div>
      `;
    }

    container.innerHTML = `
      ${orgSwitcherHtml}
      <div class="lore-doc-header">
        <div class="lore-doc-cat">${esc(doc.category)}${doc.orgName ? ` ／ ${esc(doc.orgName)}` : ""}</div>
        <h2 class="lore-doc-title" style="display:flex;align-items:center;gap:0.55rem;">${getLoreDocTacticalIcon(doc)}<span>${esc(doc.title)}</span></h2>
        <div class="lore-doc-subtitle">${esc(doc.subtitle)}</div>
      </div>
      ${tocHtml}
      <div class="lore-doc-body">
        ${bodyHtml}
      </div>
    `;

    bindLoreHubInteractions(container);
    bindCharacterCardInteractions(container);
  }

  // ==================== STORY ARCHIVE RENDERER ====================
  function renderStoryNav() {
    const navContainer = document.getElementById("storyNavContainer");
    const seriesList = Array.from(new Set(stories.map((s) => s.series || "其他篇章")));

    let html = `
      <div class="tree-quick-actions">
        <button class="tree-action-btn" id="btnExpandAllStoryTree" title="展開所有劇情系列"><span class="tact-act-sym">＋</span> 全部展開</button>
        <button class="tree-action-btn" id="btnCollapseAllStoryTree" title="收合所有劇情系列"><span class="tact-act-sym">－</span> 全部折疊</button>
      </div>
    `;

    seriesList.forEach((seriesName) => {
      const seriesStories = stories.filter((s) => (s.series || "其他篇章") === seriesName);
      const isOpen = state.expandedStorySeries.has(seriesName);

      html += `
        <div class="tree-realm-group">
          <button class="tree-realm-header-btn ${isOpen ? "expanded" : ""}" data-toggle-story-series="${esc(seriesName)}">
            <span class="tree-realm-left">
              <span class="tree-chevron ${isOpen ? "open" : ""}">▶</span>
              <span>${esc(seriesName)}</span>
            </span>
            <span class="tree-count">${seriesStories.length}</span>
          </button>
          <div class="tree-children-box ${isOpen ? "" : "collapsed"}">
            ${seriesStories
              .map(
                (st, idx) => `
              <button class="tree-item ${state.selectedStoryId === st.id ? "active" : ""}" data-story-id="${esc(st.id)}">
                <span class="tree-item-label">${LORE_TACTICAL_SVGS.storyChapter}<span>${esc(st.title)}</span></span>
                <span class="tree-count">${seriesStories.length > 1 ? `#${idx}` : "單篇"}</span>
              </button>
            `
              )
              .join("")}
          </div>
        </div>
      `;
    });

    const prevStoryScrollTop = navContainer.scrollTop;
    navContainer.innerHTML = html;
    navContainer.scrollTop = prevStoryScrollTop;

    const btnExp = document.getElementById("btnExpandAllStoryTree");
    const btnCol = document.getElementById("btnCollapseAllStoryTree");
    if (btnExp) {
      btnExp.addEventListener("click", () => {
        seriesList.forEach((s) => state.expandedStorySeries.add(s));
        renderStoryNav();
      });
    }
    if (btnCol) {
      btnCol.addEventListener("click", () => {
        state.expandedStorySeries.clear();
        renderStoryNav();
      });
    }

    navContainer.querySelectorAll("[data-toggle-story-series]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const s = btn.getAttribute("data-toggle-story-series");
        if (state.expandedStorySeries.has(s)) state.expandedStorySeries.delete(s);
        else state.expandedStorySeries.add(s);
        renderStoryNav();
      });
    });

    navContainer.querySelectorAll("[data-story-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedStoryId = btn.getAttribute("data-story-id");
        renderStoryNav();
        renderStoryContent();
      });
    });
  }

  function renderStoryContent() {
    const idx = stories.findIndex((s) => s.id === state.selectedStoryId);
    const story = idx !== -1 ? stories[idx] : stories[0];
    if (!story) return;

    document.getElementById("storyCurrentMeta").textContent = `${story.series}｜${story.title}`;
    const container = document.getElementById("storyContentContainer");

    // Check if there is user-saved text in localStorage for .gdoc stories
    const savedCustomText = localStorage.getItem(`arelita_story_text_${story.id}`) || "";
    const activeParagraphs =
      story.paragraphs && story.paragraphs.length > 0
        ? story.paragraphs
        : savedCustomText
        ? savedCustomText.split(/\r?\n/).filter((l) => l.trim() !== "")
        : [];

    let bodyHtml = "";
    if (activeParagraphs.length > 0) {
      bodyHtml = activeParagraphs
        .map((p) => {
          const t = p.trim();
          if (t === "---" || /^—{3,}$/.test(t)) {
            return `<hr class="story-divider" style="margin:1.75rem 0;" />`;
          }
          return `<p class="story-para">${esc(t)}</p>`;
        })
        .join("");

      if (story.isGdoc && savedCustomText) {
        bodyHtml += `
          <div style="margin-top:2rem;padding-top:1rem;border-top:1px dashed var(--border-subtle);display:flex;justify-content:flex-end;">
            <button class="btn-story-toggle" id="btnEditGdocStory">✏️ 重新編輯／更新《${esc(story.title)}》內文</button>
          </div>
        `;
      }
    } else {
      bodyHtml = `
        <div style="background:rgba(226,184,107,0.08);border:1px solid var(--border-gold);border-radius:var(--radius-md);padding:1.5rem;margin-bottom:1.5rem;">
          <div style="font-weight:700;color:var(--accent-gold);font-size:1.05rem;margin-bottom:0.5rem;">
            📌 此篇章原始檔（${esc(story.filePath)}）為 Google Docs 雲端捷徑檔（.gdoc）
          </div>
          <p style="color:var(--text-secondary);font-size:0.92rem;margin-bottom:1rem;">
            由於 Google 雲端硬碟桌面版的 <code>.gdoc</code> 檔僅包含雲端連結且受系統保護，您可以直接將《${esc(story.title)}》的全文貼在下方輸入框並點擊儲存（將自動排版並保存在瀏覽器中），或將該雲端文件下載為 <code>.docx</code> 放入 <code>劇情/${esc(story.series)}/</code> 資料夾後執行 <code>assets/build_data.ps1</code>。
          </p>
          <textarea id="gdocStoryTextarea" rows="14" placeholder="請在此貼上《${esc(story.title)}》的故事內文..." style="width:100%;background:var(--bg-base);color:var(--text-primary);border:1px solid var(--border-medium);border-radius:var(--radius-sm);padding:1rem;font-family:inherit;font-size:0.95rem;line-height:1.7;resize:vertical;"></textarea>
          <div style="margin-top:0.85rem;display:flex;gap:0.75rem;justify-content:flex-end;">
            <button class="btn-story-toggle" id="btnSaveGdocStory" style="border-color:var(--accent-gold);color:var(--accent-gold);font-weight:700;">💾 儲存並排版顯示內文</button>
          </div>
        </div>
      `;
    }

    const prevStory = idx > 0 ? stories[idx - 1] : null;
    const nextStory = idx < stories.length - 1 ? stories[idx + 1] : null;

    container.innerHTML = `
      <div style="font-size:0.8rem;color:var(--accent-gold);font-weight:700;margin-bottom:0.25rem;">${esc(story.series)}</div>
      <h2 class="story-chapter-heading">${esc(story.title)}</h2>
      <div class="story-body-text">${bodyHtml}</div>
      <div class="story-nav-footer">
        ${
          prevStory
            ? `<button class="btn-story-toggle" data-goto-story="${esc(prevStory.id)}">← 上一篇：${esc(prevStory.title)}</button>`
            : `<span></span>`
        }
        ${
          nextStory
            ? `<button class="btn-story-toggle" data-goto-story="${esc(nextStory.id)}">下一篇：${esc(nextStory.title)} →</button>`
            : `<span></span>`
        }
      </div>
    `;

    const btnSave = document.getElementById("btnSaveGdocStory");
    if (btnSave) {
      btnSave.addEventListener("click", () => {
        const val = document.getElementById("gdocStoryTextarea").value.trim();
        if (val) {
          localStorage.setItem(`arelita_story_text_${story.id}`, val);
          renderStoryContent();
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      });
    }

    const btnEdit = document.getElementById("btnEditGdocStory");
    if (btnEdit) {
      btnEdit.addEventListener("click", () => {
        const current = localStorage.getItem(`arelita_story_text_${story.id}`) || "";
        localStorage.removeItem(`arelita_story_text_${story.id}`);
        renderStoryContent();
        const ta = document.getElementById("gdocStoryTextarea");
        if (ta) ta.value = current;
      });
    }

    container.querySelectorAll("[data-goto-story]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedStoryId = btn.getAttribute("data-goto-story");
        renderStoryNav();
        renderStoryContent();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });
  }

  // ==================== GALLERY RENDERER ====================
  function renderGalleryNav() {
    const container = document.getElementById("galleryNavContainer");
    if (!container) return;
    const charsWithImg = characters.filter((c) => c.image);
    const isAllActive = !state.galleryRealm && !state.galleryFaction && !state.gallerySubFaction;

    let html = `
      <div class="tree-quick-actions">
        <button class="tree-action-btn" id="btnExpandAllGalleryTree" title="展開所有立繪分類"><span class="tact-act-sym">＋</span> 全部展開</button>
        <button class="tree-action-btn" id="btnCollapseAllGalleryTree" title="收合所有立繪分類"><span class="tact-act-sym">－</span> 全部折疊</button>
      </div>

      <div style="margin-bottom:0.5rem;">
        <button class="tree-item ${isAllActive ? "active" : ""}" data-g-realm="" data-g-faction="" data-g-sub="">
          <span class="tree-item-label">${TACTICAL_ICON_SVGS.all}<span>全部角色立繪</span></span>
          <span class="tree-count">${charsWithImg.length}</span>
        </button>
      </div>
    `;

    REALM_ORDER.forEach((realm) => {
      const realmChars = charsWithImg.filter((c) => c.realm === realm);
      if (realmChars.length === 0) return;

      const isRealmOpen = state.galleryExpandedRealms.has(realm);
      const isRealmActive = state.galleryRealm === realm && !state.galleryFaction;
      const factions = Array.from(new Set(realmChars.map((c) => c.faction))).sort(sortFactions);

      html += `
        <div class="tree-realm-group">
          <button class="tree-realm-header-btn ${isRealmOpen ? "expanded" : ""}" data-g-toggle-realm="${esc(realm)}">
            <span class="tree-realm-left">
              <span class="tree-chevron ${isRealmOpen ? "open" : ""}">▶</span>
              <span>【${esc(realm)}】立繪</span>
            </span>
            <span class="tree-count">${realmChars.length}</span>
          </button>

          <div class="tree-children-box ${isRealmOpen ? "" : "collapsed"}">
            <div class="tree-row">
              <span class="tree-expand-spacer"></span>
              <button class="tree-item ${isRealmActive ? "active" : ""}" data-g-realm="${esc(realm)}" data-g-faction="" data-g-sub="">
                <span class="tree-item-label">${TACTICAL_ICON_SVGS.realmAll}<span>${esc(realm)}全部 (${realmChars.length})</span></span>
              </button>
            </div>
      `;

      factions.forEach((faction) => {
        const facKey = `${realm}::${faction}`;
        const facChars = realmChars.filter((c) => c.faction === faction);
        const isFacActive =
          state.galleryRealm === realm &&
          state.galleryFaction === faction &&
          !state.gallerySubFaction;

        const rawSubs = Array.from(
          new Set(facChars.map((c) => c.subFaction).filter(Boolean))
        ).sort(sortSubFactions);

        const hasSubs = rawSubs.length > 0;
        const isFacOpen = state.galleryExpandedFactions.has(facKey);

        html += `
          <div class="tree-row">
            ${
              hasSubs
                ? `<button class="tree-expand-btn" data-g-toggle-faction="${esc(facKey)}" title="${isFacOpen ? "收合子分類" : "展開子分類"}">
                    <span class="tree-chevron ${isFacOpen ? "open" : ""}">▶</span>
                  </button>`
                : `<span class="tree-expand-spacer"></span>`
            }
            <button class="tree-item ${isFacActive ? "active" : ""}" data-g-realm="${esc(realm)}" data-g-faction="${esc(faction)}" data-g-sub="" data-g-auto-fac="${hasSubs ? esc(facKey) : ""}">
              <span class="tree-item-label">${TACTICAL_ICON_SVGS.faction}<span>${esc(faction)}</span></span>
              <span class="tree-count">${facChars.length}</span>
            </button>
          </div>
        `;

        if (hasSubs) {
          const topSubOrder = [];
          const topSubMap = new Map();

          rawSubs.forEach((sub) => {
            if (sub.includes(" / ")) {
              const [parentSub, childSub] = sub.split(" / ");
              if (!topSubMap.has(parentSub)) {
                topSubMap.set(parentSub, { children: [] });
                topSubOrder.push(parentSub);
              }
              topSubMap.get(parentSub).children.push({ full: sub, label: childSub });
            } else {
              if (!topSubMap.has(sub)) {
                topSubMap.set(sub, { children: [] });
                topSubOrder.push(sub);
              }
            }
          });

          topSubOrder.sort(sortSubFactions);

          html += `<div class="tree-sub-children ${isFacOpen ? "" : "collapsed"}">`;

          topSubOrder.forEach((topSub) => {
            const info = topSubMap.get(topSub);
            if (info.children.length > 0) {
              const subGroupKey = `${facKey}::${topSub}`;
              const isSubGroupOpen = state.galleryExpandedSubGroups.has(subGroupKey);
              const groupChars = facChars.filter(
                (c) => c.subFaction === topSub || c.subFaction.startsWith(topSub + " / ")
              );
              const isGroupActive =
                state.galleryRealm === realm &&
                state.galleryFaction === faction &&
                state.gallerySubFaction === topSub;

              html += `
                <div class="tree-row">
                  <button class="tree-expand-btn" data-g-toggle-subgroup="${esc(subGroupKey)}">
                    <span class="tree-chevron ${isSubGroupOpen ? "open" : ""}">▶</span>
                  </button>
                  <button class="tree-item tree-item-sub ${isGroupActive ? "active" : ""}" data-g-realm="${esc(realm)}" data-g-faction="${esc(faction)}" data-g-sub="${esc(topSub)}" data-g-auto-sub="${esc(subGroupKey)}">
                    <span class="tree-item-label">${TACTICAL_ICON_SVGS.subGroup}<span>${esc(topSub)}</span></span>
                    <span class="tree-count">${groupChars.length}</span>
                  </button>
                </div>
                <div class="tree-sub-children ${isSubGroupOpen ? "" : "collapsed"}">
              `;

              info.children.forEach((ch) => {
                const chChars = facChars.filter((c) => c.subFaction === ch.full);
                const isChActive =
                  state.galleryRealm === realm &&
                  state.galleryFaction === faction &&
                  state.gallerySubFaction === ch.full;

                html += `
                  <div class="tree-row">
                    <span class="tree-expand-spacer"></span>
                    <button class="tree-item tree-item-sub ${isChActive ? "active" : ""}" data-g-realm="${esc(realm)}" data-g-faction="${esc(faction)}" data-g-sub="${esc(ch.full)}">
                      <span class="tree-item-label">${TACTICAL_ICON_SVGS.subLeaf}<span>${esc(ch.label)}</span></span>
                      <span class="tree-count">${chChars.length}</span>
                    </button>
                  </div>
                `;
              });

              html += `</div>`;
            } else {
              const subChars = facChars.filter((c) => c.subFaction === topSub);
              const isSubActive =
                state.galleryRealm === realm &&
                state.galleryFaction === faction &&
                state.gallerySubFaction === topSub;

              html += `
                <div class="tree-row">
                  <span class="tree-expand-spacer"></span>
                  <button class="tree-item tree-item-sub ${isSubActive ? "active" : ""}" data-g-realm="${esc(realm)}" data-g-faction="${esc(faction)}" data-g-sub="${esc(topSub)}">
                    <span class="tree-item-label">${TACTICAL_ICON_SVGS.subLeaf}<span>${esc(topSub)}</span></span>
                    <span class="tree-count">${subChars.length}</span>
                  </button>
                </div>
              `;
            }
          });

          html += `</div>`;
        }
      });

      html += `</div></div>`;
    });

    const prevScrollTop = container.scrollTop;
    container.innerHTML = html;
    container.scrollTop = prevScrollTop;

    // Expand / Collapse all gallery tree
    const btnExp = document.getElementById("btnExpandAllGalleryTree");
    const btnCol = document.getElementById("btnCollapseAllGalleryTree");
    if (btnExp) {
      btnExp.addEventListener("click", () => {
        REALM_ORDER.forEach((r) => state.galleryExpandedRealms.add(r));
        charsWithImg.forEach((c) => {
          if (c.subFaction) {
            const fk = `${c.realm}::${c.faction}`;
            state.galleryExpandedFactions.add(fk);
            if (c.subFaction.includes(" / ")) {
              state.galleryExpandedSubGroups.add(`${fk}::${c.subFaction.split(" / ")[0]}`);
            }
          }
        });
        renderGalleryNav();
      });
    }
    if (btnCol) {
      btnCol.addEventListener("click", () => {
        state.galleryExpandedRealms.clear();
        state.galleryExpandedFactions.clear();
        state.galleryExpandedSubGroups.clear();
        renderGalleryNav();
      });
    }

    container.querySelectorAll("[data-g-toggle-realm]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = btn.getAttribute("data-g-toggle-realm");
        if (state.galleryExpandedRealms.has(r)) state.galleryExpandedRealms.delete(r);
        else state.galleryExpandedRealms.add(r);
        renderGalleryNav();
      });
    });

    container.querySelectorAll("[data-g-toggle-faction]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const fk = btn.getAttribute("data-g-toggle-faction");
        if (state.galleryExpandedFactions.has(fk)) state.galleryExpandedFactions.delete(fk);
        else state.galleryExpandedFactions.add(fk);
        renderGalleryNav();
      });
    });

    container.querySelectorAll("[data-g-toggle-subgroup]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const sgk = btn.getAttribute("data-g-toggle-subgroup");
        if (state.galleryExpandedSubGroups.has(sgk)) state.galleryExpandedSubGroups.delete(sgk);
        else state.galleryExpandedSubGroups.add(sgk);
        renderGalleryNav();
      });
    });

    container.querySelectorAll("[data-g-realm]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = btn.getAttribute("data-g-realm") || "";
        const f = btn.getAttribute("data-g-faction") || "";
        const s = btn.getAttribute("data-g-sub") || "";
        const autoFac = btn.getAttribute("data-g-auto-fac") || "";
        const autoSub = btn.getAttribute("data-g-auto-sub") || "";

        if (autoFac) {
          if (state.galleryRealm === r && state.galleryFaction === f && !state.gallerySubFaction) {
            if (state.galleryExpandedFactions.has(autoFac)) state.galleryExpandedFactions.delete(autoFac);
            else state.galleryExpandedFactions.add(autoFac);
          } else {
            state.galleryExpandedFactions.add(autoFac);
          }
        }
        if (autoSub) {
          if (state.galleryRealm === r && state.galleryFaction === f && state.gallerySubFaction === s) {
            if (state.galleryExpandedSubGroups.has(autoSub)) state.galleryExpandedSubGroups.delete(autoSub);
            else state.galleryExpandedSubGroups.add(autoSub);
          } else {
            state.galleryExpandedSubGroups.add(autoSub);
          }
        }

        state.galleryRealm = r;
        state.galleryFaction = f;
        state.gallerySubFaction = s;
        renderGalleryNav();
        renderGallery();
      });
    });
  }

  function renderGallery() {
    const container = document.getElementById("galleryGridContainer");
    const charsWithImg = characters.filter((c) => {
      if (!c.image) return false;
      if (state.galleryRealm && c.realm !== state.galleryRealm) return false;
      if (state.galleryFaction && c.faction !== state.galleryFaction) return false;
      if (state.gallerySubFaction) {
        const exact = c.subFaction === state.gallerySubFaction;
        const prefix = c.subFaction.startsWith(state.gallerySubFaction + " / ");
        if (!exact && !prefix) return false;
      }
      return true;
    });

    const crumbEl = document.getElementById("galleryBreadcrumb");
    const descEl = document.getElementById("galleryDescription");
    if (crumbEl) {
      const crumbs = ["全部立繪"];
      if (state.galleryRealm) crumbs.push(state.galleryRealm);
      if (state.galleryFaction) crumbs.push(state.galleryFaction);
      if (state.gallerySubFaction) crumbs.push(state.gallerySubFaction);
      crumbEl.innerHTML = crumbs
        .map((t, idx) =>
          idx === crumbs.length - 1
            ? `<span class="crumb-highlight">${esc(t)}</span>`
            : `<span>${esc(t)}</span>`
        )
        .join('<span class="crumb-sep">/</span>');
    }
    if (descEl) {
      descEl.textContent = `目前顯示 ${charsWithImg.length} 幅角色形象立繪（點擊卡片可檢視角色完整設定，點擊右上角「🔍 原圖」可放大立繪）`;
    }

    // Group by Realm › Faction › SubFaction
    const groupsMap = new Map();
    charsWithImg.forEach((c) => {
      const groupKey = [c.realm, c.faction, c.subFaction].filter(Boolean).join(" › ");
      if (!groupsMap.has(groupKey)) {
        groupsMap.set(groupKey, {
          realm: c.realm,
          faction: c.faction,
          subFaction: c.subFaction,
          label: groupKey,
          items: []
        });
      }
      groupsMap.get(groupKey).items.push(c);
    });

    const sortedGroups = Array.from(groupsMap.values()).sort((a, b) => {
      const ra = REALM_ORDER.indexOf(a.realm);
      const rb = REALM_ORDER.indexOf(b.realm);
      if (ra !== rb) return ra - rb;
      const fa = sortFactions(a.faction, b.faction);
      if (fa !== 0) return fa;
      return sortSubFactions(a.subFaction, b.subFaction);
    });

    let html = "";
    sortedGroups.forEach((grp) => {
      const isCollapsed = state.collapsedGalleryGroups.has(grp.label);
      const cardsHtml = isCollapsed
        ? ""
        : grp.items
            .map((c) => {
          const epithet = c.profile["稱號"] || "";
          const portraitSrc = getPortraitUrl(c.image);
          return `
            <div class="gallery-card" data-modal-char="${esc(c.id)}">
              <div class="gallery-img-box">
                <button class="gallery-zoom-btn" data-lightbox-src="${esc(c.image)}" data-lightbox-caption="${esc(c.name)}${epithet ? " — " + esc(epithet) : ""}" title="於新分頁開啟高解析度立繪檢視器">🔍 原圖 ↗</button>
                <img src="${esc(portraitSrc)}" alt="${esc(c.name)}" loading="lazy" decoding="async" />
              </div>
              <div class="gallery-card-meta">
                <div class="gallery-char-header">
                  <span class="gallery-char-name">${formatCharacterDisplayName(c.name)}</span>
                  ${c.power ? `<span class="badge-power" style="font-size:0.68rem;padding:0.08rem 0.42rem;">${esc(c.power)}</span>` : ""}
                </div>
                ${epithet ? `<div class="gallery-char-epithet">${esc(epithet)}</div>` : ""}
                <div class="gallery-char-faction">${esc(c.faction)}${c.subFaction ? `・${esc(c.subFaction)}` : ""}</div>
              </div>
            </div>
          `;
        })
        .join("");

      html += `
        <section class="faction-section-group">
          <div class="faction-group-banner" data-toggle-gallery-group="${esc(grp.label)}" title="點擊收合／展開此立繪分類">
            <h3>
              <span class="tree-chevron ${isCollapsed ? "" : "open"}">▶</span>
              ${TACTICAL_ICON_SVGS.sectorBanner}<span>${esc(grp.label)}</span>
            </h3>
            <span class="group-count-tag">
              <span>${grp.items.length} 幅立繪</span>
              <span style="font-size:0.72rem;color:var(--text-muted)">(${isCollapsed ? "已折疊" : "點擊可折疊"})</span>
            </span>
          </div>
          <div class="gallery-grid faction-cards-wrap ${isCollapsed ? "collapsed" : ""}">
            ${cardsHtml}
          </div>
        </section>
      `;
    });

    const prevScrollTop = container.scrollTop;
    container.innerHTML = html;
    container.scrollTop = prevScrollTop;

    container.querySelectorAll("[data-toggle-gallery-group]").forEach((banner) => {
      banner.addEventListener("click", () => {
        const key = banner.getAttribute("data-toggle-gallery-group");
        if (state.collapsedGalleryGroups.has(key)) state.collapsedGalleryGroups.delete(key);
        else state.collapsedGalleryGroups.add(key);
        renderGallery();
      });
    });

    bindCharacterCardInteractions(container);
  }

  // ==================== MODALS & NEW-TAB PORTRAIT VIEWER ====================
  function updateBodyModalState() {
    const charModal = document.getElementById("characterModal");
    const lbModal = document.getElementById("imageLightbox");
    const charModalOpen = charModal && !charModal.classList.contains("hidden");
    const lbOpen = lbModal && !lbModal.classList.contains("hidden");
    const isOpen = Boolean(charModalOpen || lbOpen);
    document.body.classList.toggle("modal-open", isOpen);

    // Explicitly hide/restore fixed top HUD bars when modal is open so they never block close button on mobile
    ["pgrTopBrand", "pgrTopControls", "pgrLeftRail"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.style.visibility = isOpen ? "hidden" : "";
        el.style.pointerEvents = isOpen ? "none" : "";
      }
    });
  }

  function openCharacterModal(charId) {
    const c = characters.find((item) => item.id === charId);
    if (!c) return;
    if (c.image && pgrConstructList.length) {
      const spIdx = pgrConstructList.findIndex((item) => item.id === c.id);
      if (spIdx >= 0 && spIdx !== pgrConstructIdx) {
        renderPgrConstructSpotlight(spIdx);
      }
    }
    const modal = document.getElementById("characterModal");
    const body = document.getElementById("modalBodyContent");
    const topTitle = document.getElementById("modalTopBarTitle");
    if (topTitle) {
      topTitle.textContent = `DOSSIER // ${c.name.replace(/~~/g, "")}`;
    }
    body.innerHTML = renderCharacterShowcaseCard(c, true);
    modal.style.zIndex = "99999";
    modal.classList.remove("hidden");
    modal.setAttribute("aria-hidden", "false");
    const dialog = modal.querySelector(".modal-dialog");
    if (dialog) dialog.scrollTop = 0;
    updateBodyModalState();
    bindCharacterCardInteractions(body);
  }

  function closeCharacterModal() {
    const modal = document.getElementById("characterModal");
    modal.classList.add("hidden");
    modal.setAttribute("aria-hidden", "true");
    document.getElementById("modalBodyContent").innerHTML = "";
    updateBodyModalState();
  }

  function openLightbox(src, caption) {
    if (!src) return;
    const viewerUrl = `portrait.html?src=${encodeURIComponent(src)}&caption=${encodeURIComponent(caption || "")}`;
    window.open(viewerUrl, "_blank");
  }

  function closeLightbox() {
    const lb = document.getElementById("imageLightbox");
    if (!lb) return;
    lb.classList.add("hidden");
    lb.setAttribute("aria-hidden", "true");
    document.getElementById("lightboxImg").src = "";
    updateBodyModalState();
  }

  // ==================== BGM AUDIO ENGINE (望明月 & Hikari MP3 & CUSTOM AUDIO) ====================
  const PGR_DEFAULT_BGM_SRC = "Hikari - Clovis Reyes & VDYCD - VDYCD.mp3";
  const ANCIENT_DEFAULT_BGM_SRC = "望月明 - Soulloom苏洛牧.mp3";

  function getActiveStyleMode() {
    const raw = document.documentElement.getAttribute("data-style") || localStorage.getItem("arelita_style_mode") || "ancient";
    return raw === "ancient" ? "ancient" : "tech";
  }

  const savedBgmVolRaw = localStorage.getItem("arelita_bgm_vol");
  const bgmSystem = {
    isPlaying: false,
    track: getActiveStyleMode() === "ancient" ? "wangmingyue" : "hikari", // 'wangmingyue' | 'hikari' | 'custom'
    volume: (savedBgmVolRaw !== null && savedBgmVolRaw !== "" ? Number(savedBgmVolRaw) : 8) / 100,
    ctx: null,
    customObjectUrl: "",
    pendingAutoPlay: false,
    userManuallyPaused: false,
    primed: false
  };

  function getBgmAudioElement() {
    return document.getElementById("bgmCustomAudio");
  }

  function ensureBgmAudioSource() {
    const audioEl = getBgmAudioElement();
    if (!audioEl) return null;
    if (bgmSystem.track === "custom" && bgmSystem.customObjectUrl) {
      if (audioEl.src !== bgmSystem.customObjectUrl) {
        audioEl.src = bgmSystem.customObjectUrl;
      }
    } else {
      const targetFile = bgmSystem.track === "wangmingyue" ? ANCIENT_DEFAULT_BGM_SRC : PGR_DEFAULT_BGM_SRC;
      const targetEncoded = encodeURI(targetFile);
      const currentAttr = audioEl.getAttribute("src") || "";
      if (currentAttr !== targetFile && !audioEl.src.endsWith(targetEncoded)) {
        audioEl.setAttribute("src", targetFile);
      }
    }
    audioEl.loop = true;
    audioEl.volume = Math.max(0, Math.min(1, bgmSystem.volume));
    return audioEl;
  }

  function primeBgmAudio() {
    if (bgmSystem.primed || bgmSystem.isPlaying) return;
    const audioEl = ensureBgmAudioSource();
    if (!audioEl) return;
    try {
      const prevMuted = audioEl.muted;
      audioEl.muted = true;
      const p = audioEl.play();
      if (p && typeof p.then === "function") {
        p.then(() => {
          if (!bgmSystem.isPlaying) {
            audioEl.pause();
            audioEl.currentTime = 0;
          }
          audioEl.muted = prevMuted;
          bgmSystem.primed = true;
        }).catch(() => {
          audioEl.muted = prevMuted;
        });
      } else {
        audioEl.pause();
        audioEl.currentTime = 0;
        audioEl.muted = prevMuted;
        bgmSystem.primed = true;
      }
    } catch (e) {}
  }

  function startBgmPlayback(isAutoStart = false) {
    const audioEl = ensureBgmAudioSource();
    if (!audioEl) return;
    audioEl.muted = false;
    audioEl.volume = Math.max(0, Math.min(1, bgmSystem.volume));
    const playPromise = audioEl.play();
    if (playPromise && typeof playPromise.then === "function") {
      playPromise
        .then(() => {
          bgmSystem.isPlaying = true;
          bgmSystem.pendingAutoPlay = false;
          bgmSystem.primed = true;
          localStorage.setItem("arelita_bgm_on", "1");
          updateBgmUI();
        })
        .catch(() => {
          bgmSystem.isPlaying = false;
          if (isAutoStart && !bgmSystem.userManuallyPaused) {
            bgmSystem.pendingAutoPlay = true;
            attachPendingAutoPlayFallback();
          }
          updateBgmUI();
        });
    } else {
      bgmSystem.isPlaying = true;
      bgmSystem.pendingAutoPlay = false;
      localStorage.setItem("arelita_bgm_on", "1");
      updateBgmUI();
    }
  }

  function stopBgmPlayback() {
    bgmSystem.pendingAutoPlay = false;
    const audioEl = getBgmAudioElement();
    if (audioEl) {
      audioEl.pause();
    }
  }

  let autoPlayFallbackAttached = false;
  function attachPendingAutoPlayFallback() {
    if (autoPlayFallbackAttached) return;
    autoPlayFallbackAttached = true;
    const triggerAutoPlay = () => {
      autoPlayFallbackAttached = false;
      window.removeEventListener("pointerdown", triggerAutoPlay);
      window.removeEventListener("keydown", triggerAutoPlay);
      if (bgmSystem.pendingAutoPlay && !bgmSystem.userManuallyPaused && !bgmSystem.isPlaying) {
        startBgmPlayback(false);
      }
    };
    window.addEventListener("pointerdown", triggerAutoPlay, { passive: true, once: true });
    window.addEventListener("keydown", triggerAutoPlay, { passive: true, once: true });
  }

  function autoStartBgmAfterIntro() {
    if (bgmSystem.userManuallyPaused || bgmSystem.isPlaying) return;
    startBgmPlayback(true);
  }

  function updateBgmUI() {
    const toggleBtn = document.getElementById("bgmToggleBtn");
    const statusText = document.getElementById("bgmStatusText");
    const volSlider = document.getElementById("bgmVolumeSlider");
    const volValue = document.getElementById("bgmVolValue");
    const pgrAudioBtn = document.getElementById("pgrAudioMirrorBtn");
    const pgrAudioText = document.getElementById("pgrAudioMirrorText");

    if (toggleBtn && statusText) {
      toggleBtn.classList.toggle("playing", bgmSystem.isPlaying);
      statusText.textContent = bgmSystem.isPlaying ? "BGM ON" : "BGM OFF";
    }
    if (pgrAudioBtn && pgrAudioText) {
      pgrAudioBtn.classList.toggle("playing", bgmSystem.isPlaying);
      const isAnc = getActiveStyleMode() === "ancient";
      if (isAnc) {
        pgrAudioText.textContent = bgmSystem.isPlaying ? "雅樂：奏鳴" : "雅樂：靜音";
      } else {
        pgrAudioText.textContent = bgmSystem.isPlaying ? "AUDIO ON" : "AUDIO OFF";
      }
    }
    if (volSlider && volValue) {
      const pct = Math.round(bgmSystem.volume * 100);
      volSlider.value = pct;
      volValue.textContent = `${pct}%`;
    }
    document.querySelectorAll(".bgm-track-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-bgm-track") === bgmSystem.track);
    });
  }

  function setBgmPlaying(playState) {
    const nextState = Boolean(playState);
    bgmSystem.isPlaying = nextState;
    bgmSystem.userManuallyPaused = !nextState;
    localStorage.setItem("arelita_bgm_on", nextState ? "1" : "0");
    if (nextState) {
      startBgmPlayback(false);
    } else {
      stopBgmPlayback();
    }
    updateBgmUI();
  }

  function initBgmControls() {
    const popover = document.getElementById("bgmPopover");
    const volSlider = document.getElementById("bgmVolumeSlider");
    const fileInput = document.getElementById("bgmFileInput");
    const customTrackBtn = document.getElementById("bgmCustomTrackBtn");
    const audioEl = getBgmAudioElement();

    const defaultTrack = getActiveStyleMode() === "ancient" ? "wangmingyue" : "hikari";
    bgmSystem.track = defaultTrack;
    localStorage.setItem("arelita_bgm_track", defaultTrack);
    ensureBgmAudioSource();
    updateBgmUI();

    if (popover) {
      popover.addEventListener("click", (e) => {
        e.stopPropagation();
      });
      document.addEventListener("click", () => {
        popover.classList.add("hidden");
      });
    }

    if (volSlider) {
      volSlider.addEventListener("input", () => {
        const pct = Number(volSlider.value);
        bgmSystem.volume = pct / 100;
        localStorage.setItem("arelita_bgm_vol", String(pct));
        document.getElementById("bgmVolValue").textContent = `${pct}%`;

        if (audioEl) {
          audioEl.volume = bgmSystem.volume;
        }
      });
    }

    document.querySelectorAll(".bgm-track-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const chosen = btn.getAttribute("data-bgm-track");
        if (chosen === "custom" && bgmSystem.customObjectUrl) {
          bgmSystem.track = "custom";
        } else if (chosen === "wangmingyue") {
          bgmSystem.track = "wangmingyue";
        } else {
          bgmSystem.track = "hikari";
        }
        localStorage.setItem("arelita_bgm_track", bgmSystem.track);
        ensureBgmAudioSource();
        if (audioEl) {
          audioEl.currentTime = 0;
        }
        setBgmPlaying(true);
      });
    });

    if (fileInput && audioEl && customTrackBtn) {
      fileInput.addEventListener("change", (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        if (bgmSystem.customObjectUrl) {
          URL.revokeObjectURL(bgmSystem.customObjectUrl);
        }
        bgmSystem.customObjectUrl = URL.createObjectURL(file);
        audioEl.src = bgmSystem.customObjectUrl;
        customTrackBtn.textContent = `💿 自訂：${file.name.slice(0, 14)}`;
        customTrackBtn.classList.remove("hidden");
        bgmSystem.track = "custom";
        setBgmPlaying(true);
      });
    }
  }

  // ==================== THEME & SCROLL CONTROLS ====================
  function applyTheme() {
    const rawMode = localStorage.getItem("arelita_style_mode") || "ancient";
    const styleMode = rawMode === "ancient" ? "ancient" : "tech";
    state.theme = "pgr";
    document.documentElement.setAttribute("data-theme", "pgr");
    document.documentElement.setAttribute("data-style", styleMode);

    const pal = localStorage.getItem("arelita_pgr_palette") || "blue";
    state.pgrPalette = pal;
    if (styleMode === "tech") {
      document.documentElement.setAttribute("data-pgr-palette", pal);
    } else {
      document.documentElement.removeAttribute("data-pgr-palette");
    }

    const ancPal = localStorage.getItem("arelita_ancient_palette") || "night";
    const isAncDay = ancPal === "day";
    document.documentElement.setAttribute("data-ancient-palette", isAncDay ? "day" : "night");

    const brandMain = document.getElementById("pgrTopBrandMain");
    const brandSub = document.getElementById("pgrTopBrandSub");
    const subBarText = document.querySelector(".pgr-sh-sub-text");
    const btmBrand = document.getElementById("pgrBottomBrandText");
    const btmCenter = document.getElementById("pgrBottomCenterText");
    const btmSerial = document.getElementById("pgrBottomSerialText");
    const homeSpaced = document.querySelector(".pgr-hc-spaced-text");
    const beamTopOrn = document.querySelector(".ancient-door-beam.beam-top .ancient-beam-ornament");
    const plaqueKicker = document.querySelector(".ancient-plaque-kicker");

    if (styleMode === "ancient") {
      const editionLabel = isAncDay ? "晴晝長安" : "燈火長安";
      if (brandMain) brandMain.textContent = "亞雷利塔";
      if (brandSub) brandSub.textContent = `${editionLabel}・五界藏書`;
      if (subBarText) subBarText.textContent = `${editionLabel} ・ 亞雷利塔藏書閣`;
      if (btmBrand) btmBrand.textContent = `亞雷利塔 ・ ${editionLabel} ・ 五界藏書閣`;
      if (btmCenter) btmCenter.textContent = isAncDay ? "❖ 晴晝藏書閣 ❖" : "❖ 夜明藏書閣 ❖";
      if (btmSerial) btmSerial.textContent = "卷帙 ・ 壹柒柒人物譜";
      if (homeSpaced) {
        homeSpaced.innerHTML = isAncDay
          ? "亞 雷 利 塔 &nbsp;&nbsp; ・ &nbsp;&nbsp; 晴 晝 長 安 &nbsp;&nbsp; ・ &nbsp;&nbsp; 五 界 藏 書 閣"
          : "亞 雷 利 塔 &nbsp;&nbsp; ・ &nbsp;&nbsp; 萬 家 燈 火 &nbsp;&nbsp; ・ &nbsp;&nbsp; 五 界 藏 書 閣";
      }
      if (beamTopOrn) {
        beamTopOrn.innerHTML = isAncDay
          ? "❖ &nbsp; 晴 晝 長 安 ・ 五 界 藏 書 閣 &nbsp; ❖"
          : "❖ &nbsp; 燈 火 長 安 ・ 五 界 藏 書 閣 &nbsp; ❖";
      }
      if (plaqueKicker) {
        plaqueKicker.textContent = isAncDay ? "歲 次 紀 年 ・ 晴 晝 長 安" : "歲 次 紀 年 ・ 燈 火 長 安";
      }

      // Convert Left Rail, Five Realms Bar, Carousel Frame & 6-Plaque Dock labels to Pure Classical Chinese
      const railEnMap = {
        home: "卷壹 ・ 首頁",
        characters: "卷貳 ・ 群英",
        world: "卷叁 ・ 山河",
        attributes: "卷肆 ・ 萬象",
        stories: "卷伍 ・ 奇譚",
        gallery: "卷陸 ・ 丹青",
        others: "卷柒 ・ 星盤"
      };
      document.querySelectorAll(".pgr-rail-item[data-pgr-tab]").forEach((btn) => {
        const key = btn.getAttribute("data-pgr-tab");
        const enEl = btn.querySelector(".pgr-rail-en");
        if (enEl && railEnMap[key]) enEl.textContent = railEnMap[key];
      });

      const wtLabel = document.querySelector(".pgr-wt-label span:last-child");
      if (wtLabel) wtLabel.textContent = "五界門扉 ・ 靈脈共鳴";
      const realmSubs = ["二十五國", "垂直九層", "浮空聖域", "晝夜顛倒", "無色境域"];
      document.querySelectorAll(".pgr-realm-chip .rc-sub").forEach((el, idx) => {
        if (realmSubs[idx]) el.textContent = realmSubs[idx];
      });

      const prevArrowTxt = document.querySelector("#pgrSidePreviewLeft .pgr-sp-arrow span:last-child");
      if (prevArrowTxt) prevArrowTxt.textContent = "上一卷 ・ 輿圖";
      const nextArrowTxt = document.querySelector("#pgrSidePreviewRight .pgr-sp-arrow span:first-child");
      if (nextArrowTxt) nextArrowTxt.textContent = "下一卷 ・ 輿圖";
      const frameBrandTxt = document.querySelector(".pgr-frame-brand-tag span:last-child");
      if (frameBrandTxt) frameBrandTxt.textContent = `${editionLabel} ・ 亞雷利塔藏書閣`;

      document.querySelectorAll(".carousel-slide .carousel-badge").forEach((b) => {
        if (!b.hasAttribute("data-orig-badge")) {
          b.setAttribute("data-orig-badge", b.textContent);
        }
        const orig = b.getAttribute("data-orig-badge") || "";
        const zhPart = orig.split("//")[1];
        if (zhPart) b.textContent = `❖ ${zhPart.trim()} ❖`;
      });

      const dockAncientMeta = [
        ["卷壹 ・ 群英譜", "角色陣營圖鑑 (177)"],
        ["卷貳 ・ 丹青閣", "角色立繪畫廊 (40)"],
        ["卷叁 ・ 羈絆錄", "角色關係圖譜 ↗"],
        ["卷肆 ・ 演武堂", "戰力能力對比 ↗"],
        ["卷伍 ・ 封神榜", "全角色排行榜 ↗"],
        ["卷陸 ・ 觀星台", "角色召喚模擬 ↗"]
      ];
      document.querySelectorAll(".pgr-home-dock .pgr-dock-btn").forEach((btn, idx) => {
        const cEl = btn.querySelector(".pgr-db-code");
        const tEl = btn.querySelector(".pgr-db-title");
        const wEl = btn.querySelector(".pgr-db-watermark");
        if (dockAncientMeta[idx]) {
          if (cEl) cEl.textContent = dockAncientMeta[idx][0];
          if (tEl) tEl.textContent = dockAncientMeta[idx][1];
          if (wEl) wEl.textContent = ["壹", "貳", "叁", "肆", "伍", "陸"][idx];
        }
      });
    } else {
      if (brandMain) brandMain.textContent = "ARELITA";
      if (brandSub) brandSub.textContent = "WORLD ARCHIVE";
      if (subBarText) subBarText.textContent = "TACTICAL ARCHIVE // ARELITA";
      if (btmBrand) btmBrand.textContent = "ARELITA FORCE // TACTICAL TERMINAL";
      if (btmCenter) btmCenter.textContent = "▽ CAUTION";
      if (btmSerial) btmSerial.textContent = "SYS.VER // ARL-177-PGR";
      if (homeSpaced) homeSpaced.innerHTML = "T H E &nbsp;&nbsp; A R E L I T A &nbsp;&nbsp; W O R L D &nbsp;&nbsp; A R C H I V E &nbsp;&nbsp; // &nbsp;&nbsp; 五 界 戰 術 終 端";
    }
  }

  // ==================== EVENT LISTENERS ====================
  function initEventListeners() {
    const bgmPop = document.getElementById("bgmPopover");
    if (bgmPop && bgmPop.parentElement !== document.body) {
      document.body.appendChild(bgmPop);
    }

    const backToTopBtn = document.getElementById("backToTopBtn");
    function handleWindowScroll() {
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      if (backToTopBtn) {
        backToTopBtn.classList.toggle("visible", y > 240);
      }
    }

    window.addEventListener("scroll", handleWindowScroll, { passive: true });
    handleWindowScroll();

    if (backToTopBtn) {
      backToTopBtn.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }

    // Left Navigation Rail items & collapse toggle
    document.querySelectorAll(".pgr-rail-item[data-pgr-tab]").forEach((railBtn) => {
      railBtn.addEventListener("click", () => {
        const target = railBtn.getAttribute("data-pgr-tab");
        if (target) {
          switchTab(target);
          window.scrollTo(0, 0);
        }
      });
    });

    // Pre-warm characters tab on pointer hover so clicking DATA is instant 0ms
    const prewarmDataTriggers = document.querySelectorAll(
      '.pgr-rail-item[data-pgr-tab="characters"], [data-goto-tab="characters"]'
    );
    prewarmDataTriggers.forEach((el) => {
      el.addEventListener("pointerenter", () => {
        if (!state.renderedTabs.has("characters")) {
          ensureTabRendered("characters");
        }
      }, { once: true, passive: true });
    });

    const pgrRailToggleBtn = document.getElementById("pgrRailToggleBtn");
    const pgrLeftRail = document.getElementById("pgrLeftRail");
    if (pgrRailToggleBtn && pgrLeftRail) {
      pgrRailToggleBtn.addEventListener("click", () => {
        pgrLeftRail.classList.toggle("is-collapsed");
      });
    }

    const pgrTopBrand = document.getElementById("pgrTopBrand");
    if (pgrTopBrand) {
      pgrTopBrand.addEventListener("click", () => {
        switchTab("home");
        window.scrollTo(0, 0);
      });
    }

    const pgrSearchMirror = document.getElementById("pgrSearchMirror");
    if (pgrSearchMirror) {
      pgrSearchMirror.addEventListener("input", () => {
        const q = pgrSearchMirror.value;
        state.searchQuery = q;
        if (state.activeTab !== "characters") {
          switchTab("characters");
        } else {
          renderCharacters();
        }
        const rosterSec = document.getElementById("pgrFullRosterSection");
        if (q && rosterSec) {
          rosterSec.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    }

    function updateStyleAndPaletteControlsUI() {
      const isAncient = getActiveStyleMode() === "ancient";
      const styleBtn = document.getElementById("styleModeToggleBtn");
      const styleIcon = document.getElementById("styleModeIcon");
      const styleText = document.getElementById("styleModeText");
      const paletteBtn = document.getElementById("pgrPaletteToggleBtn");
      const paletteText = document.getElementById("pgrPaletteText");

      if (isAncient) {
        const ancPal = localStorage.getItem("arelita_ancient_palette") || "night";
        const isDay = ancPal === "day";
        if (styleIcon) styleIcon.textContent = "⚔️";
        if (styleText) styleText.textContent = "科技戰術";
        if (styleBtn) styleBtn.setAttribute("title", "目前為【中華古風版】，點擊切換至【科技戰術版】");
        if (paletteText) {
          paletteText.textContent = isDay ? "☀️ 白晝版・晴晝長安" : "🌙 夜晚版・燈火長安";
        }
        if (paletteBtn) {
          paletteBtn.setAttribute(
            "title",
            isDay
              ? "目前為中華古風【白晝版：晴晝長安】，點擊切換為【夜晚版：燈火長安】"
              : "目前為中華古風【夜晚版：燈火長安】，點擊切換為【白晝版：晴晝長安】"
          );
        }
      } else {
        if (styleIcon) styleIcon.textContent = "🏮";
        if (styleText) styleText.textContent = "中華古風";
        if (styleBtn) styleBtn.setAttribute("title", "目前為【科技戰術版】，點擊切換至【中華古風版】");
        const isBlue = (localStorage.getItem("arelita_pgr_palette") || "blue") === "blue";
        if (paletteText) paletteText.textContent = isBlue ? "AZURE BLUE" : "CRIMSON RED";
        if (paletteBtn) {
          paletteBtn.setAttribute(
            "title",
            isBlue ? "目前為【戰術湛藍】模式，點擊切換為【戰術黑紅】" : "目前為【戰術黑紅】模式，點擊切換為【戰術湛藍】"
          );
        }
      }
    }

    const styleModeToggleBtn = document.getElementById("styleModeToggleBtn");
    if (styleModeToggleBtn) {
      styleModeToggleBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const nextMode = getActiveStyleMode() === "ancient" ? "tech" : "ancient";
        localStorage.setItem("arelita_style_mode", nextMode);
        location.reload();
      });
    }

    const pgrPaletteToggleBtn = document.getElementById("pgrPaletteToggleBtn");
    if (pgrPaletteToggleBtn) {
      pgrPaletteToggleBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (getActiveStyleMode() === "ancient") {
          const curAnc = localStorage.getItem("arelita_ancient_palette") || "night";
          const nextAnc = curAnc === "day" ? "night" : "day";
          localStorage.setItem("arelita_ancient_palette", nextAnc);
          location.reload();
          return;
        }
        const cur = localStorage.getItem("arelita_pgr_palette") || "blue";
        const next = cur === "blue" ? "crimson" : "blue";
        localStorage.setItem("arelita_pgr_palette", next);
        location.reload();
      });
    }
    updateStyleAndPaletteControlsUI();

    const pgrAudioMirrorBtn = document.getElementById("pgrAudioMirrorBtn");
    if (pgrAudioMirrorBtn) {
      pgrAudioMirrorBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        setBgmPlaying(!bgmSystem.isPlaying);
      });
    }

    const pgrAudioMenuMirrorBtn = document.getElementById("pgrAudioMenuMirrorBtn");
    if (pgrAudioMenuMirrorBtn) {
      pgrAudioMenuMirrorBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const pop = document.getElementById("bgmPopover");
        if (pop) {
          pop.classList.toggle("hidden");
        }
      });
    }

    const attrSearchInput = document.getElementById("attrSearchInput");
    if (attrSearchInput) {
      attrSearchInput.addEventListener("input", () => {
        state.attrSearchQuery = attrSearchInput.value;
        renderAttributeCatalog();
      });
    }

    document.querySelectorAll(".view-mode-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".view-mode-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.viewMode = btn.getAttribute("data-view");
        renderCharacters();
      });
    });

    document.getElementById("filterHasImage").addEventListener("change", (e) => {
      state.filterHasImage = e.target.checked;
      renderCharacters();
    });

    document.getElementById("filterPowerTier").addEventListener("change", (e) => {
      state.filterPowerTier = e.target.value;
      renderCharacters();
    });

    document.getElementById("filterRace").addEventListener("change", (e) => {
      state.filterRace = e.target.value;
      renderCharacters();
    });

    document.querySelectorAll(".font-size-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".font-size-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        const sz = btn.getAttribute("data-size");
        const card = document.getElementById("storyContentContainer");
        card.className = `story-reader-card font-${sz}`;
      });
    });

    document.getElementById("closeModalBtn").addEventListener("click", closeCharacterModal);
    document.getElementById("characterModal").addEventListener("click", (e) => {
      if (e.target.id === "characterModal") closeCharacterModal();
    });

    document.getElementById("closeLightboxBtn").addEventListener("click", closeLightbox);
    document.getElementById("imageLightbox").addEventListener("click", (e) => {
      if (e.target.id === "imageLightbox") closeLightbox();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeLightbox();
        closeCharacterModal();
      }
    });

    // Mobile collapsible sidebars (collapse by default on <= 1024px so content is immediately visible)
    const isMobileViewport = typeof window !== "undefined" && window.innerWidth <= 1024;
    document.querySelectorAll(".sidebar").forEach((sidebar) => {
      if (isMobileViewport) {
        sidebar.classList.add("is-mobile-collapsed");
      }
      const header = sidebar.querySelector(".sidebar-header");
      if (header) {
        header.addEventListener("click", () => {
          if (window.innerWidth <= 1024) {
            sidebar.classList.toggle("is-mobile-collapsed");
          }
        });
      }
      // Auto-collapse sidebar on mobile after selecting a leaf item so user immediately sees results
      sidebar.addEventListener("click", (e) => {
        if (window.innerWidth > 1024) return;
        const leafBtn = e.target.closest(".tree-item, .lore-nav-item, .attr-nav-item, .story-nav-item");
        if (leafBtn) {
          sidebar.classList.add("is-mobile-collapsed");
        }
      });
    });

    // Auto-scroll active mobile PGR rail tab into view when switching tabs
    document.querySelectorAll(".pgr-rail-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (window.innerWidth <= 1180) {
          try {
            btn.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
          } catch (e) {}
        }
      });
    });
  }

  // ==================== PGR #DATA CONSTRUCT SPOTLIGHT & #ILLUSTRATION BENTO ====================
  // Tactical cyber SFX synthesizer helper (All button click sounds removed as requested)
  function playTacticalSfx(type = "switch") {
    // Disabled: button click sounds removed
    return;
  }

  let pgrConstructList = [];
  let pgrConstructIdx = 0;
  let pgrConstructBound = false;

  function renderPgrConstructAvatarStrip() {
    const stripEl = document.getElementById("pgrCsAvatarStrip");
    if (!stripEl || !pgrConstructList.length) return;
    if (!stripEl.hasChildNodes()) {
      stripEl.innerHTML = pgrConstructList
        .map((c, i) => {
          const src = getPortraitUrl(c.image);
          return `<button type="button" class="pgr-cs-avatar-chip ${i === pgrConstructIdx ? "active" : ""}" data-cs-idx="${i}" title="${esc(c.name)} (${esc(c.faction)})">
            <img src="${esc(src)}" alt="${esc(c.name)}" loading="lazy" />
          </button>`;
        })
        .join("");
      stripEl.querySelectorAll(".pgr-cs-avatar-chip").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.getAttribute("data-cs-idx") || 0);
          renderPgrConstructSpotlight(idx);
        });
      });
      if (!stripEl.hasAttribute("data-wheel-bound")) {
        stripEl.setAttribute("data-wheel-bound", "1");
        stripEl.addEventListener("wheel", (e) => {
          if (e.deltaY) {
            e.preventDefault();
            stripEl.scrollLeft += e.deltaY;
          }
        }, { passive: false });
      }
    } else {
      stripEl.querySelectorAll(".pgr-cs-avatar-chip").forEach((btn, i) => {
        const isActive = i === pgrConstructIdx;
        btn.classList.toggle("active", isActive);
        if (isActive && typeof btn.scrollIntoView === "function") {
          try {
            btn.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
          } catch (e) {}
        }
      });
    }
  }

  function renderPgrConstructSpotlight(idx) {
    if (!pgrConstructList.length) {
      pgrConstructList = characters.filter((c) => c.image);
      const defaultIdx = pgrConstructList.findIndex((c) => c.name.includes("赤夜 風竹"));
      if (defaultIdx >= 0) pgrConstructIdx = defaultIdx;
    }
    if (!pgrConstructList.length) return;

    pgrConstructIdx = ((idx % pgrConstructList.length) + pgrConstructList.length) % pgrConstructList.length;
    const c = pgrConstructList[pgrConstructIdx];
    const prof = c.profile || {};
    const firstId = Array.isArray(c.identities) && c.identities.length ? c.identities[0] : null;
    const epithet = prof["稱號"] || "OMNIFRAME CONSTRUCT";
    const race = prof["種族"] || "未知種族";
    const rawAttr = prof["屬性"] || "";
    const bioRaw =
      c.story ||
      (firstId && (firstId.personality || firstId.appearance || firstId.notes)) ||
      prof["性格"] ||
      prof["備註"] ||
      `${c.name}，隸屬於「${c.realm}・${c.faction}${c.subFaction ? " (" + c.subFaction + ")" : ""}」，實力位階為 ${c.power || "未知"}。`;
    const bioText = String(bioRaw).replace(/\s+/g, " ").trim().slice(0, 145) + (String(bioRaw).length > 145 ? "…" : "");

    const nameEl = document.getElementById("pgrCsName");
    const epEl = document.getElementById("pgrCsEpithet");
    const bioEl = document.getElementById("pgrCsBio");
    const facEl = document.getElementById("pgrCsFaction");
    const tierEl = document.getElementById("pgrCsTier");
    const raceEl = document.getElementById("pgrCsRace");
    const attrsEl = document.getElementById("pgrCsAttrs");
    const imgEl = document.getElementById("pgrCsPortrait");
    const ribEl = document.getElementById("pgrCsRibbon");
    const bgNameEl = document.getElementById("pgrCsBgName");
    const pageEl = document.getElementById("pgrCsPageNum");
    const relLink = document.getElementById("pgrCsRelLink");

    const isAnc = getActiveStyleMode() === "ancient";
    if (nameEl) nameEl.innerHTML = formatCharacterDisplayName(c.name);
    if (epEl) epEl.textContent = isAnc ? `稱號 ・ ${epithet}` : `OMNIFRAME // ${epithet}`;
    if (bioEl) bioEl.textContent = bioText;
    if (facEl) facEl.textContent = `${c.realm}・${c.faction}${c.subFaction ? " / " + c.subFaction : ""}`;
    if (tierEl) tierEl.textContent = c.power || "UNRANKED";
    if (raceEl) raceEl.textContent = race;
    if (attrsEl) {
      attrsEl.innerHTML = renderAttributeBadgesHtml(rawAttr, true);
      bindCharacterCardInteractions(attrsEl);
    }
    if (imgEl) {
      const SPOT_TRANS_MODES = ["spot-trans-holo", "spot-trans-glitch", "spot-trans-slice", "spot-trans-zoom"];
      SPOT_TRANS_MODES.forEach((m) => imgEl.classList.remove(m));
      imgEl.classList.remove("is-switching");
      void imgEl.offsetWidth;
      const transMode = SPOT_TRANS_MODES[Math.abs(pgrConstructIdx) % SPOT_TRANS_MODES.length];
      imgEl.src = getPortraitUrl(c.image);
      imgEl.alt = c.name;
      imgEl.classList.add("is-switching", transMode);
    }
    if (ribEl) {
      ribEl.textContent = isAnc
        ? `亞雷利塔 ・ ${c.faction} ・ ${c.name} ・ ${c.power || "群英"}`
        : `ARELITA // ${c.faction} // ${c.name} // ${c.power || "CONSTRUCT"}`;
    }
    if (bgNameEl) {
      bgNameEl.textContent = c.faction || "CONSTRUCT";
    }
    if (pageEl) {
      const curStr = String(pgrConstructIdx + 1).padStart(2, "0");
      const totStr = String(pgrConstructList.length).padStart(2, "0");
      pageEl.textContent = isAnc ? `❖ 卷 ${curStr} / ${totStr} ❖` : `■ ${curStr} / ${totStr} ■`;
    }
    if (relLink) {
      relLink.href = `relations.html?char=${encodeURIComponent(c.name)}`;
    }
    renderPgrConstructAvatarStrip();
  }

  function initPgrConstructSpotlight() {
    if (!pgrConstructList.length) {
      pgrConstructList = characters.filter((c) => c.image);
      const defaultIdx = pgrConstructList.findIndex((c) => c.name.includes("赤夜 風竹"));
      if (defaultIdx >= 0) pgrConstructIdx = defaultIdx;
    }
    renderPgrConstructSpotlight(pgrConstructIdx);
    if (pgrConstructBound) return;
    pgrConstructBound = true;

    const prevBtn = document.getElementById("pgrCsPrevBtn");
    const nextBtn = document.getElementById("pgrCsNextBtn");
    const openModalBtn = document.getElementById("pgrCsOpenModalBtn");
    const artWrap = document.getElementById("pgrCsArtWrap");
    const scrollRosterBtn = document.getElementById("pgrScrollToRosterBtn");

    if (prevBtn) {
      prevBtn.addEventListener("click", () => {
        renderPgrConstructSpotlight(pgrConstructIdx - 1);
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        renderPgrConstructSpotlight(pgrConstructIdx + 1);
      });
    }
    if (openModalBtn) {
      openModalBtn.addEventListener("click", () => {
        const c = pgrConstructList[pgrConstructIdx];
        if (c) openCharacterModal(c.id);
      });
    }
    if (artWrap) {
      artWrap.addEventListener("click", () => {
        const c = pgrConstructList[pgrConstructIdx];
        if (c && c.image) {
          const ep = (c.profile && c.profile["稱號"]) || "";
          openLightbox(c.image, `${c.name}${ep ? " — " + ep : ""}`);
        }
      });
    }
    if (scrollRosterBtn) {
      scrollRosterBtn.addEventListener("click", () => {
        const sec = document.getElementById("pgrFullRosterSection");
        if (sec) sec.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }

  let pgrWpBatchIdx = 0;
  let pgrWpBound = false;
  let pgrTransMode = 0;
  const PGR_BENTO_MODES = ["trans-glitch", "trans-laser-wipe", "trans-warp-zoom", "trans-teleport"];

  function renderPgrWallpapersBento(batchIdx = 0) {
    const bentoEl = document.getElementById("pgrWallpapersBento");
    if (!bentoEl) return;
    const list = characters.filter((c) => c.image);
    if (!list.length) return;

    const batchSize = 6;
    const totalBatches = Math.ceil(list.length / batchSize);
    pgrWpBatchIdx = ((batchIdx % totalBatches) + totalBatches) % totalBatches;

    const start = pgrWpBatchIdx * batchSize;
    const items = [];
    for (let i = 0; i < batchSize; i++) {
      items.push(list[(start + i) % list.length]);
    }

    function renderWpCard(c, isMoreSlot = false) {
      const ep = (c.profile && c.profile["稱號"]) || "";
      const caption = `${c.name}${ep ? " — " + ep : ""}`;
      const src = getPortraitUrl(c.image);
      return `
        <div class="pgr-wp-card" data-lightbox-src="${esc(c.image)}" data-lightbox-caption="${esc(caption)}">
          <div class="pgr-wp-reticle tl"></div>
          <div class="pgr-wp-reticle tr"></div>
          <div class="pgr-wp-reticle bl"></div>
          <div class="pgr-wp-reticle br"></div>
          <div class="pgr-wp-scanline" aria-hidden="true"></div>
          <div class="pgr-wp-frame-dots"></div>
          <img src="${esc(src)}" alt="${esc(c.name)}" loading="lazy" decoding="async" />
          <div class="pgr-wp-card-caption">
            <span class="pgr-wp-card-name">${formatCharacterDisplayName(c.name)}</span>
            <span class="pgr-wp-card-sub">${esc(c.faction)}</span>
          </div>
          ${isMoreSlot ? `<button type="button" class="pgr-wp-more-badge" data-pgr-wp-more="1">查看更多 MORE ▶</button>` : ""}
        </div>
      `;
    }

    // Dynamic cycling transitions on the bento grid (different dynamic effects each switch)
    const transMode = PGR_BENTO_MODES[pgrTransMode % PGR_BENTO_MODES.length];
    pgrTransMode++;
    PGR_BENTO_MODES.forEach((m) => bentoEl.classList.remove(m));
    void bentoEl.offsetWidth;
    bentoEl.classList.add(transMode);

    bentoEl.innerHTML = `
      <div class="pgr-wp-col-stack">
        ${renderWpCard(items[0], false)}
        ${renderWpCard(items[1], false)}
      </div>
      <div class="pgr-wp-col-tall">
        ${renderWpCard(items[2], false)}
      </div>
      <div class="pgr-wp-col-tall">
        ${renderWpCard(items[3], false)}
      </div>
      <div class="pgr-wp-col-stack">
        ${renderWpCard(items[4], false)}
        ${renderWpCard(items[5], true)}
      </div>
    `;

    const infoEl = document.getElementById("pgrWpBatchInfo");
    if (infoEl) {
      const startNum = pgrWpBatchIdx * batchSize + 1;
      const endNum = Math.min((pgrWpBatchIdx + 1) * batchSize, list.length);
      infoEl.textContent = `立繪展示分組 // ${String(pgrWpBatchIdx + 1).padStart(2, "0")} / ${String(totalBatches).padStart(2, "0")}（目前顯示 ${list.length} 幅角色立繪中之第 ${startNum}-${endNum} 幅）`;
    }

    bentoEl.querySelectorAll(".pgr-wp-card").forEach((card) => {
      card.addEventListener("click", (e) => {
        if (e.target.closest("[data-pgr-wp-more]")) return;
        const src = card.getAttribute("data-lightbox-src");
        const cap = card.getAttribute("data-lightbox-caption");
        if (src) openLightbox(src, cap);
      });
    });

    const moreBtn = bentoEl.querySelector("[data-pgr-wp-more]");
    if (moreBtn) {
      moreBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const archiveSec = document.getElementById("pgrGalleryArchiveSection");
        if (archiveSec) archiveSec.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }

  function initPgrWallpapersBento() {
    renderPgrWallpapersBento(pgrWpBatchIdx);
    if (pgrWpBound) return;
    pgrWpBound = true;

    const prevBtn = document.getElementById("pgrWpPrevBatchBtn");
    const nextBtn = document.getElementById("pgrWpNextBatchBtn");
    const toggleAllBtn = document.getElementById("pgrWpToggleAllBtn");

    if (prevBtn) {
      prevBtn.addEventListener("click", () => {
        renderPgrWallpapersBento(pgrWpBatchIdx - 1);
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        renderPgrWallpapersBento(pgrWpBatchIdx + 1);
      });
    }
    if (toggleAllBtn) {
      toggleAllBtn.addEventListener("click", () => {
        const archiveSec = document.getElementById("pgrGalleryArchiveSection");
        if (archiveSec) archiveSec.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }

  function ensureTabRendered(tabName) {
    if (state.renderedTabs.has(tabName)) return;
    state.renderedTabs.add(tabName);
    if (tabName === "characters") {
      try {
        initPgrConstructSpotlight();
      } catch (e) {
        console.error("Spotlight init error:", e);
      }
      renderFactionTree();
      renderCharacters();
    } else if (tabName === "world") {
      renderLoreNav();
      renderLoreDocument();
    } else if (tabName === "attributes") {
      renderAttributeNav();
      renderAttributeSpotlight();
      renderAttributeCatalog();
    } else if (tabName === "stories") {
      renderStoryNav();
      renderStoryContent();
    } else if (tabName === "gallery") {
      try {
        initPgrWallpapersBento();
      } catch (e) {
        console.error("Illustration Bento init error:", e);
      }
      renderGalleryNav();
      renderGallery();
    }
  }

  const PGR_TAB_TELEMETRY = {
    home: { code: "EVENT 01", title: "FEATURES // 系統概覽", page: "01", watermark: "ARELITA" },
    characters: { code: "EVENT 02", title: "DATA // CONSTRUCTS 角色檔案", page: "02", watermark: "CONSTRUCTS" },
    world: { code: "EVENT 03", title: "WORLD LORE // 世界觀與設定", page: "03", watermark: "WORLD" },
    attributes: { code: "EVENT 04", title: "ELEMENTS // 全屬性圖鑑", page: "04", watermark: "ELEMENTS" },
    stories: { code: "EVENT 05", title: "CHRONICLES // 劇情文庫", page: "05", watermark: "CHRONICLES" },
    gallery: { code: "EVENT 06", title: "CHARACTER ILLUSTRATION // 角色形象立繪", page: "06", watermark: "ILLUSTRATION" },
    others: { code: "EVENT 07", title: "OTHERS // 關係圖與擴充系統", page: "07", watermark: "SYSTEMS" }
  };

  const ANCIENT_TAB_TELEMETRY = {
    home: { code: "卷 壹", title: "月夜臨川 ・ 五界藏書總覽", page: "壹", watermark: "亞雷利塔" },
    characters: { code: "卷 貳", title: "群英譜錄 ・ 角色陣營圖鑑", page: "貳", watermark: "群英譜" },
    world: { code: "卷 叁", title: "山河輿圖 ・ 世界觀與設定", page: "叁", watermark: "山河志" },
    attributes: { code: "卷 肆", title: "萬象法則 ・ 全屬性圖鑑", page: "肆", watermark: "萬象錄" },
    stories: { code: "卷 伍", title: "奇譚傳記 ・ 劇情文庫", page: "伍", watermark: "奇譚傳" },
    gallery: { code: "卷 陸", title: "丹青畫卷 ・ 角色形象立繪", page: "陸", watermark: "丹青閣" },
    others: { code: "卷 柒", title: "百器星盤 ・ 關係圖與擴充系統", page: "柒", watermark: "星盤錄" }
  };

  function updatePgrSectionHud(tabName) {
    const isAncient = getActiveStyleMode() === "ancient";
    const isAncDay = (localStorage.getItem("arelita_ancient_palette") || "night") === "day";
    const table = isAncient ? ANCIENT_TAB_TELEMETRY : PGR_TAB_TELEMETRY;
    const meta = table[tabName] || table.home;
    const evL = document.getElementById("pgrEventLeft");
    const evR = document.getElementById("pgrEventRight");
    const titleEl = document.getElementById("pgrSectionTitle");
    const pageEl = document.getElementById("pgrPageCounter");
    const wmEl = document.getElementById("pgrBgWatermark");
    if (evL) evL.textContent = meta.code;
    if (evR) evR.textContent = meta.code;
    if (titleEl) {
      if (isAncient && tabName === "home") {
        titleEl.textContent = isAncDay ? "晴晝長安 ・ 五界藏書總覽" : "燈火長安 ・ 五界藏書總覽";
      } else {
        titleEl.textContent = meta.title;
      }
    }
    if (pageEl) {
      pageEl.innerHTML = isAncient
        ? `卷帙 - <strong>${meta.page}</strong> / 柒`
        : `PAGE - <strong>${meta.page}</strong> / 07`;
    }
    if (wmEl) wmEl.textContent = meta.watermark;

    document.querySelectorAll(".pgr-rail-item[data-pgr-tab]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-pgr-tab") === tabName);
    });
  }

  function switchTab(tabName) {
    state.activeTab = tabName;
    ensureTabRendered(tabName);
    updatePgrSectionHud(tabName);
    document.querySelectorAll(".tab-panel").forEach((p) => {
      p.classList.toggle("active", p.id === `tab-${tabName}`);
    });
  }

  // ==================== OPENING INTRO SPLASH (TECH BLAST-GATES & ANCIENT SLIDING DOORS 拉門) ====================
  const INTRO_THEME_CONFIGS = {
    pgr: {
      badge: "⚔️ ARELITA TACTICAL TERMINAL // 黑紅戰術終端",
      kicker: "TACTICAL COMMAND // SYNCHRONIZING ARELITA DATABASE",
      subtitle: "OBSIDIAN & CRIMSON TACTICAL CONSTRUCT ARCHIVE",
      telemetryLeft: "SYS.SIGNAL // SERUM LINK 100% STABLE",
      telemetryRight: "🔊 SFX: TACTICAL CYBER PULSE & LOCK",
      coreSvg: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="16,2 29,16 16,30 3,16"/><line x1="16" y1="8" x2="16" y2="24"/><line x1="8" y1="16" x2="24" y2="16"/></svg>`,
      stage1: (c) => `DECRYPTING ${c} CONSTRUCT DOSSIERS...`,
      stage2: (s) => `VERIFYING ${s} COMBAT CHRONICLES...`,
      stage3: "TACTICAL TERMINAL ONLINE // 戰雙黑紅戰術終端連線完成"
    }
  };

  const INTRO_SLASH_SFX_SRC = "assets/intro_slash.mp3";
  let slashAudioObj = null;
  let slashSfxPlayed = false;

  try {
    slashAudioObj = new Audio(INTRO_SLASH_SFX_SRC);
    slashAudioObj.volume = 0.65;
    slashAudioObj.preload = "auto";
  } catch (e) {}

  function unlockAudioEngine() {
    try {
      if (bgmSystem && bgmSystem.ctx && bgmSystem.ctx.state === "suspended") {
        bgmSystem.ctx.resume().catch(() => {});
      }
    } catch (e) {}
  }

  // Register window-level user gesture unlockers
  if (typeof window !== "undefined") {
    window.addEventListener("pointerdown", unlockAudioEngine, { passive: true });
    window.addEventListener("keydown", unlockAudioEngine, { passive: true });
  }

  function isAudioUnlocked() {
    try {
      return Boolean(bgmSystem && bgmSystem.ctx && bgmSystem.ctx.state === "running");
    } catch (e) {
      return false;
    }
  }

  function playLaserCrossSlashSfx() {
    if (slashSfxPlayed) return;
    slashSfxPlayed = true;

    try {
      if (!slashAudioObj) {
        slashAudioObj = new Audio(INTRO_SLASH_SFX_SRC);
      }
      slashAudioObj.currentTime = 0;
      slashAudioObj.volume = 0.65;
      const p = slashAudioObj.play();
      if (p && typeof p.then === "function") {
        p.catch(() => {});
      }
    } catch (e) {}
  }

  function playTacticalSfxInternal() {
    return;
  }

  function playThemeIntroSfx() {
    return false;
  }

  function playAncientDoorSlideSfx() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!bgmSystem.ctx) bgmSystem.ctx = new AudioCtx();
      const ctx = bgmSystem.ctx;
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      const now = ctx.currentTime;

      // Soft wooden sliding rail friction + warm pentatonic guzheng/chime resonance
      const bufferSize = Math.floor(ctx.sampleRate * 0.9);
      const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.42));
      }
      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = noiseBuf;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(240, now);
      filter.frequency.linearRampToValueAtTime(165, now + 0.85);
      filter.Q.value = 3.2;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.001, now);
      nGain.gain.linearRampToValueAtTime(0.08, now + 0.08);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.88);
      noiseSrc.connect(filter);
      filter.connect(nGain);
      nGain.connect(ctx.destination);
      noiseSrc.start(now);

      // Gentle pentatonic harmonics (D4 - A4 - E5)
      [293.66, 440.0, 659.25].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.09);
        g.gain.setValueAtTime(0.0001, now + idx * 0.09);
        g.gain.linearRampToValueAtTime(0.035 / (idx + 1), now + idx * 0.09 + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.09 + 1.15);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + idx * 0.09);
        osc.stop(now + idx * 0.09 + 1.2);
      });
    } catch (e) {}
  }

  let activeIntroCleanup = null;

  function runIntroSplash(options = {}) {
    const splash = document.getElementById("introSplash");
    const bar = document.getElementById("introProgressBar");
    const arcEl = document.getElementById("introArcProgress");
    const pctEl = document.getElementById("introPercentText");
    const statusEl = document.getElementById("introStatusText");
    const badgeEl = document.getElementById("introThemeBadge");
    const kickerEl = document.getElementById("introKicker");
    const subtitleEl = document.getElementById("introSubtitle");
    const telemetryEl = document.getElementById("introTelemetry");
    const hexStreamEl = document.getElementById("introHexStream");
    const nodeChips = splash ? Array.from(splash.querySelectorAll("[data-intro-node]")) : [];

    // Dedicated Ancient Sliding Door Plaque Elements
    const ancBar = document.getElementById("ancientIntroBar");
    const ancPctEl = document.getElementById("ancientIntroPct");
    const ancStatusEl = document.getElementById("ancientIntroStatus");
    const ancNodes = splash ? Array.from(splash.querySelectorAll("[data-ancient-node]")) : [];

    if (!splash) {
      document.body.classList.remove("is-loading");
      document.body.classList.add("is-loaded");
      return;
    }

    if (typeof activeIntroCleanup === "function") {
      activeIntroCleanup();
      activeIntroCleanup = null;
    }

    const currentTheme = getActiveStyleMode();
    const isAncient = currentTheme === "ancient";
    const cfg = INTRO_THEME_CONFIGS.pgr;
    const ARC_CIRCUMFERENCE = 628.3;

    splash.setAttribute("data-intro-theme", isAncient ? "ancient" : "pgr");
    if (!isAncient) {
      if (badgeEl) badgeEl.textContent = "SYNC RATIO";
      if (kickerEl) kickerEl.textContent = "M.I.N.D. BEACON // SYNCHRONIZING WORLD ARCHIVE";
      if (subtitleEl) subtitleEl.innerHTML = "A R E L I T A &nbsp; // &nbsp; W O R L D &nbsp; A R C H I V E";
      if (telemetryEl) {
        telemetryEl.textContent = "SYS.SIGNAL // LINK 100% STABLE";
      }
    }

    document.body.classList.add("intro-active");
    splash.classList.remove(
      "is-removed",
      "is-exiting",
      "is-unlocked",
      "is-ready",
      "is-charging",
      "is-slash-1",
      "is-slash-2",
      "is-ancient-unlatching",
      "is-ancient-sliding"
    );
    if (bar) bar.style.transform = "scaleX(0)";
    if (ancBar) ancBar.style.transform = "scaleX(0)";
    if (arcEl) arcEl.style.strokeDashoffset = String(ARC_CIRCUMFERENCE);
    if (pctEl) pctEl.innerHTML = `00<span class="pct-unit">%</span>`;
    if (ancPctEl) ancPctEl.textContent = "卷帙展讀 00%";
    nodeChips.forEach((chip) => chip.classList.remove("is-locked"));
    ancNodes.forEach((tag) => tag.classList.remove("is-locked"));

    const stage1Text = isAncient ? `正在點亮臨川宮燈與展讀 ${characters.length} 卷人物譜...` : cfg.stage1(characters.length);
    const stage2Text = isAncient ? `正在校勘五界輿圖與 ${stories.length} 章傳記卷軸...` : cfg.stage2(stories.length);
    const stage3Text = isAncient ? "門扉已備 ・ 輕觸推開雕花拉門" : "ACCESS GRANTED // 點擊任意處進入終端";
    if (statusEl) statusEl.textContent = stage1Text;
    if (ancStatusEl) ancStatusEl.textContent = stage1Text;

    slashSfxPlayed = false;
    let finished = false;
    let waitingForClickAt100 = false;
    let userInteracted = false;
    let rafId = null;
    let removeTimerId = null;
    let stageTimers = [];
    let failsafeTimerId = null;
    let lastPct = -1;
    let lastStage = 1;
    const duration = 1250;
    const startTime = performance.now();

    function clearStageTimers() {
      while (stageTimers.length) {
        clearTimeout(stageTimers.pop());
      }
    }

    function finishIntro() {
      if (finished) return;
      finished = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (failsafeTimerId) clearTimeout(failsafeTimerId);
      clearStageTimers();

      unlockAudioEngine();
      primeBgmAudio();

      if (bar) bar.style.transform = "scaleX(1)";
      if (ancBar) ancBar.style.transform = "scaleX(1)";
      if (arcEl) arcEl.style.strokeDashoffset = "0";
      if (pctEl) pctEl.innerHTML = `100<span class="pct-unit">%</span>`;
      if (ancPctEl) ancPctEl.textContent = "卷帙展讀 100%";
      nodeChips.forEach((chip) => chip.classList.add("is-locked"));
      ancNodes.forEach((tag) => tag.classList.add("is-locked"));

      splash.classList.remove("is-ready");
      splash.classList.add("is-unlocked");
      document.body.classList.remove("is-loading");
      document.body.classList.add("is-loaded");

      if (isAncient) {
        if (ancStatusEl) ancStatusEl.textContent = "雕花木門緩緩開啟 ・ 歡迎步入五界藏書閣";

        // Start 望明月 music right as the wooden sliding doors unlatch & slide open!
        splash.classList.add("is-ancient-unlatching", "is-exiting");
        playAncientDoorSlideSfx();
        autoStartBgmAfterIntro();

        stageTimers.push(
          setTimeout(() => {
            splash.classList.add("is-ancient-sliding");
          }, 180)
        );

        removeTimerId = setTimeout(() => {
          splash.classList.add("is-removed");
          splash.classList.remove("is-ancient-unlatching", "is-ancient-sliding");
          document.body.classList.remove("intro-active");
          autoStartBgmAfterIntro();
          if (typeof window !== "undefined") {
            const prewarmRoster = () => {
              if (!state.renderedTabs.has("characters")) {
                ensureTabRendered("characters");
              }
            };
            if ("requestIdleCallback" in window) {
              requestIdleCallback(prewarmRoster, { timeout: 1200 });
            } else {
              setTimeout(prewarmRoster, 200);
            }
          }
        }, 1520);
        return;
      }

      if (statusEl) statusEl.textContent = "DIMENSION CLEAVE // 空間裝甲斬裂中";
      if (badgeEl) badgeEl.textContent = "BLADE LOCK";
      if (hexStreamEl) hexStreamEl.textContent = "MEM.ADDR 0xFFFFFF // OVERDRIVE";

      splash.classList.add("is-charging", "is-exiting");
      playLaserCrossSlashSfx();

      stageTimers.push(
        setTimeout(() => {
          splash.classList.add("is-slash-1");
          if (badgeEl) badgeEl.textContent = "CLEAVE // 01";
        }, 430)
      );

      stageTimers.push(
        setTimeout(() => {
          splash.classList.add("is-slash-2");
          if (badgeEl) badgeEl.textContent = "ACCESS GRANTED";
          if (statusEl) statusEl.textContent = "ACCESS GRANTED // 終端載入完成";
        }, 660)
      );

      removeTimerId = setTimeout(() => {
        splash.classList.add("is-removed");
        splash.classList.remove("is-charging", "is-slash-1", "is-slash-2");
        document.body.classList.remove("intro-active");
        autoStartBgmAfterIntro();
        if (typeof window !== "undefined") {
          const prewarmRoster = () => {
            if (!state.renderedTabs.has("characters")) {
              ensureTabRendered("characters");
            }
          };
          if ("requestIdleCallback" in window) {
            requestIdleCallback(prewarmRoster, { timeout: 1200 });
          } else {
            setTimeout(prewarmRoster, 200);
          }
        }
      }, 1580);
    }

    function tick(nowTs) {
      if (finished) return;
      const elapsed = Math.max(0, (nowTs || performance.now()) - startTime);
      const rawProgress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - rawProgress, 3);
      const pct = Math.max(0, Math.min(100, Math.round(eased * 100)));

      if (bar) bar.style.transform = `scaleX(${eased.toFixed(4)})`;
      if (ancBar) ancBar.style.transform = `scaleX(${eased.toFixed(4)})`;
      if (arcEl) {
        const offset = ARC_CIRCUMFERENCE * (1 - eased);
        arcEl.style.strokeDashoffset = offset.toFixed(2);
      }

      if (pct !== lastPct) {
        lastPct = pct;
        const numStr = String(pct).padStart(2, "0");
        if (pctEl) {
          pctEl.innerHTML = `${numStr}<span class="pct-unit">%</span>`;
        }
        if (ancPctEl) {
          ancPctEl.textContent = `卷帙展讀 ${numStr}%`;
        }
        if (hexStreamEl && !isAncient) {
          const hexVal = Math.floor(eased * 0xffffff)
            .toString(16)
            .toUpperCase()
            .padStart(6, "0");
          hexStreamEl.textContent = `MEM.ADDR 0x${hexVal} // SYNCING`;
        }

        // Progressive node chips confirmation
        nodeChips.forEach((chip, idx) => {
          const threshold = (idx + 1) * 22;
          if (pct >= threshold && !chip.classList.contains("is-locked")) {
            chip.classList.add("is-locked");
          }
        });
        ancNodes.forEach((tag, idx) => {
          const threshold = (idx + 1) * 22;
          if (pct >= threshold && !tag.classList.contains("is-locked")) {
            tag.classList.add("is-locked");
          }
        });
      }

      const currentStage = pct < 42 ? 1 : pct < 86 ? 2 : 3;
      if (currentStage !== lastStage) {
        lastStage = currentStage;
        const nextStageTxt = currentStage === 1 ? stage1Text : currentStage === 2 ? stage2Text : stage3Text;
        if (statusEl) statusEl.textContent = nextStageTxt;
        if (ancStatusEl) ancStatusEl.textContent = nextStageTxt;
      }

      if (rawProgress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        // Reached 100%
        if (bar) bar.style.transform = "scaleX(1)";
        if (ancBar) ancBar.style.transform = "scaleX(1)";
        if (arcEl) arcEl.style.strokeDashoffset = "0";
        if (pctEl) pctEl.innerHTML = `100<span class="pct-unit">%</span>`;
        if (ancPctEl) ancPctEl.textContent = "卷帙展讀 100%";
        nodeChips.forEach((chip) => chip.classList.add("is-locked"));
        ancNodes.forEach((tag) => tag.classList.add("is-locked"));

        if (userInteracted || isAudioUnlocked()) {
          finishIntro();
        } else {
          waitingForClickAt100 = true;
          splash.classList.add("is-ready");
          if (isAncient) {
            if (ancStatusEl) ancStatusEl.textContent = "門扉已備 ・ 輕觸任意處推開雕花拉門";
          } else {
            if (statusEl) statusEl.textContent = "ACCESS GRANTED // 點擊任意處進入終端";
            if (badgeEl) badgeEl.textContent = "LINK START";
            if (hexStreamEl) hexStreamEl.textContent = "MEM.ADDR 0xFFFFFF // VERIFIED";
          }

          failsafeTimerId = setTimeout(() => {
            if (!finished) finishIntro();
          }, 6000);
        }
      }
    }

    const onSkipClick = (e) => {
      if (e) e.stopPropagation();
      userInteracted = true;
      unlockAudioEngine();
      primeBgmAudio();
      finishIntro();
    };

    const onUserInteraction = () => {
      userInteracted = true;
      unlockAudioEngine();
      primeBgmAudio();
      if (waitingForClickAt100) {
        finishIntro();
      }
    };

    const onSplashClick = () => {
      userInteracted = true;
      unlockAudioEngine();
      primeBgmAudio();
      if (waitingForClickAt100) {
        finishIntro();
      }
    };

    const onKeyDown = (e) => {
      userInteracted = true;
      unlockAudioEngine();
      primeBgmAudio();
      if (waitingForClickAt100 || e.key === "Enter" || e.key === " " || e.key === "Escape") {
        finishIntro();
      }
    };

    window.addEventListener("pointerdown", onUserInteraction, { passive: true });
    window.addEventListener("keydown", onKeyDown, { passive: true });
    splash.addEventListener("click", onSplashClick);

    const skipBtn = document.getElementById("introSkipBtn");
    if (skipBtn) {
      skipBtn.addEventListener("click", onSkipClick);
    }
    const ancSkipBtn = document.getElementById("ancientSkipBtn");
    if (ancSkipBtn) {
      ancSkipBtn.addEventListener("click", onSkipClick);
    }

    rafId = requestAnimationFrame(tick);

    activeIntroCleanup = () => {
      finished = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (removeTimerId) clearTimeout(removeTimerId);
      if (failsafeTimerId) clearTimeout(failsafeTimerId);
      clearStageTimers();
      document.body.classList.remove("intro-active");
      splash.classList.remove("is-ready", "is-unlocked", "is-charging", "is-slash-1", "is-slash-2");
      window.removeEventListener("pointerdown", onUserInteraction);
      window.removeEventListener("keydown", onKeyDown);
      splash.removeEventListener("click", onSplashClick);
      if (skipBtn) {
        skipBtn.removeEventListener("click", onSkipClick);
      }
      if (ancSkipBtn) {
        ancSkipBtn.removeEventListener("click", onSkipClick);
      }
    };
  }

  // Boot
  applyTheme(state.theme);
  initHeaderAndFilters();
  initHomeCarousel();
  // Lazy-render tabs on demand so initial opening animation runs at a locked 60fps without background DOM/image decoding stalls
  ensureTabRendered(state.activeTab);
  updatePgrSectionHud(state.activeTab);
  initEventListeners();
  initBgmControls();
  runIntroSplash();
})();
