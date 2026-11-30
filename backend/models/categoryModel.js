import mongoose from "mongoose";

const categorySchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        maxLength: 32,
    },
    icon: {
        type: String,
        enum: [
            "FaShoppingBag", "FaUtensils", "FaTshirt", "FaLaptop", "FaMobileAlt",
            "FaCarSide", "FaTruck", "FaMotorcycle", "FaBicycle", "FaWalking",
            "FaWineGlass", "FaHome", "FaSpa", "FaHeartbeat", "FaBook", "FaGift",
            "FaBaby", "FaPaw", "FaTools", "FaBox", "FaShoppingBasket", "FaBookOpen",
            "FaPalette", "FaLaptopCode", "FaBuilding",
        ],
    },
})

export default mongoose.model("Category", categorySchema);