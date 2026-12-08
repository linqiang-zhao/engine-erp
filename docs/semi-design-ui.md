# Semi Design UI 开发规范

> 目标：本项目的界面组件统一使用 [Semi Design](https://semi.design/zh-CN/) 实现。表格统一使用 Semi `Table`，操作统一使用 Semi `Button`，响应式布局统一使用 Semi `Grid`（`Row` / `Col`）。
>
> 本文依据官方文档整理，最后核对日期：2026-12-07。主要参考：
>
> - [Table 表格](https://semi.design/zh-CN/show/table)
> - [Button 按钮](https://semi.design/zh-CN/basic/button)
> - [Grid 栅格](https://semi.design/zh-CN/basic/grid)
> - [快速开始](https://semi.design/zh-CN/start/getting-started)
> - [Tailwind 搭配使用](https://semi.design/zh-CN/ecosystem/tailwind)

## 1. 适用范围与原则

### 1.1 统一原则

- **组件层**：所有可交互组件必须使用 Semi Design，包括按钮、表格、标签、输入框、选择器、弹窗、提示等。
- **表格**：数据列表一律用 Semi `Table`，不再手写原生 `<table>`。
- **按钮**：所有操作入口一律用 Semi `Button` / `ButtonGroup`，不再手写 `<button>` 或给按钮套渐变色 Tailwind 样式。
- **响应式**：页面布局优先用 Semi `Row` / `Col`；Tailwind 只允许做组件外部的间距、显示隐藏等轻量布局微调，不允许覆盖 Semi 组件内部样式。
- **图标**：优先使用 `@douyinfe/semi-icons`，逐步替换 `lucide-react`。
- **颜色与圆角**：使用 Semi 主题变量（`var(--semi-color-*)`、`var(--semi-border-radius-*)`），不要继续硬编码蓝绿红渐变。

### 1.2 当前工程约束

当前工程是 pnpm monorepo：

- 桌面端：`apps/desktop`，Electron + React + electron-vite
- 移动端：`apps/mobile-pwa`，React + Vite
- 共享 UI：`packages/ui`
- 样式：Tailwind CSS v3

因此 Semi 组件依赖应安装在 `packages/ui`，由共享 UI 包统一封装后提供给两个客户端；Vite 构建插件分别安装在两个应用。

---

## 2. 安装与工程配置

### 2.1 安装依赖

在共享 UI 包安装组件与图标：

```bash
pnpm --filter @erp/ui add @douyinfe/semi-ui @douyinfe/semi-icons
```

两个应用分别安装 Vite 构建插件（官方要求版本 `>= 2.98.0`）：

```bash
pnpm --filter @erp/desktop add -D @douyinfe/semi-vite-plugin
pnpm --filter @erp/mobile-pwa add -D @douyinfe/semi-vite-plugin
```

当前工程使用 React 18，官方说明 React 16/17/18/19 均使用同一个 `@douyinfe/semi-ui` 包，React 18 不需要额外适配导入。

### 2.2 显式导入组件

统一从 `@douyinfe/semi-ui` 顶层导入，不要从内部路径导入：

```tsx
import { Table, Button, ButtonGroup, Row, Col, Tag } from '@douyinfe/semi-ui';
import { IconPlus, IconEdit, IconDelete } from '@douyinfe/semi-icons';
```

> 官方 FAQ 说明：从 `@douyinfe/semi-ui/button/button` 这类内部路径导入，会拿到不带 `icon` 等能力的基础组件。

Semi 组件样式随组件引入，默认主题通常无需额外 CSS 插件；但本项目同时使用 Tailwind v3，必须按下一节配置 CSS Layer。

### 2.3 Tailwind v3 + Semi 的 CSS Layer 配置

当前两个入口 CSS：

- `apps/desktop/src/renderer/index.css`
- `apps/mobile-pwa/src/index.css`

需要把现有：

```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

改为：

```css
@layer tailwind-base, semi, tailwind-components, tailwind-utils;

@layer tailwind-base {
  @tailwind base;
}

@layer tailwind-components {
  @tailwind components;
}

@layer tailwind-utils {
  @tailwind utilities;
}
```

层级含义：

```text
Tailwind Preflight(base) < Semi 组件样式 < Tailwind components < Tailwind utilities
```

这样可以避免：

- Tailwind Preflight 覆盖 Semi Button 背景色
- Semi 样式覆盖 Tailwind padding 等工具类

### 2.4 Vite 插件配置

桌面端 `apps/desktop/electron.vite.config.ts` 的 `renderer.plugins`：

```ts
import react from '@vitejs/plugin-react';
import semiTheming from '@douyinfe/semi-vite-plugin';

export default defineConfig({
  renderer: {
    plugins: [react(), semiTheming({ cssLayer: true })]
    // ...
  }
});
```

移动端 `apps/mobile-pwa/vite.config.ts`：

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import semiTheming from '@douyinfe/semi-vite-plugin';

export default defineConfig({
  plugins: [react(), semiTheming({ cssLayer: true })]
});
```

### 2.5 必须移除的旧样式

桌面端 `apps/desktop/src/renderer/index.css` 当前存在：

```css
body {
  min-width: 1100px;
}
```

这会直接阻断响应式布局，迁移到 Semi 响应式规范时必须删除。

### 2.6 生产构建验证

官方明确要求：不能只看开发模式，必须检查生产产物。

迁移完成后执行：

```bash
pnpm build
pnpm --filter @erp/mobile-pwa exec vite preview --host 127.0.0.1 --port 4173 --strictPort
```

检查：

- 生成 CSS 中 `@layer tailwind-base, semi, tailwind-components, tailwind-utils;` 出现在相关层第一次声明之前
- Button 背景色、padding 正常
- Table 固定列、省略号、分页样式正常
- Tailwind 工具类只影响布局，不破坏 Semi 组件默认样式

---

## 3. Button 按钮规范

### 3.1 常用属性

| 属性 | 取值 | 说明 |
| --- | --- | --- |
| `type` | `primary` / `secondary` / `tertiary` / `warning` / `danger` | 按钮语义类型，默认 `primary` |
| `theme` | `solid` / `light` / `outline` / `borderless` | 按钮主题，默认 `light` |
| `size` | `large` / `default` / `small` | 尺寸，默认 `default` |
| `icon` | `ReactNode` | 图标，需从 `@douyinfe/semi-icons` 引入 |
| `iconPosition` | `left` / `right` | 图标位置，默认 `left` |
| `loading` | `boolean` | 加载状态；`disabled` 优先级高于 `loading` |
| `disabled` | `boolean` | 禁用状态 |
| `block` | `boolean` | 块级按钮 |
| `htmlType` | `button` / `reset` / `submit` | 原生 button type |
| `aria-label` | `string` | 图标按钮必须提供 |

### 3.2 语义映射

| 场景 | 写法 |
| --- | --- |
| 主操作：新增用户、保存权限、提交审批 | `<Button type="primary" theme="solid">新增用户</Button>` |
| 次要操作：取消、返回、重置 | `<Button type="secondary" theme="light">取消</Button>` |
| 边框操作：导出、刷新、查看 | `<Button type="tertiary" theme="outline">导出</Button>` |
| 危险操作：删除、停用、关闭 MFA | `<Button type="danger" theme="light">停用</Button>` |
| 危险确认：删除确认弹窗内的最终按钮 | `<Button type="danger" theme="solid">确认删除</Button>` |
| 图标按钮 | `<Button icon={<IconEdit />} aria-label="编辑用户" />` |
| 一组同类操作 | `<ButtonGroup>...</ButtonGroup>` |

### 3.3 示例

```tsx
import { Button, ButtonGroup } from '@douyinfe/semi-ui';
import { IconPlus, IconEdit, IconDelete } from '@douyinfe/semi-icons';

export function UserActions() {
  return (
    <ButtonGroup>
      <Button
        type="primary"
        theme="solid"
        icon={<IconPlus />}
        onClick={() => void openCreateUser()}
      >
        新增用户
      </Button>
      <Button
        type="secondary"
        theme="outline"
        icon={<IconEdit />}
        onClick={() => void openEditUser()}
      >
        编辑
      </Button>
      <Button
        type="danger"
        theme="light"
        icon={<IconDelete />}
        onClick={() => void deleteUser()}
      >
        删除
      </Button>
    </ButtonGroup>
  );
}
```

### 3.4 文案规范

- 使用“动词 + 名词”：`新增用户`、`重置密码`、`保存权限`
- 中文使用句子首字母大写的语义，不要写成模糊的 `确定`、`操作`
- 图标按钮必须提供 `aria-label`
- 禁止用 Tailwind 手写 `bg-gradient-to-r`、`rounded-xl` 来模拟按钮

---

## 4. Table 表格规范

### 4.1 基本约束

Semi `Table` 至少需要：

- `columns`：列配置数组
- `dataSource`：数据数组
- `rowKey` 或每条数据的 `key`：行选择、展开等操作依赖它

本项目所有列表统一使用 `rowKey="id"`，不要依赖数组下标。

### 4.2 常用 Table 属性

| 属性 | 说明 |
| --- | --- |
| `columns` | 列配置，详见 `Column` |
| `dataSource` | 数据数组 |
| `rowKey` | 行主键，推荐 `"id"` |
| `loading` | 加载状态 |
| `pagination` | 分页配置，建议使用常量对象，不要内联字面量 |
| `size` | `default` / `middle` / `small` |
| `bordered` | 是否显示外边框和列边框 |
| `scroll` | `{ x?: number \| string; y?: number }`，横向/纵向滚动 |
| `sticky` | 固定表头，可传 `{ top: number }` |
| `virtualized` | 虚拟化配置，大数据量使用 |
| `rowSelection` | 行选择配置 |
| `empty` | 空数据文案 |
| `onChange` | 分页、排序、筛选变化回调 |

### 4.3 常用 Column 属性

| 属性 | 说明 |
| --- | --- |
| `title` | 表头标题 |
| `dataIndex` | 数据字段名；排序、筛选时必传且不能重复 |
| `key` | React key；`dataIndex` 唯一时可省略 |
| `width` | 列宽，固定列建议显式指定 |
| `align` | `left` / `right` / `center` |
| `fixed` | `true` / `left` / `right`，固定列 |
| `ellipsis` | 文本缩略，可传 `{ showTitle: true }` |
| `render` | 自定义单元格渲染 |
| `filters` | 筛选菜单项 |
| `sorter` | 排序函数或配置 |
| `defaultSortOrder` | 默认排序 |

### 4.4 用户列表示例

```tsx
import { Button, Table, Tag } from '@douyinfe/semi-ui';
import { IconEdit } from '@douyinfe/semi-icons';
import type { UserRow } from '@erp/shared';

const pagination = {
  pageSize: 10,
  formatPageText: ({ currentStart, currentEnd, total }) =>
    `显示 ${currentStart}-${currentEnd} 条，共 ${total} 条`
};

export function UserTable({ users, loading }: { users: UserRow[]; loading: boolean }) {
  const columns = [
    {
      title: '姓名',
      dataIndex: 'displayName',
      width: 160,
      ellipsis: { showTitle: true }
    },
    {
      title: '手机号',
      dataIndex: 'phone',
      width: 150,
      render: (value: string | null) => value ?? '—'
    },
    {
      title: '邮箱',
      dataIndex: 'email',
      ellipsis: { showTitle: true },
      render: (value: string) => <span title={value}>{value}</span>
    },
    {
      title: '角色',
      dataIndex: 'role',
      width: 140
    },
    {
      title: '状态',
      dataIndex: 'active',
      width: 100,
      render: (active: boolean) => (
        <Tag color={active ? 'green' : 'red'}>{active ? '正常' : '已停用'}</Tag>
      )
    },
    {
      title: '操作',
      dataIndex: 'id',
      width: 120,
      fixed: 'right' as const,
      render: (_: string, record: UserRow) => (
        <Button
          type="secondary"
          theme="light"
          size="small"
          icon={<IconEdit />}
          aria-label={`编辑 ${record.displayName}`}
          onClick={() => void openEditUser(record)}
        >
          编辑
        </Button>
      )
    }
  ];

  return (
    <Table
      rowKey="id"
      columns={columns}
      dataSource={users}
      loading={loading}
      pagination={pagination}
      size="small"
      scroll={{ x: 'max-content' }}
      empty="暂无用户"
    />
  );
}
```

### 4.5 表格规则

- 数据超过一屏时使用 `pagination`，不要一次性渲染全部数据。
- 长文本列必须使用 `ellipsis`，并通过 `render` 设置 `title`。
- 操作列固定右侧时必须设置 `width`。
- 超过 1000 行时才考虑 `virtualized`，普通业务列表优先分页。
- 表头需要固定时使用 `sticky={{ top: 64 }}` 或按实际顶部高度调整。
- `pagination` 建议提取为常量，避免每次渲染生成新对象。

---

## 5. 响应式布局规范

### 5.1 Semi Grid 断点

Semi Grid 使用 24 栅格，预设 6 个响应尺寸：

| 断点 | 范围 |
| --- | --- |
| `xs` | `< 576px` |
| `sm` | `≥ 575px` |
| `md` | `≥ 768px` |
| `lg` | `≥ 992px` |
| `xl` | `≥ 1200px` |
| `xxl` | `≥ 1600px` |

`Row` 常用属性：

- `gutter`：间距，推荐 `(16 + 8n)px`，也可传 `{ xs: 8, sm: 16, md: 24, lg: 32 }`
- `type="flex"`：启用 Flex 布局
- `justify`：`start` / `end` / `center` / `space-around` / `space-between`
- `align`：`top` / `middle` / `bottom`

`Col` 常用属性：

- `span`：占位格数，`0` 等价于 `display: none`
- `xs` / `sm` / `md` / `lg` / `xl` / `xxl`：响应式占位
- `offset`：左侧偏移格数
- `order`：Flex 排序

### 5.2 基础响应式写法

```tsx
import { Row, Col } from '@douyinfe/semi-ui';

export function ResponsiveCards({ children }: { children: React.ReactNode }) {
  return (
    <Row gutter={{ xs: 8, sm: 16, md: 24 }}>
      <Col xs={24} md={12} xl={8}>
        {children}
      </Col>
    </Row>
  );
}
```

### 5.3 表格响应式策略

Semi `Table` 本身不提供“窄屏自动变卡片”模式。本项目统一采用：

- **`xl`（≥1200px）及以上**：显示 Semi `Table`
- **`< xl`**：显示 Semi `Row` / `Col` / `Card` 组成的卡片列表
- 不通过缩小字号、压缩列宽来强行塞进窄屏

推荐写法：

```tsx
import { Row, Col, Table } from '@douyinfe/semi-ui';

export function UserList({ users }: { users: UserRow[] }) {
  return (
    <Row gutter={16}>
      {/* 窄屏卡片 */}
      <Col xs={24} xl={0}>
        <UserCards users={users} />
      </Col>

      {/* 宽屏表格 */}
      <Col xs={0} xl={24}>
        <UserTable users={users} />
      </Col>
    </Row>
  );
}
```

### 5.4 当前工程断点约定

结合当前 `AppShell` 布局：

| 视口宽度 | 布局 |
| --- | --- |
| `< 768px` | 单列卡片，移动端底部导航 |
| `768px - 1199px` | 左侧导航 + 单列/双列卡片，不显示数据表格 |
| `1200px - 1535px` | 左侧导航 + 完整数据表格，不显示右侧信息栏 |
| `≥ 1536px` | 左侧导航 + 数据表格 + 右侧信息栏 |

桌面端必须移除 `body { min-width: 1100px; }`，否则上述断点不会生效。

---

## 6. 从现有 Tailwind 组件迁移

### 6.1 优先级

按用户可见影响排序：

1. 用户列表、审批列表、报表明细等所有表格
2. 新增/编辑/删除/保存/重置等操作按钮
3. 设置页、看板页的表单与卡片响应式布局
4. 图标从 `lucide-react` 迁移到 `@douyinfe/semi-icons`
5. 颜色、圆角、阴影迁移到 Semi Token

### 6.2 替换规则

| 现有写法 | 目标写法 |
| --- | --- |
| `<table><thead>...` | `<Table columns={...} dataSource={...} />` |
| `<button className="bg-blue-600 ...">` | `<Button type="primary" theme="solid">` |
| `<button className="border-rose-200 ...">` | `<Button type="danger" theme="light">` |
| 手写 `flex flex-wrap gap-2` 按钮区 | `<ButtonGroup>` 或 Semi `Space` |
| 手写 `grid grid-cols-2` 布局 | `<Row><Col xs={24} md={12}>...` |
| `lucide-react` 图标 | `@douyinfe/semi-icons` |
| 渐变色按钮 | Semi `type` + `theme` |

### 6.3 允许保留的 Tailwind 用法

- 页面容器外边距、内边距
- 简单显示隐藏（如 `hidden` / `block`）
- 不覆盖 Semi 组件内部样式的布局微调

### 6.4 禁止的 Tailwind 用法

- 给 Semi 按钮加 `bg-*`、`text-*`、`rounded-*`、`shadow-*`
- 给 Semi Table 内部单元格加覆盖样式
- 用 Tailwind 手写表格边框和列宽
- 用 `!important` 覆盖 Semi 样式

---

## 7. 验收清单

每次涉及 UI 改动，提交前逐项检查：

- [ ] 所有按钮来自 Semi `Button` / `ButtonGroup`
- [ ] 所有表格来自 Semi `Table`，并设置 `rowKey`
- [ ] 长文本列使用 `ellipsis` 并保留完整 `title`
- [ ] 操作列固定右侧且设置宽度
- [ ] 响应式布局使用 Semi `Row` / `Col`
- [ ] 窄屏不再出现横向挤压、文字重叠、按钮错行
- [ ] 图标按钮均有 `aria-label`
- [ ] 危险操作使用 `danger` 语义
- [ ] 未使用 Tailwind 覆盖 Semi 组件内部样式
- [ ] 桌面端已删除 `min-width: 1100px`
- [ ] Tailwind CSS Layer 顺序配置正确
- [ ] `pnpm typecheck` 通过
- [ ] `pnpm build` 通过
- [ ] `pnpm test` 和 `pnpm test:e2e` 通过
- [ ] 在 390 / 900 / 1440 / 1600 四个宽度进行视觉检查

---

## 8. 后续改造建议

1. 先在 `packages/ui` 建立共享封装：
   - `SemiButton`
   - `SemiTable`
   - `ResponsiveColumns`
   - `StatusTag`
2. 桌面端和移动端只使用共享封装，不直接散落 Semi 组件配置。
3. 用户管理页作为第一个完成迁移的样板页，验收后再推广到审批、报表、主机控制台。
4. 迁移完成后删除 `lucide-react` 依赖（若确认无残留使用）。
5. 将 Semi Token 映射进 Tailwind 配置，统一 `bg-semi-color-primary`、`text-semi-color-text-0` 等类名。

## 9. 参考链接

- Table：<https://semi.design/zh-CN/show/table>
- Button：<https://semi.design/zh-CN/basic/button>
- Grid：<https://semi.design/zh-CN/basic/grid>
- 快速开始：<https://semi.design/zh-CN/start/getting-started>
- Tailwind 搭配：<https://semi.design/zh-CN/ecosystem/tailwind>
