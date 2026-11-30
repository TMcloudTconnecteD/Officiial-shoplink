import { useMemo } from 'react';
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
  Array.isArray(data) ? data : Array.isArray(data?.products) ? data.products : []
);

const CategoryStrip = () => {
  const {
    data: categoriesData,
    isLoading: isLoadingCategories,
    isError: isCategoriesError,
    refetch: refetchCategories,
  } = useFetchCategoriesQuery();
  const { data: productsData } = useAllProductsQuery();
  const categoryList = categoriesData?.categories || categoriesData;
  const categories = Array.isArray(categoryList) ? categoryList : [];
  const products = getProducts(productsData);

  const productByCategory = useMemo(() => {
    const productsByCategory = new Map();
    products.forEach((product) => {
      const categoryId = product.category?._id || product.category;
      const categoryName = product.category?.name;
      if (product.image && categoryId) {
        productsByCategory.set(String(categoryId), product.image);
      }
      if (product.image && categoryName) {
        productsByCategory.set(categoryName.trim().toLowerCase(), product.image);
      }
    });
    return productsByCategory;
  }, [products]);
  const categoryThemes = categories.reduce((themes, category, index) => {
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
              <span className="dl-cat-eyebrow">Explore the marketplace</span>
              <h2 className="dl-cat-title" id="dl-cat-title">Shop by <span>Category</span></h2>
              <p>Curated products from shops and malls near you.</p>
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
            <span className="dl-cat-eyebrow">Explore the marketplace</span>
            <h2 className="dl-cat-title" id="dl-cat-title">Shop by <span>Category</span></h2>
            <p>Curated products from shops and malls near you.</p>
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
        ) : categories.length ? (
          <nav aria-label="Shop product categories">
            <ul className="dl-cat-grid">
              {categories.map((category, index) => {
                const categoryName = normalizeCategoryName(category);
                const categoryId = category?._id;
                const categoryKey = categoryName.toLowerCase();
                const presentation = CATEGORY_PRESENTATION[categoryKey];
                const theme = categoryThemes[index];
                const eyebrow = presentation?.eyebrow || CATEGORY_FALLBACK_EYEBROWS[index % CATEGORY_FALLBACK_EYEBROWS.length];
                const layout = CATEGORY_LAYOUTS[index % CATEGORY_LAYOUTS.length];
                const image = productByCategory.get(String(categoryId))
                  || productByCategory.get(categoryKey);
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
