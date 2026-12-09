import * as argon2 from 'argon2';
import { eq } from 'drizzle-orm';
import { DEFAULT_ROLE_DATA_SCOPES, ROLE_PERMISSIONS, ROLES } from '@erp/shared';
import { db, pool } from './index';
import { approvals, departments, projects, roles, tasks, users } from './schema';

const adminEmail = process.env.SEED_ADMIN_EMAIL ?? 'admin@erp.local';
const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? 'Admin@123456';
const superAdminEmail = process.env.SEED_SUPER_ADMIN_EMAIL ?? 'superadmin@erp.local';
const superAdminPassword = process.env.SEED_SUPER_ADMIN_PASSWORD ?? 'SuperAdmin@123456';

async function run(): Promise<void> {
  const passwordHash = await argon2.hash(adminPassword, { type: argon2.argon2id });
  const superPasswordHash = await argon2.hash(superAdminPassword, { type: argon2.argon2id });

  await db
    .insert(roles)
    .values(
      ROLES.map((role) => ({
        name: role,
        description: `${role} role`,
        permissions: JSON.stringify(ROLE_PERMISSIONS[role]),
        dataScope: DEFAULT_ROLE_DATA_SCOPES[role]
      }))
    )
    .onConflictDoNothing();

  for (const role of ROLES) {
    await db
      .update(roles)
      .set({
        description: `${role} role`,
        permissions: JSON.stringify(ROLE_PERMISSIONS[role]),
        dataScope: DEFAULT_ROLE_DATA_SCOPES[role],
        updatedAt: new Date()
      })
      .where(eq(roles.name, role));
  }

  const rootDept = await db
    .insert(departments)
    .values({ name: '总公司', description: '示例根部门' })
    .onConflictDoNothing()
    .returning({ id: departments.id });
  const rootDeptId = rootDept[0]?.id;
  if (rootDeptId) {
    await db
      .insert(departments)
      .values([
        { name: '研发部', parentId: rootDeptId, description: '示例子部门' },
        { name: '市场部', parentId: rootDeptId, description: '示例子部门' }
      ])
      .onConflictDoNothing();
  }

  const insertedAdmins = await db
    .insert(users)
    .values({
      email: adminEmail,
      phone: '13800000001',
      passwordHash,
      displayName: '系统管理员',
      role: 'admin',
      mfaEnabled: false
    })
    .onConflictDoNothing({ target: users.email })
    .returning({ id: users.id });

  await db
    .insert(users)
    .values({
      email: superAdminEmail,
      phone: '13800000002',
      passwordHash: superPasswordHash,
      displayName: '超级管理员',
      role: 'super_admin',
      mfaEnabled: false
    })
    .onConflictDoUpdate({
      target: users.email,
      set: { role: 'super_admin', updatedAt: new Date() }
    });

  const adminId = insertedAdmins[0]?.id;

  if (adminId) {
    const insertedProjects = await db
      .insert(projects)
      .values({
        code: 'DEMO-001',
        name: '智慧园区建设项目',
        description: '用于演示看板、审批与报表检索的示例项目',
        status: 'active',
        createdBy: adminId
      })
      .onConflictDoNothing({ target: projects.code })
      .returning({ id: projects.id });

    const projectId = insertedProjects[0]?.id;

    if (projectId) {
      await db.insert(tasks).values([
        {
          projectId,
          title: '完成基础施工图会审',
          description: '组织设计、施工、监理三方确认基础施工图，记录问题清单。',
          status: 'in_progress',
          priority: 'high',
          assigneeId: adminId,
          progress: 45,
          createdBy: adminId
        },
        {
          projectId,
          title: '提交第三季度采购审批',
          description: '汇总电缆、桥架及辅材采购计划并提交审批。',
          status: 'todo',
          priority: 'urgent',
          progress: 0,
          createdBy: adminId
        }
      ]);

      await db.insert(approvals).values({
        projectId,
        type: 'purchase',
        title: '第三季度电缆采购申请',
        summary: '采购低压电缆及配套附件，预算纳入本季度项目成本。',
        amount: '286500.00',
        status: 'pending',
        requesterId: adminId,
        createdBy: adminId
      });
    }
  }

  await pool.end();
  console.info('种子数据初始化完成');
}

void run();
