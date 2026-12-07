import { useState } from 'react';
import { LockKeyhole, Mail, ShieldCheck } from 'lucide-react';
import type { LoginResponse, MfaChallenge } from '@erp/shared';
import { apiClient, saveSession } from '../api/client';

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

  const login = () => {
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
      .catch((reason: Error) => setError(reason.message));
  };

  const register = () => {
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
      .catch((reason: Error) => setError(reason.message));
  };

  const verify = () => {
    apiClient
      .post<LoginResponse>('/auth/mfa/verify', { challengeToken, code })
      .then((result) => {
        saveSession(result.accessToken, result.refreshToken);
        onSuccess();
      })
      .catch((reason: Error) => setError(reason.message));
  };

  return (
    <div className="flex min-h-screen flex-col justify-between bg-gradient-to-b from-blue-700 via-blue-600 to-sky-500 px-6 py-10 text-white">
      <div>
        <div className="grid h-14 w-14 place-items-center rounded-2xl bg-white/15 text-2xl font-bold backdrop-blur">项</div>
        <h1 className="mt-8 text-3xl font-bold leading-tight">工程项目管理系统</h1>
        <p className="mt-3 text-sm text-blue-100">看板 · 审批 · 报表，随时随地掌握项目进展</p>
      </div>

      <div className="rounded-3xl bg-white p-6 text-slate-900 shadow-2xl">
        <h2 className="text-lg font-bold">{challengeToken ? '多因素验证' : mode === 'register' ? '注册账号' : '登录'}</h2>
        <p className="mt-1 text-xs text-slate-500">
          {mode === 'register' ? '注册后默认为访客角色，可在设置中由管理员调整' : '所有数据通过服务器 API 安全访问'}
        </p>

        {challengeToken ? (
          <div className="mt-6">
            <input
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
              inputMode="numeric"
              className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-center text-lg tracking-[0.5em] outline-none focus:border-blue-500"
              placeholder="000000"
            />
            <button type="button" onClick={verify} disabled={code.length !== 6} className="mt-4 h-12 w-full cursor-pointer rounded-xl bg-blue-600 font-semibold text-white disabled:opacity-50">
              完成验证
            </button>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {mode === 'register' ? (
              <label className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3">
                <ShieldCheck size={16} className="text-slate-400" />
                <input value={displayName} onChange={(event) => setDisplayName(event.target.value)} className="h-12 flex-1 bg-transparent text-sm outline-none" placeholder="姓名" />
              </label>
            ) : null}
            <label className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3">
              <Mail size={16} className="text-slate-400" />
              <input value={email} onChange={(event) => setEmail(event.target.value)} className="h-12 flex-1 bg-transparent text-sm outline-none" placeholder="手机号或邮箱" />
            </label>
            <label className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3">
              <LockKeyhole size={16} className="text-slate-400" />
              <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} className="h-12 flex-1 bg-transparent text-sm outline-none" placeholder="密码" />
            </label>
            {error ? <p className="text-xs text-rose-600">{error}</p> : null}
            <button type="button" onClick={mode === 'register' ? register : login} className="h-12 w-full cursor-pointer rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 font-semibold text-white shadow-lg shadow-blue-500/25">
              {mode === 'register' ? '注册并登录' : '登录系统'}
            </button>
            <button type="button" onClick={() => { setMode(mode === 'register' ? 'login' : 'register'); setError(''); }} className="w-full cursor-pointer text-center text-xs font-medium text-blue-600">
              {mode === 'register' ? '已有账号？返回登录' : '还没有账号？注册访客账号'}
            </button>
          </div>
        )}
      </div>

      <div className="flex items-center justify-center gap-2 text-xs text-blue-100">
        <ShieldCheck size={14} /> JWT · RBAC · MFA 安全保护
      </div>
    </div>
  );
}
