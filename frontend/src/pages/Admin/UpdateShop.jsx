import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useFetchCategoriesQuery } from '../../redux/Api/categoryApiSlice';
import { useUpdateShopMutation, useFetchShopsQuery, useUploadShopImageMutation, useDeleteShopMutation } from '../../redux/Api/shopApiSlice';
import { toast } from 'react-toastify';
import Loader from '../../components/Loader.jsx';
import { FaArrowLeft, FaTrash } from 'react-icons/fa';
import { useSelector } from 'react-redux';
import resizeImageForUpload from '../../utils/resizeImageForUpload';
import AdminMenu from './AdminMenu';
import './AdminWorkspace.css';

const UpdateShop = () => {
  const { id } = useParams(); // shop ID from URL
  const navigate = useNavigate();
  const { userInfo } = useSelector((state) => state.auth);

  const { data: categories } = useFetchCategoriesQuery();
  const { data: shops, isLoading: shopsLoading } = useFetchShopsQuery();
  const shop = (Array.isArray(shops) ? shops : shops?.data || []).find((item) => item._id === id);
  const ownerId = typeof shop?.owner === 'object' ? shop.owner?._id : shop?.owner;
  const canManageShop = Boolean(userInfo?.isSuperAdmin || (
    ownerId && String(ownerId) === String(userInfo?._id || userInfo?.id)
  ));

  const [updateShop, { isLoading }] = useUpdateShopMutation();
  const [uploadShopImage] = useUploadShopImageMutation();
  const [deleteShop] = useDeleteShopMutation();

  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [telephone, setTelephone] = useState('');
  const [category, setCategory] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [description, setDescription] = useState('');
  const [policies, setPolicies] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);

  // populate fields when shop data loads
  useEffect(() => {
    if (shop) {
      setName(shop.name);
      setLocation(shop.location);
      setTelephone(shop.telephone);
      setCategory(shop.category?._id || '');
      setImageUrl(shop.image);
      setCoverImageUrl(shop.coverImage || '');
      setDescription(shop.description || '');
      setPolicies(shop.policies || '');
    }
  }, [shop]);

  const handleImageUpload = async (e, imageKind) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Choose an image file.');
      return;
    }
    setUploadingImage(true);
    try {
      const resizedFile = await resizeImageForUpload(
        file,
        imageKind === 'cover' ? 1600 : 960,
        imageKind === 'cover' ? 700 : 960
      );
      if (resizedFile.size > 5 * 1024 * 1024) {
        throw new Error('The resized image is larger than the 5 MB upload limit.');
      }
      const formData = new FormData();
      formData.append('image', resizedFile);
      const res = await uploadShopImage(formData).unwrap();
      if (imageKind === 'cover') setCoverImageUrl(res.imageUrl || res.image);
      else setImageUrl(res.imageUrl || res.image);
      toast.success('Image uploaded successfully');
    } catch (error) {
      toast.error(error?.data?.message || error?.data?.error || error.message || 'Image upload failed');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !location.trim() || !telephone || !category || !imageUrl) {
      toast.error('Complete the required shop details.');
      return;
    }

    try {
      const shopData = new FormData();
      shopData.append("name", name.trim());
      shopData.append("location", location.trim());
      shopData.append("telephone", telephone);
      shopData.append("category", category);
      shopData.append("image", imageUrl);
      shopData.append("coverImage", coverImageUrl);
      shopData.append("description", description.trim());
      shopData.append("policies", policies.trim());
      await updateShop({
        mallId: id,
        formData: shopData,
      }).unwrap();

      toast.success('Shop updated successfully');
      navigate(`/admin/my-shop?shop=${id}`);
    } catch (error) {
      console.error(error);
      toast.error(error?.data?.message || 'Failed to update shop');
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this shop?')) return;
    try {
      await deleteShop(id).unwrap();
      toast.success('Shop deleted successfully');
      navigate('/admin/my-shop');
    } catch (error) {
      console.error(error);
      toast.error(error?.data?.message || 'Failed to delete shop');
    }
  };

  if (shopsLoading) return <Loader />;
  if (!shop) return <p role="alert" className="mx-auto mt-10 max-w-3xl px-4">This shop could not be found.</p>;
  if (!canManageShop) return <p role="alert" className="mx-auto mt-10 max-w-3xl px-4">You can only edit a shop you manage.</p>;

  return (
    <main className="admin-workspace shop-editor">
      <AdminMenu />

      <header className="shop-editor__heading">
        <button type="button" onClick={() => navigate(`/admin/my-shop?shop=${id}`)} className="shop-editor__back">
          <FaArrowLeft aria-hidden="true" /> Back to shop workspace
        </button>
        <p className="admin-workspace__eyebrow">Storefront settings</p>
        <h1>Edit {shop.name}</h1>
        <p>Update your public shop details and imagery. Product photos and listings can be managed from the shop workspace.</p>
      </header>

      <form className="shop-editor__form" onSubmit={handleSubmit}>
        <section className="shop-editor__section" aria-labelledby="shop-editor-photos">
          <div className="shop-editor__section-heading">
            <div>
              <span>01 · Visual identity</span>
              <h2 id="shop-editor-photos">Shop photos</h2>
            </div>
            <p>Images are resized for web before upload. Preview them here, then save to apply your changes.</p>
          </div>
          <div className="shop-editor__photo-grid">
            <div className="shop-editor__photo-card">
              <div className="shop-editor__preview shop-editor__preview--logo">
                {imageUrl && <img src={imageUrl} alt="Shop logo preview" />}
              </div>
              <p className="shop-editor__field-title">Shop logo / photo</p>
              <label className="shop-editor__upload">
                {uploadingImage ? 'Preparing or uploading…' : 'Replace shop photo'}
                <input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploadingImage} onChange={(event) => handleImageUpload(event, 'logo')} />
              </label>
            </div>
            <div className="shop-editor__photo-card">
              <div className="shop-editor__preview shop-editor__preview--cover">
                {coverImageUrl && <img src={coverImageUrl} alt="Shop cover preview" />}
              </div>
              <p className="shop-editor__field-title">Cover photo</p>
              <label className="shop-editor__upload">
                {uploadingImage ? 'Preparing or uploading…' : 'Replace cover photo'}
                <input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploadingImage} onChange={(event) => handleImageUpload(event, 'cover')} />
              </label>
              {coverImageUrl && <button type="button" onClick={() => setCoverImageUrl('')} className="shop-editor__remove-cover">Remove cover photo</button>}
            </div>
          </div>
        </section>

        <section className="shop-editor__section" aria-labelledby="shop-editor-details">
          <div className="shop-editor__section-heading">
            <div>
              <span>02 · Store information</span>
              <h2 id="shop-editor-details">Public details</h2>
            </div>
            <p>Keep your location and contact details current so shoppers know how to find you.</p>
          </div>
          <div className="shop-editor__fields">
          <div className="shop-editor__field">
            <label htmlFor="shop-name">Shop name</label>
            <input
              id="shop-name"
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              required
            />
          </div>

          <div className="shop-editor__field">
            <label htmlFor="shop-location">Location</label>
            <input
              id="shop-location"
              type="text"
              value={location}
              onChange={e => setLocation(e.target.value)}
              required
            />
          </div>

          <div className="shop-editor__field">
            <label htmlFor="shop-telephone">Telephone</label>
            <input
              id="shop-telephone"
              type="tel"
              value={telephone}
              onChange={e => setTelephone(e.target.value)}
              required
            />
          </div>

          <div className="shop-editor__field">
            <label htmlFor="shop-category">Category</label>
            <select id="shop-category" value={category} onChange={e => setCategory(e.target.value)} required>
              <option value="">Select category</option>
              {categories?.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
          </div>

          <div className="shop-editor__field shop-editor__field--full">
            <label htmlFor="shop-description">About the shop</label>
            <textarea id="shop-description" rows="4" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>

          <div className="shop-editor__field shop-editor__field--full">
            <label htmlFor="shop-policies">Shop policies</label>
            <textarea
              id="shop-policies"
              rows="4"
              value={policies}
              onChange={(e) => setPolicies(e.target.value)}
              placeholder="Share your return, delivery, and other shop policies with customers."
            />
          </div>
          </div>
        </section>

        <div className="shop-editor__footer">
          <button type="submit" disabled={isLoading || uploadingImage} className="shop-editor__save">
            {isLoading ? 'Saving changes…' : 'Save shop details'}
          </button>
          <button type="button" onClick={handleDelete} disabled={isLoading || uploadingImage} className="shop-editor__delete">
            <FaTrash aria-hidden="true" /> Delete shop
          </button>
        </div>
      </form>
    </main>
  );
};

export default UpdateShop;
