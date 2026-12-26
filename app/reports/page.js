"use client";

// ============================================================
// 🆕 NOVA FUNCIONALIDADE — Relatório de Vendas por Produto
// Página: /reports
// Fonte de dados: order_items agrupados por product_id
// Exibe ranking dos produtos mais vendidos com receita total.
//
// Conceito pedagógico:
//   Aqui o aluno aprende a testar relatórios que agregam dados
//   de múltiplas tabelas — um cenário real de QA em e-commerce.
//
// Adicionado em: agosto/2026
// ============================================================

import usePermissions from "@/components/usePermissions";
import ToastMessage from "@/components/ToastMessage";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import {
  ArrowLeft,
  BarChart2,
  ChevronLeft,
  ChevronRight,
  DollarSign,
  Loader,
  Package,
  ShoppingCart,
  Tag,
  Trophy,
} from "lucide-react";

const ITEMS_PER_PAGE = 10;

function formatCurrency(value) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value || 0);
}

function getRankBadge(rank) {
  if (rank === 1) {
    return "bg-amber-500/20 text-amber-300 border-amber-400/50";
  }

  if (rank === 2) {
    return "bg-slate-400/20 text-slate-200 border-slate-400/50";
  }

  if (rank === 3) {
    return "bg-orange-600/20 text-orange-200 border-orange-500/50";
  }

  return "bg-slate-700/80 text-slate-200 border-slate-600";
}

function getRankIcon(rank) {
  if (rank === 1) return "🥇";
  if (rank === 2) return "🥈";
  if (rank === 3) return "🥉";
  return `#${rank}`;
}

export default function ReportsPage() {
  const router = useRouter();
  const { isAdmin } = usePermissions({ adminOnly: true });
  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [top, setTop] = useState(20);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: ITEMS_PER_PAGE,
    total: 0,
    totalPages: 0,
  });
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (isAdmin) fetchReport();
  }, [top, page, isAdmin]);

  async function fetchReport() {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      if (!token) {
        router.push("/");
        return;
      }

      const res = await fetch(
        `/api/v1/reports/top-products?top=${top}&page=${page}&limit=${ITEMS_PER_PAGE}`,
        {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        },
      );

      if (res.status === 401) {
        router.push("/");
        return;
      }

      const result = await res.json();

      if (!res.ok) {
        const errorMessage =
          result?.mensagens?.[0] || "Erro ao carregar relatório.";
        setProducts([]);
        setMeta(null);
        setPagination({
          page: 1,
          limit: ITEMS_PER_PAGE,
          total: 0,
          totalPages: 0,
        });
        setMessage(errorMessage);
        toast.error(<ToastMessage testId="reports-fetch-report-error-toast">{errorMessage}</ToastMessage>);
        return;
      }

      setProducts(result.data || []);
      setMeta(result.meta || null);
      setPagination(
        result.pagination || {
          page: 1,
          limit: ITEMS_PER_PAGE,
          total: 0,
          totalPages: 0,
        },
      );
      setMessage(result.mensagens?.[0] || "");
    } catch {
      setProducts([]);
      setMeta(null);
      setPagination({
        page: 1,
        limit: ITEMS_PER_PAGE,
        total: 0,
        totalPages: 0,
      });
      setMessage("Erro ao carregar relatório.");
      toast.error(<ToastMessage testId="reports-fetch-report-error-toast-2">{"Erro ao carregar relatório."}</ToastMessage>);
    } finally {
      setLoading(false);
    }
  }

  function handleTopChange(nextTop) {
    setTop(Number(nextTop));
    setPage(1);
  }

  function handlePageChange(nextPage) {
    if (nextPage < 1 || nextPage > (pagination.totalPages || 1)) {
      return;
    }

    setPage(nextPage);
  }

  const totalQty =
    meta?.grand_total_quantity ??
    products.reduce((acc, p) => acc + p.total_quantity_sold, 0);
  const totalRevenue =
    meta?.grand_total_revenue ??
    products.reduce((acc, p) => acc + p.total_revenue, 0);
  const totalDiscount =
    meta?.grand_total_discount ??
    products.reduce((acc, p) => acc + p.total_discount_given, 0);

  if (!isAdmin) return null;

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top_right,_#292346,_#0d1424_65%)] px-3 py-5 text-slate-100 sm:px-6 sm:py-8">
      <div className="mx-auto w-full max-w-7xl">
        <div className="mb-6 border-b border-slate-800 pb-5">
          <button
            onClick={() => router.push("/products")}
            data-testid="back-to-products-button"
            className="mb-4 inline-flex items-center gap-2 rounded-lg text-sm font-medium text-slate-300 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300"
          >
            <ArrowLeft className="w-4 h-4" /> Voltar aos Produtos
          </button>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="flex flex-wrap items-center gap-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                <BarChart2 className="h-7 w-7 shrink-0 text-violet-300" />
                Relatório de Vendas
                <span className="badge-novo sr-only">
                  Novo
                </span>
              </h1>
              <p className="mt-2 text-sm text-slate-400">
                Produtos mais vendidos com base nos itens dos pedidos
              </p>
            </div>

            <select
              value={top}
              onChange={(event) => handleTopChange(event.target.value)}
              data-testid="limit-select"
              className="min-h-10 rounded-lg border border-violet-400/40 bg-slate-900 px-4 py-2 text-sm font-medium text-white focus:outline-none focus:ring-2 focus:ring-violet-400"
            >
              <option value={10}>Top 10</option>
              <option value={20}>Top 20</option>
              <option value={50}>Top 50</option>
              <option value={100}>Top 100</option>
            </select>
          </div>
        </div>

        {!loading && (
          <div className="mb-6 grid grid-cols-1 gap-3 md:grid-cols-3">
            <div
              className="min-w-0 rounded-xl border border-slate-700/80 bg-slate-900/80 p-4"
              data-testid="kpi-revenue"
            >
              <div className="flex min-w-0 flex-wrap items-center gap-3">
                <div className="shrink-0 rounded-xl border border-amber-500/30 bg-amber-500/10 p-2.5">
                  <DollarSign className="w-6 h-6 text-amber-400" />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-400">
                    Receita Total
                  </p>
                  <p className="break-all text-xl font-bold tabular-nums tracking-tight text-white sm:text-2xl">
                    {formatCurrency(totalRevenue)}
                  </p>
                </div>
              </div>
            </div>

            <div
              className="min-w-0 rounded-xl border border-slate-700/80 bg-slate-900/80 p-4"
              data-testid="kpi-quantity"
            >
              <div className="flex min-w-0 flex-wrap items-center gap-3">
                <div className="shrink-0 rounded-xl border border-violet-500/30 bg-violet-500/10 p-2.5">
                  <ShoppingCart className="w-6 h-6 text-purple-400" />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-400">
                    Unidades Vendidas
                  </p>
                  <p className="break-all text-xl font-bold tabular-nums tracking-tight text-white sm:text-2xl">
                    {totalQty.toLocaleString("pt-BR")}
                  </p>
                </div>
              </div>
            </div>

            <div
              className="min-w-0 rounded-xl border border-slate-700/80 bg-slate-900/80 p-4"
              data-testid="kpi-discount"
            >
              <div className="flex min-w-0 flex-wrap items-center gap-3">
                <div className="shrink-0 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-2.5">
                  <Tag className="w-6 h-6 text-green-400" />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-400">
                    Descontos Dados
                  </p>
                  <p className="break-all text-xl font-bold tabular-nums tracking-tight text-white sm:text-2xl">
                    {formatCurrency(totalDiscount)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {loading && (
          <div className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-12 text-center">
            <Loader className="mx-auto h-9 w-9 animate-spin text-violet-400" />
            <p className="mt-4 text-sm text-slate-400">Gerando relatório...</p>
          </div>
        )}

        {!loading && products.length === 0 && (
          <div className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-12 text-center">
            <Package className="w-16 h-16 text-slate-500 mx-auto mb-4" />
            <p className="text-slate-300 text-xl font-semibold">
              {message || "Nenhuma venda encontrada"}
            </p>
            <p className="text-slate-400 mt-2">
              Os dados aparecem após pedidos serem registrados no sistema.
            </p>
          </div>
        )}

        {!loading && products.length > 0 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-300">
              <p>
                Mostrando {(pagination.page - 1) * pagination.limit + 1}-
                {Math.min(pagination.page * pagination.limit, pagination.total)}{" "}
                de {pagination.total} produtos
              </p>
              <p className="text-slate-400">
                Página {pagination.page} de {pagination.totalPages || 1}
              </p>
            </div>

            <div
              className="relative min-w-0 overflow-hidden rounded-xl border border-slate-800 bg-slate-900"
              data-testid="top-products-list"
            >
              <div className="overflow-x-auto overscroll-x-contain">
                <table className="w-full min-w-[940px] text-left">
                  <thead className="border-b border-slate-700 bg-slate-800">
                    <tr>
                      <th className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-slate-300">
                        Posição
                      </th>
                      <th className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-slate-300">
                        Produto
                      </th>
                      <th className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-slate-300">
                        SKU
                      </th>
                      <th className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-slate-300">
                        Unidades
                      </th>
                      <th className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-slate-300">
                        Receita
                      </th>
                      <th className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-slate-300">
                        Pedidos
                      </th>
                      <th className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-slate-300">
                        Participação
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((product) => (
                      <tr
                        key={product.product_id}
                        data-testid={`product-rank-${product.rank}`}
                        className="border-b border-slate-800 transition-colors hover:bg-slate-800/60 last:border-b-0"
                      >
                        <td className="px-4 py-3">
                          <div
                            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm font-semibold ${getRankBadge(product.rank)}`}
                          >
                            <Trophy className="w-3.5 h-3.5" />
                            <span>{getRankIcon(product.rank)}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex min-w-0 flex-wrap items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-600 bg-slate-700/60 text-slate-300">
                              <Package className="w-5 h-5" />
                            </div>
                            <div>
                              <p
                                className="text-white font-semibold"
                                data-testid={`product-name-${product.rank}`}
                              >
                                {product.name}
                              </p>
                              <p className="text-slate-400 text-xs">
                                {product.current_price
                                  ? formatCurrency(product.current_price)
                                  : "Preço indisponível"}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-300 text-sm">
                          {product.sku}
                        </td>
                        <td
                          className="whitespace-nowrap px-4 py-3 font-semibold tabular-nums text-white"
                          data-testid={`product-qty-${product.rank}`}
                        >
                          {product.total_quantity_sold}
                        </td>
                        <td
                          className="whitespace-nowrap px-4 py-3 font-semibold tabular-nums text-white"
                          data-testid={`product-revenue-${product.rank}`}
                        >
                          {formatCurrency(product.total_revenue)}
                        </td>
                        <td className="px-4 py-3 text-slate-300">
                          {product.orders_count}
                        </td>
                        <td className="px-4 py-3">
                          <div className="min-w-[150px]">
                            <div className="mb-1 flex items-center justify-between text-xs text-slate-400">
                              <span>Participação</span>
                              <span>
                                {product.participation_percentage?.toFixed(1) ||
                                  0}
                                %
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-slate-700 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-violet-500"
                                style={{
                                  width: `${Math.min(100, product.participation_percentage || 0)}%`,
                                }}
                              />
                            </div>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 bg-slate-900 px-4 py-3">
                <p className="text-slate-400 text-sm">
                  Mostrando {(pagination.page - 1) * pagination.limit + 1}-
                  {Math.min(
                    pagination.page * pagination.limit,
                    pagination.total,
                  )}{" "}
                  de {pagination.total} produtos
                </p>
                <div className="flex min-w-0 flex-wrap items-center gap-3">
                  <button
                    onClick={() => handlePageChange(pagination.page - 1)}
                    disabled={pagination.page === 1}
                    data-testid="prev-page-button"
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300"
                  >
                    <ChevronLeft className="w-4 h-4" />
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
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300"
                  >
                    Próxima
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
