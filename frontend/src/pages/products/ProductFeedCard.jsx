import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { FaComment, FaMapMarkerAlt, FaShoppingCart, FaStar, FaStore } from "react-icons/fa";
import { useCreateReviewMutation } from "../../redux/Api/productApiSlice";
import { addToCart } from "../../redux/features/cart/cartSlice";
import { useDispatch } from "react-redux";
import HeartIcon from "./HeartIcon";
import { getOptimizedProductImage } from "../../utils/imageOptimization";
import "./ProductFeedCard.css";

const ProductFeedCard = ({ product }) => {
  const dispatch = useDispatch();
  const { userInfo } = useSelector((state) => state.auth);
  const [comment, setComment] = useState("");
  const [rating, setRating] = useState("5");
  const [createReview, { isLoading }] = useCreateReviewMutation();
  const reviews = useMemo(
    () => [...(product.reviews || [])].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)),
    [product.reviews]
  );
  const userId = String(userInfo?._id || userInfo?.id || "");
  const hasReviewed = userId && reviews.some((review) => (
    String(review.user?._id || review.user || "") === userId
  ));
  const shop = typeof product.shop === "object" ? product.shop : null;

  const addToCartHandler = () => {
    dispatch(addToCart({ ...product, qty: 1 }));
    toast.success("Added to cart", { autoClose: 1500 });
  };

  const submitComment = async (event) => {
    event.preventDefault();
    try {
      await createReview({ productId: product._id, rating: Number(rating), comment: comment.trim() }).unwrap();
      setComment("");
      toast.success("Your review was posted");
    } catch (error) {
      toast.error(error?.data?.message || error?.data || error?.error || "Could not post your review");
    }
  };

  return (
    <article className="product-feed-card">
      <header className="product-feed-card__header">
        <span className="product-feed-card__avatar"><FaStore aria-hidden="true" /></span>
        <div className="product-feed-card__seller">
          <strong>{shop?.name || product.brand || "ShopLink seller"}</strong>
          <span>
            {shop?.location ? <><FaMapMarkerAlt aria-hidden="true" /> {shop.location}</> : "Shared a product"}
          </span>
        </div>
        <span className="product-feed-card__rating"><FaStar aria-hidden="true" /> {Number(product.rating || 0).toFixed(1)}</span>
      </header>

      <Link to={`/product/${product._id}`} className="product-feed-card__image-link">
        <img
          src={getOptimizedProductImage(product.image, 900)}
          alt={product.name}
          loading="lazy"
          decoding="async"
        />
      </Link>

      <div className="product-feed-card__body">
        <div className="product-feed-card__product-heading">
          <div>
            <Link to={`/product/${product._id}`}><h3>{product.name}</h3></Link>
            <p>{product.description || "A quality find from a ShopLink seller."}</p>
          </div>
          <strong>KES {Number(product.price || 0).toLocaleString()}</strong>
        </div>
        <div className="product-feed-card__actions">
          <div className="product-feed-card__favorite">
            <HeartIcon product={product} />
            <span>{Number(product.favoriteCount || 0)} favorites</span>
          </div>
          <span><FaStar aria-hidden="true" /> {Number(product.numReviews || reviews.length)} reviews</span>
          <button type="button" onClick={addToCartHandler} aria-label={`Add ${product.name} to cart`}>
            <FaShoppingCart aria-hidden="true" /> Add
          </button>
        </div>

        <section className="product-feed-card__comments" aria-label={`Reviews for ${product.name}`}>
          <h4><FaComment aria-hidden="true" /> Reviews &amp; comments</h4>
          {reviews.length ? (
            <div className="product-feed-card__review-list">
              {reviews.slice(0, 2).map((review) => (
                <article className="product-feed-card__review" key={review._id}>
                  <div><strong>{review.name || "Shopper"}</strong><span><FaStar aria-hidden="true" /> {Number(review.rating).toFixed(0)}</span></div>
                  <p>{review.comment}</p>
                </article>
              ))}
              {reviews.length > 2 && <Link to={`/product/${product._id}`} className="product-feed-card__all-reviews">See all {reviews.length} reviews</Link>}
            </div>
          ) : (
            <p className="product-feed-card__empty-comments">No reviews yet. Be the first to share what you think.</p>
          )}

          {userInfo ? (
            hasReviewed ? (
              <p className="product-feed-card__reviewed">You’ve already reviewed this product.</p>
            ) : (
              <form className="product-feed-card__comment-form" onSubmit={submitComment}>
                <label className="sr-only" htmlFor={`feed-rating-${product._id}`}>Your rating</label>
                <select id={`feed-rating-${product._id}`} value={rating} onChange={(event) => setRating(event.target.value)} aria-label="Your rating">
                  {[5, 4, 3, 2, 1].map((value) => <option value={value} key={value}>{value} star{value === 1 ? "" : "s"}</option>)}
                </select>
                <label className="sr-only" htmlFor={`feed-comment-${product._id}`}>Write a review</label>
                <input
                  id={`feed-comment-${product._id}`}
                  value={comment}
                  onChange={(event) => setComment(event.target.value)}
                  placeholder="Write a review or comment..."
                  maxLength={1000}
                  required
                />
                <button type="submit" disabled={isLoading || !comment.trim()}>{isLoading ? "Posting…" : "Post"}</button>
              </form>
            )
          ) : (
            <p className="product-feed-card__sign-in"><Link to="/login">Sign in</Link> to leave a review.</p>
          )}
        </section>
      </div>
    </article>
  );
};

export default ProductFeedCard;
