import { useState } from 'react';
import { Building2, LockKeyhole, Mail, ShieldCheck, Sparkles, UserPlus } from 'lucide-react';
import type { LoginResponse, MfaChallenge } from '@erp/shared';
import { apiClient, saveSession } from '../../api/client';

interface LoginPageProps {
  onSuccess: () => void;
}

export function LoginPage({ onSuccess }: LoginPageProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('admin@erp.local');
  const [password, setPassword] = useState('Admin@123456');
  const [displayName, setDisplayName] = useState('');
  const [challengeToken, setChallengeToken] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submitLogin = () => {
    setLoading(true);
    setError('');
    apiClient
      .post<LoginResponse | MfaChallenge>('/auth/login', { account: email, password })
      .then((result) => {
        if ('mfaRequired' in result) {
          setChallengeToken(result.challengeToken);
          return;
        }
        saveSession(result.accessToken, result.refreshToken);
        onSuccess();
      })
      .catch((reason: Error) => setError(reason.message))
      .finally(() => setLoading(false));
  };

  const submitRegister = () => {
    setLoading(true);
    setError('');
    apiClient
      .post<LoginResponse>('/auth/register', {
        account: email,
        phone: /^1[3-9]\d{9}$/.test(email) ? email : undefined,
        email: /^1[3-9]\d{9}$/.test(email) ? undefined : email,
        password,
        displayName
      })
      .then((result) => {
        saveSession(result.accessToken, result.refreshToken);
        onSuccess();
      })
      .catch((reason: Error) => setError(reason.message))
      .finally(() => setLoading(false));
  };

  const submitMfa = () => {
    setLoading(true);
    apiClient
      .post<LoginResponse>('/auth/mfa/verify', { challengeToken, code })
      .then((result) => {
        saveSession(result.accessToken, result.refreshToken);
        onSuccess();
      })
      .catch((reason: Error) => setError(reason.message))
      .finally(() => setLoading(false));
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0b1220] px-6">
      <div className="absolute inset-0 opacity-70 [background:radial-gradient(circle_at_18%_20%,rgba(37,99,235,.35),transparent_32%),radial-gradient(circle_at_82%_78%,rgba(14,165,233,.28),transparent_34%)]" />
      <div className="relative grid w-full max-w-5xl overflow-hidden rounded-3xl border border-white/10 bg-white shadow-2xl lg:grid-cols-[1.05fr_1fr]">
        <div className="relative hidden flex-col justify-between bg-gradient-to-br from-blue-700 via-blue-600 to-sky-500 p-10 text-white lg:flex">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/15 backdrop-blur">
              <Building2 size={22} />
            </span>
            <div>
              <p className="text-lg font-bold">ERP 工程项目管理系统</p>
              <p className="text-xs text-blue-100">Enterprise Resource Planning</p>
            </div>
          </div>
          <div className="my-10">
            <p className="text-4xl font-bold leading-tight">让每一个项目<br />都在掌控之中</p>
            <p className="mt-5 max-w-sm text-sm leading-6 text-blue-100">
              统一项目看板、审批中心、报表分析与主机状态，服务端唯一事实源保障数据安全一致。
            </p>
            <div className="mt-8 grid grid-cols-3 gap-3">
              {[
                { label: '在建项目', value: '128' },
                { label: '今日审批', value: '36' },
                { label: '同步延迟', value: '<1s' }
              ].map((item) => (
                <div key={item.label} className="rounded-2xl bg-white/10 p-3 backdrop-blur">
                  <p className="text-xl font-bold">{item.value}</p>
                  <p className="mt-1 text-xs text-blue-100">{item.label}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-blue-100">
            <ShieldCheck size={15} />
            JWT · RBAC · MFA · 审计日志
          </div>
        </div>

        <div className="p-8 sm:p-12">
          <div className="mb-8 flex items-center gap-2 text-blue-600">
            <Sparkles size={18} />
            <span className="text-sm font-semibold">安全登录</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            {challengeToken ? '多因素验证' : mode === 'register' ? '创建账号' : '欢迎回来'}
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            {challengeToken
              ? '请输入身份验证器中的 6 位验证码'
              : mode === 'register'
                ? '注册后默认获得访客角色，管理员可在设置中调整权限'
                : '请输入账号密码以进入项目驾驶舱'}
          </p>

          {challengeToken ? (
            <div className="mt-8 space-y-5">
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-700">验证码</span>
                <input
                  value={code}
                  onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                  inputMode="numeric"
                  className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-center text-lg tracking-[0.5em] outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                  placeholder="000000"
                />
              </label>
              <button
                type="button"
                onClick={submitMfa}
                disabled={loading || code.length !== 6}
                className="h-12 w-full cursor-pointer rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 text-sm font-semibold text-white shadow-lg shadow-blue-500/25 transition hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? '验证中…' : '完成验证'}
              </button>
            </div>
          ) : (
            <div className="mt-8 space-y-5">
              {mode === 'register' ? (
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-700">姓名</span>
                  <span className="relative block">
                    <UserPlus className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                    <input
                      value={displayName}
                      onChange={(event) => setDisplayName(event.target.value)}
                      className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                      placeholder="请输入姓名"
                    />
                  </span>
                </label>
              ) : null}
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-700">手机号 / 邮箱</span>
                <span className="relative block">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                    placeholder="手机号或邮箱"
                  />
                </span>
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-700">密码</span>
                <span className="relative block">
                  <LockKeyhole className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                    placeholder="请输入密码"
                  />
                </span>
              </label>
              {error ? (
                <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-600">{error}</p>
              ) : null}
              <button
                type="button"
                onClick={mode === 'register' ? submitRegister : submitLogin}
                disabled={loading}
                className="h-12 w-full cursor-pointer rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 text-sm font-semibold text-white shadow-lg shadow-blue-500/25 transition hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? '提交中…' : mode === 'register' ? '注册并登录' : '登录系统'}
              </button>
              <button
                type="button"
                onClick={() => { setMode(mode === 'register' ? 'login' : 'register'); setError(''); }}
                className="w-full cursor-pointer text-center text-xs font-medium text-blue-600 hover:underline"
              >
                {mode === 'register' ? '已有账号？返回登录' : '还没有账号？注册访客账号'}
              </button>
            </div>
          )}

          <p className="mt-8 text-center text-xs text-slate-400">
            连接环境：本地服务器 · 所有数据经服务端校验
          </p>
        </div>
      </div>
    </div>
  );
}
