import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
    name: { type: String, required: true }, // This is the user's main login name
    email: { type: String, required: true, unique: true }, // This is the user's main login email
    password: { type: String, required: true },
    cartData: { type: Object, default: {} },
    addresses: [{ // Array of address objects
        label: { type: String }, // e.g., "Home", "Work"
        firstName: { type: String }, // NEW: Person's first name for this specific address
        lastName: { type: String },  // NEW: Person's last name for this specific address
        email: { type: String },     // NEW: Email associated with this specific address
        street: { type: String },
        city: { type: String },
        state: { type: String },
        zipcode: { type: String },
        country: { type: String },
        phone: { type: String }
    }],
    bankDetails: {
        bankName: { type: String },
        accountNumber: { type: String },
        ifscCode: { type: String }
    },
    favoriteItems: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'food'
    }]
}, { minimize: false });

const userModel = mongoose.models.user || mongoose.model('user', userSchema);

export default userModel;
