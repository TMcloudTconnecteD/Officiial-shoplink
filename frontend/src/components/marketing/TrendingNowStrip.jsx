import { useEffect } from "react";
import { FaFire } from "react-icons/fa";
import { useGetPromoSettingsQuery, useGetTrendingProductsQuery, useLogPromoEventMutation } from "../../redux/Api/marketingApiSlice";
import PromoProductCard from "./PromoProductCard";
import { promoEnabled, reportPromoEvent } from "./marketingUtils";

const TrendingNowStrip = () => {
  const { data: settings } = useGetPromoSettingsQuery();
  const enabled = promoEnabled(settings, "trendingNow");
  const { data: products = [] } = useGetTrendingProductsQuery(undefined, { skip: !enabled });
  const [logEvent] = useLogPromoEventMutation();

  useEffect(() => {
    if (enabled && products.length) reportPromoEvent(logEvent, "trendingNow", "impression");
  }, [enabled, logEvent, products.length]);

  if (!enabled || !products.length) return null;

  return (
    <section className="marketing-section marketing-section--trending marketing-section--trending-shop" aria-label="Trending products">
      <div className="marketing-section__heading">
        <div className="marketing-section__title">
          <span className="marketing-section__icon marketing-section__icon--trending"><FaFire aria-hidden="true" /></span>
          <div>
            <span className="marketing-eyebrow">Trending</span>
            <h2>Trending now</h2>
            <p className="marketing-section__subtitle">Top orders from the last seven days.</p>
          </div>
        </div>
        <span className="marketing-section__note">Top demand · last 7 days</span>
      </div>
      <div className="marketing-product-rail">
        {products.slice(0, 8).map((product) => (
          <PromoProductCard
            key={product._id}
            product={product}
            module="trendingNow"
            variant="fresh"
          />
        ))}
      </div>
    </section>
  );
};

export default TrendingNowStrip;
