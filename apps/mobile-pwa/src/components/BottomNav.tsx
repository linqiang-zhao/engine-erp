import { ClipboardCheck, FileBarChart, LayoutDashboard, Settings2 } from 'lucide-react';

interface BottomNavProps {
  active: string;
  onChange: (key: string) => void;
  visibleKeys?: string[];
}

const ITEMS = [
  { key: 'board', label: '看板', icon: LayoutDashboard },
  { key: 'approvals', label: '审批', icon: ClipboardCheck, badge: 3 },
  { key: 'reports', label: '报表', icon: FileBarChart },
  { key: 'settings', label: '用户中心', icon: Settings2 }
];

export function BottomNav({ active, onChange, visibleKeys }: BottomNavProps) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex h-16 items-center border-t border-slate-200/80 bg-white/95 px-2 backdrop-blur-xl">
      {ITEMS.filter((item) => !visibleKeys || visibleKeys.includes(item.key)).map((item) => (
        <button
          key={item.key}
          type="button"
          onClick={() => onChange(item.key)}
          className={`relative flex flex-1 cursor-pointer flex-col items-center gap-1 py-2 text-xs transition ${active === item.key ? 'font-semibold text-blue-600' : 'text-slate-400'}`}
        >
          <span className={`grid h-8 w-12 place-items-center rounded-full transition ${active === item.key ? 'bg-blue-50' : ''}`}>
            <item.icon size={19} />
          </span>
          {item.label}
          {item.badge ? (
            <span className="absolute right-4 top-1 rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white">
              {item.badge}
            </span>
          ) : null}
        </button>
      ))}
    </nav>
  );
}
