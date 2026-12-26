"use client";

// ============================================================
// 🆕 NOVA FUNCIONALIDADE — Meus Pedidos
// Página: /orders
// Exibe a lista de pedidos do usuário autenticado com link
// para o detalhe completo (Itens | Pagamento | Histórico).
// Adicionado em: agosto/2026
// ============================================================

import ToastMessage from "@/components/ToastMessage";
import { Suspense, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "react-toastify";
import {
  ShoppingBag,
  Clock,
  CheckCircle,
  XCircle,
  Truck,
  Package,
  Eye,
  ArrowLeft,
  ChevronRight,
  BarChart2,
} from "lucide-react";

// Mapa de status para cor e ícone
const STATUS_CONFIG = {
  pending: {
    label: "Pendente",
    color: "text-yellow-400",
    bg: "bg-yellow-400/10",
    border: "border-yellow-400/30",
    Icon: Clock,
  },
  confirmed: {
    label: "Confirmado",
    color: "text-blue-400",
    bg: "bg-blue-400/10",
    border: "border-blue-400/30",
    Icon: CheckCircle,
  },
  processing: {
    label: "Processando",
    color: "text-purple-400",
    bg: "bg-purple-400/10",
    border: "border-purple-400/30",
    Icon: Package,
  },
  shipped: {
    label: "Enviado",
    color: "text-indigo-400",
    bg: "bg-indigo-400/10",
    border: "border-indigo-400/30",
    Icon: Truck,
  },
  delivered: {
    label: "Entregue",
    color: "text-green-400",
    bg: "bg-green-400/10",
    border: "border-green-400/30",
    Icon: CheckCircle,
  },
  cancelled: {
    label: "Cancelado",
    color: "text-red-400",
    bg: "bg-red-400/10",
    border: "border-red-400/30",
    Icon: XCircle,
  },
};

function getStatusConfig(status) {
  return STATUS_CONFIG[status] || STATUS_CONFIG.pending;
}

function formatCurrency(value) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value || 0);
}

function formatDate(dateStr) {
  if (!dateStr) return "-";
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(dateStr));
}

const ITEMS_PER_PAGE = 10;

function getTodayDateString() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function validateDateFilters(dataInicio, dataFim) {
  const hasStartDate = Boolean(dataInicio);
  const hasEndDate = Boolean(dataFim);
  const today = getTodayDateString();

  if (hasStartDate !== hasEndDate) {
    return "Preencha as duas datas para filtrar por período.";
  }

  if (!hasStartDate && !hasEndDate) {
    return "";
  }

  if (dataInicio > today || dataFim > today) {
    return "A data não pode ser maior que hoje.";
  }

  if (dataFim < dataInicio) {
    return "A data final não pode ser anterior à data inicial.";
  }

  return "";
}

function OrdersPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: ITEMS_PER_PAGE,
    total: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");
  const [dateError, setDateError] = useState("");
  const [shippers, setShippers] = useState([]);
  const [customerFilter, setCustomerFilter] = useState("");
  const [minTotal, setMinTotal] = useState("");
  const [maxTotal, setMaxTotal] = useState("");
  const [selectedShipper, setSelectedShipper] = useState("");

  useEffect(() => {
    const nextStatus = searchParams.get("status") || "";
    const nextDataInicio = searchParams.get("from") || "";
    const nextDataFim = searchParams.get("to") || "";
    const nextShipper = searchParams.get("shipper") || "";
    const nextMin = searchParams.get("min_total") || "";
    const nextMax = searchParams.get("max_total") || "";
    const rawPage = parseInt(searchParams.get("page") || "1", 10);
    const nextPage = Number.isNaN(rawPage) || rawPage < 1 ? 1 : rawPage;

    setStatus(nextStatus);
    setDataInicio(nextDataInicio);
    setDataFim(nextDataFim);
    setMinTotal(nextMin);
    setMaxTotal(nextMax);
    setCustomerFilter(searchParams.get("customer") || "");
    setSelectedShipper(nextShipper);
    setDateError("");

    fetchOrders({
      status: nextStatus,
      dataInicio: nextDataInicio,
      dataFim: nextDataFim,
      page: nextPage,
      shipper: nextShipper,
      min_total: nextMin,
      max_total: nextMax,
    });
  }, [searchParams]);

  useEffect(() => {
    const fetchShippers = async () => {
      try {
        const token = localStorage.getItem("token");
        const headers = {};
        if (token) headers["Authorization"] = `Bearer ${token}`;
        const res = await fetch("/api/v1/shippers", {
          headers,
          cache: "no-store",
        });
        if (!res.ok) return;
        const result = await res.json();
        setShippers(result.data || []);
      } catch (e) {
        // ignore
      }
    };

    fetchShippers();
  }, []);

  async function fetchOrders(filters) {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      if (!token) {
        toast.error(<ToastMessage testId="orders-fetch-orders-error-toast">{"Você precisa estar logado."}</ToastMessage>);
        router.push("/");
        return;
      }

      const nextStatus = filters?.status || "";
      const nextDataInicio = filters?.dataInicio || "";
      const nextDataFim = filters?.dataFim || "";
      const nextShipper = filters?.shipper || "";
      const nextMinTotal = filters?.min_total || "";
      const nextMaxTotal = filters?.max_total || "";
      const nextPage = filters?.page || 1;
      const requestParams = new URLSearchParams();

      if (nextStatus) requestParams.set("status", nextStatus);
      if (nextDataInicio) requestParams.set("from", nextDataInicio);
      if (nextDataFim) requestParams.set("to", nextDataFim);
      if (nextShipper) requestParams.set("shipper", String(nextShipper));
      if (nextMinTotal) requestParams.set("min_total", String(nextMinTotal));
      if (nextMaxTotal) requestParams.set("max_total", String(nextMaxTotal));
      requestParams.set("page", String(nextPage));
      requestParams.set("limit", String(ITEMS_PER_PAGE));

      const queryString = requestParams.toString();
      const url = queryString
        ? `/api/v1/orders?${queryString}`
        : "/api/v1/orders";

      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (res.status === 401) {
        router.push("/");
        return;
      }
      const result = await res.json();
      if (!res.ok) {
        const message = result?.mensagens?.[0] || "Erro ao carregar pedidos.";
        setOrders([]);
        setPagination({
          page: nextPage,
          limit: ITEMS_PER_PAGE,
          total: 0,
          totalPages: 0,
        });
        setDateError(res.status === 400 ? message : "");
        toast.error(<ToastMessage testId="orders-fetch-orders-error-toast-2">{message}</ToastMessage>);
        return;
      }

      // Aplicar filtro de cliente no frontend (por nome/email) se informado
      let fetched = result.data || [];
      if (customerFilter) {
        const q = customerFilter.toLowerCase();
        fetched = fetched.filter((o) => {
          const name = o.users?.full_name || "";
          const email = o.users?.email || "";
          return (
            name.toLowerCase().includes(q) || email.toLowerCase().includes(q)
          );
        });
      }

      setOrders(fetched);
      setPagination(
        result.pagination || {
          page: nextPage,
          limit: ITEMS_PER_PAGE,
          total: 0,
          totalPages: 0,
        },
      );
    } catch {
      setOrders([]);
      setPagination({
        page: 1,
        limit: ITEMS_PER_PAGE,
        total: 0,
        totalPages: 0,
      });
      toast.error(<ToastMessage testId="orders-fetch-orders-error-toast-3">{"Erro ao carregar pedidos."}</ToastMessage>);
    } finally {
      setLoading(false);
    }
  }

  function updateOrdersUrl(nextFilters = {}) {
    const nextStatus = nextFilters.status ?? status;
    const nextDataInicio = nextFilters.dataInicio ?? dataInicio;
    const nextDataFim = nextFilters.dataFim ?? dataFim;
    const nextPage = nextFilters.page ?? pagination.page;
    const nextShipper = nextFilters.shipper ?? selectedShipper;
    const nextMin = nextFilters.min_total ?? minTotal;
    const nextMax = nextFilters.max_total ?? maxTotal;
    const nextCustomer = nextFilters.customer ?? customerFilter;
    const params = new URLSearchParams();

    if (nextStatus) params.set("status", nextStatus);
    if (nextDataInicio) params.set("from", nextDataInicio);
    if (nextDataFim) params.set("to", nextDataFim);
    if (nextPage > 1) params.set("page", String(nextPage));
    if (nextShipper) params.set("shipper", String(nextShipper));
    if (nextMin) params.set("min_total", String(nextMin));
    if (nextMax) params.set("max_total", String(nextMax));
    if (nextCustomer) params.set("customer", String(nextCustomer));

    const query = params.toString();
    router.replace(query ? `/orders?${query}` : "/orders");
  }

  function handleApplyFilters() {
    const validationMessage = validateDateFilters(dataInicio, dataFim);

    if (validationMessage) {
      setDateError(validationMessage);
      toast.error(<ToastMessage testId="orders-handle-apply-filters-error-toast">{validationMessage}</ToastMessage>);
      return;
    }

    setDateError("");
    updateOrdersUrl({ page: 1 });
  }

  function handleClearFilters() {
    setStatus("");
    setDataInicio("");
    setDataFim("");
    setDateError("");
    setSelectedShipper("");
    setMinTotal("");
    setMaxTotal("");
    setCustomerFilter("");
    updateOrdersUrl({
      status: "",
      dataInicio: "",
      dataFim: "",
      page: 1,
      shipper: "",
      min_total: "",
      max_total: "",
      customer: "",
    });
  }

  function handlePageChange(newPage) {
    if (newPage < 1 || newPage > (pagination.totalPages || 1)) {
      return;
    }

    updateOrdersUrl({ page: newPage });
  }

  const showCustomerColumn = orders.some((order) =>
    Boolean(order?.users?.full_name || order?.users?.email),
  );

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top_right,_#123344,_#0a1522_65%)] px-3 py-5 text-slate-100 sm:px-6 sm:py-8">
      <div className="mx-auto w-full max-w-[1440px]">
        {/* Header */}
        <div className="mb-6 border-b border-slate-800 pb-5">
          <button
            onClick={() => router.push("/products")}
            data-testid="back-to-products-button"
            className="mb-4 inline-flex items-center gap-2 rounded-lg text-sm font-medium text-slate-300 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          >
            <ArrowLeft className="w-4 h-4" /> Voltar aos Produtos
          </button>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="flex flex-wrap items-center gap-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                <ShoppingBag className="h-7 w-7 shrink-0 text-cyan-300" />
                Meus Pedidos
              </h1>
              <p className="mt-2 text-sm text-slate-400">
                Acompanhe seus pedidos e histórico de compras
              </p>
            </div>

            {/* 🆕 Botão Relatório de Vendas */}
            <button
              onClick={() => router.push("/reports")}
              data-testid="go-to-reports-button"
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-cyan-400/35 bg-cyan-950/40 px-4 py-2.5 text-sm font-semibold text-cyan-100 transition hover:bg-cyan-900/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              <BarChart2 className="w-5 h-5" />
              Relatório de Vendas
              <span className="badge-novo sr-only">
                Novo
              </span>
            </button>
          </div>
        </div>

        <div className="mb-5 rounded-xl border border-slate-700/80 bg-slate-900/80 p-4 sm:p-5">
          <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            <div className="min-w-0">
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Status
              </label>
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value)}
                className="min-h-11 w-full min-w-0 rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2.5 text-sm text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/30 [color-scheme:dark]"
              >
                <option value="">Todos</option>
                {Object.entries(STATUS_CONFIG).map(([statusKey, config]) => (
                  <option key={statusKey} value={statusKey}>
                    {config.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-0">
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Data inicial
              </label>
              <input
                type="date"
                max={getTodayDateString()}
                value={dataInicio}
                onChange={(event) => {
                  setDataInicio(event.target.value);
                  setDateError("");
                }}
                className="min-h-11 w-full min-w-0 rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2.5 text-sm text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/30 [color-scheme:dark]"
              />
            </div>

            <div className="min-w-0">
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Data final
              </label>
              <input
                type="date"
                max={getTodayDateString()}
                value={dataFim}
                onChange={(event) => {
                  setDataFim(event.target.value);
                  setDateError("");
                }}
                className="min-h-11 w-full min-w-0 rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2.5 text-sm text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/30 [color-scheme:dark]"
              />
            </div>

            <div className="min-w-0">
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Transportadora
              </label>
              <select
                value={selectedShipper}
                onChange={(e) => setSelectedShipper(e.target.value)}
                className="min-h-11 w-full min-w-0 rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2.5 text-sm text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/30 [color-scheme:dark]"
                data-testid="shipper-filter-select"
              >
                <option value="">Todas</option>
                {shippers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.company_name}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-0">
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Cliente
              </label>
              <input
                value={customerFilter}
                onChange={(e) => setCustomerFilter(e.target.value)}
                placeholder="Nome ou email"
                className="min-h-11 w-full min-w-0 rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2.5 text-sm text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/30 [color-scheme:dark]"
                data-testid="customer-filter-input"
              />
            </div>

            <div className="min-w-0">
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Valor min
              </label>
              <input
                type="number"
                value={minTotal}
                onChange={(e) => setMinTotal(e.target.value)}
                className="min-h-11 w-full min-w-0 rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2.5 text-sm text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/30 [color-scheme:dark]"
                data-testid="min-total-input"
              />
            </div>

            <div className="min-w-0">
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Valor max
              </label>
              <input
                type="number"
                value={maxTotal}
                onChange={(e) => setMaxTotal(e.target.value)}
                className="min-h-11 w-full min-w-0 rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2.5 text-sm text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/30 [color-scheme:dark]"
                data-testid="max-total-input"
              />
            </div>

            <button data-testid="orders-apply-filters-btn"
              type="button"
              onClick={() => {
                // Push selected filters into URL and reload
                updateOrdersUrl({
                  page: 1,
                  status,
                  dataInicio,
                  dataFim,
                  shipper: selectedShipper,
                  min_total: minTotal,
                  max_total: maxTotal,
                });
              }}
              className="min-h-11 rounded-lg bg-cyan-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              Aplicar filtros
            </button>

            <button data-testid="orders-clear-filters-btn"
              type="button"
              onClick={handleClearFilters}
              className="min-h-11 rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              Limpar filtros
            </button>
          </div>

          {dateError && (
            <p className="mt-3 text-sm text-rose-300 font-medium">
              {dateError}
            </p>
          )}
        </div>

        {/* Loading */}
        {loading && (
          <div className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-12 text-center">
            <div className="inline-block h-9 w-9 animate-spin rounded-full border-4 border-cyan-400 border-t-transparent" />
            <p className="mt-4 text-sm text-slate-400">Carregando pedidos...</p>
          </div>
        )}

        {!loading && (
          <div className="mb-4">
            <p className="text-sm font-medium text-slate-300">
              {pagination.total}{" "}
              {pagination.total === 1
                ? "pedido encontrado"
                : "pedidos encontrados"}
            </p>
          </div>
        )}

        {/* Empty */}
        {!loading && orders.length === 0 && (
          <div className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-12 text-center">
            <ShoppingBag className="w-16 h-16 text-slate-500 mx-auto mb-4" />
            <p className="text-slate-300 text-xl font-semibold">
              Nenhum pedido encontrado
            </p>
            <p className="text-slate-400 mt-2">
              Seus pedidos aparecem aqui após o checkout.
            </p>
            <button data-testid="orders-view-products-btn"
              onClick={() => router.push("/products")}
              className="mt-6 rounded-lg bg-cyan-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              Ver Produtos
            </button>
          </div>
        )}

        {/* Lista de pedidos */}
        {!loading && orders.length > 0 && (
          <div className="relative min-w-0 overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
            <div className="overflow-x-auto overscroll-x-contain">
              <table className="w-full min-w-[820px] text-left" data-testid="orders-list">
                <thead className="border-b border-slate-700 bg-slate-800">
                  <tr>
                    <th className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-slate-300">
                      Pedido
                    </th>
                    <th className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-slate-300">
                      Data
                    </th>
                    <th className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-slate-300">
                      Transportadora
                    </th>
                    {showCustomerColumn && (
                      <th className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-slate-300">
                        Cliente
                      </th>
                    )}
                    <th className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-slate-300">
                      Status
                    </th>
                    <th className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-slate-300">
                      Total
                    </th>
                    <th className="whitespace-nowrap px-4 py-3 text-center text-xs font-semibold text-slate-300">
                      Ações
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => {
                    const sc = getStatusConfig(order.status);
                    const StatusIcon = sc.Icon;

                    return (
                      <tr
                        key={order.id}
                        data-testid={`order-card-${order.id}`}
                        className="border-b border-slate-800 transition-colors hover:bg-slate-800/60 last:border-b-0"
                      >
                        <td
                          className="px-4 py-3 text-white font-bold text-sm"
                          data-testid={`order-number-${order.id}`}
                        >
                          {order.order_number}
                        </td>
                        <td className="px-4 py-3 text-slate-300 text-sm">
                          {formatDate(order.created_at)}
                        </td>
                        <td className="px-4 py-3 text-slate-300 text-sm">
                          {order.shippers?.company_name || "-"}
                        </td>
                        {showCustomerColumn && (
                          <td
                            className="px-4 py-3 text-slate-300 text-sm"
                            data-testid={`order-customer-${order.id}`}
                          >
                            {order.users?.full_name ||
                              order.users?.email ||
                              "-"}
                          </td>
                        )}
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-semibold ${sc.bg} ${sc.color} border ${sc.border}`}
                          >
                            <StatusIcon className="w-4 h-4" />
                            {sc.label}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-sm font-semibold tabular-nums text-white">
                          {formatCurrency(order.total_amount)}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <button
                            onClick={() => router.push(`/orders/${order.id}`)}
                            data-testid={`order-detail-button-${order.id}`}
                            className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                          >
                            <Eye className="w-4 h-4" />
                            Ver Detalhes
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 bg-slate-900 px-4 py-3">
              <p className="text-slate-400 text-sm">
                Mostrando {(pagination.page - 1) * pagination.limit + 1}-
                {Math.min(pagination.page * pagination.limit, pagination.total)}{" "}
                de {pagination.total} pedidos
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={() => handlePageChange(pagination.page - 1)}
                  disabled={pagination.page === 1}
                  data-testid="prev-page-button"
                  className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                >
                  Anterior
                </button>
                <span
                  className="text-sm font-medium tabular-nums text-slate-300"
                  data-testid="current-page"
                >
                  Página {pagination.page} de {pagination.totalPages || 1}
                </span>
                <button
                  onClick={() => handlePageChange(pagination.page + 1)}
                  disabled={pagination.page >= (pagination.totalPages || 1)}
                  data-testid="next-page-button"
                  className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                >
                  Próxima
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function OrdersPageFallback() {
  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top_right,_#123344,_#0a1522_65%)] px-3 py-5 text-slate-100 sm:px-6 sm:py-8">
      <div className="mx-auto w-full max-w-[1440px]">
        <div className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-12 text-center">
          <div className="inline-block h-9 w-9 animate-spin rounded-full border-4 border-cyan-400 border-t-transparent" />
          <p className="mt-4 text-sm text-slate-400">Carregando pedidos...</p>
        </div>
      </div>
    </div>
  );
}

export default function OrdersPage() {
  return (
    <Suspense fallback={<OrdersPageFallback />}>
      <OrdersPageContent />
    </Suspense>
  );
}
