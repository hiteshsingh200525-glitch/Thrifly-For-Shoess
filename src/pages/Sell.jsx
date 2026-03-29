import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { db, storage } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useNavigate } from 'react-router-dom';
import { Upload, X } from 'lucide-react';
import './Sell.css';

const Sell = () => {
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [price, setPrice] = useState('');
  const [size, setSize] = useState('');
  const [condition, setCondition] = useState('New');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [category, setCategory] = useState('Sneakers');
  // Seller Details
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactAddress, setContactAddress] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const { currentUser, userData } = useAuth();
  const navigate = useNavigate();

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImage(file);
      setImagePreview(URL.createObjectURL(file));
      setError('');
    }
  };

  const validateShoeData = () => {
    if (!name.trim()) return 'Please enter shoe name';
    if (!brand.trim()) return 'Please enter brand name';
    
    const parsedPrice = parseFloat(price);
    if (!parsedPrice || parsedPrice <= 0 || isNaN(parsedPrice)) {
      return 'Price is required and must be a valid positive number';
    }
    
    if (!size.trim()) return 'Size is required';
    // Optional: Add size range validation if needed, e.g., 1-20
    const parsedSize = parseFloat(size);
    if (!isNaN(parsedSize) && (parsedSize < 1 || parsedSize > 20)) {
      return 'Please enter a valid size (1-20)';
    }

    if (!image) return 'Image upload is mandatory';
    if (!description.trim()) return 'Please provide a description';
    if (!contactName.trim()) return 'Please enter contact name for the seller';
    if (!contactPhone.trim()) return 'Please enter your contact phone';
    if (!contactAddress.trim()) return 'Please enter the pickup/contact address';
    
    return null; // No errors
  };

  const saveShoeToFirebase = async () => {
    // 1. Upload Image with timeout protection
    const fileExt = image.name.split('.').pop() || 'jpg';
    const safeName = `${Date.now()}_img.${fileExt}`;
    const storageRef = ref(storage, `products/${safeName}`);

    // Upload with a 30-second timeout to prevent infinite loading
    const uploadPromise = uploadBytes(storageRef, image);
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Upload timed out. Please check your internet connection and Firebase Storage rules.')), 30000)
    );

    await Promise.race([uploadPromise, timeoutPromise]);
    const imageUrl = await getDownloadURL(storageRef);

    // 2. Prepare Data (matches requested structure exactly)
    const docData = {
      name,
      brand,
      price: parseFloat(price),
      size,
      condition,
      description,
      imageUrl,
      images: [imageUrl],
      seller: {
        name: contactName,
        contact: contactPhone,
        address: contactAddress
      },
      sellerId: currentUser.uid,
      category,
      createdAt: serverTimestamp()
    };

    // 3. Save to Firestore 'shoes' collection
    const docRef = await addDoc(collection(db, 'shoes'), docData);
    return { id: docRef.id, ...docData };
  };

  const addShoeToUI = () => {
    // Home.jsx uses a real-time onSnapshot listener on the 'shoes' collection,
    // so the UI will update automatically as soon as Firebase confirms the write.
    // Navigate home immediately after a successful Firebase write.
    navigate('/');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!currentUser) {
      setError('Please login to sell');
      return;
    }

    // Step 1: Validate
    const validationError = validateShoeData();
    if (validationError) {
      setError(validationError);
      return;
    }
    
    setLoading(true);
    try {
      // Step 2: Save to Firebase (upload image + write Firestore doc)
      await saveShoeToFirebase();

      // Step 3: Only update UI after successful Firebase write
      // Home.jsx onSnapshot will automatically show the new shoe
      addShoeToUI();
    } catch (err) {
      // Step 4: If Firebase fails, show error — UI is NOT updated
      console.error("Sell Error:", err);
      if (err.code === 'storage/unauthorized') {
        setError('Upload failed: Unauthorized. Please check Firebase Storage rules.');
      } else if (err.code === 'permission-denied') {
        setError('Save failed: Permission denied. Please check Firestore rules.');
      } else if (!navigator.onLine) {
        setError('No internet connection. Please check your network and try again.');
      } else {
        setError('Failed to list shoe: ' + err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="sell-page">
      <div className="sell-card">
        {error && <div className="error-message">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="image-upload">
            {imagePreview ? (
              <div className="preview-container">
                <img src={imagePreview} alt="Preview" />
                <button type="button" onClick={() => {setImage(null); setImagePreview(null);}} className="remove-img">
                  <X size={16} />
                </button>
              </div>
            ) : (
              <label className="upload-label">
                <Upload size={40} />
                <span>Upload Shoe Photo (Mandatory)</span>
                <input type="file" accept="image/*" onChange={handleImageChange} hidden />
              </label>
            )}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Model Name *</label>
              <input type="text" value={name} onChange={(e) => {setName(e.target.value); setError('');}} placeholder="e.g. Air Jordan 1" />
            </div>
            <div className="form-group">
              <label>Brand *</label>
              <input type="text" value={brand} onChange={(e) => {setBrand(e.target.value); setError('');}} placeholder="e.g. Nike" />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Price (USD) *</label>
              <input type="number" value={price} onChange={(e) => {setPrice(e.target.value); setError('');}} placeholder="0.00" />
            </div>
            <div className="form-group">
              <label>Size (US) *</label>
              <input type="text" value={size} onChange={(e) => {setSize(e.target.value); setError('');}} placeholder="e.g. 10.5" />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Category *</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="Sneakers">Sneakers</option>
                <option value="Running">Running</option>
                <option value="Basketball">Basketball</option>
                <option value="Formal">Formal</option>
                <option value="Others">Others</option>
              </select>
            </div>
            <div className="form-group">
              <label>Condition</label>
              <select value={condition} onChange={(e) => setCondition(e.target.value)}>
                <option value="New">New / Deadstock</option>
                <option value="Like New">Used - Like New</option>
                <option value="Good">Used - Good</option>
                <option value="Fair">Used - Fair</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label>Description *</label>
            <textarea value={description} onChange={(e) => {setDescription(e.target.value); setError('');}} placeholder="Describe the condition, box, etc." rows="4"></textarea>
          </div>

          <div className="seller-details-section">
            <h3 className="section-heading">Seller Details (Mandatory)</h3>
            <div className="form-row">
              <div className="form-group">
                <label>Contact Name *</label>
                <input type="text" value={contactName} onChange={(e) => {setContactName(e.target.value); setError('');}} placeholder="E.g. John Doe" />
              </div>
              <div className="form-group">
                <label>Phone Number *</label>
                <input type="tel" value={contactPhone} onChange={(e) => {setContactPhone(e.target.value); setError('');}} placeholder="E.g. +1 234 567 890" />
              </div>
            </div>
            <div className="form-group">
              <label>Pickup / Contact Address *</label>
              <textarea value={contactAddress} onChange={(e) => {setContactAddress(e.target.value); setError('');}} placeholder="Enter the full address here" rows="2"></textarea>
            </div>
          </div>

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Listing Product...' : 'List Shoes for Sale'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Sell;
