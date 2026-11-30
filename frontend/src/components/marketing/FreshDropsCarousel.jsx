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
import { useGetFreshDropsQuery, useGetPromoSettingsQuery, useLogPromoEventMutation } from "../../redux/Api/marketingApiSlice";
import PromoProductCard from "./PromoProductCard";
import { promoEnabled, reportPromoEvent } from "./marketingUtils";

const ROTATION_INTERVAL = 5000;
const MAX_DISCOVER_PRODUCTS = 5;

const formatPrice = (price) => {
  const amount = Number(price);
  return Number.isFinite(amount) ? `KES ${amount.toLocaleString()}` : null;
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

  const activeProduct = products[activeIndex];
  const nextProduct = products[(activeIndex + 1) % products.length];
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

  const goToNext = useCallback(() => goToSlide(activeIndex + 1), [activeIndex, goToSlide]);
  const goToPrevious = useCallback(() => goToSlide(activeIndex - 1), [activeIndex, goToSlide]);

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
    const timer = window.setInterval(goToNext, ROTATION_INTERVAL);
    return () => window.clearInterval(timer);
  }, [goToNext, isTemporarilyPaused, prefersReducedMotion, products.length]);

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

  const price = formatPrice(activeProduct.price);
  const shopName = typeof activeProduct.shop === "object" ? activeProduct.shop?.name : "";

  return (
    <div
      className="marketing-fresh-discovery marketing-fresh-discovery--carousel"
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
      <img
        className="marketing-fresh-discovery__backdrop"
        src={activeProduct.image}
        alt=""
        aria-hidden="true"
      />
      <span className="marketing-fresh-discovery__tint" aria-hidden="true" />
      <span className="marketing-fresh-discovery__orbit" aria-hidden="true" />

      <article
        className="marketing-fresh-slide"
        key={activeProduct._id}
        aria-label={`${activeIndex + 1} of ${products.length}`}
      >
        <div className="marketing-fresh-slide__image-frame">
          <img
            className="marketing-fresh-slide__image"
            src={activeProduct.image}
            alt={activeProduct.name}
            width="640"
            height="640"
            decoding="async"
            fetchPriority="high"
          />
        </div>
        <div className="marketing-fresh-slide__copy">
          <span className="marketing-fresh-discovery__eyebrow">Good finds, close by</span>
          <h3 title={activeProduct.name}>{activeProduct.name}</h3>
          {shopName && <p className="marketing-fresh-slide__shop">{shopName}</p>}
          {price && <p className="marketing-fresh-slide__price">{price}</p>}
          <div className="marketing-fresh-slide__links">
            <Link className="marketing-fresh-slide__primary" to={`/product/${activeProduct._id}`}>
              View product <FaArrowRight aria-hidden="true" />
            </Link>
            <Link className="marketing-fresh-slide__secondary" to="/shop">Explore the marketplace</Link>
          </div>
        </div>
      </article>

      <div className="marketing-fresh-controls" aria-label="Carousel controls">
        <button type="button" onClick={goToPrevious} aria-label="Previous product">
          <FaChevronLeft aria-hidden="true" />
        </button>
        <div className="marketing-fresh-controls__dots" aria-label="Choose a product">
          {products.map((product, index) => (
            <button
              type="button"
              key={product._id}
              className={index === activeIndex ? "is-active" : ""}
              aria-label={`Show product ${index + 1}: ${product.name}`}
              aria-current={index === activeIndex ? "true" : undefined}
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
    isLoading,
    isError,
  } = useGetFreshDropsQuery(undefined, { skip: !isEnabled });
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

  const discoverProducts = useMemo(() => {
    const leftCardProductId = products[0]?._id;
    return products
      .filter((product) => product._id !== leftCardProductId && product.image)
      .slice(0, MAX_DISCOVER_PRODUCTS);
  }, [products]);

  if (!isEnabled) return null;

  if (isLoading && !products.length) {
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
          <div className="marketing-fresh-layout__empty" role={isError ? "status" : undefined}>
            {isError ? "New arrivals are temporarily unavailable." : "Check back soon for fresh arrivals."}
          </div>
        )}
        {!isError && discoverProducts.length >= 2
          ? <DiscoveryCarousel products={discoverProducts} />
          : <StaticDiscoveryPanel />}
      </div>
    </section>
  );
};

export default FreshDropsCarousel;
