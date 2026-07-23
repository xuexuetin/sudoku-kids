# Epic E4 · 反馈（音效 / 震动）

> 对应：GDD 06（反馈系统）、05（主题音色）、ADR-004（程序化合成）、控制清单 #20/#21/#22/#23
> 反馈是「信息不是审判」；经 core/events.js 事件总线（控制清单 #4）。

---

## E4-S1 · WebAudio 程序化合成引擎
- **归属 Epic**：E4
- **复杂度**：M
- **依赖**：ADR-004
- **验收标准**
  - AC1 全部音效用振荡器 + 增益包络实时合成，**零音频文件随包**（ADR-004 / 控制清单隐含）。
  - AC2 AudioContext 懒初始化，首个用户手势 `resume()`（iOS/Chrome 自动播放策略）（控制清单 #20）。
  - AC3 填对反馈 <200ms 触发（06 AC1）。

## E4-S2 · 主题 sfxMap 音色映射
- **归属 Epic**：E4
- **复杂度**：S
- **依赖**：E3-S1、E4-S1
- **验收标准**
  - AC1 每主题一套 `sfxMap`（合成参数）实现音色变化（05 输出 sfxMap / 06 §3）。
  - AC2 切主题瞬时换音色，无资源加载延迟（ADR-004）。

## E4-S3 · 震动 navigator.vibrate 渐进增强
- **归属 Epic**：E4
- **复杂度**：S
- **依赖**：无
- **验收标准**
  - AC1 震动经 `navigator.vibrate` + 特性检测 + try/catch（06 EC1）。
  - AC2 iOS Safari 无 vibrate → 静默无震，不报错（控制清单 #21）。
  - AC3 震动可关，关闭仍保留视觉（06 R4 / 控制清单 #22）。

## E4-S4 · 反馈总线 + 节流 150ms + 可关闭
- **归属 Epic**：E4
- **复杂度**：M
- **依赖**：core/events.js（ADR-002）
- **验收标准**
  - AC1 订阅 7 事件：correct/wrong/conflict/hintUsed/levelClear/growthStageUp/themeSwitch（06 §3 / 控制清单 #4）。
  - AC2 同类事件 150ms 内去重；连击填对用渐强/合并（06 R5 / 控制清单 #23）。
  - AC3 音效/震动开关生效，关后仍保留视觉反馈（06 AC3）。

## E4-S5 · 过关庆祝 + 成长树仪式动效
- **归属 Epic**：E4
- **复杂度**：M
- **依赖**：E5-S4（成长树）、E4-S1
- **验收标准**
  - AC1 levelClear → 撒花 + 200–400ms 回弹（06 R6 / AC5）。
  - AC2 growthStageUp → 成长树仪式动效（06 §3 / 04 §5.2）。
  - AC3 不惩罚：wrong/conflict 仅温和提示，无红/碎裂（06 R2/R3 / 控制清单 #12）。

---

**Epic E4 退出判据**：即时温柔反馈闭环成立；离线条音、iOS 静默降级、节流防疲劳；过关/成长庆祝正确触发。
