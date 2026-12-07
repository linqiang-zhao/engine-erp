import { LogOut, ShieldCheck, UserRound } from 'lucide-react';

interface ProfilePageProps {
  onLogout: () => void;
}

export function ProfilePage({ onLogout }: ProfilePageProps) {
  return (
    <div className="space-y-4 p-4">
      <section className="rounded-2xl bg-gradient-to-r from-blue-600 to-sky-500 p-5 text-white shadow-lg">
        <div className="flex items-center gap-4">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-white/20 text-xl font-bold backdrop-blur">张</span>
          <div>
            <p className="text-lg font-bold">张经理</p>
            <p className="mt-1 text-xs text-blue-100">管理员 · admin@erp.local</p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-900">安全状态</h2>
        <div className="mt-4 space-y-3">
          {[
            { label: 'JWT 会话', value: '有效', icon: ShieldCheck },
            { label: '角色权限', value: '管理员', icon: UserRound }
          ].map((item) => (
            <div key={item.label} className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
              <item.icon size={17} className="text-blue-500" />
              <span className="flex-1 text-sm text-slate-700">{item.label}</span>
              <span className="text-xs font-semibold text-emerald-600">{item.value}</span>
            </div>
          ))}
        </div>
      </section>

      <button
        type="button"
        onClick={onLogout}
        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-rose-200 bg-white py-3 text-sm font-semibold text-rose-600"
      >
        <LogOut size={16} /> 退出登录
      </button>
    </div>
  );
}
