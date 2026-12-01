import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import axios from "axios";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from "recharts";
import { NavLink, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import {
  Bell,
  ChevronDown,
  CircleHelp,
  Command,
  CreditCard,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Package,
  Plus,
  Search,
  Settings2,
  ShoppingCart,
  Users,
  X,
} from "lucide-react";

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL ?? "/api" });

interface User { id: string; name: string; email: string }
interface Customer { id: string; name: string; email?: string | null; phone?: string | null; document?: string | null }
interface Product { id: string; name: string; description?: string | null; price: number | string; stock: number }
interface OrderItem { productId: string; quantity: number; price: number | string; product?: Product }
interface Order { id: string; customerId: string; total: number | string; status: string; createdAt: string; customer?: Customer; items: OrderItem[] }
interface Transaction { id: string; type: "INCOME" | "EXPENSE"; amount: number | string; description: string; createdAt: string }
interface Dashboard {
  totals: { customers: number; products: number; orders: number; income: number; expenses: number };
  salesByMonth: { month: string; sales: number }[];
  incomeVsExpensesByMonth: { month: string; income: number; expenses: number }[];
  bestSellingProducts: { productId: string; name: string; quantity: number; revenue: number }[];
}

const navigation = [
  { label: "Visão geral", icon: LayoutDashboard, to: "/" },
  { label: "Pedidos", icon: ShoppingCart, to: "/pedidos" },
  { label: "Produtos", icon: Package, to: "/produtos" },
  { label: "Clientes", icon: Users, to: "/clientes" },
  { label: "Financeiro", icon: CreditCard, to: "/financeiro" },
];

const money = (value: number | string) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(value));

function Login({ onLogin }: { onLogin: (user: User, token: string) => void }) {
  const [email, setEmail] = useState("admin@erp.com");
  const [password, setPassword] = useState("123456");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { data } = await api.post("/auth/login", { email, password });
      onLogin(data.user, data.token);
    } catch (err) {
      setError(axios.isAxiosError(err) ? err.response?.data?.message ?? "Não foi possível entrar" : "Não foi possível entrar");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-page">
      <form className="login-card" onSubmit={submit}>
        <div className="login-brand"><div className="brand-mark"><Command size={21} /></div><span>fluxo.</span></div>
        <h1>Bem-vindo de volta</h1>
        <p>Entre para acessar o seu ERP.</p>
        {error && <div className="form-error">{error}</div>}
        <label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
        <label>Senha<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
        <button className="primary-button login-button" disabled={loading}>{loading ? "Entrando..." : "Entrar"}</button>
      </form>
    </main>
  );
}

function useApiToken(token: string) {
  useEffect(() => {
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
  }, [token]);
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section className="modal-card" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}>
        <header><h2>{title}</h2><button className="icon-button" aria-label="Fechar" onClick={onClose}><X size={18} /></button></header>
        {children}
      </section>
    </div>
  );
}

function DashboardView() {
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api.get("/dashboard").then(({ data }) => setDashboard(data)).catch(() => setError("Não foi possível carregar o painel"));
  }, []);
  if (error) return <div className="form-error">{error}</div>;
  if (!dashboard) return <div className="loading">Carregando painel...</div>;

  const sales = dashboard.salesByMonth.map((item) => ({
    month: item.month.slice(5),
    total: item.sales,
  }));
  const profit = dashboard.totals.income - dashboard.totals.expenses;

  return (
    <>
      <div className="welcome-row">
        <div><div className="eyebrow"><span className="live-dot" /> {new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }).toUpperCase()}</div><h1>Visão geral</h1><p className="welcome-subtitle">Resumo atual da sua empresa.</p></div>
      </div>
      <section className="metrics-grid">
        <article className="metric-card"><span>Faturamento</span><strong className="metric-value">{money(dashboard.totals.income)}</strong></article>
        <article className="metric-card"><span>Pedidos</span><strong className="metric-value">{dashboard.totals.orders}</strong></article>
        <article className="metric-card"><span>Clientes</span><strong className="metric-value">{dashboard.totals.customers}</strong></article>
        <article className="metric-card"><span>Saldo financeiro</span><strong className="metric-value">{money(profit)}</strong></article>
      </section>
      <section className="dashboard-grid">
        <article className="panel sales-panel">
          <div className="panel-header"><div><h2>Visão de vendas</h2><p>Últimos 12 meses</p></div></div>
          <div className="chart-area">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sales} margin={{ top: 12, right: 8, left: -10, bottom: 0 }}>
                <defs><linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#7669ed" stopOpacity={0.22} /><stop offset="100%" stopColor="#7669ed" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid vertical={false} stroke="#eef0f5" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: "#98a0b2", fontSize: 11 }} />
                <Tooltip formatter={(value) => [money(Number(value)), "Vendas"]} />
                <Area type="monotone" dataKey="total" stroke="#7669ed" strokeWidth={2.5} fill="url(#salesFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </article>
        <article className="panel inventory-panel"><div className="panel-header"><div><h2>Mais vendidos</h2><p>Produtos com maior volume</p></div></div>
          {dashboard.bestSellingProducts.length ? dashboard.bestSellingProducts.map((product) => (
            <div className="rank-row" key={product.productId}><strong>{product.name}</strong><span>{product.quantity} un. · {money(product.revenue)}</span></div>
          )) : <div className="empty-inline">Nenhuma venda confirmada.</div>}
        </article>
      </section>
    </>
  );
}

function CustomersView() {
  const [items, setItems] = useState<Customer[]>([]);
  const [open, setOpen] = useState(false);
  const load = () => api.get("/customers").then(({ data }) => setItems(data));
  useEffect(() => { void load(); }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await api.post("/customers", Object.fromEntries(form));
    event.currentTarget.reset();
    setOpen(false);
    await load();
  }
  async function remove(id: string) {
    if (window.confirm("Excluir este cliente?")) { await api.delete(`/customers/${id}`); await load(); }
  }
  return <section className="panel data-page"><DataHeader title="Clientes" count={items.length} onAdd={() => setOpen(true)} />
    {open && <Modal title="Novo cliente" onClose={() => setOpen(false)}><form className="data-form" onSubmit={submit}><label>Nome<input name="name" required /></label><label>Email<input name="email" type="email" /></label><label>Telefone<input name="phone" /></label><label>Documento<input name="document" /></label><button className="primary-button" type="submit">Salvar cliente</button></form></Modal>}
    <DataTable headers={["Nome", "Email", "Telefone", "Documento", ""]} rows={items.map((item) => [item.name, item.email || "-", item.phone || "-", item.document || "-", item.id])} onDelete={remove} />
  </section>;
}

function ProductsView() {
  const [items, setItems] = useState<Product[]>([]);
  const [open, setOpen] = useState(false);
  const load = () => api.get("/products").then(({ data }) => setItems(data));
  useEffect(() => { void load(); }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await api.post("/products", { name: form.get("name"), description: form.get("description"), price: Number(form.get("price")), stock: Number(form.get("stock")) });
    event.currentTarget.reset(); setOpen(false); await load();
  }
  async function remove(id: string) {
    if (window.confirm("Excluir este produto?")) { await api.delete(`/products/${id}`); await load(); }
  }
  return <section className="panel data-page"><DataHeader title="Produtos" count={items.length} onAdd={() => setOpen(true)} />
    {open && <Modal title="Novo produto" onClose={() => setOpen(false)}><form className="data-form" onSubmit={submit}><label>Nome<input name="name" required /></label><label>Descrição<input name="description" /></label><label>Preço<input name="price" type="number" min="0" step="0.01" required /></label><label>Estoque<input name="stock" type="number" min="0" required /></label><button className="primary-button" type="submit">Salvar produto</button></form></Modal>}
    <DataTable headers={["Produto", "Preço", "Estoque", "Descrição", ""]} rows={items.map((item) => [item.name, money(item.price), String(item.stock), item.description || "-", item.id])} onDelete={remove} />
  </section>;
}

function OrdersView() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const load = () => Promise.all([api.get("/orders"), api.get("/customers"), api.get("/products")]).then(([a, b, c]) => { setOrders(a.data); setCustomers(b.data); setProducts(c.data); });
  useEffect(() => { void load(); }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      await api.post("/orders", { customerId: form.get("customerId"), items: [{ productId: form.get("productId"), quantity: Number(form.get("quantity")) }] });
      event.currentTarget.reset(); setOpen(false); await load();
    } catch (err) {
      setError(axios.isAxiosError(err) ? err.response?.data?.message ?? "Não foi possível criar o pedido" : "Não foi possível criar o pedido");
    }
  }
  return <section className="panel data-page"><DataHeader title="Pedidos" count={orders.length} onAdd={() => setOpen(true)} />
    {open && <Modal title="Novo pedido" onClose={() => setOpen(false)}><form className="data-form" onSubmit={submit}>{error && <div className="form-error">{error}</div>}<label>Cliente<select name="customerId" required><option value="">Selecione</option>{customers.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label><label>Produto<select name="productId" required><option value="">Selecione</option>{products.map((item) => <option value={item.id} key={item.id}>{item.name} · {item.stock} em estoque</option>)}</select></label><label>Quantidade<input name="quantity" type="number" min="1" required /></label><button className="primary-button" type="submit">Criar pedido</button></form></Modal>}
    <DataTable headers={["Cliente", "Itens", "Status", "Data", "Total", ""]} rows={orders.map((item) => [item.customer?.name || "-", String(item.items.reduce((sum, line) => sum + line.quantity, 0)), item.status, new Date(item.createdAt).toLocaleDateString("pt-BR"), money(item.total), ""])} />
  </section>;
}

function FinanceView() {
  const [items, setItems] = useState<Transaction[]>([]);
  const [open, setOpen] = useState(false);
  const load = () => api.get("/transactions").then(({ data }) => setItems(data));
  useEffect(() => { void load(); }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await api.post("/transactions", { type: form.get("type"), amount: Number(form.get("amount")), description: form.get("description") });
    event.currentTarget.reset(); setOpen(false); await load();
  }
  async function remove(id: string) {
    if (window.confirm("Excluir esta transação?")) { await api.delete(`/transactions/${id}`); await load(); }
  }
  return <section className="panel data-page"><DataHeader title="Financeiro" count={items.length} onAdd={() => setOpen(true)} />
    {open && <Modal title="Nova transação" onClose={() => setOpen(false)}><form className="data-form" onSubmit={submit}><label>Tipo<select name="type"><option value="INCOME">Receita</option><option value="EXPENSE">Despesa</option></select></label><label>Valor<input name="amount" type="number" min="0.01" step="0.01" required /></label><label>Descrição<input name="description" required /></label><button className="primary-button" type="submit">Salvar transação</button></form></Modal>}
    <DataTable headers={["Tipo", "Descrição", "Data", "Valor", ""]} rows={items.map((item) => [item.type === "INCOME" ? "Receita" : "Despesa", item.description, new Date(item.createdAt).toLocaleDateString("pt-BR"), money(item.amount), item.id])} onDelete={remove} />
  </section>;
}

function DataHeader({ title, count, onAdd }: { title: string; count: number; onAdd: () => void }) {
  return <header className="data-header"><div><h1>{title}</h1><p>{count} registro{count === 1 ? "" : "s"}</p></div><button className="primary-button" onClick={onAdd}><Plus size={16} /> Novo</button></header>;
}

function DataTable({ headers, rows, onDelete }: { headers: string[]; rows: (string | number)[][]; onDelete?: (id: string) => void }) {
  return <div className="table-scroll"><table><thead><tr>{headers.map((header) => <th key={header}>{header.toUpperCase()}</th>)}</tr></thead><tbody>{rows.map((row, index) => <tr key={String(row[0]) + index}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cellIndex === row.length - 1 && onDelete ? <button className="delete-button" onClick={() => onDelete(String(cell))}>Excluir</button> : cell}</td>)}</tr>)}</tbody></table>{!rows.length && <div className="empty-inline">Nenhum registro cadastrado.</div>}</div>;
}

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [token, setToken] = useState(() => localStorage.getItem("erp_token") ?? "");
  const [user, setUser] = useState<User | null>(() => {
    const value = localStorage.getItem("erp_user");
    return value ? JSON.parse(value) : null;
  });
  const location = useLocation();
  const navigate = useNavigate();
  useApiToken(token);
  const pageTitle = useMemo(() => navigation.find((item) => item.to === location.pathname)?.label ?? "ERP Lite", [location.pathname]);

  function login(nextUser: User, nextToken: string) {
    localStorage.setItem("erp_token", nextToken);
    localStorage.setItem("erp_user", JSON.stringify(nextUser));
    setUser(nextUser); setToken(nextToken); navigate("/");
  }
  function logout() {
    localStorage.removeItem("erp_token"); localStorage.removeItem("erp_user");
    setToken(""); setUser(null);
  }
  if (!token || !user) return <Login onLogin={login} />;

  return (
    <div className="app-shell">
      {sidebarOpen && <button aria-label="Fechar menu" className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} />}
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="brand"><div className="brand-mark"><Command size={19} /></div><span>fluxo<span className="brand-dot">.</span></span><button className="icon-button mobile-close" onClick={() => setSidebarOpen(false)}><X size={18} /></button></div>
        <div className="workspace-switch"><div className="workspace-avatar">A</div><span className="workspace-copy"><strong>ERP Lite</strong><small>Ambiente local</small></span><ChevronDown size={15} /></div>
        <div className="nav-section-label">MENU PRINCIPAL</div>
        <nav className="navigation">{navigation.map(({ label, icon: Icon, to }) => <NavLink key={label} to={to} end={to === "/"} className={({ isActive }) => `nav-link ${isActive ? "nav-link-active" : ""}`} onClick={() => setSidebarOpen(false)}><Icon size={18} /><span>{label}</span></NavLink>)}</nav>
        <div className="nav-section-label tools-label">PREFERÊNCIAS</div>
        <nav className="navigation"><a className="nav-link" href="#configuracoes"><Settings2 size={18} /><span>Configurações</span></a><a className="nav-link" href="#ajuda"><LifeBuoy size={18} /><span>Central de ajuda</span></a></nav>
        <div className="sidebar-spacer" /><div className="sidebar-tip"><div className="tip-icon"><CircleHelp size={17} /></div><strong>Precisa de ajuda?</strong><p>Consulte o README do projeto.</p></div>
        <button className="profile-button" onClick={logout}><div className="profile-avatar">{user.name.slice(0, 2).toUpperCase()}</div><span className="profile-copy"><strong>{user.name}</strong><small>Sair da conta</small></span><LogOut size={15} /></button>
      </aside>
      <main className="main-content">
        <header className="topbar"><button className="icon-button mobile-menu" onClick={() => setSidebarOpen(true)}><Menu size={20} /></button><div className="breadcrumbs"><span>Painel</span><span>/</span><strong>{pageTitle}</strong></div><div className="topbar-actions"><button className="search-trigger"><Search size={16} /><span>Buscar</span><kbd>⌘ K</kbd></button><button className="icon-button"><Bell size={18} /></button><div className="topbar-avatar">{user.name.slice(0, 2).toUpperCase()}</div></div></header>
        <div className="page-content"><Routes><Route path="/" element={<DashboardView />} /><Route path="/clientes" element={<CustomersView />} /><Route path="/produtos" element={<ProductsView />} /><Route path="/pedidos" element={<OrdersView />} /><Route path="/financeiro" element={<FinanceView />} /><Route path="*" element={<DashboardView />} /></Routes></div>
      </main>
    </div>
  );
}

export default App;
