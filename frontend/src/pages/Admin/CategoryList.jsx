import { useState } from "react";
import { FaPencilAlt, FaTrashAlt } from "react-icons/fa";
import { toast } from "react-toastify";
import {
  useCreateCategoryMutation,
  useDeleteCategoryMutation,
  useFetchCategoriesQuery,
  useUpdateCategoryMutation,
} from "../../redux/Api/categoryApiSlice";
import CategoryForm from "../../components/CategoryForm";
import Modal from "../../components/Modal";
import AdminMenu from "./AdminMenu";
import {
  CATEGORY_ICON_COLORS,
  CATEGORY_ICON_MAP,
  getCategoryIconKey,
} from "../../utils/categoryIcons";

const CategoryList = () => {
  const { data: categoriesData = [], isLoading, isError } = useFetchCategoriesQuery();
  const categories = Array.isArray(categoriesData)
    ? categoriesData
    : Array.isArray(categoriesData?.categories) ? categoriesData.categories : [];
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("FaBox");
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [updatingName, setUpdatingName] = useState("");
  const [updatingIcon, setUpdatingIcon] = useState("FaBox");
  const [modalVisible, setModalVisible] = useState(false);

  const [createCategory] = useCreateCategoryMutation();
  const [updateCategory] = useUpdateCategoryMutation();
  const [deleteCategory] = useDeleteCategoryMutation();

  const handleCreateCategory = async (event) => {
    event.preventDefault();
    if (!name.trim()) {
      toast.error("Please enter a category name");
      return;
    }

    try {
      const created = await createCategory({ name: name.trim(), icon }).unwrap();
      if (created.error) {
        toast.error(created.error);
        return;
      }
      setName("");
      setIcon("FaBox");
      toast.success(`${created.name} created successfully`);
    } catch (error) {
      console.error("Error creating category:", error);
      toast.error(error?.data?.message || "Could not create category. Try again.");
    }
  };

  const openUpdate = (category) => {
    setSelectedCategory(category);
    setUpdatingName(category.name);
    setUpdatingIcon(getCategoryIconKey(category));
    setModalVisible(true);
  };

  const handleUpdateCategory = async (event) => {
    event.preventDefault();
    if (!updatingName.trim()) {
      toast.error("Please enter a category name");
      return;
    }

    try {
      const updated = await updateCategory({
        categoryId: selectedCategory._id,
        updatedCategory: { name: updatingName.trim(), icon: updatingIcon },
      }).unwrap();
      if (updated.error) {
        toast.error(updated.error);
        return;
      }
      setSelectedCategory(null);
      setUpdatingName("");
      setModalVisible(false);
      toast.success(`${updated.name} updated successfully`);
    } catch (error) {
      console.error("Error updating category:", error);
      toast.error(error?.data?.message || "Could not update category. Try again.");
    }
  };

  const handleDeleteCategory = async (categoryToDelete = selectedCategory) => {
    if (!categoryToDelete) return;
    try {
      const deleted = await deleteCategory(categoryToDelete._id).unwrap();
      setSelectedCategory(null);
      setModalVisible(false);
      toast.success(`${deleted.name} deleted successfully`);
    } catch (error) {
      console.error("Error deleting category:", error);
      toast.error(error?.data?.message || "Could not delete category. Try again.");
    }
  };

  return (
    <div className="flex flex-col md:ml-[10rem] md:flex-row">
      <AdminMenu />
      <main className="min-w-0 p-4 md:w-3/4">
        <header className="mb-5">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-emerald-700">Marketplace setup</p>
          <h1 className="mt-1 text-2xl font-black text-slate-900">Manage categories</h1>
          <p className="mt-1 text-sm text-slate-600">Choose a recognizable icon for each category. New categories default to a general box icon.</p>
        </header>

        <CategoryForm
          value={name}
          setValue={setName}
          iconValue={icon}
          setIconValue={setIcon}
          handleSubmit={handleCreateCategory}
        />

        <section className="mt-6" aria-label="Existing categories">
          {isLoading && <p className="rounded-xl bg-white p-4 text-slate-600">Loading categories…</p>}
          {isError && <p role="alert" className="rounded-xl bg-rose-50 p-4 text-rose-800">Categories could not be loaded.</p>}
          {!isLoading && !isError && categories.length === 0 && (
            <p className="rounded-xl bg-white p-4 text-slate-600">No categories have been created yet.</p>
          )}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {categories.map((category) => {
              const iconKey = getCategoryIconKey(category);
              const Icon = CATEGORY_ICON_MAP[iconKey] || CATEGORY_ICON_MAP.FaBox;
              const color = CATEGORY_ICON_COLORS[iconKey] || CATEGORY_ICON_COLORS.FaBox;

              return (
                <article key={category._id} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <span
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-xl"
                    style={{ color, backgroundColor: `${color}18` }}
                    aria-hidden="true"
                  >
                    <Icon className="text-lg" />
                  </span>
                  <strong className="min-w-0 flex-1 truncate text-sm text-slate-800">{category.name}</strong>
                  <button
                    type="button"
                    onClick={() => openUpdate(category)}
                    className="grid h-9 w-9 place-items-center rounded-lg text-slate-600 transition-colors hover:bg-emerald-50 hover:text-emerald-800"
                    aria-label={`Edit ${category.name}`}
                  >
                    <FaPencilAlt aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Delete the "${category.name}" category?`)) {
                        handleDeleteCategory(category);
                      }
                    }}
                    className="grid h-9 w-9 place-items-center rounded-lg text-rose-600 transition-colors hover:bg-rose-50"
                    aria-label={`Delete ${category.name}`}
                  >
                    <FaTrashAlt aria-hidden="true" />
                  </button>
                </article>
              );
            })}
          </div>
        </section>

        <Modal isOpen={modalVisible} onClose={() => setModalVisible(false)}>
          <CategoryForm
            value={updatingName}
            setValue={setUpdatingName}
            iconValue={updatingIcon}
            setIconValue={setUpdatingIcon}
            handleSubmit={handleUpdateCategory}
            buttonText="Save changes"
          />
        </Modal>
      </main>
    </div>
  );
};

export default CategoryList;
