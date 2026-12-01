import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FaArrowRight } from 'react-icons/fa';
import { useFetchCategoriesQuery } from '../../redux/Api/categoryApiSlice';
import { useAllProductsQuery } from '../../redux/Api/productApiSlice';
import { optimizeCloudinaryImage } from '../../utils/imageOptimization';
import { CATEGORY_ICON_MAP, getCategoryIconKey } from '../../utils/categoryIcons';
import {
  CATEGORY_FALLBACK_EYEBROWS,
  CATEGORY_FALLBACK_THEMES,
  CATEGORY_LAYOUTS,
  CATEGORY_PRESENTATION,
} from './CategoryStrip.config';
import './CategoryStrip.css';

const EMPTY_LIST = [];

const normalizeCategoryName = (category) => {
  if (!category) return 'General';
  if (typeof category === 'string') return category.trim() || 'General';
  if (typeof category?.name === 'string') return category.name.trim() || 'General';
  return 'General';
};

const getImageSrcSet = (image) => {
  if (!image?.includes('res.cloudinary.com')) return undefined;
  return [320, 480, 640]
    .map((width) => `${optimizeCloudinaryImage(image, { width, crop: 'limit' })} ${width}w`)
    .join(', ');
};

const getTheme = (categoryName, index, previousTheme) => {
  const configuredTheme = CATEGORY_PRESENTATION[categoryName]?.theme;
  const initialTheme = configuredTheme || CATEGORY_FALLBACK_THEMES[index % CATEGORY_FALLBACK_THEMES.length];
  if (initialTheme !== previousTheme) return initialTheme;
  return CATEGORY_FALLBACK_THEMES.find((theme) => theme !== previousTheme) || initialTheme;
};

const getProducts = (data) => (
  Array.isArray(data) ? data : Array.isArray(data?.products) ? data.products : EMPTY_LIST
);

const CategoryStrip = () => {
  const {
    data: categoriesData,
    isLoading: isLoadingCategories,
    isError: isCategoriesError,
    refetch: refetchCategories,
  } = useFetchCategoriesQuery();
  const { data: productsData } = useAllProductsQuery();
  const categoryList = categoriesData?.categories ?? categoriesData;
  const categories = Array.isArray(categoryList) ? categoryList : EMPTY_LIST;
  const products = getProducts(productsData);

  const { productImagesByCategory, productCountsByCategory } = useMemo(() => {
    const imagesByCategory = new Map();
    const countsByCategory = new Map();
    const addImage = (key, image) => {
      if (!key || typeof image !== 'string' || !image.trim()) return;
      const normalizedKey = String(key).trim();
      const existing = imagesByCategory.get(normalizedKey) || [];
      if (!existing.includes(image)) existing.push(image);
      imagesByCategory.set(normalizedKey, existing);
    };
    products.forEach((product) => {
      const categoryId = product.category?._id || product.category;
      const categoryName = product.category?.name?.trim().toLowerCase();
      [categoryId, categoryName].filter(Boolean).forEach((key) => {
        const normalizedKey = String(key).trim();
        countsByCategory.set(normalizedKey, (countsByCategory.get(normalizedKey) || 0) + 1);
      });
      const images = [...new Set([product.image, ...(Array.isArray(product.images) ? product.images : [])]
        .filter((image) => typeof image === 'string' && image.trim()))];
      images.forEach((image) => {
        if (categoryId) addImage(String(categoryId), image);
        if (categoryName) addImage(categoryName, image);
      });
    });
    return { productImagesByCategory: imagesByCategory, productCountsByCategory: countsByCategory };
  }, [products]);
  const [categoryImageIndexes, setCategoryImageIndexes] = useState({});

  useEffect(() => {
    setCategoryImageIndexes((current) => {
      let changed = false;
      const next = { ...current };
      categories.forEach((category) => {
        const categoryName = normalizeCategoryName(category).toLowerCase();
        const categoryId = category?._id;
        const images = productImagesByCategory.get(String(categoryId))
          || productImagesByCategory.get(categoryName)
          || [];
        const key = String(categoryId || categoryName);
        if (images.length && (current[key] || 0) >= images.length) {
          next[key] = 0;
          changed = true;
        }
      });
      return changed ? next : current;
    });
  }, [categories, productImagesByCategory]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCategoryImageIndexes((current) => {
        const next = { ...current };
        categories.forEach((category) => {
          const categoryName = normalizeCategoryName(category).toLowerCase();
          const key = String(category?._id || categoryName);
          const images = productImagesByCategory.get(String(category?._id))
            || productImagesByCategory.get(categoryName)
            || [];
          if (images.length > 1) {
            let randomIndex = Math.floor(Math.random() * images.length);
            if (randomIndex === (current[key] || 0) && images.length > 1) {
              randomIndex = (randomIndex + 1) % images.length;
            }
            next[key] = randomIndex;
          }
        });
        return next;
      });
    }, 5000);
    return () => window.clearInterval(timer);
  }, [categories, productImagesByCategory]);

  const categoriesWithProducts = categories.filter((category) => {
    const categoryName = normalizeCategoryName(category).toLowerCase();
    return (productCountsByCategory.get(String(category?._id)) || 0)
      || (productCountsByCategory.get(categoryName) || 0);
  });
  const categoryThemes = categoriesWithProducts.reduce((themes, category, index) => {
    const categoryKey = normalizeCategoryName(category).toLowerCase();
    themes.push(getTheme(categoryKey, index, themes.at(-1)));
    return themes;
  }, []);

  if (isLoadingCategories) {
    return (
      <section className="dl-cat-section" aria-labelledby="dl-cat-title">
        <div className="dl-cat-container">
          <header className="dl-cat-heading">
            <div className="dl-cat-heading__copy">
              <h2 className="dl-cat-title" id="dl-cat-title">Categories</h2>
            </div>
          </header>
          <div className="dl-cat-grid" aria-hidden="true">
            {CATEGORY_LAYOUTS.map((layout, index) => (
              <div
                className={`dl-cat-card dl-cat-card--${CATEGORY_FALLBACK_THEMES[index]} dl-cat-card--layout-${layout} dl-cat-card--loading`}
                key={`${layout}-${index}`}
              >
                <span className="dl-cat-card__placeholder" />
                <span className="dl-cat-card__image-placeholder" />
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="dl-cat-section" aria-labelledby="dl-cat-title">
      <div className="dl-cat-container">
        <header className="dl-cat-heading">
          <div className="dl-cat-heading__copy">
            <h2 className="dl-cat-title" id="dl-cat-title">Categories</h2>
          </div>
          <Link className="dl-cat-view-all" to="/shop">
            View all categories <FaArrowRight aria-hidden="true" />
          </Link>
        </header>

        {isCategoriesError ? (
          <div className="dl-cat-message" role="alert">
            <p>Categories could not be loaded.</p>
            <button type="button" onClick={refetchCategories}>Try again</button>
          </div>
        ) : categoriesWithProducts.length ? (
          <nav aria-label="Shop product categories">
            <ul className="dl-cat-grid">
              {categoriesWithProducts.map((category, index) => {
                const categoryName = normalizeCategoryName(category);
                const categoryId = category?._id;
                const categoryKey = categoryName.toLowerCase();
                const presentation = CATEGORY_PRESENTATION[categoryKey];
                const theme = categoryThemes[index];
                const eyebrow = presentation?.eyebrow || CATEGORY_FALLBACK_EYEBROWS[index % CATEGORY_FALLBACK_EYEBROWS.length];
                const layout = CATEGORY_LAYOUTS[index % CATEGORY_LAYOUTS.length];
                const images = productImagesByCategory.get(String(categoryId))
                  || productImagesByCategory.get(categoryKey)
                  || [];
                const imageIndex = categoryImageIndexes[String(categoryId || categoryName)] || 0;
                const image = images[imageIndex] || images[0];
                const Icon = CATEGORY_ICON_MAP[getCategoryIconKey(category)] || CATEGORY_ICON_MAP.FaBox;
                const categorySearch = encodeURIComponent(categoryName);

                return (
                  <li
                    className={`dl-cat-card-shell dl-cat-card-shell--layout-${layout}`}
                    key={String(categoryId || categoryName)}
                  >
                    <Link
                      to={`/shop?category=${categorySearch}`}
                      className={`dl-cat-card dl-cat-card--${theme} dl-cat-card--layout-${layout}`}
                      aria-label={`Browse ${categoryName}`}
                    >
                      <span className="dl-cat-card__content">
                        <span className="dl-cat-card__eyebrow">{eyebrow}</span>
                        <span className="dl-cat-card__title">{categoryName}</span>
                        <span className="dl-cat-card__button">
                          Browse <FaArrowRight aria-hidden="true" />
                        </span>
                      </span>
                      <span className="dl-cat-card__image-wrap" aria-hidden="true">
                        {image ? (
                          <img
                            className="dl-cat-card__image"
                            src={optimizeCloudinaryImage(image, { width: 480, crop: 'limit' })}
                            srcSet={getImageSrcSet(image)}
                            sizes="(max-width: 639px) 42vw, (max-width: 1023px) 28vw, 32vw"
                            width="480"
                            height="480"
                            alt=""
                            loading="lazy"
                            decoding="async"
                          />
                        ) : (
                          <Icon className="dl-cat-card__image-fallback" />
                        )}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        ) : (
          <div className="dl-cat-message">
            <p>Explore products from local shops and malls.</p>
            <Link to="/shop">Browse the marketplace <FaArrowRight aria-hidden="true" /></Link>
          </div>
        )}
      </div>
    </section>
  );
};

export default CategoryStrip;
