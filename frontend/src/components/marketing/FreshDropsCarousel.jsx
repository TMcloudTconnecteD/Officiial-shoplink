import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FaArrowRight,
  FaChevronLeft,
  FaChevronRight,
  FaPause,
  FaPlay,
  FaStar,
} from "react-icons/fa";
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
  const touchStartX = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isTouching, setIsTouching] = useState(false);
  const [isDocumentVisible, setIsDocumentVisible] = useState(() => !document.hidden);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  const [announcement, setAnnouncement] = useState("");

  const activeSlideIndex = activeIndex < products.length ? activeIndex : 0;
  const activeProduct = products[activeSlideIndex];
  const nextProduct = products[(activeSlideIndex + 1) % products.length];
  const productRoute = `/product/${activeProduct._id}`;
  const productPrice = formatPrice(activeProduct.price);
  const isTemporarilyPaused = isPaused || isHovered || isFocused || isTouching || !isDocumentVisible;

  const announceProduct = useCallback((index) => {
    const product = products[index];
    if (product) setAnnouncement(`${index + 1} of ${products.length}: ${product.name}`);
  }, [products]);

  const goToSlide = useCallback((index, announce = true) => {
    const nextIndex = (index + products.length) % products.length;
    setActiveIndex(nextIndex);
    if (announce) announceProduct(nextIndex);
  }, [announceProduct, products.length]);

  const goToNext = useCallback(() => goToSlide(activeSlideIndex + 1), [activeSlideIndex, goToSlide]);
  const goToPrevious = useCallback(() => goToSlide(activeSlideIndex - 1), [activeSlideIndex, goToSlide]);
  const advanceAutomatically = useCallback(
    () => goToSlide(activeSlideIndex + 1, false),
    [activeSlideIndex, goToSlide]
  );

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

  const handleKeyDown = (event) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      goToNext();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      goToPrevious();
    }
  };

  const handleFocus = () => setIsFocused(true);
  const handleBlur = (event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setIsFocused(false);
  };

  const handleTouchStart = (event) => {
    touchStartX.current = event.touches[0]?.clientX ?? null;
    setIsTouching(true);
  };

  const handleTouchEnd = (event) => {
    const endX = event.changedTouches[0]?.clientX;
    if (touchStartX.current !== null && typeof endX === "number") {
      const distance = endX - touchStartX.current;
      if (Math.abs(distance) > 40) {
        if (distance < 0) goToNext();
        else goToPrevious();
      }
    }
    touchStartX.current = null;
    setIsTouching(false);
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
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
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

      {products.length > 1 && (
        <div className="marketing-fresh-controls" role="group" aria-label="Carousel controls">
          <button type="button" onClick={goToPrevious} aria-label="Previous product">
            <FaChevronLeft aria-hidden="true" />
          </button>
          <div className="marketing-fresh-controls__dots" role="group" aria-label="Choose a product">
            {products.map((product, index) => (
              <button
                type="button"
                key={product._id}
                className={index === activeSlideIndex ? "is-active" : ""}
                aria-label={`Show product ${index + 1}: ${product.name}`}
                aria-current={index === activeSlideIndex ? "true" : undefined}
                onClick={() => goToSlide(index)}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              setIsPaused((paused) => !paused);
              setAnnouncement(isPaused ? "Carousel playback resumed" : "Carousel paused");
            }}
            aria-label={isPaused ? "Play carousel" : "Pause carousel"}
          >
            {isPaused ? <FaPlay aria-hidden="true" /> : <FaPause aria-hidden="true" />}
          </button>
          <button type="button" onClick={goToNext} aria-label="Next product">
            <FaChevronRight aria-hidden="true" />
          </button>
        </div>
      )}
      <span className="marketing-fresh-live" aria-live={announcement ? "polite" : "off"} aria-atomic="true">
        {announcement}
      </span>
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
