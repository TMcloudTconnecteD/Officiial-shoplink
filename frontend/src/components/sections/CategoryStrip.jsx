import './CategoryStrip.css';
import {
  FaArrowRight,
  FaThLarge,
} from 'react-icons/fa';
import { useFetchCategoriesQuery } from '../../redux/Api/categoryApiSlice';
import { useNavigate } from 'react-router-dom';
import {
  CATEGORY_ICON_COLORS,
  CATEGORY_ICON_MAP,
  getCategoryIconKey,
} from '../../utils/categoryIcons';

const normalizeCategoryName = (category) => {
  if (!category) return 'General';
  if (typeof category === 'string') return category;
  if (typeof category?.name === 'string') return category.name;
  return 'General';
};

const CategoryStrip = () => {
  const { data: categoriesData, isLoading } = useFetchCategoriesQuery();
  const navigate = useNavigate();
  const categories = categoriesData?.categories || categoriesData || [];

  const handleCategoryClick = (categoryName) => {
    navigate(`/shop?category=${encodeURIComponent(categoryName)}`);
  };

  if (isLoading) {
    return (
      <section className="category-strip">
        <div className="category-container">
          <div className="category-heading">
            <span className="category-heading__icon"><FaThLarge aria-hidden="true" /></span>
            <div>
              <span className="category-eyebrow">Explore the marketplace</span>
              <h2 className="category-title">Categories</h2>
              <p>Find the right corner of ShopLink for you.</p>
            </div>
          </div>
          <div className="category-grid">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="category-card skeleton">
                <div className="category-icon" style={{ backgroundColor: '#e0e0e0' }}></div>
                <span className="category-name" style={{ backgroundColor: '#e0e0e0' }}></span>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="category-strip">
      <div className="category-container">
        <div className="category-heading">
          <span className="category-heading__icon"><FaThLarge aria-hidden="true" /></span>
          <div>
            <span className="category-eyebrow">Explore the marketplace</span>
            <h2 className="category-title">Categories</h2>
            <p>Find the right corner of ShopLink for you.</p>
          </div>
          <span className="category-heading__note">Shop by what you need <FaArrowRight aria-hidden="true" /></span>
        </div>
        <div className="category-grid">
          {categories.map((category) => {
            const categoryName = normalizeCategoryName(category);
            const iconKey = getCategoryIconKey(category);
            const Icon = CATEGORY_ICON_MAP[iconKey] || CATEGORY_ICON_MAP.FaBox;
            const color = CATEGORY_ICON_COLORS[iconKey] || CATEGORY_ICON_COLORS.FaBox;

            return (
              <button
                key={String(category?._id || categoryName)}
                onClick={() => handleCategoryClick(categoryName)}
                className="category-card"
                title={categoryName}
                aria-label={`Browse ${categoryName}`}
                style={{ '--category-accent': color }}
              >
                <div className="category-icon">
                  <Icon size={24} aria-hidden="true" />
                </div>
                <span className="category-name">{categoryName}</span>
                <span className="category-arrow" aria-hidden="true"><FaArrowRight /></span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default CategoryStrip;
