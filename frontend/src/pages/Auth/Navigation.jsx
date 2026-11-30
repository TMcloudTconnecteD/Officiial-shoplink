// src/components/navigation/Navigation.jsx
import React, { useState, useEffect, useRef } from "react";
import {
  AiOutlineHome,
  AiOutlineShop,
  AiOutlineShoppingCart,
  AiOutlineSearch,
} from "react-icons/ai";
import {
  FaBell,
  FaBox,
  FaCog,
  FaDownload,
  FaGift,
  FaHeart,
  FaSignOutAlt,
  FaStore,
  FaTags,
  FaUsers,
  FaUserPlus,
} from "react-icons/fa";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { toast } from "react-toastify";
import { useLogoutMutation } from "../../redux/Api/usersApiSlice.js";
import { useGetProductsQuery } from "../../redux/Api/productApiSlice.js";
import { useFetchShopsQuery } from "../../redux/Api/shopApiSlice.js";
import { forgetAccount, logout } from "../../redux/features/auth/authSlice.js";
import {
  useGetNotificationsQuery,
  useMarkNotificationsReadMutation,
  useMarkNotificationReadMutation,
} from "../../redux/Api/notificationApiSlice.js";

import {
  clearCartItems,
  loadCartForUser,
} from "../../redux/features/cart/cartSlice.js";
import {
  clearFavorites,
  loadFavoritesForUser,
} from "../../redux/features/favorites/favoriteSlice.js";
import { apiSlice } from "../../redux/Api/apiSlice.js";

const Navigation = () => {
  const { userInfo } = useSelector((state) => state.auth);
  const knownAccounts = useSelector((state) => state.auth.knownAccounts || []);
  const { cartItems } = useSelector((state) => state.cart);
  const favorites = useSelector((state) => Array.isArray(state.favorites) ? state.favorites : []);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const searchRef = useRef();
  const searchWrapRef = useRef();
  const profileWrapRef = useRef();
  const notificationsWrapRef = useRef();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [searchResultsOpen, setSearchResultsOpen] = useState(false);
  const [logoutApiCall] = useLogoutMutation();
  const [markNotificationsRead, { isLoading: markingAllNotificationsRead }] = useMarkNotificationsReadMutation();
  const { data: notificationData, isLoading: loadingNotifications, error: notificationError } = useGetNotificationsQuery(undefined, {
    skip: !userInfo,
    pollingInterval: 60000,
  });
  const [markNotificationRead] = useMarkNotificationReadMutation();
  const { data: searchData, isFetching: searchingProducts } = useGetProductsQuery(
    { keyword: debouncedSearch },
    { skip: debouncedSearch.length < 2 }
  );
  const { data: shopData = [] } = useFetchShopsQuery();
  const products = Array.isArray(searchData)
    ? searchData
    : Array.isArray(searchData?.products) ? searchData.products : [];
  const shops = Array.isArray(shopData?.data) ? shopData.data : Array.isArray(shopData) ? shopData : [];
  const matchingShops = shops
    .filter((shop) => [shop.name, shop.location, shop.description]
      .some((value) => String(value || "").toLowerCase().includes(debouncedSearch.toLowerCase())))
    .slice(0, 4);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const favoriteCount = Number(Array.isArray(favorites) ? favorites.length : 0);
  const cartCount = cartItems?.reduce((a, c) => a + (c.qty || 1), 0) || 0;
  const activeAccountId = String(userInfo?._id || userInfo?.id || "");

  const logoutHandler = async () => {
    try {
      await logoutApiCall().unwrap();
    } catch (error) {
      console.error("Could not log out cleanly:", error);
      toast.error("ShopLink could not securely sign you out. Please try again.");
      return;
    }
    dispatch(clearCartItems());
    dispatch(clearFavorites());
    dispatch(apiSlice.util.resetApiState());
    dispatch(logout());
    navigate("/login");
  };

  const startAccountLogin = async (email = "") => {
    try {
      await logoutApiCall().unwrap();
    } catch (error) {
      console.error("Could not securely end the current session:", error);
      toast.error("ShopLink could not securely switch accounts. Please try again.");
      return;
    }

    dispatch(loadCartForUser(null));
    dispatch(loadFavoritesForUser(null));
    dispatch(apiSlice.util.resetApiState());
    dispatch(logout({ preserveAccountData: true }));
    setDropdownOpen(false);
    const query = new URLSearchParams({ addAccount: "1" });
    if (email) query.set("email", email);
    navigate(`/login?${query.toString()}`);
  };

  const handleDownloadApp = () => {
    navigate("/");
  };

  const toggleDropdown = () => {
    setDropdownOpen((open) => !open);
    setNotificationsOpen(false);
  };
  const toggleNotifications = () => {
    setNotificationsOpen((open) => !open);
    setDropdownOpen(false);
  };
  const handleOptionClick = () => setDropdownOpen(false);
  const openNotification = async (notification) => {
    if (!notification.read) {
      try {
        await markNotificationRead(notification._id).unwrap();
      } catch (error) {
        console.error("Could not mark notification as read:", error);
        toast.error("Could not mark notification as read. Please try again.");
        return;
      }
    }
    setNotificationsOpen(false);
    if (notification.link) navigate(notification.link);
  };

  const markNotificationReadOnly = async (notificationId) => {
    try {
      await markNotificationRead(notificationId).unwrap();
    } catch (error) {
      console.error("Could not mark notification as read:", error);
      toast.error("Could not mark notification as read. Please try again.");
    }
  };

  const markAllNotificationsRead = async () => {
    try {
      await markNotificationsRead().unwrap();
    } catch (error) {
      console.error("Could not mark all notifications as read:", error);
      toast.error("Could not mark notifications as read. Please try again.");
    }
  };

  useEffect(() => {
    const handler = (event) => {
      if (event.key === "Escape") {
        setSearch("");
        setSearchResultsOpen(false);
        setDropdownOpen(false);
        setNotificationsOpen(false);
        searchRef.current?.blur();
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  useEffect(() => {
    const dismissOutside = (event) => {
      if (!searchWrapRef.current?.contains(event.target)) setSearchResultsOpen(false);
      if (!profileWrapRef.current?.contains(event.target)) setDropdownOpen(false);
      if (!notificationsWrapRef.current?.contains(event.target)) setNotificationsOpen(false);
    };

    document.addEventListener("pointerdown", dismissOutside);
    return () => document.removeEventListener("pointerdown", dismissOutside);
  }, []);

  useEffect(() => {
    setSearchResultsOpen(false);
    setDropdownOpen(false);
    setNotificationsOpen(false);
  }, [location.pathname, location.search]);

  const handleSearchKey = (e) => {
    if (e.key === "Enter" && search.trim()) {
      navigate(`/shop?keyword=${encodeURIComponent(search.trim())}`);
      setSearch("");
      setSearchResultsOpen(false);
    }
  };

  useEffect(() => {
    if (userInfo && (userInfo._id || userInfo.id)) {
      const uid = userInfo._id || userInfo.id;
      dispatch(loadCartForUser(uid));
      dispatch(loadFavoritesForUser(uid));
    } else {
      dispatch(clearCartItems());
      dispatch(clearFavorites());
    }
  }, [userInfo, dispatch]);

  const bottomNavItems = [
    { name: "Home", icon: <AiOutlineHome size={24} />, path: "/" },
    { name: "Shop", icon: <AiOutlineShop size={24} />, path: "/shop" },
    { name: "Malls", icon: <FaStore size={22} />, path: "/malls" },
    { name: "Favorites", icon: <FaHeart size={22} />, path: "/favorite" },
    { name: "Cart", icon: <AiOutlineShoppingCart size={24} />, path: "/cart" },
  ];

  return (
    <>
      <nav className="shoplink-header" aria-label="Main navigation">
        <div className="shoplink-shell shoplink-header__inner">
          <Link to="/" className="shoplink-brand" aria-label="ShopLink home">
            <span className="shoplink-brand__mark">S</span>
            <span className="shoplink-brand__text-wrap">
              <span className="shoplink-brand__name">ShopLink</span>
              <span className="shoplink-brand__tag">Campus shopping</span>
            </span>
          </Link>

          <div className="shoplink-header__search-wrap" ref={searchWrapRef}>
            <div className="shoplink-header__search">
              <AiOutlineSearch className="shoplink-header__search-icon" />
              <input
                ref={searchRef}
                value={search}
                onFocus={() => setSearchResultsOpen(search.trim().length >= 2)}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setSearchResultsOpen(event.target.value.trim().length >= 2);
                }}
                onKeyDown={handleSearchKey}
                placeholder="Search products, shops, or locations..."
                aria-label="Search products, shops, or locations"
                aria-expanded={searchResultsOpen && search.trim().length >= 2}
                aria-controls="shoplink-search-results"
                autoComplete="off"
              />
              {searchResultsOpen && search.trim().length >= 2 && (
                <div id="shoplink-search-results" className="shoplink-search-results" role="listbox" aria-label="Live search results">
                  {searchingProducts && <p className="shoplink-search-results__empty">Searching ShopLink…</p>}
                  {!searchingProducts && products.length === 0 && matchingShops.length === 0 && (
                    <p className="shoplink-search-results__empty">No matching products or shops yet.</p>
                  )}
                  {products.slice(0, 4).map((product) => (
                    <Link
                      key={product._id}
                      to={`/product/${product._id}`}
                      role="option"
                      className="shoplink-search-results__item"
                      onClick={() => {
                        setSearch("");
                        setSearchResultsOpen(false);
                      }}
                    >
                      <img src={product.image} alt="" loading="lazy" />
                      <span><strong>{product.name}</strong><small>{product.shop?.name || "ShopLink product"} · KES {Number(product.price || 0).toLocaleString()}</small></span>
                    </Link>
                  ))}
                  {matchingShops.map((shop) => (
                    <Link
                      key={shop._id}
                      to={shop.type === "mall" ? `/malls/${shop._id}` : `/shops/${shop._id}`}
                      role="option"
                      className="shoplink-search-results__item"
                      onClick={() => {
                        setSearch("");
                        setSearchResultsOpen(false);
                      }}
                    >
                      <span className="shoplink-search-results__shop-icon"><FaStore /></span>
                      <span><strong>{shop.name}</strong><small>{shop.location} · {shop.type === "mall" ? "Mall" : "Shop"}</small></span>
                    </Link>
                  ))}
                  <Link
                    to={`/shop?keyword=${encodeURIComponent(search.trim())}`}
                    className="shoplink-search-results__all"
                    onClick={() => {
                      setSearch("");
                      setSearchResultsOpen(false);
                    }}
                  >
                    View all matches <span aria-hidden="true">→</span>
                  </Link>
                </div>
              )}
            </div>
          </div>

          <div className="shoplink-header__actions">
            <Link to="/shop" className="shoplink-header__link shoplink-header__link--desktop">
              Shop
            </Link>
            <Link to="/malls" className="shoplink-header__icon" aria-label="Browse malls">
              <FaStore />
            </Link>
            <Link to="/favorite" className="shoplink-header__icon shoplink-header__icon--fav" aria-label="Favorites">
              <FaHeart />
              {favoriteCount > 0 && (
                <span className="shoplink-header__badge">
                  {favoriteCount}
                </span>
              )}
            </Link>
            {userInfo && (
              <div className="shoplink-notifications" ref={notificationsWrapRef}>
                <button
                  type="button"
                  className="shoplink-header__icon shoplink-notifications__button"
                  aria-label="Notifications"
                  aria-expanded={notificationsOpen}
                  aria-haspopup="dialog"
                  aria-controls="shoplink-notifications-panel"
                  onClick={toggleNotifications}
                >
                  <FaBell />
                  {notificationData?.count > 0 && (
                    <span className="shoplink-header__badge">{notificationData.count}</span>
                  )}
                </button>
                {notificationsOpen && (
                  <section id="shoplink-notifications-panel" className="shoplink-notifications__panel" aria-label="Your notifications">
                    <div className="shoplink-notifications__heading">
                      <div>
                        <strong>Notifications</strong>
                        <span>{notificationData?.count || 0} unread</span>
                      </div>
                      {notificationData?.count > 0 && (
                        <button
                          type="button"
                          className="shoplink-notifications__mark-all"
                          onClick={markAllNotificationsRead}
                          disabled={markingAllNotificationsRead}
                        >
                          {markingAllNotificationsRead ? "Marking…" : "Mark all as read"}
                        </button>
                      )}
                    </div>
                    {loadingNotifications && <p className="shoplink-notifications__empty">Loading notifications…</p>}
                    {notificationError && <p className="shoplink-notifications__empty" role="alert">Notifications could not be loaded.</p>}
                    {!loadingNotifications && !notificationError && !notificationData?.notifications?.length && (
                      <p className="shoplink-notifications__empty">You’re all caught up.</p>
                    )}
                    <div className="shoplink-notifications__list">
                      {notificationData?.notifications?.slice(0, 12).map((notification) => (
                        <div
                          key={notification._id}
                          className={`shoplink-notifications__item ${notification.read ? "" : "is-unread"}`}
                        >
                          <button
                            type="button"
                            className="shoplink-notifications__open"
                            onClick={() => openNotification(notification)}
                          >
                            <strong>{notification.title}</strong>
                            <span>{notification.message}</span>
                            <time dateTime={notification.createdAt}>{new Date(notification.createdAt).toLocaleString()}</time>
                          </button>
                          {!notification.read && (
                            <button
                              type="button"
                              className="shoplink-notifications__mark-read"
                              onClick={() => markNotificationReadOnly(notification._id)}
                            >
                              Mark as read
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            )}
            <Link to="/cart" className="shoplink-header__icon" aria-label="Cart">
              <AiOutlineShoppingCart />
              {cartCount > 0 && <span className="shoplink-header__badge shoplink-header__badge--cart">{cartCount}</span>}
            </Link>

            <button
              type="button"
              onClick={handleDownloadApp}
              className="shoplink-header__cta"
              title="Download ShopLink App"
            >
              <FaDownload size={14} />
              <span>App</span>
            </button>

            {userInfo ? (
              <div className="shoplink-header__profile-wrap" ref={profileWrapRef}>
                <button
                  type="button"
                  onClick={toggleDropdown}
                  className="shoplink-header__profile"
                  aria-expanded={dropdownOpen}
                  aria-haspopup="menu"
                  aria-controls="shoplink-account-menu"
                >
                  <span>{userInfo.username}</span>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className={`shoplink-header__chevron ${dropdownOpen ? 'is-open' : ''}`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={dropdownOpen ? 'M5 15l7-7 7 7' : 'M19 9l-7 7-7-7'} />
                  </svg>
                </button>

                {dropdownOpen && (
                  <div id="shoplink-account-menu" className="shoplink-header__dropdown" role="menu" aria-label="Account menu">
                    <div className="shoplink-header__dropdown-heading">
                      <span>Signed in as</span>
                      <strong>{userInfo.username}</strong>
                    </div>
                    <section className="shoplink-account-switcher" aria-label="Accounts on this device">
                      <div className="shoplink-account-switcher__heading">
                        <strong>Accounts on this device</strong>
                        <span>{knownAccounts.length}/3</span>
                      </div>
                      {knownAccounts.map((account) => {
                        const isCurrentAccount = account.id === activeAccountId;
                        return (
                          <div className="shoplink-account-switcher__row" key={account.id}>
                            <button
                              type="button"
                              className="shoplink-account-switcher__identity"
                              onClick={() => !isCurrentAccount && startAccountLogin(account.email)}
                              disabled={isCurrentAccount}
                              role="menuitem"
                              aria-current={isCurrentAccount ? "true" : undefined}
                            >
                              <strong>{account.username}</strong>
                              <span>{account.email}{isCurrentAccount ? " · Current" : ""}</span>
                            </button>
                            <button
                              type="button"
                              className="shoplink-account-switcher__forget"
                              onClick={() => dispatch(forgetAccount(account.id))}
                              aria-label={`Forget ${account.email} on this device`}
                              title="Forget this account on this device"
                            >
                              ×
                            </button>
                          </div>
                        );
                      })}
                      <button
                        type="button"
                        className="shoplink-account-switcher__add"
                        onClick={() => startAccountLogin()}
                        disabled={knownAccounts.length >= 3}
                        role="menuitem"
                      >
                        <FaUserPlus aria-hidden="true" />
                        {knownAccounts.length >= 3 ? "Remove an account to add another" : "Add account"}
                      </button>
                      <p>Switching asks you to sign in again.</p>
                    </section>
                    <ul>
                      <li><Link role="menuitem" to="/my-orders" onClick={handleOptionClick}><FaBox aria-hidden="true" /> My Orders</Link></li>
                      <li><Link role="menuitem" to="/my-rewards" onClick={handleOptionClick}><FaGift aria-hidden="true" /> My Rewards</Link></li>
                      <li><Link role="menuitem" to="/profile" onClick={handleOptionClick}><FaCog aria-hidden="true" /> Account settings</Link></li>
                      {userInfo.isAdmin && (
                        <>
                          <li><Link role="menuitem" to="/admin/my-shop" onClick={handleOptionClick}><FaStore aria-hidden="true" /> My shop</Link></li>
                          <li><Link role="menuitem" to="/admin/productlist" onClick={handleOptionClick}><FaTags aria-hidden="true" /> Products</Link></li>
                          <li><Link role="menuitem" to="/admin/orderlist" onClick={handleOptionClick}><FaBox aria-hidden="true" /> Orders</Link></li>
                        </>
                      )}
                      {userInfo.isSuperAdmin && (
                        <>
                          <li><Link role="menuitem" to="/admin/shops" onClick={handleOptionClick}><FaStore aria-hidden="true" /> Shops</Link></li>
                          <li><Link role="menuitem" to="/admin/users" onClick={handleOptionClick}><FaUsers aria-hidden="true" /> Users</Link></li>
                          <li><Link role="menuitem" to="/admin/categories" onClick={handleOptionClick}><FaTags aria-hidden="true" /> Categories</Link></li>
                        </>
                      )}
                      <li className="shoplink-header__dropdown-divider">
                        <button type="button" onClick={logoutHandler}><FaSignOutAlt aria-hidden="true" /> Log out</button>
                      </li>
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <Link to="/login" className="shoplink-header__login">Login</Link>
            )}
          </div>
        </div>
      </nav>

      <nav className="shoplink-bottom-nav" aria-label="Mobile navigation">
        {bottomNavItems.map((item) => {
          const isActive = location.pathname === item.path;
          let badge = 0;
          if (item.name === 'Favorites') badge = favoriteCount;
          if (item.name === 'Cart') badge = cartCount;

          return (
            <Link
              key={item.name}
              to={item.path}
              className={`shoplink-bottom-nav__item ${isActive ? 'is-active' : ''}`}
            >
              {item.icon}
              {badge > 0 && <span className="shoplink-bottom-nav__badge">{badge}</span>}
              <span>{item.name}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
};

export default Navigation;
