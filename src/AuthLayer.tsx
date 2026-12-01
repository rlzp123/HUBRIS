import { useEffect, useState } from 'react';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Check, Eye, EyeOff, LogIn, LogOut, ShieldCheck, UserRound } from 'lucide-react';

export type AuthUser = { id: string; name: string; email: string; provider: 'local' | 'supabase' };
type LocalAccount = AuthUser & { passwordHash: string };

const accountsKey = 'hubris-auth-accounts';
const sessionKey = 'hubris-auth-session';

const readAccounts = (): LocalAccount[] => {
  try { return JSON.parse(localStorage.getItem(accountsKey) || '[]'); } catch { return []; }
};

const passwordHash = async (password: string) => {
  const bytes = new TextEncoder().encode(password);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest)).map(value => value.toString(16).padStart(2, '0')).join('');
};

const passwordStrength = (value: string) => {
  let score = 0;
  if (value.length >= 6) score++;
  if (value.length >= 10) score++;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score++;
  if (/\d/.test(value)) score++;
  if (/[^A-Za-z0-9]/.test(value)) score++;
  return score;
};

const validEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const supabase: SupabaseClient | null = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export default function AuthLayer({ open, onClose, onSession, onGuest, user }: {
  open: boolean;
  onClose: () => void;
  onSession: (user: AuthUser | null) => void;
  onGuest: () => void;
  user: AuthUser | null;
}) {
  const [mode, setMode] = useState<'login' | 'register' | 'recover'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [success, setSuccess] = useState('');
  const [profileName, setProfileName] = useState(user?.name || '');
  const [editingProfile, setEditingProfile] = useState(false);

  useEffect(() => {
    if (!open) return;
    setMessage('');
  }, [open]);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      const session = data.session;
      if (!session?.user) return;
      const current: AuthUser = {
        id: session.user.id,
        name: String(session.user.user_metadata?.name || session.user.email || 'Usuário'),
        email: session.user.email || '',
        provider: 'supabase',
      };
      localStorage.setItem(sessionKey, JSON.stringify(current));
      onSession(current);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) return;
      const current: AuthUser = {
        id: session.user.id,
        name: String(session.user.user_metadata?.name || session.user.email || 'Usuário'),
        email: session.user.email || '',
        provider: 'supabase',
      };
      localStorage.setItem(sessionKey, JSON.stringify(current));
      onSession(current);
    });
    return () => data.subscription.unsubscribe();
  }, [onSession]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    setProfileName(user?.name || '');
  }, [user]);

  if (!open) return null;

  const storeSession = (user: AuthUser, persistent: boolean) => {
    localStorage.removeItem(sessionKey);
    sessionStorage.removeItem(sessionKey);
    if (persistent) localStorage.setItem(sessionKey, JSON.stringify(user));
    else sessionStorage.setItem(sessionKey, JSON.stringify(user));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessage('');
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      setMessage('Informe o e-mail.');
      return;
    }
    if (!password && mode !== 'recover') {
      setMessage('Informe a senha.');
      return;
    }
    if (mode === 'recover' && password && password.length < 6) {
      setMessage('A nova senha deve ter pelo menos 6 caracteres.');
      return;
    }
    if (mode === 'recover' && password !== confirmPassword) {
      setMessage('As senhas não conferem.');
      return;
    }
    if (mode === 'register' && (!name.trim() || name.trim().length < 2)) {
      setMessage('Preencha o nome completo.');
      return;
    }
    if (!validEmail(cleanEmail)) {
      setMessage('Informe um e-mail válido.');
      return;
    }
    if (mode === 'register' && password && password.length < 6) {
      setMessage('A senha deve ter pelo menos 6 caracteres.');
      return;
    }
    if (mode === 'register' && password !== confirmPassword) {
      setMessage('As senhas não conferem.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'recover') {
        if (supabase) {
          const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, { redirectTo: window.location.origin });
          if (error) throw error;
          setSuccess('Enviamos instruções de recuperação ao seu e-mail.');
          setPassword('');
          setConfirmPassword('');
          setMode('login');
          return;
        }
        const accounts = readAccounts();
        const index = accounts.findIndex(account => account.email === cleanEmail);
        if (index < 0) {
          setMessage('Não existe uma conta local com este e-mail.');
          return;
        }
        if (password.length < 6) {
          setMessage('A nova senha deve ter pelo menos 6 caracteres.');
          return;
        }
        if (password !== confirmPassword) {
          setMessage('As senhas não conferem.');
          return;
        }
        const hash = await passwordHash(password);
        accounts[index] = { ...accounts[index], passwordHash: hash };
        localStorage.setItem(accountsKey, JSON.stringify(accounts));
        setSuccess('Senha redefinida com sucesso.');
        setPassword('');
        setConfirmPassword('');
        setMode('login');
        return;
      }
      if (supabase) {
        if (mode === 'register') {
          const { data, error } = await supabase.auth.signUp({
            email: cleanEmail,
            password,
            options: { data: { name: name.trim() } },
          });
          if (error) throw error;
          if (!data.user) throw new Error('Não foi possível criar a conta.');
          const user: AuthUser = { id: data.user.id, name: name.trim(), email: cleanEmail, provider: 'supabase' };
          storeSession(user, remember);
          onSession(user);
          onClose();
          return;
        }

        const { data, error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
        if (error) throw error;
        if (!data.user) throw new Error('Login não confirmado.');
        const user: AuthUser = {
          id: data.user.id,
          name: String(data.user.user_metadata?.name || cleanEmail),
          email: cleanEmail,
          provider: 'supabase',
        };
        storeSession(user, remember);
        onSession(user);
        onClose();
        return;
      }

      const accounts = readAccounts();
      const hash = await passwordHash(password);
      if (mode === 'register') {
        if (accounts.some(account => account.email === cleanEmail)) {
          setMessage('Já existe uma conta com este e-mail.');
          return;
        }
        const user: LocalAccount = {
          id: crypto.randomUUID(),
          name: name.trim(),
          email: cleanEmail,
          provider: 'local',
          passwordHash: hash,
        };
        localStorage.setItem(accountsKey, JSON.stringify([...accounts, user]));
        const session: AuthUser = { id: user.id, name: user.name, email: user.email, provider: 'local' };
        storeSession(session, remember);
        onSession(session);
        onClose();
        return;
      }

      const account = accounts.find(item => item.email === cleanEmail && item.passwordHash === hash);
      if (!account) {
        setMessage('E-mail ou senha incorretos.');
        return;
      }
      const session: AuthUser = { id: account.id, name: account.name, email: account.email, provider: 'local' };
      storeSession(session, remember);
      onSession(session);
      onClose();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Não foi possível concluir a autenticação.');
    } finally {
      setBusy(false);
    }
  };

  const continueGuest = () => {
    localStorage.removeItem(sessionKey);
    sessionStorage.removeItem(sessionKey);
    onSession(null);
    onGuest();
    onClose();
  };

  const logout = async () => {
    if (supabase) await supabase.auth.signOut();
    localStorage.removeItem(sessionKey);
    sessionStorage.removeItem(sessionKey);
    onSession(null);
  };

  const saveProfile = async () => {
    if (!user || profileName.trim().length < 2) {
      setMessage('Informe um nome válido.');
      return;
    }
    setBusy(true);
    try {
      const updated = { ...user, name: profileName.trim() };
      if (supabase && user.provider === 'supabase') {
        const { error } = await supabase.auth.updateUser({ data: { name: updated.name } });
        if (error) throw error;
      } else {
        const accounts = readAccounts().map(account => account.id === user.id ? { ...account, name: updated.name } : account);
        localStorage.setItem(accountsKey, JSON.stringify(accounts));
      }
      storeSession(updated, true);
      onSession(updated);
      setEditingProfile(false);
      setSuccess('Perfil atualizado.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Não foi possível atualizar o perfil.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-overlay" role="dialog" aria-modal="true" aria-label="Acesso ao Hubris">
      <button className="auth-backdrop" type="button" aria-label="Fechar login" onClick={onClose} />
      <section className="auth-card">
        <header className="auth-header">
          <div>
            <small>HUBRIS / ACESSO</small>
            <h2>{mode === 'login' ? 'Entrar na conta' : mode === 'register' ? 'Criar conta' : 'Recuperar conta'}</h2>
          </div>
          <button type="button" className="auth-close" onClick={onClose} aria-label="Fechar">×</button>
        </header>

        {!user && (
          <div className="auth-mode">
            <button type="button" className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>Entrar</button>
            <button type="button" className={mode === 'register' ? 'active' : ''} onClick={() => setMode('register')}>Cadastrar</button>
          </div>
        )}

        {user ? (
          <div className="auth-account-state">
            <div className="auth-avatar"><UserRound size={22} /></div>
            <small>CONTA CONECTADA</small>
            {editingProfile ? (
              <div className="auth-profile-edit">
                <label>Nome de exibição<input value={profileName} onChange={event => setProfileName(event.target.value)} /></label>
                {message && <p className="auth-message" role="alert">{message}</p>}
                {success && <p className="auth-success" role="status"><Check size={14} />{success}</p>}
                <button className="gold auth-submit" type="button" onClick={saveProfile} disabled={busy}>{busy ? 'Salvando...' : 'Salvar perfil'}</button>
                <button className="auth-secondary" type="button" onClick={() => { setEditingProfile(false); setMessage(''); setProfileName(user.name); }}>Cancelar</button>
              </div>
            ) : (
              <><h3>{user.name}</h3><p>{user.email}</p><button className="auth-secondary auth-profile-button" type="button" onClick={() => setEditingProfile(true)}>Editar perfil</button></>
            )}
            <button className="gold auth-submit" type="button" onClick={logout}><LogOut size={16} />Sair da conta</button>
          </div>
        ) : (
          <form className="auth-form" onSubmit={submit}>
            {mode === 'register' && (
              <label>Nome completo<input value={name} onChange={event => setName(event.target.value)} autoComplete="name" placeholder="Seu nome" /></label>
            )}
            <label>E-mail<input type="email" value={email} onChange={event => setEmail(event.target.value)} autoComplete="email" placeholder="nome@email.com" /></label>
            {(mode !== 'recover' || !supabase) && (
              <label>Senha
              <div className="password-field">
                <input type={showPassword ? 'text' : 'password'} value={password} onChange={event => setPassword(event.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder="Mínimo 6 caracteres" />
                <button type="button" className="password-toggle" onClick={() => setShowPassword(prev => !prev)} aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}>
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              </label>
            )}
            {(mode === 'register' || (mode === 'recover' && !supabase)) && (
              <label>{mode === 'recover' ? 'Nova senha' : 'Confirmar senha'}
                <div className="password-field">
                  <input type={showPassword ? 'text' : 'password'} value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} autoComplete="new-password" placeholder="Repita a senha" />
                </div>
              </label>
            )}
            {mode !== 'recover' && password && (
              <div className="auth-strength" aria-label={`Força da senha: ${passwordStrength(password)}/5`}>
                {Array.from({ length: 5 }).map((_, index) => <i key={index} className={index < passwordStrength(password) ? 'active' : ''} />)}
                <span>{passwordStrength(password) < 2 ? 'Fraca' : passwordStrength(password) < 4 ? 'Boa' : 'Forte'}</span>
              </div>
            )}
            {message && <p className="auth-message" role="alert">{message}</p>}
            {success && <p className="auth-success" role="status"><Check size={14} />{success}</p>}
            <button className="gold auth-submit" type="submit" disabled={busy}>
              {busy ? 'Processando...' : <><LogIn size={16} />{mode === 'login' ? 'Entrar' : mode === 'register' ? 'Criar conta' : supabase ? 'Enviar recuperação' : 'Redefinir senha'}</>}
            </button>
            {mode === 'login' && (
              <div className="auth-options">
                <label><input type="checkbox" checked={remember} onChange={event => setRemember(event.target.checked)} /> Manter conectado</label>
                <button type="button" onClick={() => { setMode('recover'); setMessage(''); setSuccess(''); }}>Esqueci minha senha</button>
              </div>
            )}
          </form>
        )}

        {user && editingProfile && (
          <div className="auth-profile-editor">
            <h3>Editar perfil</h3>
            <label>Nome
              <input value={profileName} onChange={event => setProfileName(event.target.value)} placeholder="Seu nome completo" />
            </label>
            {message && <p className="auth-message" role="alert">{message}</p>}
            {success && <p className="auth-success" role="status"><Check size={14} />{success}</p>}
            <div className="auth-editor-actions">
              <button className="gold auth-submit" type="button" onClick={saveProfile} disabled={busy}>
                {busy ? 'Salvando...' : <><Check size={16} />Salvar alterações</>}
              </button>
              <button type="button" className="auth-cancel" onClick={() => setEditingProfile(false)}>Cancelar</button>
            </div>
          </div>
        )}

        <div className="auth-foot">
          <span><ShieldCheck size={14} />{supabase ? 'Modo seguro Supabase' : 'Conta local segura neste dispositivo'}</span>
          <button type="button" onClick={continueGuest}>Continuar como visitante</button>
        </div>
      </section>
    </div>
  );
}

export function readStoredAuth(): AuthUser | null {
  try {
    const stored = localStorage.getItem(sessionKey) || sessionStorage.getItem(sessionKey);
    return stored ? JSON.parse(stored) : null;
  } catch { return null; }
}

export function clearStoredAuth() {
  localStorage.removeItem(sessionKey);
  sessionStorage.removeItem(sessionKey);
}

export function AuthAccountButton({ user, onOpen }: { user: AuthUser | null; onOpen: () => void }) {
  return (
    <button type="button" className="auth-account-button" onClick={onOpen}>
      {user ? <UserRound size={15} /> : <LogIn size={15} />}
      <span>{user ? user.name : 'Entrar'}</span>
      {user && <LogOut size={13} />}
    </button>
  );
}
