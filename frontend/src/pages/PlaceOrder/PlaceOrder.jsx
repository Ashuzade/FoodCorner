import React, { useState, useContext, useRef, useEffect, useCallback } from 'react';
import './PlaceOrder.css';
import axios from 'axios';
import { StoreContext } from '../../context/StoreContext';
import upiQR from '../../assets/upi-qr.png';
import { toast } from 'react-toastify';
import { FiUpload, FiX, FiCheck, FiChevronDown, FiCreditCard, FiCheckCircle } from 'react-icons/fi';

const PlaceOrder = () => {
  const { getTotalCartAmount, token, food_list, cartItems, url } = useContext(StoreContext);

  const [deliveryAddress, setDeliveryAddress] = useState({
    firstName: '',
    lastName: '',
    email: '',
    label: '',
    street: '',
    city: '',
    state: '',
    zipcode: '',
    country: '',
    phone: ''
  });

  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressIndex, setSelectedAddressIndex] = useState(null);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [paidAmountInput, setPaidAmountInput] = useState('');
  const [paymentScreenshotFile, setPaymentScreenshotFile] = useState(null);
  const [paymentError, setPaymentError] = useState('');
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [orderDetails, setOrderDetails] = useState(null);

  const fileInputRef = useRef(null);
  const [userData, setUserData] = useState(null);

  const fetchUserData = useCallback(async () => {
    if (!token) return;
    try {
      const response = await axios.post(`${url}/api/user/get-settings`, {}, { headers: { token } });
      if (response.data.success) {
        const fetchedUserData = response.data.data;
        setUserData(fetchedUserData);

        if (fetchedUserData.addresses && fetchedUserData.addresses.length > 0) {
          setSavedAddresses(fetchedUserData.addresses);
          setSelectedAddressIndex(0);
          setDeliveryAddress(fetchedUserData.addresses[0]);
        } else {
          setSelectedAddressIndex(null);
          // FIX: Ensure fetchedUserData.name is treated as a string before splitting
          const userName = fetchedUserData.name || ''; 
          setDeliveryAddress({
            firstName: userName.split(' ')[0] || '',
            lastName: userName.split(' ').slice(1).join(' ') || '',
            email: fetchedUserData.email || '',
            label: '', street: '', city: '', state: '', zipcode: '', country: '', phone: ''
          });
        }
      }
    } catch (err) {
      console.error("Error fetching user settings:", err);
      toast.error("Failed to load saved addresses.");
    }
  }, [url, token]);

  useEffect(() => {
    fetchUserData();
  }, [fetchUserData]);

  // Effect for automatic redirection after successful payment
  useEffect(() => {
    let timer;
    if (paymentSuccess) {
      timer = setTimeout(() => {
        window.location.href = '/myorders';
      }, 3000); // Redirect after 3 seconds
    }
    // Cleanup function to clear the timer if component unmounts or paymentSuccess changes
    return () => clearTimeout(timer);
  }, [paymentSuccess]); // Rerun effect when paymentSuccess state changes

  const onDeliveryAddressChangeHandler = (e) => {
    const { name, value } = e.target;
    setDeliveryAddress(prev => ({ ...prev, [name]: value }));
  };

  const onSelectAddressChange = (e) => {
    const index = parseInt(e.target.value, 10);
    setSelectedAddressIndex(index === -1 ? null : index);

    if (index !== -1) {
      setDeliveryAddress(savedAddresses[index]);
    } else {
      // FIX: Ensure userData.name is treated as a string before splitting
      const userName = userData?.name || '';
      setDeliveryAddress({
        firstName: userName.split(' ')[0] || '',
        lastName: userName.split(' ').slice(1).join(' ') || '',
        email: userData?.email || '',
        label: '', street: '', city: '', state: '', zipcode: '', country: '', phone: ''
      });
    }
  };

  const onFileChange = (e) => {
    setPaymentScreenshotFile(e.target.files[0]);
    if (e.target.files[0]) setPaymentError('');
  };

  const submitOrderToBackend = async (amountPaid) => {
    let orderItems = [];
    food_list.forEach((item) => {
      if (cartItems[item._id] > 0) {
        orderItems.push({ ...item, quantity: cartItems[item._id] });
      }
    });

    const totalOrderAmount = getTotalCartAmount() + (getTotalCartAmount() === 0 ? 0 : 2);

    const formData = new FormData();
    formData.append('address', JSON.stringify(deliveryAddress));
    formData.append('items', JSON.stringify(orderItems));
    formData.append('amount', totalOrderAmount);
    formData.append('paidAmount', amountPaid);
    formData.append('screenshot', paymentScreenshotFile);

    try {
      setLoading(true);
      setPaymentError('');

      const res = await axios.post(`${url}/api/order/place`, formData, {
        headers: { token, 'Content-Type': 'multipart/form-data' },
      });

      if (res.data.success) {
        setOrderDetails(res.data.order); 
        setPaymentSuccess(true);
        
        if (selectedAddressIndex === null) {
          try {
            await axios.post(
              `${url}/api/user/add-address`,
              { address: deliveryAddress },
              { headers: { token } }
            );
            toast.success("New address saved to your profile!");
          } catch (saveAddressError) {
            console.error("Error saving address:", saveAddressError);
            toast.warn("Could not save new address to your profile.");
          }
        }
      } else {
        setPaymentError(res.data.message);
        setPaymentSuccess(false);
        setIsPaymentModalOpen(true);
        setLoading(false);
      }
    } catch (error) {
      const errorMessage = error.response?.data?.message || "Payment verification failed. Please try again.";
      setPaymentError("❌ " + errorMessage);
      setPaymentSuccess(false);
      setIsPaymentModalOpen(true);
      setLoading(false);
    }
  };

  const placeOrder = (e) => {
    e.preventDefault();

    if (!token) {
      toast.error("Please login to place an order.");
      return;
    }

    if (getTotalCartAmount() === 0) {
      toast.error("Your cart is empty. Please add items before placing an order.");
      return;
    }

    const requiredFields = ['firstName', 'lastName', 'email', 'label', 'street', 'city', 'state', 'zipcode', 'country', 'phone'];
    const missingField = requiredFields.find(field => !deliveryAddress[field]);

    if (missingField) {
      toast.error(`Please fill in the ${missingField} field.`);
      return;
    }

    setPaidAmountInput((getTotalCartAmount() === 0 ? 0 : getTotalCartAmount() + 2).toFixed(2));
    setPaymentScreenshotFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    setPaymentError('');
    setPaymentSuccess(false);
    setIsPaymentModalOpen(true);
  };

  const handlePaymentConfirm = () => {
    const enteredPaidAmount = parseFloat(paidAmountInput);

    if (isNaN(enteredPaidAmount) || enteredPaidAmount <= 0) {
      setPaymentError("Please enter a valid amount.");
      return;
    }

    if (!paymentScreenshotFile) {
      setPaymentError("Payment proof is required.");
      return;
    }

    submitOrderToBackend(enteredPaidAmount);
  };

  const handleViewOrders = () => {
    window.location.href = '/myorders';
  };

  return (
    <div className="place-order-container">
      {/* Checkout Progress Stepper */}
      <div className="checkout-stepper">
        <div className={`step active`}>
          <div className="step-number">1</div>
          <div className="step-title">Delivery Details</div>
        </div>
        <div className="step-connector"></div>
        <div className={`step active`}>
          <div className="step-number">2</div>
          <div className="step-title">Payment</div>
        </div>
      </div>

      <form onSubmit={placeOrder} className='place-order-form'>
        <div className="form-section">
          <h2 className="section-title">
            <span className="step-indicator">1</span>
            Delivery Information
          </h2>

          {savedAddresses.length > 0 && (
            <div className="address-selector">
              <label className="selector-label">Choose delivery address</label>
              <div className="custom-select">
                <select 
                  onChange={onSelectAddressChange} 
                  value={selectedAddressIndex !== null ? selectedAddressIndex : -1}
                >
                  <option value="-1">+ Add New Address</option>
                  {savedAddresses.map((addr, index) => (
                    <option key={index} value={index}>
                      {addr.firstName} {addr.lastName} {addr.label && `(${addr.label})`} - {addr.street}, {addr.city}
                    </option>
                  ))}
                </select>
                <FiChevronDown className="select-arrow" />
              </div>
            </div>
          )}

          <div className="address-form">
            <div className="form-row">
              <div className="form-group">
                <label>First Name</label>
                <input
                  required
                  name='firstName'
                  onChange={onDeliveryAddressChangeHandler}
                  value={deliveryAddress.firstName}
                  placeholder='John'
                  disabled={selectedAddressIndex !== null}
                  className="premium-input"
                />
              </div>
              <div className="form-group">
                <label>Last Name</label>
                <input
                  required
                  name='lastName'
                  onChange={onDeliveryAddressChangeHandler}
                  value={deliveryAddress.lastName}
                  placeholder='Doe'
                  disabled={selectedAddressIndex !== null}
                  className="premium-input"
                />
              </div>
            </div>

            <div className="form-group">
              <label>Email Address</label>
              <input
                required
                name='email'
                onChange={onDeliveryAddressChangeHandler}
                value={deliveryAddress.email}
                placeholder='your@email.com'
                disabled={selectedAddressIndex !== null}
                className="premium-input"
              />
            </div>

            {selectedAddressIndex === null && (
              <div className="form-group">
                <label>Address Label</label>
                <input
                  required
                  name='label'
                  onChange={onDeliveryAddressChangeHandler}
                  value={deliveryAddress.label}
                  placeholder='Home, Office, etc.'
                  className="premium-input"
                />
              </div>
            )}

            <div className="form-group">
              <label>Street Address</label>
              <input
                required
                name='street'
                onChange={onDeliveryAddressChangeHandler}
                value={deliveryAddress.street}
                placeholder='123 Main St'
                disabled={selectedAddressIndex !== null}
                className="premium-input"
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>City</label>
                <input
                  required
                  name='city'
                  onChange={onDeliveryAddressChangeHandler}
                  value={deliveryAddress.city}
                  placeholder='Mumbai'
                  disabled={selectedAddressIndex !== null}
                  className="premium-input"
                />
              </div>
              <div className="form-group">
                <label>State</label>
                <input
                  required
                  name='state'
                  onChange={onDeliveryAddressChangeHandler}
                  value={deliveryAddress.state}
                  placeholder='Maharashtra'
                  disabled={selectedAddressIndex !== null}
                  className="premium-input"
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Zip Code</label>
                <input
                  required
                  name='zipcode'
                  onChange={onDeliveryAddressChangeHandler}
                  value={deliveryAddress.zipcode}
                  placeholder='400001'
                  disabled={selectedAddressIndex !== null}
                  className="premium-input"
                />
              </div>
              <div className="form-group">
                <label>Country</label>
                <input
                  required
                  name='country'
                  onChange={onDeliveryAddressChangeHandler}
                  value={deliveryAddress.country}
                  placeholder='India'
                  disabled={selectedAddressIndex !== null}
                  className="premium-input"
                />
              </div>
            </div>

            <div className="form-group">
              <label>Phone Number</label>
              <input
                required
                name='phone'
                onChange={onDeliveryAddressChangeHandler}
                value={deliveryAddress.phone}
                placeholder='+91 9876543210'
                disabled={selectedAddressIndex !== null}
                className="premium-input"
              />
            </div>
          </div>
        </div>

        <div className="order-summary-section">
          <h2 className="section-title">
            <span className="step-indicator">2</span>
            Order Summary
          </h2>

          <div className="summary-card">
            <div className="summary-row">
              <span>Subtotal</span>
              <span>₹{getTotalCartAmount()}</span>
            </div>
            <div className="summary-row">
              <span>Delivery Fee</span>
              <span>₹{getTotalCartAmount() === 0 ? 0 : 2}</span>
            </div>
            <div className="summary-divider"></div>
            <div className="summary-row total">
              <span>Total Amount</span>
              <span>₹{getTotalCartAmount() === 0 ? 0 : getTotalCartAmount() + 2}</span>
            </div>

            <button type='submit' className="checkout-button" disabled={loading}>
              {loading ? (
                <span className="button-loading">
                  <span className="spinner"></span> Processing...
                </span>
              ) : (
                <>
                  <FiCreditCard className="button-icon" />
                  Proceed to Payment
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {/* Payment Modal */}
      {isPaymentModalOpen && (
        <div className="payment-modal-overlay">
          {paymentSuccess ? (
            <div className="payment-modal-container payment-success-modal">
              <div className="payment-success-icon">
                <FiCheckCircle />
              </div>
              <h3 className="payment-success-title">Payment Successful!</h3>
              <p className="payment-success-message">
                Your order #<span className="order-id">{orderDetails?.orderId}</span> has been placed successfully.
              </p>
              <div className="order-details">
                <p>Amount Paid: ₹{orderDetails?.amount?.toFixed(2)}</p>
                <p>Estimated Delivery: {new Date(Date.now() + 30 * 60 * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
              </div>
              <button 
                className="confirm-button"
                onClick={handleViewOrders}
              >
                View My Orders
              </button>
            </div>
          ) : (
            <div className="payment-modal-container">
              <div className="payment-modal-header">
                <h3>Complete Your Payment</h3>
                <p>Secure transaction via UPI</p>
              </div>

              <div className="payment-method-tabs">
                <div className="tab active">UPI Payment</div>
              </div>

              <div className="payment-instructions">
                <div className="upi-details">
                  <div className="upi-id">
                    <span>UPI ID:</span>
                    <strong>foodcorner@upi</strong>
                  </div>
                  <p className="instruction-text">
                    Scan the QR code below using any UPI app (PhonePe, GPay, Paytm, etc.)
                  </p>
                </div>

                <div className="qr-code-container">
                  <img src={upiQR} alt="UPI QR Code" className="qr-code" />
                </div>

                <div className="amount-display">
                  <span>Amount to Pay:</span>
                  <span className="amount">₹{(getTotalCartAmount() === 0 ? 0 : getTotalCartAmount() + 2).toFixed(2)}</span>
                </div>
              </div>

              <div className="payment-verification">
                <div className="form-group">
                  <label>Enter Amount Paid</label>
                  <div className="input-with-symbol">
                    <span className="currency-symbol">₹</span>
                    <input
                      type="number"
                      value={paidAmountInput}
                      onChange={(e) => setPaidAmountInput(e.target.value)}
                      placeholder="0.00"
                      required
                    />
                  </div>
                </div>

                <div className="file-upload-group">
                  <label>Payment Screenshot</label>
                  <div 
                    className={`file-upload-box ${paymentScreenshotFile ? 'has-file' : ''}`}
                    onClick={() => fileInputRef.current.click()}
                  >
                    {paymentScreenshotFile ? (
                      <div className="file-preview">
                        <span>{paymentScreenshotFile.name}</span>
                        <button 
                          type="button" 
                          onClick={(e) => {
                            e.stopPropagation();
                            setPaymentScreenshotFile(null);
                            if (fileInputRef.current) fileInputRef.current.value = "";
                          }}
                          className="remove-file"
                        >
                          <FiX />
                        </button>
                      </div>
                    ) : (
                      <>
                        <FiUpload className="upload-icon" />
                        <span>Click to upload payment proof</span>
                      </>
                    )}
                    <input
                      type="file"
                      ref={fileInputRef}
                      accept="image/*"
                      onChange={onFileChange}
                      required
                      style={{ display: 'none' }}
                    />
                  </div>
                </div>

                {paymentError && (
                  <div className="payment-error">
                    <FiX className="error-icon" />
                    {paymentError}
                  </div>
                )}
              </div>

              <div className="payment-modal-actions">
                <button 
                  className="confirm-button" 
                  onClick={handlePaymentConfirm}
                  disabled={loading}
                >
                  {loading ? (
                    <span className="button-loading">
                      <span className="spinner"></span> Verifying...
                    </span>
                  ) : (
                    <>
                      <FiCheck className="button-icon" />
                      Confirm Payment
                    </>
                  )}
                </button>
                <button 
                  className="cancel-button"
                  onClick={() => setIsPaymentModalOpen(false)}
                  disabled={loading}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default PlaceOrder;
