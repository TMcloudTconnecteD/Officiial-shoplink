import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { MotionConfig, motion as Motion } from "framer-motion";
import { FaArrowRight, FaHeart, FaStar, FaTag } from "react-icons/fa";
import { useGetProductsQuery, useGetTopProductsQuery } from "../redux/Api/productApiSlice";
import { useGetPromoSettingsQuery } from "../redux/Api/marketingApiSlice";

import UltraLoader from "../components/UltraLoader";
import Message from "../components/Message";
import Product from "./products/Product";
import HeroSection from "../components/sections/HeroSection";
import CategoryStrip from "../components/sections/CategoryStrip";
import TrustSection from "../components/sections/TrustSection";
import TrendingNowStrip from "../components/marketing/TrendingNowStrip";
import FreshDropsCarousel from "../components/marketing/FreshDropsCarousel";
import SellerSpotlightCard from "../components/marketing/SellerSpotlightCard";
import { getOptimizedProductImage } from "../utils/imageOptimization";
import "./HomeUpdated1.css";

const FeaturedMallTakeover = lazy(() => import("../components/sections/FeaturedMallTakeover.jsx"));

const HomeUpdated1 = () => {
  const location = useLocation();
  const { userInfo } = useSelector((state) => state.auth);
  const keyword = new URLSearchParams(location.search).get("keyword")?.trim() || "";
  const { data, isLoading, error } = useGetProductsQuery(
    { keyword },
    { skip: !keyword }
  );
  const { data: topProductsData } = useGetTopProductsQuery();
  const { data: promoSettings } = useGetPromoSettingsQuery();
  const [showLoader, setShowLoader] = useState(true);

  const bestRatedProducts = useMemo(() => {
    const products = Array.isArray(topProductsData) ? topProductsData : [];
    return products
      .filter((product) => Number(product.rating) > 0 && Number(product.numReviews || product.reviews?.length) > 0)
      .sort((a, b) => (
        (Number(b.rating) || 0) - (Number(a.rating) || 0)
        || (Number(b.numReviews || b.reviews?.length) || 0) - (Number(a.numReviews || a.reviews?.length) || 0)
      ))
      .slice(0, 4);
  }, [topProductsData]);

  const customer = !userInfo?.isAdmin && !userInfo?.isSuperAdmin;
  const rewardsLink = userInfo ? "/student-friendly" : "/register?redirect=%2Fstudent-friendly";

  useEffect(() => {
    const timer = setTimeout(() => setShowLoader(false), 1000);
    return () => clearTimeout(timer);
  }, []);

  if (showLoader || (keyword && isLoading)) {
    return <UltraLoader />;
  }

  if (keyword) {
    const searchProducts = Array.isArray(data?.products) ? data.products : [];

    return (
      <>
        <main className="home-search-page">
          {error ? (
            <Message variant="danger">{error?.data?.message || error.error}</Message>
          ) : (
            <section className="home-search-results" aria-label="Product search results">
              <header className="home-search-results__heading">
                <div>
                  <span className="home-search-results__eyebrow">ShopLink marketplace</span>
                  <h1>Results for “{keyword}”</h1>
                  <p>{searchProducts.length} {searchProducts.length === 1 ? "find" : "finds"} to explore</p>
                </div>
                <Link to={`/shop?keyword=${encodeURIComponent(keyword)}`}>
                  Refine your search <FaArrowRight aria-hidden="true" />
                </Link>
              </header>

              {searchProducts.length > 0 ? (
                <div className="home-search-results__grid">
                  {searchProducts.map((product) => <Product key={product._id} product={product} />)}
                </div>
              ) : (
                <div className="home-search-results__empty">
                  <h2>No products found</h2>
                  <p>Try another search, or browse the full ShopLink marketplace.</p>
                  <Link to="/shop">Browse the marketplace <FaArrowRight aria-hidden="true" /></Link>
                </div>
              )}
            </section>
          )}
        </main>
      </>
    );
  }

  return (
    <>
      <MotionConfig reducedMotion="user">
      <main className="home-page">
        <HeroSection />

        <Motion.div
          className="home-section-reveal"
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.08 }}
          transition={{ duration: 0.45 }}
        >
          <TrendingNowStrip />
        </Motion.div>

        <Motion.div
          className="home-section-reveal"
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.08 }}
          transition={{ duration: 0.45, delay: 0.04 }}
        >
          <FreshDropsCarousel />
        </Motion.div>

        <Motion.div
          className="home-section-reveal"
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.08 }}
          transition={{ duration: 0.45 }}
        >
          <SellerSpotlightCard />
        </Motion.div>

        <Motion.div
          className="home-section-reveal"
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.08 }}
          transition={{ duration: 0.45 }}
        >
          <CategoryStrip />
        </Motion.div>

        <Motion.div
          className="home-section-reveal"
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.08 }}
          transition={{ duration: 0.45 }}
        >
          <Suspense fallback={null}><FeaturedMallTakeover /></Suspense>
        </Motion.div>

        {bestRatedProducts.length > 0 && (
          <Motion.section
            className="home-loved-section home-section-reveal"
            aria-labelledby="home-loved-title"
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.08 }}
            transition={{ duration: 0.45 }}
          >
            <header className="home-loved-section__heading">
              <div className="home-loved-section__title">
                <span className="home-section-icon home-section-icon--loved"><FaHeart aria-hidden="true" /></span>
                <div>
                  <span className="home-section-eyebrow">Customer favourites</span>
                  <h2 id="home-loved-title">Most Loved</h2>
                  <p>Top-rated finds, backed by customer reviews.</p>
                </div>
              </div>
              <Link to="/shop">Explore all products <FaArrowRight aria-hidden="true" /></Link>
            </header>

            <div className="home-loved-grid">
              {bestRatedProducts.map((product) => {
                const reviews = Number(product.numReviews || product.reviews?.length) || 0;
                const shopName = typeof product.shop === "object" ? product.shop?.name : "";

                return (
                  <Link className="home-loved-card" to={`/product/${product._id}`} key={product._id}>
                    <div className="home-loved-card__image">
                      <img
                        src={getOptimizedProductImage(product.image, 520)}
                        alt={product.name}
                        loading="lazy"
                        decoding="async"
                      />
                      <span className="home-loved-card__rating">
                        <FaStar aria-hidden="true" /> {Number(product.rating || 0).toFixed(1)}
                      </span>
                    </div>
                    <div className="home-loved-card__details">
                      <div>
                        <h3>{product.name}</h3>
                        <p>{shopName || product.brand || "ShopLink seller"}</p>
                        <span>{reviews} {reviews === 1 ? "customer review" : "customer reviews"}</span>
                      </div>
                      <strong>KES {Number(product.price || 0).toLocaleString()}</strong>
                    </div>
                  </Link>
                );
              })}
            </div>
          </Motion.section>
        )}

        <TrustSection />

        {customer && promoSettings?.rewardProgramEnabled === true && (
          <Motion.aside
            className="home-rewards-banner home-section-reveal"
            aria-label="ShopLink rewards"
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.08 }}
            transition={{ duration: 0.45 }}
          >
            <span className="home-rewards-banner__icon"><FaTag aria-hidden="true" /></span>
            <div>
              <span className="home-section-eyebrow">ShopLink rewards</span>
              <h2>Good shopping comes back around.</h2>
              <p>Earn points as you shop and see what your rewards can unlock.</p>
            </div>
            <Link to={rewardsLink}>See your rewards <FaArrowRight aria-hidden="true" /></Link>
          </Motion.aside>
        )}
      </main>
      </MotionConfig>
    </>
  );
};

export default HomeUpdated1;
