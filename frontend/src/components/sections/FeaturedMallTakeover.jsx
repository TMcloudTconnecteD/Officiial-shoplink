import { Link } from "react-router-dom";
import { FaArrowRight, FaStore } from "react-icons/fa";
import { useGetMallsQuery } from "../../redux/Api/shopApiSlice.js";
import { getOptimizedHeroImage } from "../../utils/imageOptimization.js";

const FeaturedMallTakeover = () => {
  const { data } = useGetMallsQuery(undefined, { pollingInterval: 300000 });
  const mall = data?.malls?.find((item) => item.isFeaturedMall);
  if (!mall) return null;

  return (
    <section className="featured-mall-section" aria-label="Featured mall">
      <header className="featured-mall-section__heading">
        <span className="home-section-icon home-section-icon--mall"><FaStore aria-hidden="true" /></span>
        <div>
          <span className="home-section-eyebrow">Near you</span>
          <h2>Featured Mall</h2>
          <p>One destination, plenty of local shops to discover.</p>
        </div>
      </header>
      <article className="featured-mall-card">
        <img
          src={getOptimizedHeroImage(mall.coverImage || mall.image)}
          alt=""
          loading="lazy"
          decoding="async"
        />
        <div className="featured-mall-card__content">
          <span className="featured-mall-card__eyebrow"><FaStore aria-hidden="true" /> ShopLink destination</span>
          <h3>{mall.name}</h3>
          <p>{mall.shopCount || 0} shops · {mall.productCount || 0} products · {mall.orderCountThisWeek || 0} orders this week</p>
          <div className="featured-mall-card__actions">
            <Link to={`/malls/${mall._id}`}>Explore {mall.name} <FaArrowRight aria-hidden="true" /></Link>
            <Link to="/malls" className="featured-mall-card__secondary">Browse all malls</Link>
          </div>
        </div>
      </article>
    </section>
  );
};

export default FeaturedMallTakeover;
