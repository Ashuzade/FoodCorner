import mongoose from "mongoose";

const connectDB = async () => {
    await mongoose.connect('mongodb+srv://aishwaryazade2002:7517691300@cluster0.u4qfnvi.mongodb.net/FoodCorner1').then(()=>console.log("DB Connected")).catch((error)=>console.log("DB Connection Failed",error));
}

export { connectDB };
