#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

echo "==> 1. 安装依赖"
pnpm install

echo "==> 2. 构建共享包"
pnpm --filter @erp/shared build
pnpm --filter @erp/db build

echo "==> 3. 类型检查"
pnpm -r run typecheck

echo "==> 4. 单元测试"
pnpm --filter @erp/server test

echo "==> 5. 构建全部应用"
pnpm build

echo "==> 6. 端到端测试"
pnpm test:e2e

echo "==> 验收完成：类型、单测、构建、E2E 全部通过"
