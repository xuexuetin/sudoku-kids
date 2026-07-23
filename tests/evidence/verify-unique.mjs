// tests/evidence/verify-unique.mjs
// 质量门权威证据：对所有【已发布题库】(js/data/t1..t4.mjs) 独立、离线地重新判定唯一解。
// 与构建期 audit(puzzle-audit.json) 解耦——直接读取运行期浏览器实际加载的 .mjs 数据文件，
// 用构建期求解器 isUniqueSolution 复算，确保"发布物"本身满足红线①（唯一解强制）。
// 任一盘非唯一 → 进程退出码 1（CI 红），保证质量门不可绕过。
// 注意：isUniqueSolution 来自 scripts/solver.mjs（构建/预热脚本，不随包；控制清单 #2/#32 / ADR-001）。
import { PUZZLES_T1 } from '../../js/data/t1.mjs';
import { PUZZLES_T2 } from '../../js/data/t2.mjs';
import { PUZZLES_T3 } from '../../js/data/t3.mjs';
import { PUZZLES_T4 } from '../../js/data/t4.mjs';
import { isUniqueSolution } from '../../scripts/solver.mjs';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const SETS = { 1: PUZZLES_T1, 2: PUZZLES_T2, 3: PUZZLES_T3, 4: PUZZLES_T4 };
const report = { generatedAt: new Date().toISOString(), tiers: {}, summary: {} };
let allUnique = true;
let total = 0;

for (const tier of [1, 2, 3, 4]) {
  const list = SETS[tier];
  const perTier = [];
  for (const p of list) {
    const ok = isUniqueSolution(p.puzzle); // puzzle 为 2D，0=空，求解器按 0 判空
    if (!ok) allUnique = false;
    total++;
    perTier.push({ id: p.id, grid: p.grid, unique: ok });
  }
  report.tiers[tier] = perTier;
}

report.summary = {
  total,
  unique: allUnique,
  nonUniqueIds: Object.values(report.tiers).flat().filter((x) => !x.unique).map((x) => x.id),
};

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, 'unique-solution-report.json'), JSON.stringify(report, null, 2));

if (!allUnique) {
  console.error(
    `[FAIL] 唯一解校验未通过：${report.summary.nonUniqueIds.length} 盘非唯一 →`,
    report.summary.nonUniqueIds
  );
  process.exit(1);
}
console.log(`[PASS] 唯一解校验通过：${total}/${total} 盘唯一解。报告 → tests/evidence/unique-solution-report.json`);
