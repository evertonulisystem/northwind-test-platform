"use client";
import usePermissions from "@/components/usePermissions";

import ToastMessage from "@/components/ToastMessage";
import CategoryPagination from "@/components/CategoryPagination";
import { fetchAllCategories } from "@/lib/fetch-categories";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import {
  FolderOpen,
  Plus,
  Edit,
  Trash2,
  Search,
  X,
  Tag,
  FileText,
  Package,
  Eye,
} from "lucide-react";

export default function CategoriesPage() {
  const router = useRouter();
  const { isAdmin } = usePermissions();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [showConfirm, setShowConfirm] = useState(false);
  const [deleteId, setDeleteId] = useState(null);

  const [formData, setFormData] = useState({
    name: "",
    description: "",
  });

  const [errors, setErrors] = useState({
    name: "",
    description: "",
  });

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const headers = { "Content-Type": "application/json" };

      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      setCategories(await fetchAllCategories(headers));
    } catch (error) {
      toast.error(<ToastMessage testId="categories-fetch-categories-error-toast-2">{error.message || "Erro de conexão"}</ToastMessage>);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    // Limpa erro ao digitar
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    // Name
    if (!formData.name.trim()) {
      newErrors.name = "Nome da categoria é obrigatório";
    } else if (formData.name.length < 2 || formData.name.length > 50) {
      newErrors.name = "Deve ter entre 2 e 50 caracteres";
    }

    // Description
    if (!formData.description.trim()) {
      newErrors.description = "Descrição é obrigatória";
    } else if (
      formData.description.length < 10 ||
      formData.description.length > 200
    ) {
      newErrors.description = "Deve ter entre 10 e 200 caracteres";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error(<ToastMessage testId="categories-handle-submit-error-toast">{"Corrija os erros antes de salvar"}</ToastMessage>);
      return;
    }

    setLoading(true);

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        toast.error(<ToastMessage testId="categories-handle-submit-error-toast-2">{"Você precisa estar logado"}</ToastMessage>);
        setLoading(false);
        return;
      }

      const res = await fetch("/api/v1/categories", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      const result = await res.json();

      if (!res.ok) {
        toast.error(<ToastMessage testId="categories-handle-submit-error-toast-3">{result.mensagens?.[0] || "Erro ao cadastrar"}</ToastMessage>);
        setLoading(false);
        return;
      }

      //toast.success("Categoria cadastrada com sucesso!");
 toast.success(
    <ToastMessage testId="categories-handle-submit-success-toast">{<div data-testid="category-success-toast">
      Categoria cadastrada com sucesso!
    </div>}</ToastMessage>
  );




      fetchCategories();
      setCurrentPage(1); // Volta para a primeira página para ver a nova categoria
      setShowAddModal(false);
      setFormData({
        name: "",
        description: "",
      });
    } catch (error) {
      toast.error(<ToastMessage testId="categories-handle-submit-error-toast-4">{"Erro de rede"}</ToastMessage>);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (event) => {
    event.preventDefault();
    if (!validateForm()) {
      toast.error(<ToastMessage testId="categories-handle-update-error-toast">{"Corrija os erros antes de salvar"}</ToastMessage>);
      return;
    }

    setLoading(true);

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        toast.error(<ToastMessage testId="categories-handle-update-error-toast-2">{"Você precisa estar logado"}</ToastMessage>);
        setLoading(false);
        return;
      }

      const res = await fetch(`/api/v1/categories/${editingCategory.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      const result = await res.json();

      if (!res.ok) {
        toast.error(<ToastMessage testId="categories-handle-update-error-toast-3">{result.mensagens?.[0] || "Erro ao atualizar"}</ToastMessage>);
        setLoading(false);
        return;
      }

      if (!result.data || String(result.data.id) !== String(editingCategory.id)) {
        toast.error(<ToastMessage testId="categories-handle-update-error-toast-4">{"Não foi possível confirmar a atualização da categoria."}</ToastMessage>);
        return;
      }

      toast.success(<ToastMessage testId="categories-handle-update-success-toast">{"Categoria atualizada com sucesso!"}</ToastMessage>);
      await fetchCategories();
      setShowEditModal(false);
      setEditingCategory(null);
      setFormData({
        name: "",
        description: "",
      });
    } catch (error) {
      toast.error(<ToastMessage testId="categories-handle-update-error-toast-5">{"Erro de rede"}</ToastMessage>);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        toast.error(<ToastMessage testId="categories-handle-delete-error-toast">{"Você precisa estar logado"}</ToastMessage>);
        return;
      }

      const res = await fetch(`/api/v1/categories/${deleteId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await res.json();

      if (!res.ok) {
        // Mensagem específica para categoria em uso
        if (result.mensagens?.[0]?.includes("usada por produtos")) {
          toast.error(
            <ToastMessage testId="categories-handle-delete-error-toast-2">{"⚠️ Esta categoria não pode ser excluída pois está sendo usada por produtos. Primeiro remova ou altere a categoria dos produtos."}</ToastMessage>,
          );
        } else {
          toast.error(<ToastMessage testId="categories-handle-delete-error-toast-3">{result.mensagens?.[0] || "Erro ao excluir categoria"}</ToastMessage>);
        }
        setShowConfirm(false);
        setDeleteId(null);
        return;
      }

      toast.success(<ToastMessage testId="categories-handle-delete-success-toast">{"Categoria excluída com sucesso!"}</ToastMessage>);
      fetchCategories();
      setShowConfirm(false);
      setDeleteId(null);
    } catch (error) {
      toast.error(<ToastMessage testId="categories-handle-delete-error-toast-4">{"Erro de conexão ao excluir categoria"}</ToastMessage>);
      setShowConfirm(false);
      setDeleteId(null);
    }
  };

  const ITEMS_PER_PAGE = 8;
  const [currentPage, setCurrentPage] = useState(1);

  const filteredCategories = categories.filter((category) => {
    const name = category.name?.toLowerCase() || "";
    const description = category.description?.toLowerCase() || "";
    const search = searchTerm.toLowerCase();
    return name.includes(search) || description.includes(search);
  });

  const totalPages = Math.ceil(filteredCategories.length / ITEMS_PER_PAGE);
  useEffect(() => {
    setCurrentPage((page) => Math.min(page, Math.max(1, totalPages)));
  }, [totalPages]);

  const paginatedCategories = filteredCategories.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE,
  );

  return (
    <>
      <div className="min-h-screen bg-[radial-gradient(ellipse_at_top_right,_#153d39,_#0b1620_65%)] px-4 py-8 text-slate-100 sm:px-6">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="mb-6 grid grid-cols-1 items-center gap-x-5 gap-y-2 md:grid-cols-[minmax(0,1fr)_auto]">
            <h1 className="text-3xl font-semibold tracking-tight text-white md:col-start-1 md:row-start-1 sm:text-4xl">
              Gestão de Categorias
            </h1>
            <p className="text-sm text-slate-400 md:col-start-1 md:row-start-2">
              Cadastro e administração de categorias de produtos
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-3 md:col-start-2 md:row-start-1 md:row-span-2 md:mt-0">
              <button disabled={!isAdmin} title={!isAdmin ? "Disponível apenas para administradores" : undefined}
                onClick={() => setShowAddModal(true)}
                data-testid="add-category-btn"
                className="flex items-center justify-center gap-2 rounded-lg border border-emerald-400/40 bg-emerald-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
              >
                <Plus className="w-5 h-5" />
                Nova Categoria
              </button>

              <button data-testid="categories-back-to-products-btn"
                onClick={() => window.open("/products", "_blank")}
                className="flex items-center justify-center gap-2 rounded-lg border border-slate-600 px-4 py-3 text-sm text-slate-200 transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
              >
                <Package className="w-5 h-5" />
                Voltar para Produtos
              </button>
            </div>
          </div>

          {/* Search */}
          <div className="mb-4 rounded-xl border border-slate-700/80 bg-slate-900/65 p-4 sm:p-5">
            <div className="w-full sm:max-w-md">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Buscar categorias..."
                  className="w-full rounded-lg border border-slate-600 bg-slate-950/50 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                />
              </div>
            </div>
          </div>

          {/* Categories Grid */}
          {loading ? (
            <div className="rounded-2xl border border-slate-700/80 bg-slate-900/65 px-4 py-12 text-center text-slate-400">
              <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-b-2 border-emerald-400"></div>
              <p>Carregando categorias...</p>
            </div>
          ) : filteredCategories.length === 0 ? (
            <div className="rounded-2xl border border-slate-700/80 bg-slate-900/65 px-4 py-12 text-center text-slate-400">
              <FolderOpen className="mx-auto mb-4 h-12 w-12 opacity-50" />
              <p className="mb-4 text-lg">
                {searchTerm
                  ? "Nenhuma categoria encontrada"
                  : "Nenhuma categoria cadastrada"}
              </p>
              {!searchTerm && (
                <button disabled={!isAdmin} title={!isAdmin ? "Disponível apenas para administradores" : undefined} data-testid="create-first-category-btn"
                  onClick={() => setShowAddModal(true)}
                  className="rounded-lg bg-emerald-700 px-6 py-2 text-white transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                >
                  Cadastrar primeira categoria
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="divide-y divide-slate-700/70 overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-900/65 shadow-xl">
                {paginatedCategories.map((category) => (
                  <div
                    key={category.id}
                    className="group grid min-w-0 gap-4 p-4 transition hover:bg-emerald-950/20 sm:grid-cols-2 sm:p-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_auto] lg:items-center"
                  >
                    <div className="flex min-w-0 items-start">
                      <div className="flex min-w-0 items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-500/10">
                          <Tag className="h-5 w-5 text-emerald-300" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3
                            className="break-words text-sm font-semibold text-white"
                            title={category.name}
                          >
                            {category.name}
                          </h3>
                          <div className="mt-2 flex items-center gap-1.5 text-xs text-emerald-300">
                            <Package className="w-3 h-3" />
                            <span>Produtos</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="min-w-0">
                      <p
                        className="break-words text-sm leading-relaxed text-slate-300"
                        title={category.description}
                      >
                        {category.description}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:col-span-2 lg:col-span-1 lg:justify-end">
                      <button data-testid={`category-view-products-${category.id}`}
                        onClick={() =>
                          router.push(`/categories/${category.id}/products`)
                        }
                        className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg border px-3 py-2 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 border-emerald-400/40 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20"
                      >
                        <Eye className="w-4 h-4" />
                        Ver Produtos
                      </button>
                      <button data-testid={`edit-category-${category.id}`}
                        onClick={() => {
                          setEditingCategory(category);
                          setFormData({
                            name: category.name,
                            description: category.description,
                          });
                          setShowEditModal(true);
                        }}
                        className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg border px-3 py-2 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 border-slate-600 text-slate-200 hover:bg-slate-700"
                      >
                        <Edit className="w-4 h-4" />
                        Editar
                      </button>
                      <button data-testid={`delete-category-${category.id}`}
                        onClick={() => {
                          setDeleteId(category.id);
                          setShowConfirm(true);
                        }}
                        className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg border px-3 py-2 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 border-red-400/30 text-red-300 hover:bg-red-500/10"
                      >
                        <Trash2 className="w-4 h-4" />
                        Excluir
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {filteredCategories.length > 0 && (
                <CategoryPagination
                  key={currentPage}
                  currentPage={currentPage}
                  totalPages={totalPages}
                  totalItems={filteredCategories.length}
                  onPageChange={setCurrentPage}
                />
              )}
            </>
          )}
        </div>
      </div>

      {/* Add Modal */}
      {isAdmin && showAddModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="w-full max-w-md bg-slate-800 rounded-xl border border-slate-700 shadow-2xl">
            <div className="p-6 border-b border-slate-700">
              <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                <Plus className="h-5 w-5 text-emerald-300" />
                Nova Categoria
              </h2>
            </div>

            <form
              id="category-form"
              onSubmit={handleSubmit}
              className="p-6 space-y-4"
            >
              {/* Name */}
              <div>
                <label className="flex items-center gap-2 text-slate-300 text-sm font-medium mb-1">
                  <Tag className="w-4 h-4" />
                  Nome da Categoria <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg bg-slate-700 border border-slate-600 text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500 transition"
                  placeholder="Eletrônicos"
                />
                {errors.name && (
                 
                 <p 
                  data-testid="error-category-name"
                 className="text-red-400 text-xs mt-1">
                  {errors.name}
                 
                 </p>
                )}
              </div>

              {/* Description */}
              <div>
                <label className="flex items-center gap-2 text-slate-300 text-sm font-medium mb-1">
                  <FileText className="w-4 h-4" />
                  Descrição <span className="text-red-500">*</span>
                </label>
                <textarea
                  name="description"
                  data-testid="category-description-input"
                  value={formData.description}
                  onChange={handleChange}
                  rows={4}
                  className="w-full px-4 py-2.5 rounded-lg bg-slate-700 border border-slate-600 text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500 transition resize-none"
                  placeholder="Produtos eletrônicos como celulares, computadores, tablets e acessórios..."
                />
                {errors.description && (
                  <p
                  data-testid="error-category-description"
                  className="text-red-400 text-xs mt-1">
                    {errors.description}
                  </p>
                )}
              </div>
            </form>

            <div className="p-6 border-t border-slate-700 flex gap-3">
              <button
                type="submit"
                form="category-form"
                data-testid="save-category-btn"
                disabled={loading}
                className="flex-1 bg-emerald-600 text-white py-3 rounded-lg hover:bg-emerald-700 transition font-semibold disabled:opacity-50"
              >
                {loading ? "Salvando..." : "Salvar"}
              </button>
              <button
                type="button"
                 data-testid="cancel-category-btn"
                onClick={() => {
                  setShowAddModal(false);
                  setFormData({
                    name: "",
                    description: "",
                  });
                  setErrors({});
                }}
                className="flex-1 bg-slate-700 text-white py-3 rounded-lg hover:bg-slate-600 transition font-semibold"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="w-full max-w-md bg-slate-800 rounded-xl border border-slate-700 shadow-2xl">
            <div className="p-6 border-b border-slate-700">
              <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                <Edit className="h-5 w-5 text-emerald-300" />
                Editar Categoria
              </h2>
            </div>

            <form
              id="edit-category-form"
              onSubmit={handleUpdate}
              className="p-6 space-y-4"
            >
              {/* Name */}
              <div>
                <label className="flex items-center gap-2 text-slate-300 text-sm font-medium mb-1">
                  <Tag className="w-4 h-4" />
                  Nome da Categoria <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-lg bg-slate-700 border border-slate-600 text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500 transition"
                  placeholder="Eletrônicos"
                />
                {errors.name && (
                  <p data-testid="categories-categories-page-errors-name" className="text-red-400 text-xs mt-1">{errors.name}</p>
                )}
              </div>

              {/* Description */}
              <div>
                <label className="flex items-center gap-2 text-slate-300 text-sm font-medium mb-1">
                  <FileText className="w-4 h-4" />
                  Descrição <span className="text-red-500">*</span>
                </label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  rows={4}
                  className="w-full px-4 py-2.5 rounded-lg bg-slate-700 border border-slate-600 text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500 transition resize-none"
                  placeholder="Produtos eletrônicos como celulares, computadores, tablets e acessórios..."
                />
                {errors.description && (
                  <p data-testid="categories-categories-page-errors-description" className="text-red-400 text-xs mt-1">
                    {errors.description}
                  </p>
                )}
              </div>
            </form>

            <div className="p-6 border-t border-slate-700 flex gap-3">
              <button data-testid="update-category-btn"
                type="submit"
                form="edit-category-form"
                disabled={loading}
                className="flex-1 bg-emerald-600 text-white py-3 rounded-lg hover:bg-emerald-700 transition font-semibold disabled:opacity-50"
              >
                {loading ? "Atualizando..." : "Atualizar"}
              </button>
              <button
                type="button"
                  data-testid="cancel-edit-category-btn"
                onClick={() => {
                  setShowEditModal(false);
                  setEditingCategory(null);
                  setFormData({
                    name: "",
                    description: "",
                  });
                  setErrors({});
                }}
                className="flex-1 bg-slate-700 text-white py-3 rounded-lg hover:bg-slate-600 transition font-semibold"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Modal */}
      {showConfirm && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="w-full max-w-sm bg-slate-800 rounded-xl border border-slate-700 shadow-2xl p-6">
            <h3 className="text-xl font-bold text-white mb-4">
              Confirmar Exclusão
            </h3>
            <p className="text-slate-300 mb-6">
              Tem certeza que deseja excluir esta categoria?
            </p>
            <div className="flex gap-3">
              <button data-testid="confirm-delete-category-btn"
                onClick={handleDelete}
                className="flex-1 bg-red-600 text-white py-2 rounded-lg hover:bg-red-700 transition font-semibold"
              >
                Excluir
              </button>
              <button data-testid="cancel-delete-category-btn"
                onClick={() => {
                  setShowConfirm(false);
                  setDeleteId(null);
                }}
                className="flex-1 bg-slate-700 text-white py-2 rounded-lg hover:bg-slate-600 transition font-semibold"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
