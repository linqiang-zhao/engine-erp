# Material UI 开发规范

> 桌面端界面组件统一使用 [Material UI](https://mui.com/material-ui/)（MUI）。项目已卸载 Semi Design UI，不再引用 `@douyinfe/*` 依赖或 Vite 主题插件。
>
> 移动端 PWA 原本未使用 Semi，继续沿用 Tailwind CSS + `lucide-react`，不额外引入 MUI。

## 1. 依赖与主题

- 桌面端 `apps/desktop` 依赖：`@mui/material`、`@emotion/react`、`@emotion/styled`。
- `apps/desktop/src/renderer/main.tsx` 用 `StyledEngineProvider injectFirst` 让 MUI 样式先注入，再由 Tailwind 工具类覆盖布局；`ThemeProvider` 中定义主色 `#2563eb`、错误色 `#e11d48` 和中文字体。
- `apps/desktop/src/renderer/index.css` 保留 Tailwind 三层指令和全局按钮边框/聚焦变色规则，不再声明 Semi CSS Layer。

## 2. 组件映射

| 原 Semi 组件 | MUI 组件 | 说明 |
| --- | --- | --- |
| `Button type/theme/loading` | `Button variant/color/disabled` | `primary solid` → `variant="contained"`，`secondary light` → `variant="outlined"`，`danger light` → `color="error"`；加载态用 `CircularProgress` 作为 `startIcon` |
| `Input` / `TextArea` / `InputNumber` / `DatePicker` | `TextField` | `size="small"`，多行用 `multiline`，数字/日期用 `type="number"` / `type="date"` |
| `Select` + `Select.Option` | `Select` + `MenuItem` | 空值用 `displayEmpty` 并提供空值 `MenuItem` |
| `Modal` + `footer` | `Dialog` + `DialogTitle` / `DialogContent` / `DialogActions` | `visible` → `open`，`onCancel` → `onClose` |
| `Tag` | `Chip` | `variant="outlined"`，颜色映射到 `info` / `success` / `error` / `default` |

MUI 9 的 `TextField` 不再接受 `InputProps`、`inputProps`、`InputLabelProps`，统一改用 `slotProps`：

- `InputProps` → `slotProps={{ input: { startAdornment } }}`
- `inputProps` → `slotProps={{ htmlInput: { maxLength } }}`
- `InputLabelProps` → `slotProps={{ inputLabel: { shrink: true } }}`

## 3. 使用约定

- 从 `@mui/material` 顶层导入组件，不引用内部路径。
- 图标继续使用 `lucide-react`；`@douyinfe/semi-icons` 已卸载。
- Tailwind 只负责组件外侧的间距、栅格与显示隐藏，不覆盖 MUI 组件内部样式。
- 业务页面只使用服务端返回的权限数据控制展示，前端展示控制不替代服务端 RBAC。
