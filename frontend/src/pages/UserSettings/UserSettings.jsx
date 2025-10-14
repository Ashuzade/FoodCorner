// frontend/src/pages/UserSettings/UserSettings.jsx
import React, { useState, useContext, useEffect } from 'react';
import './UserSettings.css';
import axios from 'axios';
import { StoreContext } from '../../context/StoreContext';
import { FiUser, FiMapPin, FiLock, FiHeart, FiCreditCard, FiTrash2, FiEdit2, FiCheck } from 'react-icons/fi';
import { toast } from 'react-toastify'; // Ensure toast is imported

const UserSettings = () => {
  const { url, token, food_list } = useContext(StoreContext);
  const [activeSection, setActiveSection] = useState('addresses');
  const [userData, setUserData] = useState(null); // This holds the main user data (name, email, etc.)
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  // State for forms - Now includes firstName, lastName, and email for each address
  const [newAddress, setNewAddress] = useState({
    label: '',
    firstName: '',
    lastName: '',
    email: '', // NEW: Email for this specific address
    street: '',
    city: '',
    state: '',
    zipcode: '',
    country: '',
    phone: ''
  });

  const [bankDetails, setBankDetails] = useState({
    bankName: '',
    accountNumber: '',
    ifscCode: ''
  });

  const [passwordChange, setPasswordChange] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: ''
  });

  const [favoriteItems, setFavoriteItems] = useState([]);
  const [editAddressIndex, setEditAddressIndex] = useState(null);

  const fetchUserData = React.useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await axios.post(`${url}/api/user/get-settings`, {}, { headers: { token } });
      if (response.data.success) {
        setUserData(response.data.data); // Store the main user data
        if (response.data.data.bankDetails) {
          setBankDetails(response.data.data.bankDetails);
        }
        if (response.data.data.favoriteItems) {
          setFavoriteItems(response.data.data.favoriteItems);
        }
        setMessage('User settings loaded successfully.');
      } else {
        setError(response.data.message || "Failed to load user settings.");
      }
    } catch (err) {
      console.error("Error fetching user settings:", err);
      setError("Could not load user settings. Please try again later.");
    } finally {
      setLoading(false);
    }
  }, [url, token]);

  useEffect(() => {
    if (token) {
      fetchUserData();
    } else {
      setError("Please login to view settings.");
      setLoading(false);
    }
  }, [token, url, fetchUserData]);

  const handleAddressChange = (e) => {
    setNewAddress({ ...newAddress, [e.target.name]: e.target.value });
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');

    // Add 'email' to required fields for validation
    const requiredFields = ['label', 'firstName', 'lastName', 'email', 'street', 'city', 'state', 'zipcode', 'country', 'phone'];
    const missingField = requiredFields.find(field => !newAddress[field]);
    if (missingField) {
      setError(`Please fill in the '${missingField}' field.`);
      return;
    }

    try {
      const response = await axios.post(
        `${url}/api/user/${editAddressIndex !== null ? 'update-address' : 'add-address'}`,
        { address: newAddress, index: editAddressIndex },
        { headers: { token } }
      );
      if (response.data.success) {
        setMessage(editAddressIndex !== null ? 'Address updated successfully!' : 'Address added successfully!');
        setUserData(prev => ({ ...prev, addresses: response.data.data }));
        // Clear all address fields including new firstName/lastName/email/label
        setNewAddress({ label: '', firstName: '', lastName: '', email: '', street: '', city: '', state: '', zipcode: '', country: '', phone: '' });
        setEditAddressIndex(null);
        toast.success(editAddressIndex !== null ? 'Address updated!' : 'Address added!');
      } else {
        setError(response.data.message || "Failed to process address.");
        toast.error(response.data.message || "Failed to process address.");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Error processing address.");
      toast.error(err.response?.data?.message || "Error processing address.");
    }
  };

  const handleEditAddress = (index) => {
    setEditAddressIndex(index);
    setNewAddress(userData.addresses[index]); // Pre-fill form with existing address data
  };

  const handleDeleteAddress = async (indexToDelete) => {
    setMessage('');
    setError('');
    if (window.confirm("Are you sure you want to delete this address?")) {
      try {
        const response = await axios.post(
          `${url}/api/user/delete-address`,
          { index: indexToDelete },
          { headers: { token } }
        );
        if (response.data.success) {
          setMessage('Address deleted successfully!');
          setUserData(prev => ({ ...prev, addresses: response.data.data }));
          toast.success('Address deleted!');
        } else {
          setError(response.data.message || "Failed to delete address.");
          toast.error(response.data.message || "Failed to delete address.");
        }
      } catch (err) {
        setError(err.response?.data?.message || "Error deleting address.");
        toast.error(err.response?.data?.message || "Error deleting address.");
      }
    }
  };

  const handleBankDetailsChange = (e) => {
    setBankDetails({ ...bankDetails, [e.target.name]: e.target.value });
  };

  const handleUpdateBankDetails = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      const response = await axios.post(
        `${url}/api/user/update-bank`,
        { bankDetails },
        { headers: { token } }
      );
      if (response.data.success) {
        setMessage('Bank details updated successfully!');
        setUserData(prev => ({ ...prev, bankDetails: response.data.data }));
        toast.success('Bank details updated!');
      } else {
        setError(response.data.message || "Failed to update bank details.");
        toast.error(response.data.message || "Failed to update bank details.");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Error updating bank details.");
      toast.error(err.response?.data?.message || "Error updating bank details.");
    }
  };

  const handlePasswordChange = (e) => {
    setPasswordChange({ ...passwordChange, [e.target.name]: e.target.value });
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    if (passwordChange.newPassword !== passwordChange.confirmNewPassword) {
      setError("New password and confirm password do not match.");
      return;
    }
    try {
      const response = await axios.post(
        `${url}/api/user/change-password`,
        passwordChange,
        { headers: { token } }
      );
      if (response.data.success) {
        setMessage('Password changed successfully!');
        setPasswordChange({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
        toast.success('Password changed!');
      } else {
        setError(response.data.message || "Failed to change password.");
        toast.error(response.data.message || "Failed to change password.");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Error changing password.");
      toast.error(err.response?.data?.message || "Error changing password.");
    }
  };

  


  return (
    <div className='user-settings-page'>
      <div className="settings-sidebar">
        <div className="sidebar-header">
          <div className="user-avatar">
            <FiUser size={24} />
          </div>
          <h3>Account Settings</h3>
        </div>

        <ul>
          <li
            className={activeSection === 'addresses' ? 'active' : ''}
            onClick={() => setActiveSection('addresses')}
          >
            <FiMapPin className="nav-icon" />
            <span>Addresses</span>
            {activeSection === 'addresses' && <div className="active-indicator" />}
          </li>

          <li
            className={activeSection === 'account' ? 'active' : ''}
            onClick={() => setActiveSection('account')}
          >
            <FiCreditCard className="nav-icon" />
            <span>Bank Details</span>
            {activeSection === 'account' && <div className="active-indicator" />}
          </li>

          <li
            className={activeSection === 'password' ? 'active' : ''}
            onClick={() => setActiveSection('password')}
          >
            <FiLock className="nav-icon" />
            <span>Password</span>
            {activeSection === 'password' && <div className="active-indicator" />}
          </li>

          <li
            className={activeSection === 'favorites' ? 'active' : ''}
            onClick={() => setActiveSection('favorites')}
          >
            <FiHeart className="nav-icon" />
            <span>Favorites</span>
            {activeSection === 'favorites' && <div className="active-indicator" />}
          </li>
        </ul>
      </div>

      <div className="settings-content">
        <div className="content-header">
          <h2>
            {activeSection === 'addresses' && 'Manage Addresses'}
            {activeSection === 'account' && 'Bank Account Details'}
            {activeSection === 'password' && 'Change Password'}
            {activeSection === 'favorites' && 'Favorite Items'}
          </h2>
          <div className="header-divider"></div>
        </div>

        {loading ? (
          <div className="loading-overlay">
            <div className="loading-spinner"></div>
            <p>Loading your settings...</p>
          </div>
        ) : error ? (
          <div className="error-card">
            <div className="error-icon">!</div>
            <p>{error}</p>
          </div>
        ) : (
          <>
            {message && (
              <div className="success-card">
                <FiCheck className="success-icon" />
                <p>{message}</p>
              </div>
            )}

            {/* Addresses Section */}
            {activeSection === 'addresses' && (
              <div className="settings-section">
                <div className="section-header">
                  <h3>Your Address Book</h3>
                  <p>Manage your delivery addresses</p>
                </div>

                {userData?.addresses && userData.addresses.length > 0 ? (
                  <div className="addresses-grid">
                    {userData.addresses.map((addr, index) => (
                      <div key={index} className="address-card">
                        <div className="card-header">
                          <FiMapPin className="address-icon" />
                          {/* Display person's name for this address and address label */}
                          <h4>
                            {`${addr.firstName || ''} ${addr.lastName || ''}`.trim() || `Address ${index + 1}`}
                            {addr.label ? ` (${addr.label})` : ''}
                          </h4>
                        </div>
                        <div className="card-body">
                          <p>{addr.street}, {addr.city}</p>
                          <p>{addr.state} - {addr.zipcode}</p>
                          <p>{addr.country}</p>
                          <p className="email">{addr.email}</p> {/* NEW: Display email */}
                          <p className="phone">{addr.phone}</p>
                        </div>
                        <div className="card-actions">
                          <button
                            onClick={() => handleEditAddress(index)}
                            className="edit-button"
                          >
                            <FiEdit2 /> Edit
                          </button>
                          <button
                            onClick={() => handleDeleteAddress(index)}
                            className="delete-button"
                          >
                            <FiTrash2 /> Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state">
                    <FiMapPin size={48} />
                    <p>No addresses saved yet</p>
                  </div>
                )}

                <form onSubmit={handleAddAddress} className="address-form">
                  <div className="form-header">
                    <h3>{editAddressIndex !== null ? 'Edit Address' : 'Add New Address'}</h3>
                    {editAddressIndex !== null && (
                      <button
                        type="button"
                        className="cancel-button"
                        onClick={() => {
                          setEditAddressIndex(null);
                          // Clear all address fields including new firstName/lastName/email/label
                          setNewAddress({ label: '', firstName: '', lastName: '', email: '', street: '', city: '', state: '', zipcode: '', country: '', phone: '' });
                        }}
                      >
                        Cancel
                      </button>
                    )}
                  </div>

                  <div className="form-group">
                    <label>Address Label</label>
                    <input
                      type="text"
                      name="label"
                      value={newAddress.label}
                      onChange={handleAddressChange}
                      placeholder="e.g., Home, Work, Mom's Place"
                      required
                    />
                  </div>

                  <div className="form-row"> {/* Group firstName and lastName */}
                    <div className="form-group">
                      <label>First Name</label>
                      <input
                        type="text"
                        name="firstName"
                        value={newAddress.firstName}
                        onChange={handleAddressChange}
                        placeholder="First Name"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Last Name</label>
                      <input
                        type="text"
                        name="lastName"
                        value={newAddress.lastName}
                        onChange={handleAddressChange}
                        placeholder="Last Name"
                        required
                      />
                    </div>
                  </div>

                  <div className="form-group"> {/* NEW: Email input for address */}
                    <label>Email Address</label>
                    <input
                      type="email"
                      name="email"
                      value={newAddress.email}
                      onChange={handleAddressChange}
                      placeholder="email@example.com"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Street Address</label>
                    <input
                      type="text"
                      name="street"
                      value={newAddress.street}
                      onChange={handleAddressChange}
                      placeholder="123 Main St"
                      required
                    />
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label>City</label>
                      <input
                        type="text"
                        name="city"
                        value={newAddress.city}
                        onChange={handleAddressChange}
                        placeholder="New York"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>State</label>
                      <input
                        type="text"
                        name="state"
                        value={newAddress.state}
                        onChange={handleAddressChange}
                        placeholder="NY"
                        required
                      />
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label>ZIP Code</label>
                      <input
                        type="text"
                        name="zipcode"
                        value={newAddress.zipcode}
                        onChange={handleAddressChange}
                        placeholder="10001"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Country</label>
                      <input
                        type="text"
                        name="country"
                        value={newAddress.country}
                        onChange={handleAddressChange}
                        placeholder="United States"
                        required
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Phone Number</label>
                    <input
                      type="text"
                      name="phone"
                      value={newAddress.phone}
                      onChange={handleAddressChange}
                      placeholder="+1 234 567 8900"
                      required

                    />
                  </div>

                  <button type="submit" className="submit-button">
                    {editAddressIndex !== null ? 'Update Address' : 'Save Address'}
                  </button>
                </form>
              </div>
            )}

            {/* Bank Details Section */}
            {activeSection === 'account' && (
              <div className="settings-section">
                <div className="section-header">
                  <h3>Bank Account Information</h3>
                  <p>Secure payment details for refunds</p>
                </div>

                <form onSubmit={handleUpdateBankDetails} className="bank-form">
                  <div className="form-group">
                    <label>Bank Name</label>
                    <input
                      type="text"
                      name="bankName"
                      value={bankDetails.bankName}
                      onChange={handleBankDetailsChange}
                      placeholder="Chase Bank"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Account Number</label>
                    <input
                      type="text"
                      name="accountNumber"
                      value={bankDetails.accountNumber}
                      onChange={handleBankDetailsChange}
                      placeholder="1234567890"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>IFSC Code</label>
                    <input
                      type="text"
                      name="ifscCode"
                      value={bankDetails.ifscCode}
                      onChange={handleBankDetailsChange}
                      placeholder="CHASUS33"
                      required
                    />
                  </div>

                  <div className="form-note">
                    <p>Your bank details are encrypted and stored securely. We only use this information for processing refunds.</p>
                  </div>

                  <button type="submit" className="submit-button">
                    Update Bank Details
                  </button>
                </form>
              </div>
            )}

            {/* Change Password Section */}
            {activeSection === 'password' && (
              <div className="settings-section">
                <div className="section-header">
                  <h3>Change Password</h3>
                  <p>Update your account security</p>
                </div>

                <form onSubmit={handleChangePassword} className="password-form">
                  <div className="form-group">
                    <label>Current Password</label>
                    <input
                      type="password"
                      name="currentPassword"
                      value={passwordChange.currentPassword}
                      onChange={handlePasswordChange}
                      placeholder="Enter current password"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>New Password</label>
                    <input
                      type="password"
                      name="newPassword"
                      value={passwordChange.newPassword}
                      onChange={handlePasswordChange}
                      placeholder="Enter new password"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Confirm New Password</label>
                    <input
                      type="password"
                      name="confirmNewPassword"
                      value={passwordChange.confirmNewPassword}
                      onChange={handlePasswordChange}
                      placeholder="Confirm new password"
                      required
                    />
                  </div>

                  <div className="password-strength">
                    <div className="strength-meter">
                      <div className="strength-bar weak"></div>
                      <div className="strength-bar medium"></div>
                      <div className="strength-bar strong"></div>
                    </div>
                    <p className="strength-text">Password strength: Medium</p>
                  </div>

                  <button type="submit" className="submit-button">
                    Update Password
                  </button>
                </form>
              </div>
            )}

            {/* Favorite Items Section */}
            {activeSection === 'favorites' && (
              <div className="settings-section">
                <div className="section-header">
                  <h3>Your Favorite Items</h3>
                  <p>Your saved preferences</p>
                </div>

                {favoriteItems.length > 0 ? (
                  <div className="favorites-grid">
                    {favoriteItems.map(favId => {
                      const food = food_list.find(item => item._id === favId);
                      return food ? (
                        <div key={favId} className="favorite-card">
                          <div className="food-image" style={{ backgroundImage: `url(${url}/images/${food.image})` }}></div>
                          <div className="food-details">
                            <h4>{food.name}</h4>
                            <p className="price">${food.price.toFixed(2)}</p>
                            <button className="remove-button">
                              <FiTrash2 size={14} /> Remove
                            </button>
                          </div>
                        </div>
                      ) : null;
                    })}
                  </div>
                ) : (
                  <div className="empty-state">
                    <FiHeart size={48} />
                    <p>You haven't saved any favorites yet</p>
                    <p className="empty-subtext">Favorite items will appear here for quick access</p>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default UserSettings;
