import { FaArrowRight, FaBoxOpen, FaChartLine, FaMapMarkerAlt, FaPlus, FaStore } from "react-icons/fa";
import { Link, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import Loader from "../../components/Loader";
import Message from "../../components/Message";
import { useGetSellerWorkspaceQuery } from "../../redux/Api/sellerApiSlice";
import MallBuilderPanel from "./MallBuilderPanel.jsx";
import AdminMenu from "./AdminMenu";
import "./AdminWorkspace.css";

const MyShopWorkspace = () => {
  const { userInfo } = useSelector((state) => state.auth);
  const [searchParams] = useSearchParams();
  const { data, isLoading, isError, error, refetch } = useGetSellerWorkspaceQuery();
  const shops = data?.shops || [];
  const targetShopId = searchParams.get("shop");
  const orderedShops = targetShopId
    ? [...shops].sort((a, b) => Number(b._id === targetShopId) - Number(a._id === targetShopId))
    : shops;

  return (
    <main className="admin-workspace seller-workspace">
      <AdminMenu />
      <header className="seller-workspace__hero">
        <div>
          <p className="admin-workspace__eyebrow">{userInfo?.isSuperAdmin ? "Storefront management" : "Your corner of ShopLink"}</p>
          <h1>{userInfo?.isSuperAdmin ? "Manage shops" : "My shop"}</h1>
          <p>Update your storefront, refresh product photos, and keep your catalogue in shape.</p>
        </div>
        {shops.length > 0 && (
          <div className="seller-workspace__hero-actions">
            <span>{shops.length} {shops.length === 1 ? "storefront" : "storefronts"}</span>
            <Link
              className="admin-workspace__action"
              to={shops[0] ? `/admin/productlist?shop=${shops[0]._id}` : "/admin/productlist"}
            >
              <FaPlus aria-hidden="true" /> Add a product
            </Link>
          </div>
        )}
      </header>
      <MallBuilderPanel />

      {isLoading ? (
        <div className="admin-workspace__loading"><Loader /></div>
      ) : isError ? (
        <Message variant="danger">{error?.data?.message || "We couldn’t load your shop workspace."}</Message>
      ) : shops.length ? (
        <div className="seller-workspace__grid">
          {orderedShops.map((shop) => (
            <article className="seller-workspace__card" key={shop._id}>
              <div className="seller-workspace__media">
                {shop.coverImage && <img src={shop.coverImage} alt="" className="seller-workspace__cover" />}
                {shop.image && <img src={shop.image} alt={`${shop.name} storefront`} className="seller-workspace__photo" />}
                <span className="seller-workspace__media-label"><FaStore aria-hidden="true" /> {shop.type === "mall" ? "Shopping destination" : "Storefront"}</span>
              </div>
              <div className="seller-workspace__card-body">
                <div className="seller-workspace__title-row">
                  <div>
                    <span className="seller-workspace__tag"><FaStore aria-hidden="true" /> {userInfo?.isSuperAdmin ? "Managed storefront" : "Your storefront"}</span>
                    <h2>{shop.name}</h2>
                  </div>
                  <Link className="seller-workspace__public-link" to={shop.type === "mall" ? `/malls/${shop._id}` : `/shops/${shop._id}`}>
                    View live shop <FaArrowRight aria-hidden="true" />
                  </Link>
                </div>
                <p className="seller-workspace__location">
                  <FaMapMarkerAlt aria-hidden="true" /> {shop.location}
                </p>
                <p className="seller-workspace__description">
                  {shop.description || "Add great products and let customers discover your shop."}
                </p>
                <div className="seller-workspace__actions">
                  <Link className="seller-workspace__action seller-workspace__action--primary" to={`/admin/shop/update/${shop._id}`}>
                    <FaStore aria-hidden="true" /> Edit storefront
                  </Link>
                  <Link className="seller-workspace__action" to={`/admin/productlist?shop=${shop._id}`}>
                    <FaPlus aria-hidden="true" /> Add product
                  </Link>
                  <Link className="seller-workspace__action" to={`/admin/allproductslist?shop=${shop._id}`}>
                    <FaBoxOpen aria-hidden="true" /> Manage products
                  </Link>
                  <Link className="seller-workspace__action" to={`/admin/dashboard?shop=${shop._id}`}>
                    <FaChartLine aria-hidden="true" /> Business overview
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <section className="admin-workspace__empty">
          <FaStore aria-hidden="true" />
          <h2>Your shop is getting ready</h2>
          <p>We couldn’t find your shop just yet. Check again in a moment.</p>
          <button type="button" className="admin-workspace__action" onClick={() => refetch()}>Check again</button>
        </section>
      )}
    </main>
  );
};

export default MyShopWorkspace;
