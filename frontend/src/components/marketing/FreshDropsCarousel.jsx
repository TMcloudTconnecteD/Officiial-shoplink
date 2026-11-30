import { useEffect, useRef } from "react";
import { FaStar } from "react-icons/fa";
import { Link } from "react-router-dom";
import { useGetFreshDropsQuery, useGetPromoSettingsQuery, useLogPromoEventMutation } from "../../redux/Api/marketingApiSlice";
import PromoProductCard from "./PromoProductCard";
import { promoEnabled, reportPromoEvent } from "./marketingUtils";

const FreshDropsCarousel = () => {
  const railRef = useRef(null);
  const { data: settings } = useGetPromoSettingsQuery();
  const { data: products = [] } = useGetFreshDropsQuery(undefined, { skip: !promoEnabled(settings, "freshDrops") });
  const [logEvent] = useLogPromoEventMutation();

  useEffect(() => {
    if (!products.length || !promoEnabled(settings, "freshDrops")) return undefined;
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
  }, [logEvent, products.length, settings]);

  if (!promoEnabled(settings, "freshDrops") || !products.length) return null;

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
        <aside className="marketing-fresh-discovery" aria-label="Explore the ShopLink marketplace">
          <div className="marketing-fresh-discovery__content">
            <span className="marketing-fresh-discovery__eyebrow">Good finds, close by</span>
            <h3>There’s more to discover.</h3>
            <p>Explore products from shops across the ShopLink marketplace.</p>
            <Link to="/shop">Explore the marketplace <span aria-hidden="true">→</span></Link>
          </div>
          <span className="marketing-fresh-discovery__orbit" aria-hidden="true" />
        </aside>
      </div>
    </section>
  );
};

export default FreshDropsCarousel;
