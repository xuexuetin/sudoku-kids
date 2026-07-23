import { test } from 'node:test';
import assert from 'node:assert/strict';
import { relIncreaseLE } from '../../js/core/difficulty.js';

// 逐关微增 ≤3%（红线② / 难度模型 §1）。纯函数，可直接 Node 测。
// 真实实现已落到 js/core/difficulty.js（保持签名）。

test('相邻关 holeCount 增幅 ≤3% 通过', () => {
  const series = [40, 41, 42]; // (41-40)/40=2.5%, (42-41)/41≈2.44%
  for (let i = 1; i < series.length; i++) {
    assert.equal(relIncreaseLE(series[i - 1], series[i], 0.03), true);
  }
});

test('相邻关 holeCount 增幅 >3% 不通过', () => {
  assert.equal(relIncreaseLE(40, 42, 0.03), false); // (42-40)/40 = 5%
});

test('红线②：T1 封顶保持（恒定 holeCount）合规', () => {
  const t1 = [7, 7, 7, 7]; // 同值增幅 0%，不突破儿童认知
  for (let i = 1; i < t1.length; i++) {
    assert.equal(relIncreaseLE(t1[i - 1], t1[i], 0.03), true);
  }
});

// 设计侧已知张力（非测试缺陷）：4x4 整数取整下 7→8 相邻关增幅 ≈14% > 3%，
// 严格整数红线②无法满足；需在难度模型确认「连续值 ≤3% 取整后允许单步跳变」或调整档内封顶策略。
test('设计张力：4x4 整数 7→8 相邻关增幅 >3%（需 design-strategist 确认）', () => {
  assert.equal(relIncreaseLE(7, 8, 0.03), false); // 14.3% 确实越线
});

test('边界：恰好 3% 视为合规', () => {
  // 33→34 相对增幅 ≈3.03% 略超；这里用精确 3% 用例
  assert.equal(relIncreaseLE(100, 103, 0.03), true);
  assert.equal(relIncreaseLE(100, 104, 0.03), false);
});
