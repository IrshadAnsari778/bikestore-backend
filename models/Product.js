const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, required: true },
  price: { type: Number, required: true },
  category: { 
    type: String, 
    required: true,
    enum: ['Engine', 'Brakes', 'Body', 'Electrical', 'Accessories', 'Tyres'] 
  },
  compatibility: { 
    type: String, 
    required: true, 
    default: "Universal" // e.g., "Yamaha R15", "Splendor"
  },
  image: { type: String, required: true },
  inStock: { type: Boolean, default: true }
});

const Product = mongoose.model('Product', productSchema);
module.exports = Product;