"use client";

import ToastMessage from "@/components/ToastMessage";
import { fetchAllCategories } from "@/lib/fetch-categories";
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { useDebounce } from "use-debounce";
import AddProductModal from "@/components/AddProductModal.jsx";
import EditProductModal from "@/components/EditProductModal.jsx";
import {
  AlertTriangle,
  Plus,
  Edit,
  Trash2,
  Search,
  X,
  ChevronDown,
  ShoppingBag,
  Star,
  BarChart2,
  ClipboardList,
  User,
} from "lucide-react";
import ProductDetailsModal from "@/components/ProductDetailsModal.jsx";
import RulesModal from "@/components/RulesModal.jsx";
import ConfirmModal from "@/components/ConfirmModal.jsx";

export default function ProductsPage() {
  const router = useRouter();
  const [authenticatedUser, setAuthenticatedUser] = useState(null);
  const logout = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setAuthenticatedUser(null);
    router.replace("/");
  }, [router]);

  useEffect(() => {
    const controller = new AbortController();
    const token = localStorage.getItem("token");
    if (!token) {
      logout();
      return;
    }

    async function loadAuthenticatedUser() {
      try {
        const response = await fetch("/api/v1/auth/me", {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
          signal: controller.signal,
        });
        if (response.status === 401 || response.status === 404) {
          logout();
          return;
        }
        if (!response.ok) return;
        const result = await response.json();
        if (!controller.signal.aborted) {
          setAuthenticatedUser(result.data?.user ?? null);
        }
      } catch {
        // Keep the neutral avatar when the profile cannot be loaded.
      }
    }

    loadAuthenticatedUser();
    return () => controller.abort();
  }, [logout]);

  const isAdmin = authenticatedUser?.role === 'admin';
  const userName = authenticatedUser?.full_name?.trim();
  const initials = userName
    ? userName.split(/\s+/).filter(Boolean).map((part) => part[0]).filter((_, index, parts) => index === 0 || index === parts.length - 1).join("").toUpperCase()
    : null;
  const userRole = authenticatedUser?.role === "customer" ? "consumer" : authenticatedUser?.role;
  const [products, setProducts] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
  });
  const [loading, setLoading] = useState(true);
  const [isFiltering, setIsFiltering] = useState(false);

  // FILTRO EM CASCATA
  const [searchName, setSearchName] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedSupplier, setSelectedSupplier] = useState("");

  const [debouncedName] = useDebounce(searchName, 400);

  // Estados para categorias e fornecedores da API
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);

  // Funções para buscar categorias e fornecedores da API
  const fetchCategories = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      const headers = { "Content-Type": "application/json" };

      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const data = await fetchAllCategories(headers);
      setCategories(data);
      console.log(
        "🐛 DEBUG CATEGORIES - Carregadas:",
        data.length,
      );
    } catch (error) {
      console.error("🐛 DEBUG CATEGORIES - Erro:", error);
    }
  }, []);

  const fetchSuppliers = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      const headers = { "Content-Type": "application/json" };

      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const res = await fetch("/api/v1/suppliers?limit=1000", {
        headers,
        cache: "no-store",
      });
      const result = await res.json();
      setSuppliers(result.data || []);
      console.log("🐛 DEBUG SUPPLIERS - Carregados:", result.data?.length || 0);
    } catch (error) {
      console.error("🐛 DEBUG SUPPLIERS - Erro:", error);
    }
  }, []);

  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [showRules, setShowRules] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [deleteId, setDeleteId] = useState(null);

  const [showDetails, setShowDetails] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);

  const ITEMS_PER_PAGE = 10;

  // Carrega TODOS os produtos uma vez (poucos dados, é rápido)
  const fetchAllProducts = useCallback(async () => {
    try {
      setLoading(true);
      console.log("🐛 DEBUG PRODUCTS - Buscando produtos...");

      const token = localStorage.getItem("token");
      const headers = { "Content-Type": "application/json" };

      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
        console.log(
          "🐛 DEBUG PRODUCTS - Token encontrado, adicionando ao header",
        );
      } else {
        console.log("🐛 DEBUG PRODUCTS - Nenhum token encontrado");
      }

      const res = await fetch("/api/v1/products?limit=1000", {
        cache: "no-store",
        headers,
      });
      console.log("🐛 DEBUG PRODUCTS - Response status:", res.status);
      const result = await res.json();
      console.log("🐛 DEBUG PRODUCTS - Dados recebidos:", result);
      setAllProducts(result.data || []);
      console.log(
        "🐛 DEBUG PRODUCTS - Produtos setados:",
        result.data?.length || 0,
      );
    } catch (error) {
      console.error("🐛 DEBUG PRODUCTS - Erro:", error);
      toast.error(<ToastMessage testId="products-products-page-error-toast">{"Erro ao carregar produtos"}</ToastMessage>);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllProducts();
    fetchCategories();
    fetchSuppliers();
  }, [fetchAllProducts, fetchCategories, fetchSuppliers]);

  // Filtra e pagina os produtos
  useEffect(() => {
    let filtered = [...allProducts];

    if (debouncedName) {
      filtered = filtered.filter((p) =>
        p.name?.toLowerCase().includes(debouncedName.toLowerCase()),
      );
    }

    if (selectedCategory) {
      filtered = filtered.filter(
        (p) => p.categories?.name === selectedCategory,
      );
    }

    if (selectedSupplier) {
      filtered = filtered.filter(
        (p) => p.suppliers?.company_name === selectedSupplier,
      );
    }

    // Ordenação por ID ascendente
    filtered.sort((a, b) => a.id - b.id);

    const total = filtered.length;
    const totalPages = Math.ceil(total / ITEMS_PER_PAGE);
    const start = (pagination.page - 1) * ITEMS_PER_PAGE;
    const paginated = filtered.slice(start, start + ITEMS_PER_PAGE);

    setProducts(paginated);
    setPagination((prev) => ({ ...prev, total, totalPages }));
    setIsFiltering(false);
  }, [
    allProducts,
    debouncedName,
    selectedCategory,
    selectedSupplier,
    pagination.page,
  ]);

  // Resetar página ao mudar filtro
  useEffect(() => {
    setPagination((prev) => ({ ...prev, page: 1 }));
  }, [debouncedName, selectedCategory, selectedSupplier]);

  const handlePageChange = (newPage) => {
    setPagination((prev) => ({ ...prev, page: newPage }));
  };

  const clearFilters = () => {
    setSearchName("");
    setSelectedCategory("");
    setSelectedSupplier("");
  };

  const hasFilters = searchName || selectedCategory || selectedSupplier;

  // DELETE / ADD / UPDATE
  const openConfirm = (id) => {
    setDeleteId(id);
    setShowConfirm(true);
  };
  const confirmDelete = async () => {
    if (!deleteId) return;
    const deleted = products.find((p) => p.id === deleteId);
    setProducts((prev) => prev.filter((p) => p.id !== deleteId));
    try {
      const token = localStorage.getItem("token");

      if (!token) {
        toast.error(<ToastMessage testId="products-confirm-delete-error-toast">{"Você precisa estar logado para excluir produtos"}</ToastMessage>);
        setShowConfirm(false);
        setDeleteId(null);
        return;
      }

      const res = await fetch(`/api/v1/products/${deleteId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error();
      toast.success(<ToastMessage testId="products-confirm-delete-success-toast">{"Produto excluído com sucesso!"}</ToastMessage>);
      await fetchAllProducts(); // recarrega tudo
    } catch {
      setProducts((prev) => [...prev, deleted]);
      toast.error(<ToastMessage testId="products-confirm-delete-error-toast-2">{"Erro ao excluir"}</ToastMessage>);
    } finally {
      setShowConfirm(false);
      setDeleteId(null);
    }
  };

  const handleAdd = async () => {
    await fetchAllProducts();
    setShowAddModal(false);
  };
  const handleUpdate = async () => {
    await fetchAllProducts();
    setShowEditModal(false);
    setEditingProduct(null);
  };

  return (
    <>
      <div className="min-h-screen bg-slate-950 px-3 py-4 text-slate-100 sm:px-6 sm:py-6">
        <div className="mx-auto w-full max-w-[1440px]">
          {/* Header */}
          <div className="mb-5 flex flex-col-reverse items-stretch justify-between gap-4 border-b border-slate-800 pb-5 sm:flex-row-reverse sm:items-start">
            <div className="flex min-w-0 sm:max-w-[48%] sm:justify-end" data-testid="authenticated-user">
              <div className="flex w-full max-w-full items-center gap-3 rounded-xl border border-slate-700 bg-slate-900 p-3 text-left text-white sm:w-auto">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 font-bold text-indigo-300" aria-label={initials ? `Avatar de ${userName}` : "Usuário"}>
                  {initials || <User className="w-5 h-5" aria-hidden="true" />}
                </div>
                {authenticatedUser && (
                  <div className="min-w-0 text-sm">
                    {userName && <p className="font-semibold break-words">{userName}</p>}
                    <p className="break-all text-slate-300">{authenticatedUser.email}</p>
                    <p className="text-slate-400">{userRole}</p>
                  </div>
                )}
                {authenticatedUser && (
                  <button onClick={logout} data-testid="logout-button" className="shrink-0 rounded-lg border border-slate-600 px-3 py-2 text-sm font-semibold text-slate-200 transition-colors hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400">
                    Sair
                  </button>
                )}
              </div>
            </div>
            <div className="min-w-0 flex-1">
            <h1 className="mb-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              QA Automation Shop
            </h1>
            <p className="mb-3 text-sm font-medium text-slate-400">
              Lista de Produtos (Admin View)
            </p>
            <button
              onClick={() => setShowRules(true)}
              data-testid="show-rules-button"
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-amber-800/60 bg-amber-950/40 px-3.5 py-2 text-sm font-semibold text-amber-200 hover:bg-amber-900/40 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400"
            >
              <AlertTriangle className="w-6 h-6" />
              Regras do Playground
            </button>
            </div>
          </div>

          <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 p-3">
            <button disabled={!isAdmin} title={!isAdmin ? "Disponível apenas para administradores" : undefined}
              onClick={() => setShowAddModal(true)}
              data-testid="add-product-button"
              className="inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Plus className="w-5 h-5" />
              Adicionar Produto
            </button>

            <button disabled={!isAdmin}
              onClick={() => window.open("/suppliers", "_blank")}
              data-testid="new-supplier-button"
              className="inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-sm font-medium text-slate-200 hover:border-slate-500 hover:bg-slate-700 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 disabled:opacity-50 disabled:cursor-not-allowed"
              title={!isAdmin ? "Disponível apenas para administradores" : undefined}
            >
              <Plus className="w-5 h-5" />
              Novo Fornecedor
            </button>

            <button disabled={!isAdmin}
              onClick={() => window.open("/categories", "_blank")}
              data-testid="new-category-button"
              className="inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-sm font-medium text-slate-200 hover:border-slate-500 hover:bg-slate-700 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 disabled:opacity-50 disabled:cursor-not-allowed"
              title={!isAdmin ? "Disponível apenas para administradores" : undefined}
            >
              <Plus className="w-5 h-5" />
              Nova Categoria
            </button>

            <button
              onClick={() => router.push("/orders")}
              id="view-orders-button"
              data-testid="view-orders-button"
              className="inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-sm font-medium text-slate-200 hover:border-slate-500 hover:bg-slate-700 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400"
            >
              <ClipboardList className="w-5 h-5" />
              Meus Pedidos
              <span className="badge-novo sr-only">
                Novo
              </span>
            </button>

            <button
              onClick={() => router.push("/cart")}
              data-testid="view-cart-button"
              className="inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-sm font-medium text-slate-200 hover:border-slate-500 hover:bg-slate-700 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400"
            >
              <ShoppingBag className="w-5 h-5" />
              Ver Carrinho
            </button>

            <button disabled={!isAdmin} title={!isAdmin ? "Disponível apenas para administradores" : undefined}
              onClick={() => router.push("/reports")}
              id="view-reports-button"
              data-testid="view-reports-button"
              className="inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-sm font-medium text-slate-200 hover:border-slate-500 hover:bg-slate-700 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <BarChart2 className="w-5 h-5" />
              Relatório
              <span className="badge-novo sr-only">
                Novo
              </span>
            </button>

            <button
              onClick={() => router.push("/reviews")}
              id="view-reviews-button"
              data-testid="view-reviews-button"
              className="inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-sm font-medium text-slate-200 hover:border-slate-500 hover:bg-slate-700 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400"
            >
              <Star className="w-5 h-5" />
              Avaliações
              {/* Badge "Novo" com animação CSS badge-pulse */}
              <span className="badge-novo sr-only">
                Novo
              </span>
            </button>
          </div>

          {/* FILTRO EM CASCATA LINDO */}
          <div className="mb-4 rounded-xl border border-slate-800 bg-slate-900 p-3 sm:p-4">
            <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
              {/* NOME */}
              <div className="min-w-0">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-3 h-5 w-5 text-slate-400" />
                  <input
                    type="text"
                    value={searchName}
                    onChange={(e) => setSearchName(e.target.value)}
                    placeholder="Digite o nome do produto..."
                    data-testid="product-search-input"
                    className="min-h-11 w-full rounded-lg border border-slate-700 bg-slate-950 py-2.5 pl-10 pr-3 text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                </div>
              </div>

              {/* CATEGORIA */}
              {categories.length > 0 && (
                <div className="relative min-w-0">
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value || "")}
                    data-testid="category-filter-select"
                    className="min-h-11 w-full appearance-none rounded-lg border border-slate-700 bg-slate-950 py-2.5 pl-3 pr-10 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-400 cursor-pointer"
                  >
                    <option value="">Todas as categorias</option>
                    {categories.map((cat) => (
                      <option key={cat.id || cat.name} value={cat.name}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-3 h-5 w-5 text-slate-400" />
                </div>
              )}

              {/* FORNECEDOR */}
              {suppliers.length > 0 && (
                <div className="relative min-w-0">
                  <select
                    value={selectedSupplier}
                    onChange={(e) => setSelectedSupplier(e.target.value || "")}
                    data-testid="supplier-filter-select"
                    className="min-h-11 w-full appearance-none rounded-lg border border-slate-700 bg-slate-950 py-2.5 pl-3 pr-10 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-400 cursor-pointer"
                  >
                    <option value="">Todos os fornecedores</option>
                    {suppliers.map((sup) => (
                      <option
                        key={sup.id || sup.company_name}
                        value={sup.company_name}
                      >
                        {sup.company_name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-3 h-5 w-5 text-slate-400" />
                </div>
              )}

              {/* LIMPAR */}
              {hasFilters && (
                <button
                  onClick={clearFilters}
                  data-testid="clear-filters-button"
                  className="inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-sm font-medium text-slate-200 hover:border-slate-500 hover:bg-slate-700 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 min-h-11"
                >
                  <X className="w-5 h-5" />
                  Limpar filtros
                </button>
              )}
            </div>
          </div>

          {/* TABELA */}
          <div className="relative min-w-0 overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
            {loading ? (
              <div
                className="px-4 py-12 text-center text-slate-400"
                data-testid="loading-products"
              >
                Carregando produtos...
              </div>
            ) : products.length === 0 ? (
              <div
                className="px-4 py-12 text-center text-slate-400"
                data-testid="no-products-container"
              >
                <p className="mb-6 text-lg font-medium text-slate-200">Nenhum produto encontrado.</p>
                <button
                  onClick={() => setShowAddModal(true)}
                  data-testid="add-first-product-button"
                  disabled={!isAdmin}
                  title={!isAdmin ? "Disponível apenas para administradores" : undefined}
                  className="inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 disabled:opacity-50 disabled:cursor-not-allowed mx-auto"
                >
                  <Plus className="w-6 h-6" />
                  Adicionar Primeiro Produto
                </button>
                {(selectedCategory || selectedSupplier) && (
                  <p className="mt-4 text-sm text-slate-400">
                    Dica: Limpe os filtros para ver todos os produtos ou
                    adicione um novo com os filtros atuais
                  </p>
                )}
              </div>
            ) : (
              <>
                <div className="overflow-x-auto overscroll-x-contain">
                  <table
                    className="w-full min-w-[820px] text-left"
                    data-testid="products-table"
                  >
                    <thead className="border-b border-slate-700 bg-slate-800">
                      <tr>
                        <th className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-slate-300">
                          ID
                        </th>
                        <th className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-slate-300">
                          Nome
                        </th>
                        <th className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-slate-300">
                          Preço
                        </th>
                        <th className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-slate-300">
                          Categoria
                        </th>
                        <th className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-slate-300">
                          Fornecedor
                        </th>
                        <th className="whitespace-nowrap px-4 py-3 text-center text-xs font-semibold text-slate-300">
                          Ações
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.map((p) => (
                        <tr
                          key={p.id}
                          data-testid={`product-row-${p.id}`}
                          className="border-b border-slate-800 transition-colors hover:bg-slate-800/60 last:border-b-0"
                        >
                          <td
                            className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-400"
                            data-testid={`product-id-${p.id}`}
                          >
                            {p.id}
                          </td>
                          <td
                            className="px-4 py-3 text-sm font-medium text-white"
                            data-testid={`product-name-${p.id}`}
                          >
                            {p.name}
                          </td>
                          <td
                            className="whitespace-nowrap px-4 py-3 text-sm font-semibold tabular-nums text-emerald-300"
                            data-testid={`product-price-${p.id}`}
                          >
                            R$ {parseFloat(p.price || 0).toFixed(2)}
                          </td>
                          <td
                            className="px-4 py-3 text-sm text-slate-300"
                            data-testid={`product-category-${p.id}`}
                          >
                            {p.categories?.name || "-"}
                          </td>
                          <td
                            className="px-4 py-3 text-sm text-slate-300"
                            data-testid={`product-supplier-${p.id}`}
                          >
                            {p.suppliers?.company_name || "-"}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              {isAdmin && <>
                              <button
                                onClick={() => {
                                  setEditingProduct(p);
                                  setShowEditModal(true);
                                }}
                                data-testid={`edit-product-${p.id}`}
                                className="inline-flex min-h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 border-slate-700 text-sky-300 hover:border-sky-700 hover:bg-sky-950/50"
                              >
                                <Edit className="w-4 h-4" /> Edit
                              </button>
                              <button
                                onClick={() => openConfirm(p.id)}
                                data-testid={`delete-product-${p.id}`}
                                className="inline-flex min-h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 border-slate-700 text-rose-300 hover:border-rose-700 hover:bg-rose-950/50"
                              >
                                <Trash2 className="w-4 h-4" /> Delete
                              </button>
                              </>}
                              <button
                                onClick={() => {
                                  setSelectedProduct(p);
                                  setShowDetails(true);
                                }}
                                data-testid={`view-details-product-${p.id}`}
                                className="inline-flex min-h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 border-indigo-600/60 bg-indigo-600/15 text-indigo-200 hover:bg-indigo-600/30"
                              >
                                <Search className="w-4 h-4" /> Detalhes
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 bg-slate-900 px-4 py-3">
                  <p
                    className="text-slate-400 text-sm"
                    data-testid="products-count"
                  >
                    Mostrando {(pagination.page - 1) * ITEMS_PER_PAGE + 1}–
                    {Math.min(
                      pagination.page * ITEMS_PER_PAGE,
                      pagination.total,
                    )}{" "}
                    de {pagination.total} produtos
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => handlePageChange(pagination.page - 1)}
                      disabled={pagination.page === 1}
                      data-testid="prev-page-button"
                      className="inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-sm font-medium text-slate-200 hover:border-slate-500 hover:bg-slate-700 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 disabled:opacity-50 disabled:cursor-not-allowed"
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
                      disabled={pagination.page === pagination.totalPages}
                      data-testid="next-page-button"
                      className="inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-sm font-medium text-slate-200 hover:border-slate-500 hover:bg-slate-700 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Próxima
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* MODAIS */}
      {/* MODAL DE DETALHES */}
      {showDetails && (
        <ProductDetailsModal
          product={selectedProduct}
          onClose={() => {
            setShowDetails(false);
            setSelectedProduct(null);
          }}
        />
      )}
      {isAdmin && showAddModal && (
        <AddProductModal
          onClose={() => setShowAddModal(false)}
          onAdd={handleAdd}
          preselectedCategory={
            categories.find((cat) => cat.name === selectedCategory)?.id || ""
          }
          preselectedSupplier={
            suppliers.find((sup) => sup.company_name === selectedSupplier)
              ?.id || ""
          }
        />
      )}
      {isAdmin && showEditModal && editingProduct && (
        <EditProductModal
          product={editingProduct}
          onClose={() => {
            setShowEditModal(false);
            setEditingProduct(null);
          }}
          onUpdate={handleUpdate}
        />
      )}
      <RulesModal isOpen={showRules} onClose={() => setShowRules(false)} />
      <ConfirmModal
        isOpen={showConfirm}
        message="Tem certeza que deseja excluir este produto?"
        onConfirm={confirmDelete}
        onCancel={() => {
          setShowConfirm(false);
          setDeleteId(null);
        }}
      />
    </>
  );
}
