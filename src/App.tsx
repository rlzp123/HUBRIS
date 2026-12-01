import { lazy, Suspense, useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import {
  ArrowDownRight,
  ArrowUpRight,
  BriefcaseBusiness,
  Building2,
  ChartNoAxesCombined,
  BrainCircuit,
  CircleDollarSign,
  Headphones,
  LayoutDashboard,
  Medal,
  PhoneCall,
  Plus,
  RefreshCw,
  Settings,
  ShieldCheck,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import HubrisModules from './HubrisModules';
import AuthLayer, { AuthAccountButton, readStoredAuth } from './AuthLayer';
import type { AuthUser } from './AuthLayer';
import { loadCloudSave, migrateLegacySave, readAccountSave, saveCloudSave, writeAccountSave } from './AccountStorage';

const LazySecretLayer = lazy(() => import('./SecretLayer'));

type Asset = {
  symbol: string;
  name: string;
  price: number;
  history: number[];
};

type Lead = {
  name: string;
  profile: string;
  capital: number;
  trust: number;
  difficulty: number;
};

type Staff = {
  name: string;
  role: string;
  skill: number;
  salary: number;
};

type Save = {
  cash: number;
  reputation: number;
  xp: number;
  day: number;
  assets: Asset[];
  holdings: { symbol: string; qty: number; avg: number }[];
  staff: Staff[];
  leads: Lead[];
  clients: number;
  sales: number;
  commission: number;
  office: number;
  level: number;
};

const stockData: [string, string, number][] = [
  ['ATLS', 'Atlas Technologies', 124.5],
  ['NOVA', 'Nova Energy', 86.2],
  ['VTRX', 'Vertex Motors', 212.8],
  ['GLBX', 'Globex Systems', 54.75],
  ['AURE', 'Aurelius Luxury', 310.1],
  ['MRDN', 'Meridian Health', 72.35],
];

const stocks: Asset[] = stockData.map(([symbol, name, price]) => ({
  symbol,
  name,
  price,
  history: [0.92, 0.96, 0.94, 0.98, 0.97, 1.01, 1.02, 1].map((value) =>
    Number((price * value).toFixed(2)),
  ),
}));

const leadSeed: Lead[] = [
  { name: 'Marcos Almeida', profile: 'Conservador', capital: 4500, trust: 58, difficulty: 2 },
  { name: 'Beatriz Costa', profile: 'Iniciante', capital: 2200, trust: 72, difficulty: 1 },
  { name: 'Eduardo Martins', profile: 'Ambicioso', capital: 12500, trust: 42, difficulty: 3 },
  { name: 'Helena Duarte', profile: 'Experiente', capital: 18000, trust: 52, difficulty: 3 },
  { name: 'Rafael Nogueira', profile: 'Desconfiado', capital: 7000, trust: 35, difficulty: 4 },
];

const fresh = (): Save => ({
  cash: 12000,
  reputation: 55,
  xp: 0,
  day: 1,
  assets: stocks,
  holdings: [],
  staff: [],
  leads: leadSeed,
  clients: 0,
  sales: 0,
  commission: 0,
  office: 0,
  level: 0,
});

const fmt = (value: number) =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const levels = [
  'Corretor iniciante',
  'Corretor profissional',
  'Gerente de vendas',
  'Sócio da corretora',
  'Dono de uma grande corretora',
];

const offices = [
  'Mesa compartilhada',
  'Escritório compacto',
  'Andar corporativo',
  'Sede em Manhattan',
  'Torre financeira',
];

const navigation = [
  ['Escritório', LayoutDashboard],
  ['Mercado', ChartNoAxesCombined],
  ['Ligações', PhoneCall],
  ['Clientes', Users],
  ['Portfólio', BriefcaseBusiness],
  ['Funcionários', Users],
  ['Corretora', Building2],
  ['Ranking', Medal],
  ['Hubris Intelligence', BrainCircuit],
  ['Configurações', Settings],
] as const;

function IntroOverlay({ onSkip, leaving }: { onSkip: () => void; leaving: boolean }) {
  return (
    <div className={`intro-overlay${leaving ? ' is-exiting' : ''}`} aria-label="Abertura Hubris">
      <div className="intro-composition" aria-hidden="true">
        <div className="intro-word-reveal">
          <img src="/hubris-wordmark.png" alt="" className="intro-wordmark" />
        </div>
        <img src="/hubris-horses.png" alt="" className="intro-horses" />
      </div>
      <div className="intro-meta">
        <span>HUBRIS</span>
        <span>CORRETORA PRIVADA</span>
      </div>
      <button className="intro-skip" type="button" onClick={onSkip}>
        Pular abertura <span aria-hidden="true">↗</span>
      </button>
    </div>
  );
}

export default function App() {
  const [s, setS] = useState<Save>(() => {
    try {
      return {
        ...fresh(),
        ...JSON.parse(localStorage.getItem('hubris-save') || localStorage.getItem('ws-save') || '{}'),
      };
    } catch {
      return fresh();
    }
  });
  const [page, setPage] = useState('Escritório');
  const [idx, setIdx] = useState(0);
  const [qty, setQty] = useState(5);
  const [strategy, setStrategy] = useState('Transparência: explicar riscos');
  const [msg, setMsg] = useState('');
  const [showIntro, setShowIntro] = useState(() => {
    try {
      return sessionStorage.getItem('hubris-intro-seen') !== '1';
    } catch {
      return true;
    }
  });
  const [introLeaving, setIntroLeaving] = useState(false);
  const [authOpen, setAuthOpen] = useState(() => !readStoredAuth());
  const [authUser, setAuthUser] = useState<AuthUser | null>(() => readStoredAuth());
  const [guestMode, setGuestMode] = useState(false);

  const handleSession = (user: AuthUser | null) => {
    setAuthUser(user);
    if (user) {
      setGuestMode(false);
      setAuthOpen(false);
    } else {
      setGuestMode(false);
      setAuthOpen(true);
    }
  };

  const handleGuest = () => {
    setAuthUser(null);
    setGuestMode(true);
    setAuthOpen(false);
  };

  const finishIntro = () => {
    if (introLeaving) return;
    setIntroLeaving(true);
    window.setTimeout(() => {
      setShowIntro(false);
      try {
        sessionStorage.setItem('hubris-intro-seen', '1');
      } catch {
        // A abertura ainda pode ser encerrada quando o armazenamento está indisponível.
      }
    }, 620);
  };

  useEffect(() => {
    if (!showIntro) return;
    const timer = window.setTimeout(finishIntro, 2850);
    return () => window.clearTimeout(timer);
    // A duração da abertura é fixa; o callback é iniciado uma única vez por montagem.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showIntro]);

  useEffect(() => {
    localStorage.setItem('hubris-save', JSON.stringify(s));
    if (!authUser) return;
    const save = s as unknown as Record<string, unknown>;
    writeAccountSave(authUser.id, save);
    const timer = window.setTimeout(() => {
      void saveCloudSave(authUser.id, save);
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [s, authUser?.id]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setS((value) => ({
        ...value,
        assets: value.assets.map((asset) => {
          const nextPrice = Math.max(2, asset.price + (Math.random() - 0.48) * asset.price * 0.012);
          const rounded = Number(nextPrice.toFixed(2));
          return { ...asset, price: rounded, history: [...asset.history.slice(-19), rounded] };
        }),
      }));
    }, 7000);
    return () => window.clearInterval(id);
  }, []);

  const asset = s.assets[idx] ?? s.assets[0];
  const position = s.holdings.find((holding) => holding.symbol === asset.symbol);
  const portfolio = s.holdings.reduce(
    (total, holding) =>
      total + holding.qty * (s.assets.find((item) => item.symbol === holding.symbol)?.price || holding.avg),
    0,
  );
  const equity = s.cash + portfolio;
  const teamIncome = s.staff.reduce((total, member) => total + member.skill * 35, 0);
  const note = (value: string) => setMsg(value);

  const buySell = (buy: boolean) => {
    if (!Number.isInteger(qty) || qty < 1) return note('Informe uma quantidade válida.');

    if (buy) {
      const total = asset.price * qty;
      if (total > s.cash) return note('Saldo insuficiente.');
      setS((value) => ({
        ...value,
        cash: value.cash - total,
        holdings: position
          ? value.holdings.map((holding) =>
              holding.symbol === asset.symbol
                ? {
                    ...holding,
                    avg: (holding.avg * holding.qty + asset.price * qty) / (holding.qty + qty),
                    qty: holding.qty + qty,
                  }
                : holding,
            )
          : [...value.holdings, { symbol: asset.symbol, qty, avg: asset.price }],
        xp: value.xp + 2,
      }));
      note('Compra simulada executada.');
    } else {
      if (!position || qty > position.qty) return note('Quantidade indisponível para venda.');
      setS((value) => ({
        ...value,
        cash: value.cash + asset.price * qty,
        holdings: value.holdings
          .map((holding) =>
            holding.symbol === asset.symbol ? { ...holding, qty: holding.qty - qty } : holding,
          )
          .filter((holding) => holding.qty > 0),
        xp: value.xp + 2,
      }));
      note('Venda simulada executada.');
    }
  };

  const call = () => {
    const lead = s.leads[0];
    if (!lead) return note('Sem leads. Avance o dia para receber novos contatos.');

    const bonus = strategy.startsWith('Transparência')
      ? 18
      : strategy.startsWith('Crescimento')
        ? 8
        : -12;
    const chance = Math.max(8, Math.min(92, lead.trust + bonus - lead.difficulty * 8 + s.reputation * 0.12));

    if (Math.random() * 100 < chance) {
      const amount = Math.round(lead.capital * (0.55 + Math.random() * 0.35));
      const fee = Math.round(amount * 0.06);
      setS((value) => ({
        ...value,
        cash: value.cash + fee,
        commission: value.commission + fee,
        clients: value.clients + 1,
        sales: value.sales + amount,
        xp: value.xp + 35,
        reputation: Math.min(100, value.reputation + (bonus > 10 ? 4 : 1)),
        leads: [
          ...value.leads.slice(1),
          { ...lead, trust: Math.min(95, lead.trust + 7) },
        ],
      }));
      note(`Venda fechada! Comissão: ${fmt(fee)}`);
    } else {
      setS((value) => ({
        ...value,
        reputation: Math.max(0, value.reputation - 2),
        leads: [
          ...value.leads.slice(1),
          { ...lead, trust: Math.max(10, lead.trust - 7) },
        ],
      }));
      note('O cliente não fechou negócio.');
    }
  };

  const nextDay = () => {
    const cost = s.staff.reduce((total, member) => total + member.salary, 0) + 500 + s.office * 850;
    setS((value) => ({
      ...value,
      day: value.day + 1,
      cash: value.cash - cost + teamIncome,
      leads: [
        ...value.leads,
        ...leadSeed.slice(0, 2).map((lead, index) => ({
          ...lead,
          name: ['Lucas Ferreira', 'Camila Ribeiro'][index] + ' · novo lead',
        })),
      ].slice(0, 8),
    }));
    note(`Novo dia iniciado. Despesas: ${fmt(cost)}; receita da equipe: ${fmt(teamIncome)}.`);
  };

  const hire = () => {
    if (s.cash < 2500) return note('Saldo insuficiente.');
    const member: Staff = {
      name: ['Ana Ribeiro', 'Pedro Santos', 'Julia Mendes', 'Caio Lima'][s.staff.length % 4],
      role: s.staff.length % 2 ? 'Analista' : 'Corretor',
      skill: 55 + s.staff.length * 5,
      salary: 650,
    };
    setS((value) => ({
      ...value,
      cash: value.cash - 2500,
      staff: [...value.staff, member],
      xp: value.xp + 15,
    }));
    note(`${member.name} contratado.`);
  };

  const expand = () => {
    const cost = 8000 * (s.office + 1);
    if (s.office === 4 || s.cash < cost) {
      return note(s.office === 4 ? 'Sede máxima alcançada.' : 'Saldo insuficiente.');
    }
    setS((value) => ({
      ...value,
      cash: value.cash - cost,
      office: value.office + 1,
      xp: value.xp + 60,
      reputation: Math.min(100, value.reputation + 3),
    }));
    note('Escritório expandido.');
  };

  useEffect(() => {
    const level = Math.min(4, Math.floor(s.xp / 150));
    if (level > s.level) setS((value) => ({ ...value, level }));
  }, [s.xp, s.level]);

  const stat = (title: string, value: string, detail: string, Icon: typeof CircleDollarSign) => (
    <article className="stat">
      <div className="stat-label">
        <span>{title}</span>
        <Icon size={16} strokeWidth={1.6} aria-hidden="true" />
      </div>
      <strong>{value}</strong>
      <small>{detail}</small>
    </article>
  );

  const chart = (data: number[]) => (
    <div className="chart">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data.map((price, index) => ({ index, price }))}>
          <CartesianGrid stroke="#29282B" vertical={false} strokeDasharray="2 6" />
          <Tooltip
            contentStyle={{
              background: '#111114',
              border: '1px solid rgba(201, 168, 76, 0.28)',
              borderRadius: 2,
              color: '#F4F3EF',
              fontFamily: 'inherit',
              fontSize: 12,
            }}
            formatter={(value: number) => [fmt(value), 'Preço']}
            labelFormatter={() => ''}
          />
          <Area
            dataKey="price"
            stroke="#C9A84C"
            strokeWidth={1.8}
            fill="#C9A84C"
            fillOpacity={0.08}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );

  useEffect(() => {
    if (!authUser) return;
    let active = true;
    const applySave = (loaded: Record<string, unknown> | null) => {
      if (!active || !loaded) {
        const legacy = migrateLegacySave(authUser.id);
        if (active && legacy) setS((value) => ({ ...value, ...legacy } as Save));
        return;
      }
      setS((value) => ({ ...value, ...loaded } as Save));
    };

    const accountSave = readAccountSave(authUser.id);
    if (accountSave) applySave(accountSave);
    else {
      void loadCloudSave(authUser.id).then(applySave);
    }

    return () => { active = false; };
  }, [authUser?.id]);

  return (
    <>
      {showIntro && <IntroOverlay onSkip={finishIntro} leaving={introLeaving} />}
      <AuthLayer
        open={authOpen}
        onClose={() => {
          if (!authUser && !guestMode) setAuthOpen(true);
          else setAuthOpen(false);
        }}
        onSession={handleSession}
        onGuest={handleGuest}
        user={authUser}
      />
      {(authUser || guestMode) && (
      <div className={`site-shell${showIntro ? ' intro-pending' : ''}${guestMode ? ' guest-mode' : ''}`}>
        <a className="skip-link" href="#main-content">Ir para o conteúdo</a>
        {authUser && <Suspense fallback={null}><LazySecretLayer equity={equity} /></Suspense>}

        <header className="topbar">
          <div className="brand-lockup" aria-label="Hubris">
            <span className="brand-word">HUBRIS</span>
            <span className="brand-registered">®</span>
            <img src="/hubris-horses.png" alt="Três cavalos em movimento" className="brand-horses" />
          </div>
          <div className="topbar-meta">
            <span className="market-status"><i /> MERCADO SIMULADO</span>
            <span className="topbar-divider" />
            <AuthAccountButton user={authUser} onOpen={() => setAuthOpen(true)} />
            <span className="cash"><Wallet size={15} strokeWidth={1.7} />{fmt(s.cash)}</span>
          </div>
        </header>

        {guestMode && (
          <div className="guest-banner" role="status">
            <span><b>MODO CONVIDADO</b> · Recursos e ações desativados</span>
            <button type="button" onClick={() => setAuthOpen(true)}>Entrar na conta</button>
          </div>
        )}

        <div className="app">
          <aside>
            <div className="user">
              <span className="user-initials">RL</span>
              <span className="user-details">Ryan Luca<small>{levels[s.level]}</small></span>
            </div>
            <nav aria-label="Navegação principal">
              {navigation.map(([name, Icon]) => (
                <button
                  key={name}
                  className={page === name ? 'active' : ''}
                  onClick={() => setPage(name)}
                  type="button"
                  aria-current={page === name ? 'page' : undefined}
                >
                  <Icon size={16} strokeWidth={1.65} />
                  {name}
                </button>
              ))}
            </nav>
            <div className="sidefoot">
              <span>HUBRIS / 01</span>
              <small>Modo local · v1.0</small>
            </div>
          </aside>

          <main id="main-content" inert={guestMode ? true : undefined}>
            <header className="page-heading">
              <div>
                <small>CARREIRA / DIA {s.day}</small>
                <h1>{page}</h1>
              </div>
              <span className="page-index">{String(navigation.findIndex(([name]) => name === page) + 1).padStart(2, '0')} / 10</span>
            </header>

            {msg && (
              <button className="notice" onClick={() => setMsg('')} type="button" aria-label="Dispensar aviso">
                <span>{msg}</span>
                <span aria-hidden="true">×</span>
              </button>
            )}

            {page === 'Escritório' && (
              <>
                <section className="hero">
                  <div className="hero-copy">
                    <small>SEU PRIMEIRO DIA / 01</small>
                    <h2>O mercado não espera por ninguém.</h2>
                    <p>
                      Construa sua carteira de clientes, negocie ativos e transforme sua mesa em uma
                      operação de referência.
                    </p>
                    <button className="gold" onClick={() => setPage('Ligações')} type="button">
                      Iniciar prospecção <span aria-hidden="true">↗</span>
                    </button>
                  </div>
                  <div className="hero-visual" aria-label="Identidade Hubris com três cavalos em disparada">
                    <img className="hero-art" src="/hubris-lockup.png" alt="HUBRIS com três cavalos em disparada" />
                    <span className="hero-visual-caption">AMBITION / DISCIPLINE / PRECISION</span>
                  </div>
                </section>

                <div className="stats">
                  {stat('Patrimônio total', fmt(equity), 'Saldo + valor do portfólio', CircleDollarSign)}
                  {stat('Comissões', fmt(s.commission), 'Acumulado', TrendingUp)}
                  {stat('Clientes', String(s.clients), 'Vendas fechadas', Users)}
                  {stat('Reputação', `${s.reputation}/100`, 'Confiança do mercado', ShieldCheck)}
                </div>

                <div className="section-heading">
                  <div>
                    <small>LEITURA DE MERCADO</small>
                    <h2>Performance</h2>
                  </div>
                  <span>ATIVO EM DESTAQUE</span>
                </div>
                <div className="panel market-panel">
                  <div className="panel-title-row">
                    <div>
                      <b>{asset.name}</b>
                      <small>{asset.symbol} · preço simulado</small>
                    </div>
                    <strong>{fmt(asset.price)}</strong>
                  </div>
                  {chart(asset.history)}
                </div>
                <div className="actions">
                  <button onClick={() => setPage('Mercado')} type="button">
                    <TrendingUp size={16} /> Negociar ativos
                  </button>
                  <button onClick={nextDay} type="button">
                    <RefreshCw size={16} /> Encerrar expediente
                  </button>
                </div>
              </>
            )}

            {page === 'Mercado' && (
              <>
                <div className="section-heading">
                  <div>
                    <small>NEGOCIAÇÃO / 02</small>
                    <h2>Ativos disponíveis</h2>
                  </div>
                  <span>COTAÇÕES DINÂMICAS</span>
                </div>
                <div className="columns">
                  <div className="panel asset-list">
                    {s.assets.map((item, index) => (
                      <button
                        className={`asset${idx === index ? ' selected' : ''}`}
                        onClick={() => setIdx(index)}
                        key={item.symbol}
                        type="button"
                      >
                        <b>{item.symbol}</b>
                        <span>{item.name}</span>
                        <strong>{fmt(item.price)}</strong>
                      </button>
                    ))}
                  </div>
                  <div className="panel trade-panel">
                    <small>{asset.symbol} / POSIÇÃO DE MERCADO</small>
                    <h2>{asset.name}</h2>
                    <h3>{fmt(asset.price)}</h3>
                    {chart(asset.history)}
                    <label htmlFor="quantity">Quantidade de ações</label>
                    <input
                      id="quantity"
                      type="number"
                      min="1"
                      step="1"
                      value={qty}
                      onChange={(event) => setQty(Math.max(1, Math.floor(Number(event.target.value) || 1)))}
                    />
                    <p>Valor estimado <b>{fmt(asset.price * qty)}</b></p>
                    <div className="actions">
                      <button className="buy" onClick={() => buySell(true)} type="button">
                        <ArrowUpRight size={16} /> Comprar
                      </button>
                      <button className="sell" onClick={() => buySell(false)} type="button">
                        <ArrowDownRight size={16} /> Vender
                      </button>
                    </div>
                    <small>Simulação fictícia. Nenhum ativo real é negociado.</small>
                  </div>
                </div>
              </>
            )}

            {page === 'Ligações' && (
              <>
                <div className="section-heading">
                  <div>
                    <small>PROSPECÇÃO / 03</small>
                    <h2>Central de relacionamento</h2>
                  </div>
                  <span>{s.leads.length} LEADS NA FILA</span>
                </div>
                <div className="columns">
                  <div className="panel call-panel">
                    <Headphones size={22} strokeWidth={1.5} />
                    <small>CLIENTE DA VEZ</small>
                    <h2>{s.leads[0]?.name || 'Sem leads disponíveis'}</h2>
                    <p>{s.leads[0]?.profile || 'Avance o dia para receber novos contatos.'}</p>
                    <h3>{fmt(s.leads[0]?.capital || 0)}</h3>
                    <div className="trust-row">
                      <span>Confiança</span>
                      <b>{s.leads[0]?.trust || 0}/100</b>
                    </div>
                    <div className="bar"><i style={{ width: `${s.leads[0]?.trust || 0}%` }} /></div>
                    <label htmlFor="strategy">Estratégia de abordagem</label>
                    <select id="strategy" value={strategy} onChange={(event) => setStrategy(event.target.value)}>
                      <option>Transparência: explicar riscos</option>
                      <option>Crescimento: apresentar potencial</option>
                      <option>Pressão: criar urgência</option>
                    </select>
                    <p className="muted-copy">A abordagem escolhida altera a chance de fechar negócio e a reputação.</p>
                    <button className="gold" onClick={call} disabled={!s.leads.length} type="button">
                      <PhoneCall size={16} /> Ligar para cliente
                    </button>
                  </div>
                  <div className="panel guide-panel">
                    <small>NOTAS DE NEGOCIAÇÃO</small>
                    <h2>Uma boa venda começa com confiança.</h2>
                    <p>
                      Cada cliente possui um perfil, capital disponível e nível de confiança próprios.
                      Uma venda concluída gera comissão virtual e experiência.
                    </p>
                    <div className="guide-rule"><span>COMISSÃO PADRÃO</span><b>6%</b></div>
                    <div className="guide-rule"><span>REPUTAÇÃO</span><b>0—100</b></div>
                    <div className="guide-rule"><span>EXPERIÊNCIA</span><b>+35 XP</b></div>
                  </div>
                </div>
              </>
            )}

            {page === 'Clientes' && (
              <>
                <div className="section-heading">
                  <div><small>RELACIONAMENTO / 04</small><h2>Carteira de clientes</h2></div>
                  <span>{s.leads.length} CONTATOS</span>
                </div>
                <div className="panel">
                  {s.leads.length ? s.leads.map((lead) => (
                    <div className="line" key={`${lead.name}-${lead.capital}`}>
                      <div><b>{lead.name}</b><small>{lead.profile} · confiança {lead.trust}/100</small></div>
                      <b>{fmt(lead.capital)}</b>
                      <button onClick={() => setPage('Ligações')} type="button">Ligar</button>
                    </div>
                  )) : <p>Não há contatos disponíveis. Avance o dia para receber novos leads.</p>}
                </div>
              </>
            )}

            {page === 'Portfólio' && (
              <>
                <div className="section-heading">
                  <div><small>INVESTIMENTOS / 05</small><h2>Posições abertas</h2></div>
                  <span>{s.holdings.length} ATIVOS</span>
                </div>
                <div className="panel">
                  <div className="portfolio-summary">
                    <div><small>VALOR ATUAL</small><strong>{fmt(portfolio)}</strong></div>
                    <div><small>RESULTADO NÃO REALIZADO</small><strong>{fmt(portfolio - s.holdings.reduce((total, holding) => total + holding.qty * holding.avg, 0))}</strong></div>
                  </div>
                  {s.holdings.length ? s.holdings.map((holding) => (
                    <div className="line" key={holding.symbol}>
                      <div><b>{holding.symbol}</b><small>{holding.qty} ações · preço médio {fmt(holding.avg)}</small></div>
                      <b>{fmt(holding.qty * (s.assets.find((item) => item.symbol === holding.symbol)?.price || holding.avg))}</b>
                    </div>
                  )) : <p>Ainda não há ações. Visite o Mercado para montar sua carteira.</p>}
                </div>
              </>
            )}

            {page === 'Funcionários' && (
              <>
                <div className="section-heading section-heading-action">
                  <div><small>GESTÃO DE PESSOAS / 06</small><h2>Equipe da corretora</h2></div>
                  <button className="gold" onClick={hire} type="button"><Plus size={16} /> Contratar · {fmt(2500)}</button>
                </div>
                <div className="panel">
                  <div className="team-summary"><small>RECEITA DIÁRIA ESTIMADA</small><strong>{fmt(teamIncome)}</strong></div>
                  {s.staff.length ? s.staff.map((member, index) => (
                    <div className="line" key={`${member.name}-${index}`}>
                      <div><b>{member.name}</b><small>{member.role} · habilidade {member.skill}/100</small></div>
                      <b>Salário {fmt(member.salary)}/dia</b>
                    </div>
                  )) : <p>Equipe vazia. Contrate profissionais para gerar receita diária.</p>}
                </div>
              </>
            )}

            {page === 'Corretora' && (
              <>
                <div className="section-heading">
                  <div><small>EXPANSÃO / 07</small><h2>Estrutura da empresa</h2></div>
                  <span>NÍVEL {s.office + 1} / 05</span>
                </div>
                <div className="columns">
                  <div className="panel office-panel">
                    <Building2 size={25} strokeWidth={1.5} />
                    <small>SEDE ATUAL</small>
                    <h2>{offices[s.office]}</h2>
                    <p>Nível {s.office + 1}/5</p>
                    <button className="gold" onClick={expand} disabled={s.office === 4} type="button">
                      Expandir · {fmt(8000 * (s.office + 1))}
                    </button>
                  </div>
                  <div className="panel progress-panel">
                    <small>PROGRESSÃO DE CARREIRA</small>
                    <h2>{levels[s.level]}</h2>
                    <p>XP: {s.xp} · {s.xp % 150}/150 para promoção</p>
                    <div className="bar"><i style={{ width: `${(s.xp % 150) / 150 * 100}%` }} /></div>
                    <div className="guide-rule"><span>REPUTAÇÃO</span><b>{s.reputation}/100</b></div>
                    <div className="guide-rule"><span>VENDAS ACUMULADAS</span><b>{fmt(s.sales)}</b></div>
                    <div className="guide-rule"><span>VALOR ESTIMADO</span><b>{fmt(equity + s.sales * 0.15 + s.staff.length * 1500)}</b></div>
                    <button onClick={nextDay} type="button">Avançar dia / pagar despesas</button>
                  </div>
                </div>
              </>
            )}

            {page === 'Ranking' && (
              <>
                <div className="section-heading">
                  <div><small>DESEMPENHO / 08</small><h2>Ranking local</h2></div>
                  <span>SIMULAÇÃO</span>
                </div>
                <div className="panel">
                  {[{ name: 'Ryan Luca (você)', score: equity + s.xp * 10 }, ...['Victoria Hayes', 'James Cooper', 'Olivia Bennett', 'Noah Williams'].map((name, index) => ({ name, score: [38200, 29750, 21400, 16800][index] }))]
                    .sort((left, right) => right.score - left.score)
                    .map((item, index) => (
                      <div className="line ranking-line" key={item.name}>
                        <b><span>#{String(index + 1).padStart(2, '0')}</span>{item.name}</b>
                        <strong>{fmt(item.score)}</strong>
                      </div>
                    ))}
                  <small className="panel-footnote">Concorrentes fictícios; não é um ranking online.</small>
                </div>
              </>
            )}

            {page === 'Hubris Intelligence' && (
              <HubrisModules s={s} />
            )}

            {page === 'Configurações' && (
              <>
                <div className="section-heading">
                  <div><small>PREFERÊNCIAS / 10</small><h2>Dados e preferências</h2></div>
                  <span>ARMAZENAMENTO LOCAL</span>
                </div>
                <div className="panel settings-panel">
                  <div className="line"><div><b>Salvamento automático</b><small>Este navegador · localStorage</small></div><b className="status-active">Ativo</b></div>
                  <div className="line">
                    <div><b>Exportar progresso</b><small>Baixar uma cópia em JSON</small></div>
                    <button onClick={() => {
                      const url = URL.createObjectURL(new Blob([JSON.stringify(s, null, 2)], { type: 'application/json' }));
                      const link = document.createElement('a');
                      link.href = url;
                      link.download = 'hubris-save.json';
                      link.click();
                      URL.revokeObjectURL(url);
                    }} type="button">Exportar</button>
                  </div>
                  <div className="line">
                    <div><b>Reiniciar carreira</b><small>Apaga o progresso local salvo</small></div>
                    <button onClick={() => { if (window.confirm('Reiniciar todo o progresso?')) setS(fresh()); }} type="button">Reiniciar</button>
                  </div>
                  <p>Supabase não está conectado nesta versão. O modo local funciona sem conta.</p>
                </div>
              </>
            )}
            <footer>
              <b>HUBRIS</b>
              <span>Jogo fictício. Sem dinheiro real.</span>
              <span>© {new Date().getFullYear()} / HUBRIS</span>
            </footer>
          </main>
        </div>
      </div>
      )}
    </>
  );
}
