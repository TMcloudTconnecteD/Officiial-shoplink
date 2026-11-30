import { useSelector } from "react-redux";
import { selectFavoriteProduct } from "../../redux/features/favorites/favoriteSlice";
import Product from "./Product";
import { FaHeart } from "react-icons/fa";

const Favorites = () => {
  const favorites = useSelector(selectFavoriteProduct);

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-6 flex items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">Your saved finds</p>
          <h1 className="mt-1 flex items-center gap-2 text-xl font-bold text-slate-900 sm:text-2xl">
            Favorite products <FaHeart className="text-rose-500" aria-hidden="true" />
          </h1>
        </div>
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
          {favorites.length} saved
        </span>
      </header>

      {favorites.length ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
          {favorites.map((product) => <Product key={product._id} product={product} />)}
        </div>
      ) : (
        <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center">
          <FaHeart className="mx-auto text-2xl text-rose-300" aria-hidden="true" />
          <h2 className="mt-3 text-base font-semibold text-slate-800">No favorites yet</h2>
          <p className="mt-1 text-sm text-slate-500">Tap the heart on a product to keep it here.</p>
        </section>
      )}
    </main>
  );
};

export default Favorites;