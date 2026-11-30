import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FaArrowRight, FaStar } from "react-icons/fa";
import { Link } from "react-router-dom";
import {
  useGetFeaturedPromoProductsQuery,
  useGetFreshDropsQuery,
  useGetPromoSettingsQuery,
  useLogPromoEventMutation,
} from "../../redux/Api/marketingApiSlice";
import { useGetProductsQuery } from "../../redux/Api/productApiSlice";
import PromoProductCard from "./PromoProductCard";
import { promoEnabled, reportPromoEvent } from "./marketingUtils";

const ROTATION_INTERVAL = 5000;
const MAX_DISCOVER_PRODUCTS = 8;
const DISCOVER_THEMES = ["green", "teal", "cream"];

const formatPrice = (price) => {
  if (price === null || price === undefined || price === "") return null;
  const amount = Number(price);
  return Number.isFinite(amount) ? `KES ${amount.toLocaleString("en-KE")}` : null;
};

const StaticDiscoveryPanel = () => (
  <aside className="marketing-fresh-discovery" aria-label="Explore the ShopLink marketplace">
    <div className="marketing-fresh-discovery__content">
      <span className="marketing-fresh-discovery__eyebrow">Good finds, close by</span>
      <h3>There’s more to discover.</h3>
      <p>Explore products from shops across the ShopLink marketplace.</p>
      <Link to="/shop">Explore the marketplace <span aria-hidden="true">→</span></Link>
    </div>
    <span className="marketing-fresh-discovery__orbit" aria-hidden="true" />
  </aside>
);

const DiscoverySkeleton = () => (
  <div
    className="marketing-fresh-discovery marketing-fresh-discovery--skeleton"
    role="status"
    aria-label="Loading featured products"
  >
    <span className="marketing-fresh-skeleton-panel" aria-hidden="true" />
  </div>
);

const DiscoveryCarousel = ({ products }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isTouching, setIsTouching] = useState(false);
  const [isDocumentVisible, setIsDocumentVisible] = useState(() => !document.hidden);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  const activeSlideIndex = activeIndex < products.length ? activeIndex : 0;
  const activeProduct = products[activeSlideIndex];
  const nextProduct = products[(activeSlideIndex + 1) % products.length];
  const productRoute = `/product/${activeProduct._id}`;
  const productPrice = formatPrice(activeProduct.price);
  const isTemporarilyPaused = isHovered || isFocused || isTouching || !isDocumentVisible;
  const advanceAutomatically = useCallback(() => {
    setActiveIndex((index) => (index + 1) % products.length);
  }, [products.length]);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handleMotionChange = (event) => setPrefersReducedMotion(event.matches);
    mediaQuery.addEventListener("change", handleMotionChange);
    return () => mediaQuery.removeEventListener("change", handleMotionChange);
  }, []);

  useEffect(() => {
    const handleVisibilityChange = () => setIsDocumentVisible(!document.hidden);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);

  useEffect(() => {
    if (activeIndex < products.length) return;
    setActiveIndex(0);
  }, [activeIndex, products.length]);

  useEffect(() => {
    if (!nextProduct?.image) return;
    const image = new window.Image();
    image.src = nextProduct.image;
  }, [nextProduct]);

  useEffect(() => {
    if (prefersReducedMotion || isTemporarilyPaused || products.length < 2) return undefined;
    const timer = window.setInterval(advanceAutomatically, ROTATION_INTERVAL);
    return () => window.clearInterval(timer);
  }, [advanceAutomatically, isTemporarilyPaused, prefersReducedMotion, products.length]);

  const handleFocus = () => setIsFocused(true);
  const handleBlur = (event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setIsFocused(false);
  };

  const shopName = typeof activeProduct.shop === "object" ? activeProduct.shop?.name : "";
  const theme = DISCOVER_THEMES[activeSlideIndex % DISCOVER_THEMES.length];

  return (
    <div
      className={`marketing-fresh-discovery marketing-fresh-discovery--carousel marketing-fresh-discovery--theme-${theme}`}
      role="region"
      aria-roledescription="carousel"
      aria-label="Discover new products"
      tabIndex={0}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onTouchStart={() => setIsTouching(true)}
      onTouchEnd={() => setIsTouching(false)}
      onTouchCancel={() => setIsTouching(false)}
    >
      <div className="marketing-fresh-discovery__surface" aria-hidden="true">
        <img className="marketing-fresh-discovery__backdrop" src={activeProduct.image} alt="" />
        <span className="marketing-fresh-discovery__tint" />
        <span className="marketing-fresh-discovery__orbit" />
      </div>

      <article
        className="marketing-fresh-slide"
        key={activeProduct._id}
        aria-label={`${activeSlideIndex + 1} of ${products.length}`}
      >
        <Link
          className="marketing-fresh-slide__image-link"
          to={productRoute}
          aria-label={`View ${activeProduct.name}`}
        >
          <img
            className="marketing-fresh-slide__image"
            src={activeProduct.image}
            alt={activeProduct.name}
            width="640"
            height="640"
            decoding="async"
            fetchPriority="high"
          />
        </Link>
        <div className="marketing-fresh-slide__copy">
          <span className="marketing-fresh-discovery__eyebrow">Good finds, close by</span>
          <h3 title={activeProduct.name}>
            <Link to={productRoute}>{activeProduct.name}</Link>
          </h3>
          <p className="marketing-fresh-slide__shop">
            {shopName || "A find from the ShopLink marketplace."}
          </p>
          {productPrice && <p className="marketing-fresh-slide__price">{productPrice}</p>}
          <div className="marketing-fresh-slide__links">
            <Link className="marketing-fresh-slide__primary" to="/shop">
              Explore the marketplace <FaArrowRight aria-hidden="true" />
            </Link>
          </div>
        </div>
      </article>

    </div>
  );
};

const FreshDropsSkeleton = () => (
  <div className="marketing-fresh-layout marketing-fresh-layout--loading" aria-hidden="true">
    <div className="marketing-fresh-skeleton-card" />
    <div className="marketing-fresh-skeleton-panel" />
  </div>
);

const FreshDropsCarousel = () => {
  const railRef = useRef(null);
  const { data: settings } = useGetPromoSettingsQuery();
  const isEnabled = promoEnabled(settings, "freshDrops");
  const {
    data: products = [],
    isLoading: isFreshDropsLoading,
    isError: isFreshDropsError,
  } = useGetFreshDropsQuery(undefined, { skip: !isEnabled });
  const {
    data: featuredProducts = [],
    isLoading: isFeaturedProductsLoading,
    isError: isFeaturedProductsError,
  } = useGetFeaturedPromoProductsQuery(undefined, { skip: !isEnabled });
  const [logEvent] = useLogPromoEventMutation();

  useEffect(() => {
    if (!products.length || !isEnabled) return undefined;
    reportPromoEvent(logEvent, "freshDrops", "impression");
    const timer = window.setInterval(() => {
      const rail = railRef.current;
      if (!rail || rail.matches(":hover") || rail.dataset.touching === "true") return;
      const firstCard = rail.querySelector(".marketing-product-card");
      const amount = firstCard ? firstCard.getBoundingClientRect().width + 16 : rail.clientWidth;
      if (rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - amount) {
        rail.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        rail.scrollBy({ left: amount, behavior: "smooth" });
      }
    }, 4000);
    return () => window.clearInterval(timer);
  }, [isEnabled, logEvent, products.length]);

  // Keep the new-arrivals rail independent, but avoid repeating its lead product.
  const discoverProducts = useMemo(() => {
    const leftCardProductId = products[0]?._id;
    return featuredProducts
      .filter((product) => (
        product?._id
        && product.name
        && product.image
        && product._id !== leftCardProductId
      ))
      .slice(0, MAX_DISCOVER_PRODUCTS);
  }, [featuredProducts, products]);
  const shouldLoadCatalogFallback = (
    isEnabled
    && !isFeaturedProductsLoading
    && !isFeaturedProductsError
    && discoverProducts.length === 0
  );
  const {
    data: catalogData,
    isLoading: isCatalogLoading,
    isError: isCatalogError,
  } = useGetProductsQuery(
    { keyword: "" },
    { skip: !shouldLoadCatalogFallback }
  );
  const catalogDiscoverProducts = useMemo(() => {
    const leftCardProductId = products[0]?._id;
    const catalogProducts = Array.isArray(catalogData?.products) ? catalogData.products : [];
    return catalogProducts
      .filter((product) => (
        product?._id
        && product.name
        && product.image
        && product.inStock > 0
        && product._id !== leftCardProductId
      ))
      .slice(0, MAX_DISCOVER_PRODUCTS);
  }, [catalogData, products]);
  const carouselProducts = discoverProducts.length ? discoverProducts : catalogDiscoverProducts;
  const isDiscoveryLoading = (
    (isFeaturedProductsLoading && !featuredProducts.length)
    || (shouldLoadCatalogFallback && isCatalogLoading)
  );

  if (!isEnabled) return null;

  if (isFreshDropsLoading && !products.length) {
    return (
      <section className="marketing-section marketing-section--new-arrivals" aria-label="New arrivals">
        <div className="marketing-section__heading">
          <div className="marketing-section__title">
            <span className="marketing-section__icon marketing-section__icon--new"><FaStar aria-hidden="true" /></span>
            <div>
              <span className="marketing-eyebrow">New in</span>
              <h2>New Arrivals</h2>
              <p className="marketing-section__subtitle">Fresh drops from shops across ShopLink.</p>
            </div>
          </div>
        </div>
        <FreshDropsSkeleton />
      </section>
    );
  }

  return (
    <section className="marketing-section marketing-section--new-arrivals" aria-label="New arrivals">
      <div className="marketing-section__heading">
        <div className="marketing-section__title">
          <span className="marketing-section__icon marketing-section__icon--new"><FaStar aria-hidden="true" /></span>
          <div>
            <span className="marketing-eyebrow">New in</span>
            <h2>New Arrivals</h2>
            <p className="marketing-section__subtitle">Fresh drops from shops across ShopLink.</p>
          </div>
        </div>
        <span className="marketing-section__note">Just added to the marketplace</span>
      </div>
      <div className="marketing-fresh-layout">
        {products.length > 0 ? (
          <div
            className="marketing-product-rail"
            ref={railRef}
            onTouchStart={(event) => { event.currentTarget.dataset.touching = "true"; }}
            onTouchEnd={(event) => { event.currentTarget.dataset.touching = "false"; }}
          >
            {products.map((product) => (
              <PromoProductCard key={product._id} product={product} module="freshDrops" variant="fresh" />
            ))}
          </div>
        ) : (
          <div className="marketing-fresh-layout__empty" role={isFreshDropsError ? "status" : undefined}>
            {isFreshDropsError ? "New arrivals are temporarily unavailable." : "Check back soon for fresh arrivals."}
          </div>
        )}
        {isDiscoveryLoading ? (
          <DiscoverySkeleton />
        ) : !isFeaturedProductsError && !isCatalogError && carouselProducts.length > 0 ? (
          <DiscoveryCarousel products={carouselProducts} />
        ) : (
          <StaticDiscoveryPanel />
        )}
      </div>
    </section>
  );
};

export default FreshDropsCarousel;
