// src/components/ProductCard.jsx
import { Link } from "react-router-dom";
import { AiOutlineShoppingCart } from "react-icons/ai";
import { useDispatch } from "react-redux";
import { addToCart } from "../../redux/features/cart/cartSlice";
import { toast } from "react-toastify";
import HeartIcon from "../products/HeartIcon";
import { getOptimizedProductImage } from "../../utils/imageOptimization";


const ProductCard = ({ p, onQuickBuy }) => {
  const dispatch = useDispatch();

  const addToCartHandler = (product) => {
    dispatch(addToCart({ ...product, qty: 1 }));
    toast.success("Added to cart", { autoClose: 1500 });
  };

  return (
    <article className="catalog-product-card">
      <div className="catalog-product-card__media">
        <Link to={`/product/${p._id}`} state={{ fromShop: p.shop?._id }}>
          <img
            src={getOptimizedProductImage(p.image, 400)}
            alt={p.name}
            loading="lazy"
            decoding="async"
          />
        </Link>

        <span className="catalog-product-card__brand">
          {p.brand}
        </span>

        <div className="catalog-product-card__favorite">
          <HeartIcon product={p} />
        </div>
      </div>

      <div className="catalog-product-card__details">
        <Link to={`/product/${p._id}`} state={{ fromShop: p.shop?._id }}>
          <h3 className="catalog-product-card__name">
            {p.name}
          </h3>
        </Link>

        <p className="catalog-product-card__description">
          {p.description || "A quality find from a ShopLink seller."}
        </p>

        <div className="catalog-product-card__footer">
          <div className="catalog-product-card__price-wrap">
            <strong>KES {Number(p.price || 0).toLocaleString()}</strong>
            <span>{Number(p.inStock || 0)} in stock</span>
          </div>

          <div className="catalog-product-card__actions">
            {onQuickBuy && (
              <button
                type="button"
                onClick={() => onQuickBuy(p)}
                className="catalog-product-card__quick-buy"
                aria-label={`Buy ${p.name} now`}
              >
                Buy quick
              </button>
            )}
            <button
              type="button"
              onClick={() => addToCartHandler(p)}
              className="catalog-product-card__add"
              aria-label={`Add ${p.name} to cart`}
            >
              <AiOutlineShoppingCart aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};

export default ProductCard;
